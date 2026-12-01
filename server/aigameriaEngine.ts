import type {
  BackdropLayer,
  BackdropResolveResponse,
  ExecuteOptionRequest,
  ExecuteOptionResponse,
  ExecutedModuleDescriptor,
  LocalVisionPayload,
  SearchOptionCard,
  SearchOptionsResponse,
  VisionResolveSceneResponse,
} from '../src/types/aigameria';
import { getDefaultBackdropLayer } from '../src/utils/backdropProgression';
import type { StageCommand } from '../src/repos/game-analyz/engine/types';
import {
  inferAnalysisSubmode,
  inferPrimaryModuleHints,
} from '../src/utils/intentChoreography';

function buildTacticalStageCommand(query: string, forcedSubmode?: string): StageCommand {
  const submode = forcedSubmode || inferAnalysisSubmode(query);

  if (submode === 'basketball') {
    return {
      mode: 'basketball',
      title: 'Horns Pick & Roll Spacing',
      subtitle: query.trim() || 'Weak-side corner cut and high-post screen reads',
      payload: {
        playName: 'Horns Split Action',
        courtTheme: 'midnight',
        setType: 'Half-Court Set',
        players: [
          { id: 'b1', number: 1, position: 'PG', team: 'offense', x: 26, y: 50, targetX: 44, targetY: 36, hasBall: true },
          { id: 'b2', number: 12, position: 'PF', team: 'offense', x: 38, y: 34, targetX: 60, targetY: 46 },
          { id: 'b3', number: 30, position: 'SG', team: 'offense', x: 64, y: 16, targetX: 74, targetY: 22 },
          { id: 'b4', number: 7, position: 'SF', team: 'offense', x: 66, y: 84, targetX: 74, targetY: 78 },
          { id: 'b5', number: 21, position: 'C', team: 'offense', x: 46, y: 62, targetX: 54, targetY: 54 },
        ],
        actions: [
          { id: 'a1', type: 'screen', from: [38, 34], to: [32, 46], label: 'Ball Screen' },
          { id: 'a2', type: 'cut', from: [38, 34], to: [60, 46], label: 'Roll to Rim' },
          { id: 'a3', type: 'pass', from: [44, 36], to: [74, 22], curve: -8, label: 'Kick-out 3' },
        ],
      },
    };
  }

  if (submode === 'football') {
    return {
      mode: 'football',
      title: '4-3-3 High Press Counter',
      subtitle: query.trim() || 'Half-space overload and diagonal switch',
      payload: {
        formation: '4-3-3 Attack',
        tacticalStyle: 'Gegenpress',
        teamColor: '#22d3ee',
        awayColor: '#f43f5e',
        players: [
          { id: 'f1', number: 9, role: 'ST', displayName: 'Striker', team: 'home', x: 68, y: 50 },
          { id: 'f2', number: 7, role: 'RW', displayName: 'Winger R', team: 'home', x: 62, y: 78 },
          { id: 'f3', number: 11, role: 'LW', displayName: 'Winger L', team: 'home', x: 62, y: 22 },
          { id: 'f4', number: 8, role: 'CM', displayName: 'Playmaker', team: 'home', x: 48, y: 46, hasBall: true },
          { id: 'f5', number: 6, role: 'CDM', displayName: 'Pivot', team: 'home', x: 38, y: 52 },
        ],
        vectors: [
          { id: 'v1', type: 'pass', from: [48, 46], to: [66, 76], curve: 12, label: 'Diagonal Switch' },
          { id: 'v2', type: 'run', from: [68, 50], to: [82, 46], label: 'Near-Post Run' },
        ],
      },
    };
  }

  if (submode === 'strategy') {
    return {
      mode: 'strategy',
      title: 'MOBA Objective & Vision Control',
      subtitle: query.trim() || 'Smoke wrap timing and river ward coverage',
      payload: {
        game: 'dota2',
        gameLabel: 'MOBA Arena',
        mapTitle: 'River Objective Split',
        matchClock: '24:18',
        units: [
          {
            id: 'u1',
            name: 'Earthshaker',
            heroKey: 'earthshaker',
            role: 'Initiator',
            team: 'radiant',
            x: 34,
            y: 58,
            targetX: 48,
            targetY: 46,
            level: 16,
            ultimateReady: true,
          },
          {
            id: 'u2',
            name: 'Storm Spirit',
            heroKey: 'storm_spirit',
            role: 'Mid',
            team: 'radiant',
            x: 42,
            y: 48,
            targetX: 54,
            targetY: 40,
            level: 18,
            ultimateReady: true,
          },
          {
            id: 'u3',
            name: 'Invoker',
            heroKey: 'invoker',
            role: 'Carry',
            team: 'dire',
            x: 62,
            y: 38,
            level: 17,
          },
        ],
        objectives: [
          {
            id: 'obj-1',
            type: 'roshan',
            label: 'Objective Pit',
            timer: '01:12',
            x: 50,
            y: 44,
            team: 'neutral',
          },
        ],
        wards: [
          { id: 'w1', type: 'observer', x: 46, y: 50, radius: 14, team: 'radiant' },
        ],
        actions: [
          {
            id: 'act-1',
            type: 'gank',
            from: [34, 58],
            to: [54, 40],
            curve: -10,
            label: 'Smoke Wrap',
          },
        ],
      },
    };
  }

  if (submode === 'weapon') {
    return {
      mode: 'weapon',
      title: 'M4A1 Precision Recoil Blueprint',
      subtitle: query.trim() || 'Low-recoil mid-range attachment calibration',
      payload: {
        chassis: 'm4a1',
        weaponName: 'M4A1 Tactical Carbine',
        gameTitle: 'Competitive FPS',
        caliber: '5.56x45mm NATO',
        blueprintAccent: '#22d3ee',
        highlightedSlot: 'muzzle',
        attachments: {
          optic: {
            id: 'opt-holo',
            name: 'EOTech Reflex 1.5x',
            slot: 'optic',
            variant: 'Clear Sightline',
            statDelta: { accuracy: 8 },
            calloutNote: 'Crisp close-to-mid tracking',
          },
          muzzle: {
            id: 'muz-comp',
            name: 'Vanguard Compensator',
            slot: 'muzzle',
            variant: 'Vertical Control',
            statDelta: { control: 14 },
            calloutNote: 'Cuts vertical climb by 18%',
          },
          barrel: {
            id: 'bar-fluted',
            name: '14.5" Fluted Match',
            slot: 'barrel',
            variant: 'Velocity',
            statDelta: { damage: 6, accuracy: 6 },
            calloutNote: 'Maintains ADS speed',
          },
          underbarrel: {
            id: 'und-angled',
            name: 'Angled Foregrip',
            slot: 'underbarrel',
            variant: 'Stability',
            statDelta: { control: 7, mobility: 4 },
            calloutNote: 'Faster horizontal recovery',
          },
          magazine: {
            id: 'mag-ext',
            name: '45-Round Fast Mag',
            slot: 'magazine',
            variant: 'Sustained Fire',
            statDelta: { fireRate: 4 },
            calloutNote: 'Multi-target spray capacity',
          },
          stock: {
            id: 'stk-tac',
            name: 'Carbon CQB Stock',
            slot: 'stock',
            variant: 'Strafe Speed',
            statDelta: { mobility: 9 },
            calloutNote: 'Tighter corner peeking',
          },
        },
        stats: {
          damage: 78,
          accuracy: 86,
          fireRate: 82,
          mobility: 74,
          control: 89,
        },
      },
    };
  }

  return {
    mode: 'map',
    title: 'Tactical Sector Flank & Smoke Timing',
    subtitle: query.trim() || 'Rotational control & crossfire execute',
    payload: {
      mapId: 'mirage',
      gameTitle: 'Tactical Arena',
      sectorName: 'Mid-to-East Connector',
      operationPhase: 'Mid-Round Execute',
      pois: [
        { id: 'p1', name: 'North Corridor', x: 50, y: 22, grid: 'C2', tier: 'major' },
        { id: 'p2', name: 'Center Hub', x: 50, y: 52, grid: 'C4', tier: 'major' },
        { id: 'p3', name: 'East Flank', x: 78, y: 50, grid: 'E4', tier: 'minor' },
      ],
      zones: [
        { id: 'z1', type: 'smoke', x: 34, y: 48, radius: 11, label: 'West Sightline Cut' },
        { id: 'z2', type: 'danger', x: 52, y: 50, radius: 13, label: 'Crossfire Core' },
        { id: 'z3', type: 'safe', x: 78, y: 46, radius: 12, label: 'East Entry Window' },
      ],
      markers: [
        { id: 'm1', type: 'squad', label: 'Entry Duo', x: 68, y: 72, heading: 320, color: '#22d3ee' },
        { id: 'm2', type: 'objective', label: 'Target Site', x: 78, y: 34, color: '#34d399' },
        { id: 'm3', type: 'hostile', label: 'Anchor', x: 46, y: 40, color: '#f43f5e' },
      ],
      routes: [
        {
          id: 'r1',
          type: 'flank',
          points: [
            [68, 72],
            [78, 54],
            [78, 34],
          ],
          label: 'Delayed East Wrap',
        },
      ],
    },
  };
}

