import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCheck,
  Compass,
  MessageSquare,
  Radio,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ASSETS } from '../data/worldData';
import type { AppNotification, NotificationCategory } from '../types/hub';
import { Photo3DButton, type Photo3DTone } from './Photo3DButton';

interface NotificationToastStackProps {
  toasts: AppNotification[];
  onDismiss: (id: string) => void;
  onActivate: (notif: AppNotification) => void;
}

function CategoryIcon({ category }: { category: NotificationCategory }) {
  switch (category) {
    case 'chat':
      return <MessageSquare className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />;
    case 'club':
      return <Compass className="h-4 w-4 text-amber-300" aria-hidden="true" />;
    case 'escrow':
      return <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />;
    case 'radar_rep':
      return <Radio className="h-4 w-4 text-cyan-300" aria-hidden="true" />;
  }
}

function categoryPhoto(category: NotificationCategory): string {
  switch (category) {
    case 'chat':
      return ASSETS.neonSyndicate;
    case 'club':
      return ASSETS.stadiumVip;
    case 'escrow':
      return ASSETS.plasmaCarbine;
    case 'radar_rep':
      return ASSETS.mobaArcane;
  }
}

export function NotificationToastStack({
  toasts,
  onDismiss,
  onActivate,
}: NotificationToastStackProps) {
  return (
    <div
      aria-live="polite"
      aria-label="Live Alerts"
      className="pointer-events-none fixed right-3 top-[68px] z-50 flex w-[calc(100vw-24px)] max-w-xs flex-col gap-2 sm:right-5 sm:top-[76px]"
    >
      <AnimatePresence initial={false}>
        {toasts.slice(0, 2).map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto relative flex items-start gap-2.5 overflow-hidden rounded-2xl border border-white/18 bg-[#0D1322]/96 p-3 shadow-2xl"
          >
            <span className="apple-3d-orb mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl">
              <CategoryIcon category={toast.category} />
            </span>
            <button
              type="button"
              onClick={() => onActivate(toast)}
              className="min-w-0 flex-1 text-left"
            >
              <p className="font-display text-xs font-bold text-white">{toast.title}</p>
              <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-300">{toast.body}</p>
            </button>
            <Photo3DButton
              photoSrc={ASSETS.tacticalBunker}
              tone="neutral"
              scrim="deep"
              onClick={() => onDismiss(toast.id)}
              aria-label={`Dismiss notification ${toast.title}`}
              className="h-7 w-7 shrink-0 rounded-lg text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Photo3DButton>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

interface NotificationCenterDrawerProps {
  open: boolean;
  notifications: AppNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onActivateNotification: (notif: AppNotification) => void;
}

const FILTER_TABS: Array<{
  id: 'all' | NotificationCategory;
  label: string;
  photo: string;
  tone: Photo3DTone;
}> = [
  { id: 'all', label: 'All', photo: ASSETS.vanguardBundle, tone: 'magenta' },
  { id: 'chat', label: 'Comms', photo: ASSETS.neonSyndicate, tone: 'cyan' },
  { id: 'club', label: 'Clubs', photo: ASSETS.stadiumVip, tone: 'gold' },
  { id: 'escrow', label: 'Escrow', photo: ASSETS.plasmaCarbine, tone: 'emerald' },
  { id: 'radar_rep', label: 'REP', photo: ASSETS.mobaArcane, tone: 'violet' },
];

export function NotificationCenterDrawer({
  open,
  notifications,
  onClose,
  onMarkAllRead,
  onActivateNotification,
}: NotificationCenterDrawerProps) {
  const [filter, setFilter] = useState<'all' | NotificationCategory>('all');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const visible = notifications.filter((n) => filter === 'all' || n.category === filter);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="notif-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="notif-center-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-white/12 bg-[#090D16] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 p-5">
              <div className="flex items-center gap-2.5">
                <span className="apple-3d-orb flex h-9 w-9 items-center justify-center rounded-xl">
                  <Bell className="h-4 w-4 text-amber-300" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="notif-center-title" className="font-display text-lg font-bold text-white">
                    Alerts
                  </h2>
                  <p className="font-mono text-xs text-slate-400 tabular-nums">
                    {unreadCount} unread · {notifications.length} total
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <Photo3DButton
                    photoSrc={ASSETS.tacticalBunker}
                    tone="cyan"
                    scrim="deep"
                    onClick={onMarkAllRead}
                    className="h-9 rounded-xl px-2.5 text-xs font-bold text-white whitespace-nowrap"
                  >
                    <CheckCheck className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                    <span>Read all</span>
                  </Photo3DButton>
                )}
                <Photo3DButton
                  photoSrc={ASSETS.fightingRing}
                  tone="neutral"
                  scrim="deep"
                  onClick={onClose}
                  aria-label="Close Notification Center"
                  className="h-9 w-9 rounded-xl text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Photo3DButton>
              </div>
            </div>

            {/* Photo-3D Category Filter Strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/8 px-4 py-3">
              {FILTER_TABS.map((tab) => (
                <Photo3DButton
                  key={tab.id}
                  photoSrc={tab.photo}
                  tone={tab.tone}
                  active={filter === tab.id}
                  scrim="deep"
                  onClick={() => setFilter(tab.id)}
                  className="h-9 shrink-0 rounded-xl px-3 text-xs font-bold text-white whitespace-nowrap"
                >
                  <span>{tab.label}</span>
                </Photo3DButton>
              ))}
            </div>

            {/* Photo-3D Alert List */}
            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {visible.length === 0 ? (
                <div className="rounded-2xl border border-white/8 bg-[#0E1422] p-6 text-center">
                  <p className="text-sm font-medium text-slate-300">No alerts yet.</p>
                </div>
              ) : (
                visible.map((notif) => (
                  <Photo3DButton
                    key={notif.id}
                    photoSrc={categoryPhoto(notif.category)}
                    tone={notif.read ? 'neutral' : 'magenta'}
                    active={!notif.read}
                    scrim="deep"
                    onClick={() => onActivateNotification(notif)}
                    className="w-full rounded-2xl p-3.5 text-left text-white"
                  >
                    <div className="flex w-full items-start gap-3">
                      <span className="apple-3d-orb mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                        <CategoryIcon category={notif.category} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate font-display text-sm font-bold text-white">
                            {notif.title}
                          </p>
                          <span className="font-mono text-[10px] text-slate-300 shrink-0">
                            {notif.timestamp}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-200">{notif.body}</p>
                        <div className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] font-bold text-cyan-300">
                          <span>Open</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </div>
                      </div>
                    </div>
                  </Photo3DButton>
                ))
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
