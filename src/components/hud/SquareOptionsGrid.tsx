import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Cpu,
  Crosshair,
  Gamepad2,
  Map,
  Shield,
  Swords,
  Trophy,
  Video,
} from 'lucide-react';
import type { OptionIconKey, SearchOptionCard } from '../../types/aigameria';

interface SquareOptionsGridProps {
  options: SearchOptionCard[];
  isLoading: boolean;
  onSelectOption: (option: SearchOptionCard) => void;
}

const WEIGHTED_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function OptionIcon({ iconKey, color }: { iconKey: OptionIconKey; color: string }) {
  const iconProps = { className: 'h-5 w-5', style: { color }, 'aria-hidden': true as const };
  switch (iconKey) {
    case 'crosshair':
      return <Crosshair {...iconProps} />;
    case 'video':
      return <Video {...iconProps} />;
    case 'gamepad':
      return <Gamepad2 {...iconProps} />;
    case 'swords':
      return <Swords {...iconProps} />;
    case 'shield':
      return <Shield {...iconProps} />;
    case 'cpu':
      return <Cpu {...iconProps} />;
    case 'trophy':
      return <Trophy {...iconProps} />;
    case 'map':
    default:
      return <Map {...iconProps} />;
  }
}

export function SquareOptionsGrid({
  options,
  isLoading,
  onSelectOption,
}: SquareOptionsGridProps) {
  if (isLoading) {
    return (
      <section
        data-testid="square-options-skeleton-grid"
        aria-label="Loading search options"
        className="grid w-full min-w-0 max-w-full grid-cols-2 gap-3"
      >
        {[0, 1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="hud-chamfer flex aspect-square w-full min-w-0 max-w-full flex-col justify-between border border-white/15 bg-slate-950/70 p-3.5 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="hud-skeleton-shimmer h-10 w-10 rounded-xl" />
              <div className="hud-skeleton-shimmer h-4 w-14 rounded" />
            </div>
            <div className="space-y-2">
              <div className="hud-skeleton-shimmer h-4 w-4/5 rounded" />
              <div className="hud-skeleton-shimmer h-3 w-full rounded" />
              <div className="hud-skeleton-shimmer h-3 w-2/3 rounded" />
            </div>
          </div>
        ))}
      </section>
    );
  }

  if (options.length === 0) return null;

  return (
    <section
      data-testid="square-options-grid"
      aria-label="Choose a gaming option"
      className="w-full min-w-0 max-w-full space-y-2.5"
    >
      <div className="flex items-center justify-between px-0.5">
        <span className="font-hud text-[11px] font-bold tracking-[0.18em] text-slate-400">
          SELECT OPTION
        </span>
        <span className="font-hud text-[11px] font-semibold tracking-wider text-cyan-300/80">
          {options.length} MATCHES
        </span>
      </div>

      <div className="grid w-full min-w-0 max-w-full grid-cols-2 gap-3">
        {options.map((option, index) => (
          <motion.button
            key={option.id}
            type="button"
            data-testid="square-option-card"
            data-option-id={option.id}
            onClick={() => onSelectOption(option)}
            initial={{ opacity: 0, y: 18, scale: 0.93 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: 0.85,
              delay: index * 0.18,
              ease: WEIGHTED_EASE,
            }}
            className="hud-chamfer group relative flex aspect-square w-full min-w-0 max-w-full cursor-pointer flex-col justify-between overflow-hidden border border-white/15 bg-slate-950/70 p-3.5 text-left backdrop-blur-xl transition-colors duration-300 hover:bg-slate-900/80 active:scale-[0.97]"
            style={{
              borderColor: `${option.accentColor}44`,
            }}
          >
            {/* Subtle top accent glow */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-10 h-24 w-24 rounded-full opacity-15 blur-2xl transition-opacity duration-500 group-hover:opacity-30"
              style={{ backgroundColor: option.accentColor }}
            />

            {/* Top Row: Visual/Icon Slot + Category/Game Badge */}
            <div className="relative z-10 flex w-full min-w-0 items-start justify-between gap-2">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  borderColor: `${option.accentColor}40`,
                  backgroundColor: `${option.accentColor}16`,
                }}
              >
                <OptionIcon iconKey={option.iconKey} color={option.accentColor} />
              </div>

              <span
                className="font-hud max-w-[96px] truncate rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wider"
                style={{
                  color: option.accentColor,
                  borderColor: `${option.accentColor}35`,
                  backgroundColor: `${option.accentColor}12`,
                }}
              >
                {option.gameBadge}
              </span>
            </div>

            {/* Bottom Content: Concise Title + Subtitle */}
            <div className="relative z-10 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <h2 className="line-clamp-2 text-[13px] font-semibold leading-snug text-white">
                  {option.title}
                </h2>
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                  aria-hidden="true"
                />
              </div>
              <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                {option.subtitle}
              </p>
            </div>
          </motion.button>
        ))}
      </div>
    </section>
  );
}