function createAnalysisModule(
  query: string,
  forcedSubmode?: string,
): ExecutedModuleDescriptor<'ANALYSIS'> {
  return {
    id: 'mod-analysis',
    type: 'ANALYSIS',
    kicker: 'AI-PETROS-GAME-ANALYZ',
    title: 'Tactical Analysis Stage',
    subtitle: 'Interactive map, weapon blueprint, and formation motion stage',
    accentColor: '#22D3EE',
    payload: {
      commandData: buildTacticalStageCommand(query, forcedSubmode),
      telemetryCode: 'ANL-STAGE',
    },
  };
}

function createProjectorModule(query: string): ExecutedModuleDescriptor<'VIDEO_PROJECTOR'> {
  return {
    id: 'mod-projector',
    type: 'VIDEO_PROJECTOR',
    kicker: 'AIPETROS-PROJECTOR',
    title: 'Cinema Video Projector',
    subtitle: '16:9 motorized projection screen with ambient lighting & URL loader',
    accentColor: '#38BDF8',
    payload: {
      title: query.trim() || 'Tactical Video Breakdown',
      demoId: 'wave-optics',
      videoUrl: null,
      telemetryCode: 'PRJ-16:9',
    },
  };
}

function createGamepadModule(query: string): ExecutedModuleDescriptor<'GAMEPAD'> {
  const device = /xbox/i.test(query)
    ? 'xbox'
    : /ipad|tablet/i.test(query)
      ? 'ipad'
      : /pc|keyboard|mouse/i.test(query)
        ? 'pc'
        : 'ps5';

  return {
    id: 'mod-gamepad',
    type: 'GAMEPAD',
    kicker: 'PETROS-GAMEPAD',
    title: '3D Controller Trainer',
    subtitle: 'Interactive DualSense / Xbox / PC / iPad input sequence lab',
    accentColor: '#34D399',
    payload: {
      initialDevice: device,
      initialMode: 'demo',
      autoPlay: true,
      telemetryCode: `PAD-${device.toUpperCase()}`,
    },
  };
}

