import { motion } from 'framer-motion';
import type { ModuleType } from '../../types/aigameria';

interface ConceptSkeletonProps {
  moduleTypes: ModuleType[];
}

const WEIGHTED_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const LOADING_LABEL_BY_MODULE: Record<ModuleType, string> = {
  ANALYSIS: 'Loading tactical analysis stage...',
  VIDEO_PROJECTOR: 'Calibrating 16:9 cinema projector...',
  GAMEPAD: 'Initializing 3D controller trainer...',
};

export function ConceptSkeleton({ moduleTypes }: ConceptSkeletonProps) {
  const list: ModuleType[] = moduleTypes.length > 0 ? moduleTypes : ['ANALYSIS'];

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col gap-3">
      {list.map((moduleType, idx) => (
        <motion.section
          key={`${moduleType}-${idx}`}
          data-testid="module-skeleton"
          data-module-type={moduleType}
          initial={{ opacity: 0, y: 16, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.96 }}
          transition={{ duration: 0.85, delay: idx * 0.16, ease: WEIGHTED_EASE }}
          className="hud-glass hud-chamfer w-full min-w-0 max-w-full p-3.5"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="hud-skeleton-shimmer h-3.5 w-36 rounded" />
            <span className="font-hud text-[10px] font-bold tracking-[0.18em] text-cyan-300/80">
              {moduleType}
            </span>
          </div>

          {moduleType === 'VIDEO_PROJECTOR' && (
            <div className="hud-skeleton-shimmer aspect-video w-full rounded-lg border border-sky-400/15" />
          )}

          {moduleType === 'GAMEPAD' && (
            <div className="flex items-center justify-around py-4">
              <div className="hud-skeleton-shimmer h-14 w-14 rounded-full border border-emerald-400/20" />
              <div className="hud-skeleton-shimmer h-10 w-24 rounded-lg" />
              <div className="hud-skeleton-shimmer h-14 w-14 rounded-full border border-emerald-400/20" />
            </div>
          )}

          {moduleType === 'ANALYSIS' && (
            <div className="grid grid-cols-5 gap-2.5">
              <div className="hud-skeleton-shimmer col-span-3 h-36 rounded-lg border border-cyan-400/15" />
              <div className="col-span-2 flex flex-col justify-between gap-2">
                <div className="hud-skeleton-shimmer h-10 w-full rounded" />
                <div className="hud-skeleton-shimmer h-10 w-full rounded" />
                <div className="hud-skeleton-shimmer h-10 w-full rounded" />
              </div>
            </div>
          )}

          <p className="mt-3 truncate text-xs text-slate-400">
            {LOADING_LABEL_BY_MODULE[moduleType]}
          </p>
        </motion.section>
      ))}
    </div>
  );
}
