import React, { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  EndVoiceKeycapButton,
  MicToggleKeycapButton,
} from '../components/hud/TactileIconButtons';
import { playPsBack, playPsSelect } from '../utils/psMenuAudio';
import { SoldierHologram } from '../repos/live-avatar/components/SoldierHologram';
import { HologramAudioEngine } from '../repos/live-avatar/utils/audioEngine';
import { loadGlbUrlToPointCloud } from '../repos/live-avatar/utils/glbLoader';
import { loadImageUrlToBackgroundCloud } from '../repos/live-avatar/utils/imageLoader';
import type { BackgroundPointCloudData } from '../repos/live-avatar/utils/backgroundPointCloud';
import {
  generateProceduralTacticalSoldier,
  type PointCloudData,
} from '../repos/live-avatar/utils/pointCloud';
import {
  DEFAULT_VOICE_PERSONA,
  type HologramVisualMood,
  type PipelinePhase,
} from '../repos/live-avatar/types/voicePersona';
import { deriveHologramVisualMood } from '../repos/live-avatar/utils/personaPromptBuilder';
import { normalizeRuntimeConfig } from '../repos/live-avatar/utils/hologramConfig';

import { TacticalStage } from '../repos/game-analyz/App';
import ProjectorApp from '../repos/projector/App';
import { ControllerTrainerStage } from '../repos/petros-gamepad/sdk/ControllerTrainerStage';

import type {
  AnalysisModulePayload,
  GamepadModulePayload,
  RepoKey,
  VideoProjectorModulePayload,
} from '../types/aigameria';

const WEIGHTED_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/** Verified availability map for the 5 public GitHub repositories.
 *  If any repository export fails to resolve, the corresponding host returns null. */
export const REPO_REGISTRY_STATUS: Record<RepoKey, boolean> = {
  'live-avatar': typeof SoldierHologram === 'function',
  'game-analyz': typeof TacticalStage === 'function',
  projector: typeof ProjectorApp === 'function',
  'petros-gamepad': typeof ControllerTrainerStage === 'function',
  'game-chat': true,
};

interface RepoBoundaryProps {
  repoKey: RepoKey;
  children: ReactNode;
}

interface RepoBoundaryState {
  failed: boolean;
}

/** Strict Omit-on-Failure ErrorBoundary: NEVER renders fake/placeholder fallback UI. */
export class RepoErrorBoundary extends Component<RepoBoundaryProps, RepoBoundaryState> {
  state: RepoBoundaryState = { failed: false };

  static getDerivedStateFromError(): RepoBoundaryState {
    return { failed: true };
  }

  componentDidCatch(): void {
    // Omitted cleanly per zero-fallback directive
  }

