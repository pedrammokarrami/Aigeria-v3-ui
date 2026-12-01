import { useEffect } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';

interface AmbientBackdropProps {
  backdropSrc: string;
  accentHex: string;
  sceneKey: string;
}

export function AmbientBackdrop({ backdropSrc, accentHex, sceneKey }: AmbientBackdropProps) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 45, damping: 20, mass: 0.9 });
  const smoothY = useSpring(rawY, { stiffness: 45, damping: 20, mass: 0.9 });

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * -14;
      const ny = (e.clientY / window.innerHeight - 0.5) * -10;
      rawX.set(nx);
      rawY.set(ny);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [rawX, rawY]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#06080E]"
    >
      <AnimatePresence mode="sync">
        <motion.div
          key={sceneKey}
          initial={{ opacity: 0, scale: 1.07 }}
          animate={{ opacity: 0.42, scale: 1.03 }}
          exit={{ opacity: 0, scale: 1.01 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          style={{ x: smoothX, y: smoothY }}
          className="absolute -inset-6 will-change-transform"
        >
          <img
            src={backdropSrc}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
        </motion.div>
      </AnimatePresence>

      {/* Atmospheric vignette & obsidian contrast scrim */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#06080E]/82 via-[#070A12]/74 to-[#06080E]" />
      <div
        className="absolute inset-0 opacity-22 transition-colors duration-500"
        style={{
          background: `radial-gradient(ellipse 68% 45% at 50% 0%, ${accentHex}50 0%, transparent 72%)`,
        }}
      />
    </div>
  );
}
