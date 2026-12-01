import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MinimizeModuleKeycapButton } from './TactileIconButtons';
import { playPsBack } from '../../utils/psMenuAudio';
import {
  GameAnalyzeRepoHost,
  GamepadRepoHost,
  ProjectorRepoHost,
} from '../../modules/repoRegistry';
import type {
  AnalysisModulePayload,
  ExecutedModuleDescriptor,
  GamepadModulePayload,
  VideoProjectorModulePayload,
} from '../../types/aigameria';

interface FullScreenMorphShellProps {
  expandedModule: ExecutedModuleDescriptor | null;
  onMinimize: () => void;
}

const WEIGHTED_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function FullScreenMorphShell({
  expandedModule,
  onMinimize,
}: FullScreenMorphShellProps) {
  useEffect(() => {
    if (!expandedModule) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onMinimize();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedModule, onMinimize]);

  return (
    <AnimatePresence>
      {expandedModule && (
        <motion.div
          key={`fullscreen-${expandedModule.id}`}
          layoutId={`module-card-${expandedModule.id}`}
          data-testid="fullscreen-morph-shell"
          data-module-type={expandedModule.type}
          initial={{ opacity: 0.72 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.85, ease: WEIGHTED_EASE }}
          className="fixed inset-0 z-50 flex h-[100dvh] w-screen max-w-[100vw] flex-col overflow-hidden bg-[#06080F] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
        >
          {/* Native Mobile Full-Screen Header with Top-Left Minimize Button */}
          <div className="z-30 flex h-14 w-full shrink-0 items-center justify-between gap-3 border-b border-white/12 bg-[#06080F]/95 px-3.5">
            <MinimizeModuleKeycapButton
              testId="minimize-module-btn"
              onClick={() => {
                playPsBack();
                onMinimize();
              }}
            />

            <div className="min-w-0 text-right">
              <p
                className="font-hud truncate text-[10px] font-bold tracking-[0.18em]"
                style={{ color: expandedModule.accentColor }}
              >
                {expandedModule.kicker}
              </p>
              <h2 className="truncate text-xs font-semibold text-white">
                {expandedModule.title}
              </h2>
            </div>
          </div>

          {/* Full 100vw x Remaining 100dvh Real Repository Component */}
          <div className="relative min-h-0 w-full flex-1 overflow-hidden">
            {expandedModule.type === 'ANALYSIS' && (
              <GameAnalyzeRepoHost
                payload={expandedModule.payload as AnalysisModulePayload}
                isFullscreen={true}
              />
            )}
            {expandedModule.type === 'VIDEO_PROJECTOR' && (
              <ProjectorRepoHost
                payload={expandedModule.payload as VideoProjectorModulePayload}
                isFullscreen={true}
              />
            )}
            {expandedModule.type === 'GAMEPAD' && (
              <GamepadRepoHost
                payload={expandedModule.payload as GamepadModulePayload}
                isFullscreen={true}
              />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