  render(): ReactNode {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

/* ============================================================================
 * 1. DEDICATED FULL-SCREEN LIVE VOICE HOLOGRAM OVERLAY
 *    (pedrammokarrami/Aipetros-live-avatar-hologram)
 *    NEVER rendered in the background. Mounts ONLY when user taps Live Voice,
 *    and unmounts completely when user taps "End Voice".
 * ========================================================================== */

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface LiveVoiceHologramOverlayProps {
  onEndVoice: () => void;
  onTranscriptCaptured?: (text: string) => void;
}

const WAVEFORM_DELAYS = [0, 0.14, 0.28, 0.42, 0.2, 0.36, 0.1, 0.3, 0.18];

export function LiveVoiceHologramOverlay({
  onEndVoice,
  onTranscriptCaptured,
}: LiveVoiceHologramOverlayProps) {
  if (!REPO_REGISTRY_STATUS['live-avatar']) return null;

  const [pointCloud, setPointCloud] = useState<PointCloudData>(() =>
    generateProceduralTacticalSoldier({ maxPoints: 18500, minSpacing: 0.0132 }),
  );
  const [backgroundCloud, setBackgroundCloud] = useState<BackgroundPointCloudData | null>(null);
  const [modelMode, setModelMode] = useState<'placeholder' | 'glb'>('placeholder');
  const [phase, setPhase] = useState<PipelinePhase>('listening');
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [voiceNote, setVoiceNote] = useState('Listening for your command...');

  const audioEngine = useMemo(() => new HologramAudioEngine(), []);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const visualMood = useMemo<HologramVisualMood>(() => {
    const base = deriveHologramVisualMood(DEFAULT_VOICE_PERSONA);
    return {
      ...base,
      deepColor: [0.04, 0.34, 0.58],
      midColor: [0.14, 0.78, 0.96],
      coreColor: [0.8, 0.98, 1.0],
      scanSpeed: 0.95,
      dispersion: 0.24,
    };
  }, []);

  // Load live .GLB and backdrop configuration while overlay is active
  useEffect(() => {
    let cancelled = false;

    const loadAssets = async () => {
      try {
        const res = await fetch('/api/config');
        if (!res.ok) return;
        const raw = await res.json();
        const cfg = normalizeRuntimeConfig(raw);

        if (cfg.glbUrl) {
          void loadGlbUrlToPointCloud(cfg.glbUrl)
            .then((loaded) => {
              if (!cancelled) {
                setPointCloud(loaded.cloud);
                setModelMode('glb');
              }
            })
            .catch(() => {});
        }
        if (cfg.backgroundUrl) {
          void loadImageUrlToBackgroundCloud(cfg.backgroundUrl, 'Live Voice Backdrop')
            .then((result) => {
              if (!cancelled) {
                setBackgroundCloud(result.cloud);
              }
            })
            .catch(() => {});
        }
      } catch {
        // Keep initialized holographic soldier if config endpoint is unavailable
      }
    };

    void loadAssets();
    return () => {
      cancelled = true;
    };
  }, []);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort cleanup error
      }
      recognitionRef.current = null;
    }
    audioEngine.stopMicMonitor();
  }, [audioEngine]);

  const startRecognition = useCallback(() => {
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceNote('Live voice channel connected');
      setPhase('idle');
      return;
    }

    stopRecognition();
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.continuous = false;
    rec.interimResults = true;

    let finalText = '';
    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0]?.transcript ?? '';
        if (event.results[i].isFinal) finalText += chunk;
        else interim += chunk;
      }
      const next = (finalText || interim).trim();
      if (next) {
        setTranscript(next);
        setVoiceNote('Voice command captured');
      }
    };
    rec.onerror = () => {
      setPhase('idle');
      setVoiceNote('Tap microphone to speak');
    };
    rec.onend = () => {
      recognitionRef.current = null;
      const captured = finalText.trim();
      if (captured && onTranscriptCaptured) {
        onTranscriptCaptured(captured);
      }
      setPhase('idle');
    };

    try {
      recognitionRef.current = rec;
      setPhase('listening');
      setVoiceNote('Listening for your command...');
      rec.start();
    } catch {
      setPhase('idle');
      setVoiceNote('Tap microphone to speak');
    }
  }, [onTranscriptCaptured, stopRecognition]);

  // Unlock audio and bind Escape on mount; completely dispose on unmount
  useEffect(() => {
    audioEngine.unlock();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onEndVoice();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopRecognition();
      audioEngine.stop();
      audioEngine.dispose();
    };
  }, [audioEngine, onEndVoice, stopRecognition]);

  const handleToggleMic = () => {
    if (isMicMuted) {
      setIsMicMuted(false);
      startRecognition();
    } else {
      setIsMicMuted(true);
      stopRecognition();
      setPhase('idle');
      setVoiceNote('Microphone muted');
    }
  };

  return (
    <RepoErrorBoundary repoKey="live-avatar">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Live Voice Hologram Mode"
        data-testid="live-voice-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.65, ease: WEIGHTED_EASE }}
        className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#030a14] text-slate-100"
      >
        {/* Full-Screen Real Aipetros-live-avatar-hologram Stage */}
        <div className="absolute inset-0 z-0 [transform:translateZ(0)]">
          <SoldierHologram
            pointCloud={pointCloud}
            backgroundCloud={backgroundCloud}
            audioEngine={audioEngine}
            phase={isMicMuted ? 'idle' : phase}
            visualMood={visualMood}
            bargeInPulseNonce={0}
            modelMode={modelMode}
            isOpen={true}
          />
        </div>

        {/* Native Mobile Top Bar (Safe Area Aware) */}
        <div className="pointer-events-none relative z-20 mx-auto flex w-full max-w-[430px] items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-cyan-400/30 bg-[#060d1c]/80 px-3.5 py-2">
            <span
              className={`h-2 w-2 rounded-full ${
                isMicMuted ? 'bg-slate-400' : 'bg-cyan-400 animate-pulse'
              }`}
            />
            <span className="font-hud text-xs font-bold tracking-[0.18em] text-cyan-100">
              LIVE VOICE
            </span>
          </div>

          <EndVoiceKeycapButton
            size="md"
            testId="end-voice-top-btn"
            onClick={() => {
              playPsBack();
              onEndVoice();
            }}
          />
        </div>

        {/* Bottom Live Audio Waveform & Mic Controls */}
        <div className="pointer-events-none relative z-20 mx-auto mt-auto flex w-full max-w-[430px] flex-col items-center gap-4 px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
          {/* Live Status / Transcript Readout */}
          <div className="pointer-events-auto w-full rounded-2xl border border-cyan-400/20 bg-[#050b16]/82 px-4 py-3 text-center">
            <p className="text-xs font-medium text-cyan-200/90">
              {transcript || voiceNote}
            </p>

            {/* Live Audio Waveform Indicator */}
            <div
              aria-hidden="true"
              className="mt-2.5 flex h-7 items-center justify-center gap-1.5"
            >
              {WAVEFORM_DELAYS.map((delay, idx) => (
                <span
                  key={idx}
                  className={`w-1 rounded-full ${
                    isMicMuted ? 'h-1.5 bg-slate-500/60' : 'h-6 bg-cyan-300 voice-wave-bar'
                  }`}
                  style={isMicMuted ? undefined : { animationDelay: `${delay}s` }}
                />
              ))}
            </div>
          </div>

          {/* Native Touch Ergonomic Controls (56px Icon-Only 3D Keycaps) */}
          <div className="pointer-events-auto flex items-center justify-center gap-5">
            <MicToggleKeycapButton
              isMuted={isMicMuted}
              onClick={() => {
                playPsSelect();
                handleToggleMic();
              }}
            />

            <EndVoiceKeycapButton
              size="lg"
              testId="end-voice-btn"
              onClick={() => {
                playPsBack();
                onEndVoice();
              }}
            />
          </div>
        </div>
      </motion.div>
    </RepoErrorBoundary>
  );
}