function buildOptionCatalogForQuery(query: string): SearchOptionCard[] {
  const clean = query.trim();
  const submode = inferAnalysisSubmode(clean);
  const rankedHints = inferPrimaryModuleHints(clean);

  const analysisOption: SearchOptionCard = {
    id: `opt-analysis-${submode}`,
    title:
      submode === 'weapon'
        ? 'Weapon Loadout Lab'
        : submode === 'strategy'
          ? 'MOBA Strategy Map'
          : submode === 'football'
            ? 'Pitch Tactics Board'
            : submode === 'basketball'
              ? 'Court Playbook'
              : 'Tactical Map Breakdown',
    subtitle: `Live interactive breakdown for "${clean.slice(0, 26)}"`,
    gameBadge:
      submode === 'weapon'
        ? 'FPS LOADOUT'
        : submode === 'strategy'
          ? 'MOBA / RTS'
          : submode === 'football' || submode === 'basketball'
            ? 'SPORTS'
            : 'TACTICAL MAP',
    category: 'ANALYSIS',
    iconKey: submode === 'weapon' ? 'crosshair' : submode === 'strategy' ? 'swords' : 'map',
    accentColor: '#22D3EE',
    moduleTypes: ['ANALYSIS'],
  };

  const projectorOption: SearchOptionCard = {
    id: 'opt-video-projector',
    title: 'Video Walkthrough',
    subtitle: '16:9 cinema projector with playback & URL support',
    gameBadge: 'VIDEO 16:9',
    category: 'PROJECTOR',
    iconKey: 'video',
    accentColor: '#38BDF8',
    moduleTypes: ['VIDEO_PROJECTOR'],
  };

  const gamepadOption: SearchOptionCard = {
    id: 'opt-gamepad-trainer',
    title: '3D Controller Combos',
    subtitle: 'Interactive PS5, Xbox, PC & iPad button trainer',
    gameBadge: 'CONTROLLER',
    category: 'GAMEPAD',
    iconKey: 'gamepad',
    accentColor: '#34D399',
    moduleTypes: ['GAMEPAD'],
  };

  const fullSuiteOption: SearchOptionCard = {
    id: 'opt-full-tactical-suite',
    title: 'Complete Coaching Kit',
    subtitle: 'Open Tactical Analysis + Video Projector together',
    gameBadge: 'MULTI-MODULE',
    category: 'PRO KIT',
    iconKey: 'shield',
    accentColor: '#A78BFA',
    moduleTypes: ['ANALYSIS', 'VIDEO_PROJECTOR'],
  };

  const byPrimary: Record<string, SearchOptionCard> = {
    ANALYSIS: analysisOption,
    VIDEO_PROJECTOR: projectorOption,
    GAMEPAD: gamepadOption,
  };

  const ordered = rankedHints.map((hint) => byPrimary[hint]).filter(Boolean);
  return [...ordered, fullSuiteOption];
}

