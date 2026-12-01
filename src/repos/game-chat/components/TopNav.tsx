import {
  ArrowLeft,
  Bell,
  Compass,
  Flame,
  MessageSquare,
  Shield,
  ShoppingBag,
} from 'lucide-react';
import { ASSETS } from '../data/worldData';
import type { HubTab } from '../types/hub';
import { Photo3DButton, type Photo3DTone } from './Photo3DButton';

interface TopNavProps {
  activeTab: HubTab;
  onSelectTab: (tab: HubTab) => void;
  onReturnToHost: () => void;
  availableRep: number;
  unreadChatCount: number;
  unreadNotifCount: number;
  onOpenNotifications: () => void;
}

const NAV_ITEMS: Array<{
  id: HubTab;
  label: string;
  icon: typeof Compass;
  photoSrc: string;
  tone: Photo3DTone;
  iconColor: string;
}> = [
  {
    id: 'clubs',
    label: 'Clubs',
    icon: Compass,
    photoSrc: ASSETS.strikerPitch,
    tone: 'magenta',
    iconColor: 'text-fuchsia-300',
  },
  {
    id: 'comms',
    label: 'Comms',
    icon: MessageSquare,
    photoSrc: ASSETS.tacticalBunker,
    tone: 'cyan',
    iconColor: 'text-cyan-300',
  },
  {
    id: 'stores',
    label: 'Stores',
    icon: ShoppingBag,
    photoSrc: ASSETS.nightGarage,
    tone: 'gold',
    iconColor: 'text-amber-300',
  },
  {
    id: 'vault',
    label: 'Vault',
    icon: Shield,
    photoSrc: ASSETS.warRoomCitadel,
    tone: 'emerald',
    iconColor: 'text-emerald-300',
  },
];

export function TopNav({
  activeTab,
  onSelectTab,
  onReturnToHost,
  availableRep,
  unreadChatCount,
  unreadNotifCount,
  onOpenNotifications,
}: TopNavProps) {
  return (
    <>
      {/* 100% Photo/GIF-Backed 3D Tactile Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050811]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[56px] max-w-7xl items-center justify-between gap-2.5 px-3 sm:h-[64px] sm:gap-6 sm:px-6">
          {/* Zone 1: Photo-Backed 3D AIGameria Portal Button */}
          <Photo3DButton
            photoSrc={ASSETS.neonSyndicate}
            tone="magenta"
            scrim="medium"
            onClick={onReturnToHost}
            aria-label="Return to AIGameria Home"
            className="min-h-[42px] rounded-2xl px-3 text-white whitespace-nowrap shrink-0"
          >
            <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl shrink-0">
              <ArrowLeft className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" />
            </span>
            <span className="font-display text-sm font-bold tracking-tight sm:text-base">
              AIGameria
            </span>
          </Photo3DButton>

          {/* Zone 2: 4 Photo/GIF-Backed 3D Spatial Nav Tiles (Desktop lg+) */}
          <nav
            aria-label="Primary Social OS Navigation"
            className="hidden lg:flex items-center gap-2.5"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const badgeCount = item.id === 'comms' ? unreadChatCount : 0;
              return (
                <Photo3DButton
                  key={item.id}
                  photoSrc={item.photoSrc}
                  tone={item.tone}
                  active={isActive}
                  scrim="light"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className="min-h-[44px] rounded-2xl px-3.5 text-white whitespace-nowrap shrink-0"
                >
                  <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl shrink-0">
                    <Icon className={`h-3.5 w-3.5 ${item.iconColor}`} aria-hidden="true" />
                  </span>
                  <span className="font-display text-xs font-bold tracking-tight">
                    {item.label}
                  </span>
                  {badgeCount > 0 && (
                    <span className="font-mono text-[11px] font-extrabold text-fuchsia-300 tabular-nums">
                      {badgeCount}
                    </span>
                  )}
                </Photo3DButton>
              );
            })}
          </nav>

          {/* Zone 3: Photo-Backed 3D REP & Alerts Orb Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <Photo3DButton
              photoSrc={ASSETS.warRoomCitadel}
              tone="gold"
              active={activeTab === 'vault'}
              scrim="medium"
              onClick={() => onSelectTab('vault')}
              aria-label={`View Vault and ${availableRep} REP balance`}
              className="min-h-[42px] rounded-2xl px-2.5 text-amber-200 whitespace-nowrap shrink-0"
            >
              <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl shrink-0">
                <Flame className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              </span>
              <span className="font-mono text-xs font-extrabold tabular-nums">
                {availableRep}
              </span>
            </Photo3DButton>

            <Photo3DButton
              photoSrc={ASSETS.veloxArena}
              tone="cyan"
              active={unreadNotifCount > 0}
              scrim="medium"
              onClick={onOpenNotifications}
              aria-label={
                unreadNotifCount > 0
                  ? `Open Alerts (${unreadNotifCount} unread)`
                  : 'Open Alerts'
              }
              className="min-h-[42px] rounded-2xl px-2.5 text-white whitespace-nowrap shrink-0"
            >
              <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl shrink-0">
                <Bell className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              </span>
              {unreadNotifCount > 0 && (
                <span className="font-mono text-xs font-extrabold text-fuchsia-300 tabular-nums">
                  {unreadNotifCount}
                </span>
              )}
            </Photo3DButton>
          </div>
        </div>
      </header>

      {/* 100% Photo/GIF-Backed 4-Tab 3D Bottom Dock (Mobile < lg, <=15% sticky cap) */}
      <nav
        aria-label="Mobile Social OS Dock"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/12 bg-[#050811]/95 px-2 py-1.5 backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid max-w-xl grid-cols-4 gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const showCount = item.id === 'comms' && unreadChatCount > 0;
            return (
              <Photo3DButton
                key={item.id}
                photoSrc={item.photoSrc}
                tone={item.tone}
                active={isActive}
                scrim="light"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className="min-h-[52px] rounded-2xl px-1.5 py-1 text-white"
              >
                <span className="flex flex-col items-center justify-center gap-0.5">
                  <span className="apple-3d-orb relative flex h-6 w-6 items-center justify-center rounded-lg">
                    <Icon className={`h-3.5 w-3.5 ${item.iconColor}`} aria-hidden="true" />
                    {showCount && (
                      <span className="absolute -right-2 -top-1.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-fuchsia-400 px-0.5 font-mono text-[9px] font-extrabold text-slate-950 tabular-nums">
                        {unreadChatCount}
                      </span>
                    )}
                  </span>
                  <span className="font-display text-[10px] font-bold leading-none whitespace-nowrap">
                    {item.label}
                  </span>
                </span>
              </Photo3DButton>
            );
          })}
        </div>
      </nav>
    </>
  );
}
