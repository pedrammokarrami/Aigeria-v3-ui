import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';

export type Photo3DTone = 'neutral' | 'magenta' | 'cyan' | 'gold' | 'emerald' | 'violet';

interface BasePhoto3DProps {
  photoSrc: string;
  photoAlt?: string;
  motionSpeed?: 'slow' | 'fast';
  tone?: Photo3DTone;
  active?: boolean;
  scrim?: 'light' | 'medium' | 'deep';
  className?: string;
  children: ReactNode;
}

type Photo3DButtonProps = BasePhoto3DProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>;

type Photo3DLinkProps = BasePhoto3DProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'> & {
    href: string;
  };

const TONE_ACTIVE_CLASS: Record<Photo3DTone, string> = {
  neutral: '',
  magenta: 'apple-3d-active-magenta',
  cyan: 'apple-3d-active-cyan',
  gold: 'apple-3d-active-gold',
  emerald: 'apple-3d-active-emerald',
  violet: 'apple-3d-active-violet',
};

const TONE_TINT_OVERLAY: Record<Photo3DTone, string> = {
  neutral: 'from-[#060913]/82 via-[#060913]/58 to-[#060913]/38',
  magenta: 'from-[#28061a]/86 via-[#1a071b]/60 to-[#f43f94]/28',
  cyan: 'from-[#041d29]/86 via-[#061826]/58 to-[#22d3ee]/28',
  gold: 'from-[#241404]/86 via-[#1a1106]/58 to-[#fbbf24]/28',
  emerald: 'from-[#031f16]/86 via-[#051a14]/58 to-[#34d399]/28',
  violet: 'from-[#180a2e]/86 via-[#110a24]/58 to-[#a78bfa]/28',
};

const SCRIM_OPACITY: Record<'light' | 'medium' | 'deep', string> = {
  light: 'opacity-72 group-hover:opacity-88',
  medium: 'opacity-58 group-hover:opacity-74',
  deep: 'opacity-46 group-hover:opacity-62',
};

function PhotoBackdropLayer({
  photoSrc,
  photoAlt = '',
  motionSpeed = 'fast',
  tone = 'neutral',
  active = false,
  scrim = 'medium',
}: Pick<
  BasePhoto3DProps,
  'photoSrc' | 'photoAlt' | 'motionSpeed' | 'tone' | 'active' | 'scrim'
>) {
  return (
    <span
      aria-hidden={photoAlt === '' ? 'true' : undefined}
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
    >
      <img
        src={photoSrc}
        alt={photoAlt}
        referrerPolicy="no-referrer"
        className={`h-full w-full object-cover transition-opacity duration-200 ${
          motionSpeed === 'slow' ? 'gif-motion-bg' : 'gif-motion-fast'
        } ${active ? 'opacity-78' : SCRIM_OPACITY[scrim]}`}
      />
      <span
        className={`absolute inset-0 bg-gradient-to-t ${
          active ? TONE_TINT_OVERLAY[tone] : TONE_TINT_OVERLAY.neutral
        }`}
      />
    </span>
  );
}

/**
 * Universal Apple-style 3D specular tactile button backed by live-motion photography.
 * Ensures zero plain text pills across every bar, dock, filter, card, and modal.
 */
export function Photo3DButton({
  photoSrc,
  photoAlt = '',
  motionSpeed = 'fast',
  tone = 'neutral',
  active = false,
  scrim = 'medium',
  className = '',
  children,
  type = 'button',
  ...rest
}: Photo3DButtonProps) {
  const activeRing = active ? TONE_ACTIVE_CLASS[tone] : '';
  return (
    <button
      type={type}
      className={`apple-3d-btn group ${activeRing} ${className}`}
      {...rest}
    >
      <PhotoBackdropLayer
        photoSrc={photoSrc}
        photoAlt={photoAlt}
        motionSpeed={motionSpeed}
        tone={tone}
        active={active}
        scrim={scrim}
      />
      <span className="relative z-10 flex h-full w-full items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}

/**
 * External-link variant of the Apple-style 3D photo-backed tactile button.
 */
export function Photo3DLink({
  photoSrc,
  photoAlt = '',
  motionSpeed = 'fast',
  tone = 'cyan',
  active = false,
  scrim = 'medium',
  className = '',
  children,
  ...rest
}: Photo3DLinkProps) {
  const activeRing = active ? TONE_ACTIVE_CLASS[tone] : '';
  return (
    <a className={`apple-3d-btn group ${activeRing} ${className}`} {...rest}>
      <PhotoBackdropLayer
        photoSrc={photoSrc}
        photoAlt={photoAlt}
        motionSpeed={motionSpeed}
        tone={tone}
        active={active}
        scrim={scrim}
      />
      <span className="relative z-10 flex h-full w-full items-center justify-center gap-2">
        {children}
      </span>
    </a>
  );
}
