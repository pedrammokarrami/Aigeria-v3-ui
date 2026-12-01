import type { ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { ASSETS } from '../data/worldData';
import { Photo3DButton, type Photo3DTone } from './Photo3DButton';

export function SpatialLoadingSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading live data from API"
      className="space-y-5"
    >
      <div className="h-12 w-full animate-pulse rounded-2xl border border-white/10 bg-white/5" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, i) => (
          <div
            key={i}
            className="h-[220px] animate-pulse rounded-[26px] border border-white/10 bg-gradient-to-br from-white/8 via-white/4 to-transparent p-4"
          >
            <div className="flex items-center justify-between">
              <div className="h-10 w-10 rounded-xl bg-white/10" />
              <div className="h-6 w-16 rounded-lg bg-white/10" />
            </div>
            <div className="mt-24 space-y-2">
              <div className="h-5 w-2/3 rounded-lg bg-white/12" />
              <div className="h-3.5 w-1/2 rounded-lg bg-white/8" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ApiErrorBanner({
  message,
  onRetry,
  retrying = false,
}: {
  message: string;
  onRetry: () => void;
  retrying?: boolean;
}) {
  return (
    <div
      role="alert"
      className="anim-top flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-rose-400/40 bg-rose-500/12 px-4 py-3.5 shadow-xl"
    >
      <div className="flex items-center gap-3">
        <span className="apple-3d-orb flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
          <AlertTriangle className="h-4 w-4 text-rose-300" aria-hidden="true" />
        </span>
        <div>
          <p className="font-display text-sm font-bold text-white">API Sync Issue</p>
          <p className="text-xs text-rose-100/90">{message}</p>
        </div>
      </div>

      <Photo3DButton
        photoSrc={ASSETS.fightingRing}
        tone="magenta"
        active
        disabled={retrying}
        onClick={onRetry}
        className="h-10 rounded-xl px-4 text-xs font-bold text-white whitespace-nowrap"
      >
        <RefreshCw
          className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{retrying ? 'Retrying…' : 'Retry'}</span>
      </Photo3DButton>
    </div>
  );
}

export function SpatialEmptyCard({
  title,
  subtitle,
  photoSrc,
  tone = 'cyan',
  icon,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle: string;
  photoSrc: string;
  tone?: Photo3DTone;
  icon: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="anim-top relative overflow-hidden rounded-[28px] border border-white/14 bg-[#080C16] p-6 sm:p-8 shadow-2xl">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={photoSrc}
          alt=""
          referrerPolicy="no-referrer"
          className="gif-motion-bg h-full w-full object-cover opacity-32"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060912]/96 via-[#060912]/84 to-[#060912]/62" />
      </div>

      <div className="relative z-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <span className="apple-3d-orb flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl">
            {icon}
          </span>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">{title}</h2>
            <p className="max-w-md text-xs text-slate-300">{subtitle}</p>
          </div>
        </div>

        {actionLabel && onAction && (
          <Photo3DButton
            photoSrc={photoSrc}
            tone={tone}
            active
            onClick={onAction}
            className="h-12 shrink-0 rounded-2xl px-5 text-xs font-bold text-white whitespace-nowrap"
          >
            <span>{actionLabel}</span>
          </Photo3DButton>
        )}
      </div>
    </div>
  );
}