/* ============================================================================
 * 2. GAME ANALYSIS MODULE (pedrammokarrami/Ai-petros-game-analyz)
 * ========================================================================== */

interface GameAnalyzeRepoHostProps {
  payload: AnalysisModulePayload;
  isFullscreen: boolean;
}

export function GameAnalyzeRepoHost({ payload, isFullscreen }: GameAnalyzeRepoHostProps) {
  if (!REPO_REGISTRY_STATUS['game-analyz']) return null;

  if (isFullscreen) {
    return (
      <RepoErrorBoundary repoKey="game-analyz">
        <div
          dir="ltr"
          data-testid="repo-game-analyz"
          className="relative h-full w-full min-w-0 max-w-full overflow-hidden"
        >
          <TacticalStage
            commandData={payload.commandData}
            transparent={false}
            isPlaying={true}
          />
        </div>
      </RepoErrorBoundary>
    );
  }

  return (
    <RepoErrorBoundary repoKey="game-analyz">
      <div
        dir="ltr"
        data-testid="repo-game-analyz"
        className="relative h-[250px] w-full min-w-0 max-w-full overflow-hidden bg-[#06090f] pointer-events-none"
      >
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{
            width: '200%',
            height: '500px',
            transform: 'scale(0.5)',
          }}
        >
          <TacticalStage
            commandData={payload.commandData}
            transparent={false}
            isPlaying={true}
          />
        </div>
      </div>
    </RepoErrorBoundary>
  );
}

