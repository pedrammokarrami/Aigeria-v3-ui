import { motion, AnimatePresence } from 'motion/react';

interface LoadingGateProps {
  visible: boolean;
  progress: number;
  stageLabel: string;
}

export function LoadingGate({ visible, progress, stageLabel }: LoadingGateProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="global-loading-gate"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          aria-live="polite"
          aria-label="Initializing AIGameria Social Hub"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090B10] px-6"
        >
          <div className="w-full max-w-sm space-y-6">
            <div className="space-y-1.5 text-center">
              <p className="text-xs font-medium tracking-widest text-cyan-400">AIGAMERIA</p>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
                Social &amp; Economy Hub
              </h1>
              <p className="text-sm text-slate-400">{stageLabel}</p>
            </div>

            <div className="space-y-2">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                <motion.div
                  className="h-full bg-gradient-to-r from-cyan-400 to-violet-400"
                  initial={{ width: '12%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                <span>Zero-storage metadata sync</span>
                <span>{progress}%</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