export function resolveSearchOptions(query: string): SearchOptionsResponse {
  const clean = query.trim();
  return {
    query: clean,
    options: clean ? buildOptionCatalogForQuery(clean) : [],
    timestampIso: new Date().toISOString(),
  };
}

export function resolveBackdropLayers(query: string): BackdropResolveResponse {
  const clean = query.trim();
  const q = clean.toLowerCase();
  const baseDefault = getDefaultBackdropLayer();

  if (!clean) {
    return {
      query: '',
      backdropLayers: [baseDefault],
      timestampIso: new Date().toISOString(),
    };
  }

  const layers: BackdropLayer[] = [baseDefault];

  // Progressive narrowing: Game -> Map/Arena -> Site/Tactic/Weapon
  if (/(valorant|cs2|csgo|counter|apex|warzone|cod|fps|shooter|ascent|mirage|bind|haven|split)/.test(q)) {
    layers.push({
      id: 'backdrop-fps-world',
      imageUrl: '/assets/backdrops/fps-tactical-world.jpg',
      accentHex: '#38BDF8',
      relevanceScore: 0.62,
      environmentTag: 'TACTICAL FPS',
    });

    if (/(ascent|mirage|bind|haven|split|dust|inferno|map|site|mid|flank|smoke|execute|lineup)/.test(q)) {
      layers.push({
        id: 'backdrop-fps-map-sector',
        imageUrl: '/assets/backdrops/fps-ascent-tactical.jpg',
        accentHex: '#22D3EE',
        relevanceScore: 0.81,
        environmentTag: 'MAP SECTOR',
      });
    }

    if (/(smoke|a site|b site|flash|molly|lineup|peek|execute|entry|post-plant)/.test(q)) {
      layers.push({
        id: 'backdrop-fps-site-smoke',
        imageUrl: '/assets/backdrops/fps-site-smoke.jpg',
        accentHex: '#06B6D4',
        relevanceScore: 0.95,
        environmentTag: 'SITE EXECUTE',
      });
    }
  }

  if (/(recoil|gun|weapon|loadout|rifle|m4|ak|vandal|phantom|sniper|awp|operator|attachment|aim)/.test(q)) {
    const isSniper = /(sniper|awp|operator|marshal|longshot)/.test(q);
    layers.push({
      id: isSniper ? 'backdrop-weapon-sniper' : 'backdrop-weapon-m4a1',
      imageUrl: isSniper
        ? '/assets/backdrops/weapon-studio-sniper.jpg'
        : '/assets/backdrops/weapon-studio-m4a1.jpg',
      accentHex: '#22D3EE',
      relevanceScore: /(m4|vandal|phantom|awp|operator|recoil|attachment|scope)/.test(q) ? 0.93 : 0.78,
      environmentTag: isSniper ? 'PRECISION OPTICS' : 'WEAPON LAB',
    });
  }

  if (/(dota|league|lol|moba|ward|roshan|baron|jungle|gank|draft|lane|mid)/.test(q)) {
    layers.push({
      id: 'backdrop-moba-arena',
      imageUrl: '/assets/backdrops/moba-arcane-arena.jpg',
      accentHex: '#818CF8',
      relevanceScore: 0.74,
      environmentTag: 'ARCANE ARENA',
    });
    if (/(roshan|baron|ward|smoke|gank|objective|dragon|rift)/.test(q)) {
      layers.push({
        id: 'backdrop-moba-pit',
        imageUrl: '/assets/backdrops/moba-objective-pit.jpg',
        accentHex: '#A78BFA',
        relevanceScore: 0.92,
        environmentTag: 'OBJECTIVE CONTROL',
      });
    }
  }

  if (/(fc|fifa|football|soccer|striker|4-3-3|press|formation|goal|pitch)/.test(q)) {
    layers.push({
      id: 'backdrop-stadium-vip',
      imageUrl: '/assets/backdrops/sports-stadium-vip.jpg',
      accentHex: '#34D399',
      relevanceScore: 0.72,
      environmentTag: 'STADIUM CLUB',
    });
    if (/(4-3-3|press|striker|attack|wing|pass|tactic|pitch|dribble)/.test(q)) {
      layers.push({
        id: 'backdrop-striker-pitch',
        imageUrl: '/assets/backdrops/sports-striker-pitch.jpg',
        accentHex: '#10B981',
        relevanceScore: 0.92,
        environmentTag: 'MATCH PITCH',
      });
    }
  }

  if (/(nba|2k|basketball|hoops|pick|roll|horns|dunk|court|three)/.test(q)) {
    layers.push({
      id: 'backdrop-hoops-arena',
      imageUrl: '/assets/backdrops/sports-hoops-arena.jpg',
      accentHex: '#F59E0B',
      relevanceScore: 0.9,
      environmentTag: 'HOOPS ARENA',
    });
  }

  if (/(tekken|street fighter|mk|mortal|combo|parry|fighter|frame|blocking|dualsense|xbox|controller|gamepad)/.test(q)) {
    layers.push({
      id: 'backdrop-fighting-ring',
      imageUrl: '/assets/backdrops/fighting-underground-ring.jpg',
      accentHex: '#34D399',
      relevanceScore: 0.88,
      environmentTag: 'COMBO STAGE',
    });
  }

  if (/(f1|forza|gran turismo|racing|drift|apex|lap|pit|setup|car)/.test(q)) {
    layers.push({
      id: 'backdrop-racing-paddock',
      imageUrl: '/assets/backdrops/racing-night-paddock.jpg',
      accentHex: '#38BDF8',
      relevanceScore: 0.9,
      environmentTag: 'NIGHT PADDOCK',
    });
  }

  if (/(elden|boss|rpg|raid|citadel|castle|build|dungeon|strategy|survival)/.test(q)) {
    layers.push({
      id: 'backdrop-war-citadel',
      imageUrl: '/assets/backdrops/war-room-citadel.jpg',
      accentHex: '#F59E0B',
      relevanceScore: 0.89,
      environmentTag: 'RAID CITADEL',
    });
  }

  // Fallback progressive tactical bunker backdrop for any other gaming query
  if (layers.length === 1) {
    const words = clean.split(/\s+/).filter(Boolean).length;
    layers.push({
      id: words >= 2 ? 'backdrop-tactical-bunker-deep' : 'backdrop-tactical-bunker',
      imageUrl:
        words >= 2
          ? '/assets/backdrops/fps-tactical-world.jpg'
          : '/assets/backdrops/tactical-bunker-ops.jpg',
      accentHex: words >= 2 ? '#38BDF8' : '#22D3EE',
      relevanceScore: words >= 2 ? 0.78 : 0.56,
      environmentTag: words >= 2 ? 'TACTICAL ARENA' : 'COMMAND NEXUS',
    });
  }

  return {
    query: clean,
    backdropLayers: layers.sort((a, b) => a.relevanceScore - b.relevanceScore),
    timestampIso: new Date().toISOString(),
  };
}

