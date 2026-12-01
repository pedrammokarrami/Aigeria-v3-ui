import 'dotenv/config';
import crypto from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { WebSocketServer, type WebSocket } from 'ws';
import {
  executeSelectedOption,
  resolveBackdropLayers,
  resolveSearchOptions,
  resolveVisionScene,
} from './server/aigameriaEngine.ts';
import { loadDb, saveDb } from './server/gameChatStore.ts';
import type { ExecuteOptionRequest, LocalVisionPayload } from './src/types/aigameria.ts';
import { normalizeRuntimeConfig } from './src/repos/live-avatar/utils/hologramConfig.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IS_PROD = process.env.NODE_ENV === 'production';
const PORT = IS_PROD ? Number(process.env.PORT) || 3000 : 3000;

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  /* ============================================================================
   * 1. AIGAMERIA 2-STEP SEARCH API (/api/v1/*)
   * ========================================================================== */

  app.get('/api/v1/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'aigameria-api' });
  });

  // Step 2: Disambiguation square option cards as user types
  app.get('/api/v1/search/options', async (req: Request, res: Response) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!query) {
      res.json({ query: '', options: [], timestampIso: new Date().toISOString() });
      return;
    }

    // Smooth loading beat so 2.2s shimmer skeletons transition naturally
    await new Promise((resolve) => setTimeout(resolve, 260));
    res.json(resolveSearchOptions(query));
  });

  // Progressive 3D Holographic Backdrop Resolution as user types
  app.get('/api/v1/backdrop/resolve', (req: Request, res: Response) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    res.json(resolveBackdropLayers(query));
  });

  // Step 3: Execute selected option and return ONLY required repository modules
  app.post('/api/v1/search/execute', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Partial<ExecuteOptionRequest>;
    const optionId = typeof body.optionId === 'string' ? body.optionId.trim() : '';
    const query = typeof body.query === 'string' ? body.query.trim() : '';

    if (!optionId) {
      res.status(400).json({ error: 'optionId is required.' });
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 280));
    const result = executeSelectedOption({
      optionId,
      query,
      visionImageDataUrl: body.visionImageDataUrl ?? null,
    });
    res.json(result);
  });

  // Client-side Local Vision Agent scene resolution
  app.post('/api/v1/vision/resolve-scene', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Partial<LocalVisionPayload>;
    if (!body || typeof body.summary !== 'string') {
      res.status(400).json({ error: 'Valid LocalVisionPayload summary is required.' });
      return;
    }

    const payload: LocalVisionPayload = {
      mediaType: body.mediaType === 'video' ? 'video' : 'image',
      modeUsed: body.modeUsed === 'lightweight-mobile-ocr' ? 'lightweight-mobile-ocr' : 'florence2+ocr',
      summary: body.summary.trim() || 'Gameplay screen analyzed',
      timelineEvents: Array.isArray(body.timelineEvents) ? body.timelineEvents : [],
      detectedObjects: Array.isArray(body.detectedObjects) ? body.detectedObjects : [],
      extractedHudText: Array.isArray(body.extractedHudText) ? body.extractedHudText : [],
      capturedAt: typeof body.capturedAt === 'string' ? body.capturedAt : new Date().toISOString(),
    };

    res.json(resolveVisionScene(payload));
  });

  /* ============================================================================
   * 2. LIVE VOICE HOLOGRAM CONFIG API (/api/config)
   * ========================================================================== */

  app.get('/api/config', (_req: Request, res: Response) => {
    const runtimeConfig = normalizeRuntimeConfig({
      glbUrl: process.env.HOLOGRAM_GLB_URL || null,
      backgroundUrl:
        process.env.HOLOGRAM_BG_URL || '/src/assets/images/cs2_world_backdrop_1795601005197.jpg',
      voice: {
        language: 'en',
        persianRegister: 'natural_spoken',
        gender: process.env.VOICE_GENDER || 'male',
        age: process.env.VOICE_AGE || 'middle_aged',
        tone: process.env.VOICE_TONE || 'tactical_serious',
        presetId: process.env.VOICE_PRESET || 'vanguard-ops',
        voiceName: process.env.VOICE_GEMINI_NAME || 'Fenrir',
        pitch: 0.96,
        speed: 1.0,
        expressiveness: 0.62,
      },
    });
    res.json(runtimeConfig);
  });

  /* ============================================================================
   * 3. GAME-CHAT HYDRATION API (/api/me, /api/clubs, /api/peers, /api/stores, ...)
   * ========================================================================== */

  const sessionToken = crypto.randomBytes(24).toString('hex');

  app.get('/api/me', (_req: Request, res: Response) => {
    const db = loadDb();
    res.json({
      sessionToken,
      profile: db.profile,
      wallet: db.wallet,
      sponsorDeals: db.sponsorDeals,
    });
  });

  app.patch('/api/me', (req: Request, res: Response) => {
    const db = loadDb();
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (typeof body.activeRole === 'string') {
      db.profile.activeRole = body.activeRole as typeof db.profile.activeRole;
    }
    if (typeof body.handle === 'string' && body.handle.trim()) {
      db.profile.handle = body.handle.trim().slice(0, 32);
    }
    if (body.incrementReferral === true) {
      db.profile.referrals += 1;
    }
    saveDb(db);
    res.json({ profile: db.profile, wallet: db.wallet, notifications: db.notifications });
  });

  app.get('/api/clubs', (_req: Request, res: Response) => {
    const db = loadDb();
    res.json({ clubs: db.clubs, sponsorDeals: db.sponsorDeals });
  });

  app.get('/api/peers', (_req: Request, res: Response) => {
    const db = loadDb();
    res.json({
      peers: db.registeredPeers,
      groups: db.groups,
      voiceParticipants: [],
    });
  });

  app.post('/api/groups', (req: Request, res: Response) => {
    const db = loadDb();
    const body = (req.body ?? {}) as Record<string, unknown>;
    const group = {
      id: `grp-${Date.now()}`,
      kind: (typeof body.kind === 'string' &&
      ['direct', 'squad-lobby', 'club-supergroup', 'escrow-deal'].includes(body.kind)
        ? body.kind
        : 'squad-lobby') as 'direct' | 'squad-lobby' | 'club-supergroup' | 'escrow-deal',
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Squad Channel',
      subtitle: 'E2EE P2P Channel',
      gameTitle: typeof body.gameTitle === 'string' ? body.gameTitle : 'Aigameria',
      accentKey: (typeof body.accentKey === 'string' ? body.accentKey : 'cyan') as 'magenta' | 'cyan' | 'gold' | 'emerald' | 'violet',
      pinned: false,
      memberIds: Array.isArray(body.memberIds) ? body.memberIds.map(String) : ['me'],
      peerWalletAddress: typeof body.peerWalletAddress === 'string' ? body.peerWalletAddress : undefined,
      createdAt: new Date().toISOString(),
    };
    db.groups = [group, ...db.groups];
    saveDb(db);
    res.status(201).json({ group });
  });

  app.get('/api/stores', (_req: Request, res: Response) => {
    const db = loadDb();
    res.json({
      listings: db.marketListings,
      storefrontItems: db.storefrontItems,
      escrows: db.escrows,
    });
  });

  app.get('/api/predictions', (_req: Request, res: Response) => {
    const db = loadDb();
    res.json({ predictions: db.predictions });
  });

  app.get('/api/notifications', (_req: Request, res: Response) => {
    const db = loadDb();
    res.json({ notifications: db.notifications });
  });

  app.post('/api/notifications/read', (_req: Request, res: Response) => {
    const db = loadDb();
    db.notifications = db.notifications.map((n) => ({ ...n, read: true }));
    saveDb(db);
    res.json({ notifications: db.notifications });
  });

  /* ============================================================================
   * 4. STATIC ASSETS, LOCAL ORT WASM & VITE DEV MIDDLEWARE
   * ========================================================================== */

  const ortDistDir = path.resolve(__dirname, 'node_modules/onnxruntime-web/dist');
  if (fs.existsSync(ortDistDir)) {
    app.use('/assets/ort', express.static(ortDistDir));
  }

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  /* ============================================================================
   * 5. HTTP SERVER + WEBSOCKET ENDPOINTS (/api/v1/ws & /api/signaling)
   * ========================================================================== */

  const server = http.createServer(app);
  const stageWss = new WebSocketServer({ noServer: true });
  const signalingWss = new WebSocketServer({ noServer: true });

  stageWss.on('connection', (ws: WebSocket) => {
    ws.send(
      JSON.stringify({
        type: 'stage_ping',
        payload: { connected: true },
        timestampIso: new Date().toISOString(),
      }),
    );
  });

  signalingWss.on('connection', (ws: WebSocket) => {
    const db = loadDb();
    ws.send(
      JSON.stringify({
        type: 'peers:update',
        peers: db.registeredPeers,
      }),
    );
    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as { type?: string };
        if (msg.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong' }));
        }
      } catch {
        // Ignore malformed non-JSON frames
      }
    });
  });

  server.on('upgrade', (request, socket, head) => {
    const urlPath = (request.url || '').split('?')[0];
    if (urlPath === '/api/v1/ws') {
      stageWss.handleUpgrade(request, socket, head, (ws) => {
        stageWss.emit('connection', ws, request);
      });
    } else if (urlPath === '/api/signaling') {
      signalingWss.handleUpgrade(request, socket, head, (ws) => {
        signalingWss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Aigameria server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((error) => {
  console.error('Failed to start Aigameria server:', error);
  process.exit(1);
});
