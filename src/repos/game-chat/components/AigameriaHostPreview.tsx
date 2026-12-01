import { ArrowRight, Compass, MessageSquare, Shield, ShoppingBag } from 'lucide-react';
import { motion } from 'motion/react';
import { ASSETS } from '../data/worldData';
import type { HubTab } from '../types/hub';
import { Photo3DButton, type Photo3DTone } from './Photo3DButton';

interface AigameriaHostPreviewProps {
  onEnterSocial: (initialTab?: HubTab) => void;
  totalClubs: number;
  unreadChats: number;
}

const PORTALS: Array<{
  tab: HubTab;
  title: string;
  subtitle: string;
  accent: string;
  tone: Photo3DTone;
  photoSrc: string;
  icon: typeof Compass;
}> = [
  {
    tab: 'clubs',
    title: 'Clubs',
    subtitle: '8 Bases · 3D Roles & Cups',
    accent: 'text-fuchsia-300',
    tone: 'magenta',
    photoSrc: ASSETS.strikerPitch,
    icon: Compass,
  },
  {
    tab: 'comms',
    title: 'Comms',
    subtitle: 'E2EE · P2P Direct',
    accent: 'text-cyan-300',
    tone: 'cyan',
    photoSrc: ASSETS.tacticalBunker,
    icon: MessageSquare,
  },
  {
    tab: 'stores',
    title: 'Stores',
    subtitle: 'Smart Escrow & Pro Gear',
    accent: 'text-amber-300',
    tone: 'gold',
    photoSrc: ASSETS.nightGarage,
    icon: ShoppingBag,
  },
  {
    tab: 'vault',
    title: 'Vault',
    subtitle: 'Multi-Wallet · USDC & REP',
    accent: 'text-emerald-300',
    tone: 'emerald',
    photoSrc: ASSETS.warRoomCitadel,
    icon: Shield,
  },
];

export function AigameriaHostPreview({
  onEnterSocial,
  totalClubs,
  unreadChats,
}: AigameriaHostPreviewProps) {
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#05070E] px-4 py-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={ASSETS.neonSyndicate}
          alt=""
          referrerPolicy="no-referrer"
          className="gif-motion-bg h-full w-full object-cover opacity-38"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05070E]/75 via-[#05070E]/82 to-[#05070E]" />
      </div>

      <motion.main
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-4xl space-y-8"
      >
        <div className="space-y-4 text-center">
          <p className="font-mono text-xs font-semibold text-fuchsia-300 tabular-nums">
            AIGameria Social · {totalClubs} Clubs · {unreadChats} P2P
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            AIGameria Social OS
          </h1>
          <div className="pt-1 flex justify-center">
            <Photo3DButton
              photoSrc={ASSETS.neonSyndicate}
              tone="magenta"
              active
              scrim="light"
              onClick={() => onEnterSocial('clubs')}
              className="min-h-[54px] rounded-2xl px-7 text-white"
            >
              <span className="apple-3d-orb flex h-8 w-8 items-center justify-center rounded-xl">
                <Compass className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
              </span>
              <span className="font-display text-base font-bold">Enter Social Hub</span>
              <ArrowRight className="h-4 w-4 text-fuchsia-200" aria-hidden="true" />
            </Photo3DButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PORTALS.map((p, idx) => {
            const Icon = p.icon;
            return (
              <Photo3DButton
                key={p.tab}
                photoSrc={p.photoSrc}
                tone={p.tone}
                scrim="light"
                motionSpeed="slow"
                style={{ animationDelay: `${idx * 55}ms` }}
                onClick={() => onEnterSocial(p.tab)}
                className="anim-left min-h-[112px] w-full rounded-3xl p-5 text-left"
              >
                <span className="flex w-full items-center gap-4">
                  <span className="apple-3d-orb flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl">
                    <Icon className={`h-6 w-6 ${p.accent}`} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block font-display text-lg font-bold text-white">
                      {p.title}
                    </span>
                    <span className="mt-0.5 block font-mono text-xs text-slate-200/90">
                      {p.subtitle}
                    </span>
                  </span>
                  <ArrowRight className="h-5 w-5 shrink-0 text-white/80" aria-hidden="true" />
                </span>
              </Photo3DButton>
            );
          })}
        </div>
      </motion.main>
    </div>
  );
}
