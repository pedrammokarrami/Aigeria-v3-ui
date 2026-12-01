import { motion } from 'framer-motion';
import { ExpandModuleKeycapButton } from './TactileIconButtons';
import { playPsSelect } from '../../utils/psMenuAudio';
import {
  GameAnalyzeRepoHost,
  GamepadRepoHost,
  ProjectorRepoHost,
  REPO_REGISTRY_STATUS,
} from '../../modules/repoRegistry';
import type {
  AnalysisModulePayload,
  ExecutedModuleDescriptor,
  GamepadModulePayload,
  VideoProjectorModulePayload,
} from '../../types/aigameria';

interface PolymorphicBentoArenaProps {
  modules: ExecutedModuleDescriptor[];
  expandedModuleId: string | null;
  onExpandModule: (moduleId: string) => void;
}

const WEIGHTED_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function isModuleRepoAvailable(mod: ExecutedModuleDescriptor): boolean {
  switch (mod.type) {
    case 'ANALYSIS':
      return REPO_REGISTRY_STATUS['game-analyz'];
    case 'VIDEO_PROJECTOR':
      return REPO_REGISTRY_STATUS.projector;
    case 'GAMEPAD':
      return REPO_REGISTRY_STATUS['petros-gamepad'];
  }
}

export function PolymorphicBentoArena({
  modules,
  expandedModuleId,
  onExpandModule,
}: PolymorphicBentoArenaProps) {
  // Strictly omit any module whose GitHub repository did not resolve (zero fake fallbacks)
  const resolvedModules = modules.filter(isModuleRepoAvailable);
  if (resolvedModules.length === 0) return null;

  return (
    <section
      data-testid="executed-modules-arena"
      aria-label="Active gaming modules"
      className="flex w-full min-w-0 max-w-full flex-col gap-3.5"
    >
      {resolvedModules.map((mod, index) => {
        if (expandedModuleId === mod.id) {
          return (
            <div
              key={mod.id}
              className="pointer-events-none h-[272px] w-full min-w-0 max-w-full opacity-0"
            />
          );
        }

        return (
          <motion.article
            key={mod.id}
            layoutId={`module-card-${mod.id}`}
            data-testid={`module-card-${mod.type}`}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{
              duration: 0.9,
              delay: index * 0.2,
              ease: WEIGHTED_EASE,
              layout: { duration: 0.85, ease: WEIGHTED_EASE },
            }}
            className="hud-glass hud-chamfer w-full min-w-0 max-w-full overflow-hidden"
            style={{
              borderColor: `${mod.accentColor}38`,
            }}
          >
            {/* Module Card Header */}
            <div className="flex w-full min-w-0 items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
              <div className="min-w-0">
                <p
                  className="font-hud truncate text-[10px] font-bold tracking-[0.18em]"
                  style={{ color: mod.accentColor }}
                >
                  {mod.kicker}
                </p>
                <h2 className="truncate text-sm font-semibold text-white">{mod.title}</h2>
              </div>

              <ExpandModuleKeycapButton
                testId={`expand-module-${mod.type}`}
                ariaLabel={`Expand ${mod.title} to full screen`}
                onClick={() => {
                  playPsSelect();
                  onExpandModule(mod.id);
                }}
              />
            </div>

            {/* Real Mounted GitHub Repository Component */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => onExpandModule(mod.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onExpandModule(mod.id);
                }
              }}
              aria-label={`Open ${mod.title} in full screen`}
              className="relative w-full min-w-0 max-w-full cursor-pointer overflow-hidden"
            >
              {mod.type === 'ANALYSIS' && (
                <GameAnalyzeRepoHost
                  payload={mod.payload as AnalysisModulePayload}
                  isFullscreen={false}
                />
              )}
              {mod.type === 'VIDEO_PROJECTOR' && (
                <ProjectorRepoHost
                  payload={mod.payload as VideoProjectorModulePayload}
                  isFullscreen={false}
                />
              )}
              {mod.type === 'GAMEPAD' && (
                <GamepadRepoHost
                  payload={mod.payload as GamepadModulePayload}
                  isFullscreen={false}
                />
              )}
            </div>
          </motion.article>
        );
      })}
    </section>
  );
}