export function executeSelectedOption(request: ExecuteOptionRequest): ExecuteOptionResponse {
  const cleanQuery = request.query.trim();
  const catalog = buildOptionCatalogForQuery(cleanQuery || 'tactical analysis');
  const option =
    catalog.find((item) => item.id === request.optionId) ??
    catalog[0];

  const forcedSubmode = option.id.startsWith('opt-analysis-')
    ? option.id.replace('opt-analysis-', '')
    : undefined;

  const modules: ExecutedModuleDescriptor[] = option.moduleTypes.map((moduleType) => {
    if (moduleType === 'VIDEO_PROJECTOR') {
      return createProjectorModule(cleanQuery);
    }
    if (moduleType === 'GAMEPAD') {
      return createGamepadModule(cleanQuery);
    }
    return createAnalysisModule(cleanQuery, forcedSubmode);
  });

  return {
    requestId: `exec-${Date.now()}`,
    option,
    modules,
    timestampIso: new Date().toISOString(),
  };
}

export function resolveVisionScene(payload: LocalVisionPayload): VisionResolveSceneResponse {
  const hudTokens = (payload.extractedHudText ?? []).filter(Boolean).slice(0, 8);
  const objectLabels = (payload.detectedObjects ?? [])
    .map((o) => o.label)
    .filter(Boolean)
    .slice(0, 6);
  const timelineCaptions = (payload.timelineEvents ?? [])
    .map((e) => e.caption)
    .filter(Boolean)
    .slice(0, 3);

  const combinedText = [
    payload.summary,
    ...hudTokens,
    ...objectLabels,
    ...timelineCaptions,
  ]
    .join(' ')
    .trim();

  const inferredQuery =
    hudTokens.slice(0, 2).join(' ').trim() ||
    objectLabels.slice(0, 2).join(' ').trim() ||
    payload.summary.slice(0, 48).trim() ||
    'Tactical Screen Analysis';

  const backdrop = resolveBackdropLayers(combinedText || inferredQuery);
  const options = buildOptionCatalogForQuery(combinedText || inferredQuery);

  return {
    query: inferredQuery,
    summary: payload.summary,
    backdropLayers: backdrop.backdropLayers,
    options,
    timestampIso: new Date().toISOString(),
  };
}
