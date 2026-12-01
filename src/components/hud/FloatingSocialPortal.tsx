import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GameChatRepoHost } from '../social/GameChatRepoHost';
import { playPsBack, playPsPortalWhoosh } from '../../utils/psMenuAudio';

interface FloatingSocialPortalProps {
  isVisible: boolean;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}

const PORTAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function FloatingSocialPortal({
  isVisible,
  isOpen,
  onOpen,
  onClose,
}: FloatingSocialPortalProps) {
  const handleOpenPortal = () => {
    playPsPortalWhoosh();
    onOpen();
  };

  const handleClosePortal = () => {
    playPsBack();
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playPsBack();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Bespoke 3D Animated Social World Portal Orb (fixed bottom-6 left-5 z-40 w-16 h-16 rounded-full) */}
      {isVisible && !isOpen && (
        <motion.button
          type="button"
          data-testid="game-chat-fab"
          onClick={handleOpenPortal}
          aria-label="Open Social Gaming World"
          title="Social Gaming World"
          initial={{ scale: 0.78, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.92 }}
          transition={{ duration: 0.45, ease: PORTAL_EASE }}
          className="fixed bottom-[max(1.5rem,calc(1.25rem+env(safe-area-inset-bottom)))] left-5 z-40 flex h-16 w-16 cursor-pointer items-center justify-center rounded-full border border-cyan-300/50 bg-[#071022]/90 shadow-[0_12px_28px_rgba(0,0,0,0.8),0_0_28px_rgba(34,211,238,0.36),0_0_46px_rgba(139,92,246,0.28),inset_0_2px_4px_rgba(255,255,255,0.28)]"
        >
          {/* Multi-layered 3D glass sphere core */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-full bg-[radial-gradient(circle_at_30%_24%,rgba(186,230,253,0.45),rgba(34,211,238,0.18)_42%,rgba(88,28,135,0.42)_76%,rgba(3,7,18,0.95)_100%)]"
          />

          {/* Outer rotating neon orbital ring + satellite node 1 */}
          <svg
            viewBox="0 0 64 64"
            className="portal-orbital-spin pointer-events-none absolute inset-0 h-full w-full"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="portalRingGrad" x1="0" y1="0" x2="64" y2="64">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#a78bfa" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.15" />
              </linearGradient>
            </defs>
            <circle
              cx="32"
              cy="32"
              r="28"
              stroke="url(#portalRingGrad)"
              strokeWidth="1.6"
              strokeDasharray="24 10 12 8"
            />
            <circle cx="57" cy="24" r="3" fill="#67e8f9" />
            <circle cx="57" cy="24" r="5" fill="#22d3ee" fillOpacity="0.28" />
          </svg>

          {/* Counter-rotating inner orbital track + second glowing gamer-node satellite */}
          <svg
            viewBox="0 0 64 64"
            className="portal-orbital-spin-reverse pointer-events-none absolute inset-0 h-full w-full"
            fill="none"
            aria-hidden="true"
          >
            <ellipse
              cx="32"
              cy="32"
              rx="20"
              ry="13"
              transform="rotate(-24 32 32)"
              stroke="#a78bfa"
              strokeOpacity="0.6"
              strokeWidth="1.2"
              strokeDasharray="16 8"
            />
            <circle cx="15" cy="40" r="2.6" fill="#c4b5fd" />
            <circle cx="15" cy="40" r="4.8" fill="#8b5cf6" fillOpacity="0.32" />
          </svg>

          {/* Central multiplayer nexus core */}
          <svg
            viewBox="0 0 24 24"
            className="relative z-10 h-6 w-6 text-cyan-100 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3.2" fill="#e0f2fe" />
            <circle
              cx="12"
              cy="12"
              r="6.8"
              stroke="#67e8f9"
              strokeWidth="1.5"
              strokeOpacity="0.85"
            />
          </svg>
        </motion.button>
      )}

      {/* Portal Warp Expansion Transition (850ms, cubic-bezier(0.16, 1, 0.3, 1)) into GameChatRepoHost */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="game-chat-portal-backdrop"
            data-testid="game-chat-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.48, ease: PORTAL_EASE }}
            className="fixed inset-0 z-50 flex justify-center bg-[#03060f]/85 backdrop-blur-md"
          >
            {/* Luminous expanding energy shockwave emanating from bottom-left orb */}
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.15, opacity: 0.9 }}
              animate={{ scale: 18, opacity: 0 }}
              transition={{ duration: 0.85, ease: PORTAL_EASE }}
              className="pointer-events-none fixed bottom-10 left-9 h-12 w-12 rounded-full border-2 border-cyan-300/80 shadow-[0_0_40px_rgba(34,211,238,0.75),0_0_80px_rgba(139,92,246,0.55)]"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Game-chat Repository Portal"
              initial={{
                opacity: 0.25,
                scale: 0.12,
                borderRadius: '9999px',
              }}
              animate={{
                opacity: 1,
                scale: 1,
                borderRadius: '0px',
              }}
              exit={{
                opacity: 0,
                scale: 0.12,
                borderRadius: '9999px',
              }}
              transition={{ duration: 0.85, ease: PORTAL_EASE }}
              style={{ transformOrigin: '36px calc(100% - 48px)' }}
              className="flex h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden bg-[#06080F] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-[0_0_50px_rgba(34,211,238,0.18)]"
            >
              <GameChatRepoHost onExit={handleClosePortal} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