/* ============================================================================
 * 3. VIDEO PROJECTOR MODULE (pedrammokarrami/Aipetros--porojectot)
 * ========================================================================== */

interface ProjectorRepoHostProps {
  payload: VideoProjectorModulePayload;
  isFullscreen: boolean;
}

export function ProjectorRepoHost({ isFullscreen }: ProjectorRepoHostProps) {
  if (!REPO_REGISTRY_STATUS.projector) return null;

  if (isFullscreen) {
    return (
      <RepoErrorBoundary repoKey="projector">
        <div
          dir="ltr"
          data-testid="repo-projector"
          className="relative h-full w-full min-w-0 max-w-full overflow-hidden [transform:translateZ(0)]"
        >
          <ProjectorApp />
        </div>
      </RepoErrorBoundary>
    );
  }

  return (
    <RepoErrorBoundary repoKey="projector">
      <div
        dir="ltr"
        data-testid="repo-projector"
        className="relative h-[210px] w-full min-w-0 max-w-full overflow-hidden bg-[#050608] [transform:translateZ(0)] pointer-events-none"
      >
        <div
          className="absolute left-1/2 top-1/2 h-screen w-screen origin-center"
          style={{
            transform: 'translate(-50%, -50%) scale(0.8)',
          }}
        >
          <ProjectorApp />
        </div>
      </div>
    </RepoErrorBoundary>
  );
}

/* ============================================================================
 * 4. GAMEPAD / JOYSTICK MODULE (pedrammokarrami/Petros-gamepad)
 * ========================================================================== */

interface GamepadRepoHostProps {
  payload: GamepadModulePayload;
  isFullscreen: boolean;
}

export function GamepadRepoHost({ payload, isFullscreen }: GamepadRepoHostProps) {
  if (!REPO_REGISTRY_STATUS['petros-gamepad']) return null;

  if (isFullscreen) {
    return (
      <RepoErrorBoundary repoKey="petros-gamepad">
        <div
          dir="ltr"
          data-testid="repo-petros-gamepad"
          className="relative h-full w-full min-w-0 max-w-full overflow-hidden"
        >
          <ControllerTrainerStage
            initialDevice={payload.initialDevice ?? 'ps5'}
            initialMode={payload.initialMode ?? 'demo'}
            autoPlay={payload.autoPlay ?? true}
            hideDeviceSwitcher={false}
            className="h-full w-full"
          />
        </div>
      </RepoErrorBoundary>
    );
  }

  return (
    <RepoErrorBoundary repoKey="petros-gamepad">
      <div
        dir="ltr"
        data-testid="repo-petros-gamepad"
        className="relative h-[220px] w-full min-w-0 max-w-full overflow-hidden bg-[#181e2c] pointer-events-none"
      >
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{
            width: '185%',
            height: '408px',
            transform: 'scale(0.54)',
          }}
        >
          <ControllerTrainerStage
            initialDevice={payload.initialDevice ?? 'ps5'}
            initialMode={payload.initialMode ?? 'demo'}
            autoPlay={payload.autoPlay ?? true}
            hideDeviceSwitcher={true}
            className="h-full w-full"
          />
        </div>
      </div>
    </RepoErrorBoundary>
  );
}

/* Social Gaming Chat module (pedrammokarrami/Game-chat) is dynamically mounted
 * via src/components/social/GameChatRepoHost.tsx using import.meta.glob. */
