import { motion } from 'framer-motion';

interface KeycapButtonBaseProps {
  onClick: () => void;
  ariaLabel: string;
  testId?: string;
  className?: string;
}

/** 1. Media Vision Scan Keycap Button: optical viewfinder + continuous vertical laser scanline */
export function VisionScanKeycapButton({
  onClick,
  isActive = false,
  isScanning = false,
  testId = 'image-scan-btn',
}: {
  onClick: () => void;
  isActive?: boolean;
  isScanning?: boolean;
  testId?: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      aria-label="Scan game image or video"
      title="Vision Scan"
      className={`tactile-keycap flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl ${
        isActive || isScanning ? 'tactile-keycap-cyan text-cyan-200' : 'text-slate-100'
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
        {/* Viewfinder brackets */}
        <path
          d="M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Optical lens reticle */}
        <circle
          cx="12"
          cy="12"
          r="3.2"
          stroke={isActive || isScanning ? '#67e8f9' : '#94a3b8'}
          strokeWidth="1.5"
        />
        {/* Vertical holographic laser scanline */}
        <line
          x1="5.5"
          y1="12"
          x2="18.5"
          y2="12"
          stroke="#22d3ee"
          strokeWidth={isScanning ? '2.2' : '1.7'}
          strokeLinecap="round"
          className="vision-laser-line"
        />
      </svg>
    </button>
  );
}

/** 2. Live Voice Hologram Trigger Keycap: luminous holographic sphere + pulsing concentric wave rings */
export function LiveVoiceKeycapButton({
  onClick,
  testId = 'live-voice-btn',
}: {
  onClick: () => void;
  testId?: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      aria-label="Open Live Voice Hologram"
      title="Live Voice Hologram"
      className="tactile-keycap tactile-keycap-cyan flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl text-cyan-100"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 overflow-visible" fill="none" aria-hidden="true">
        <motion.circle
          cx="12"
          cy="12"
          r="9"
          stroke="#22d3ee"
          strokeWidth="1.2"
          initial={{ scale: 0.85, opacity: 0.7 }}
          animate={{ scale: [0.82, 1.15], opacity: [0.75, 0] }}
          transition={{ duration: 1.9, repeat: Infinity, ease: 'easeOut' }}
          style={{ transformOrigin: '12px 12px' }}
        />
        <motion.circle
          cx="12"
          cy="12"
          r="6.5"
          stroke="#67e8f9"
          strokeWidth="1.35"
          initial={{ scale: 0.85, opacity: 0.8 }}
          animate={{ scale: [0.85, 1.08], opacity: [0.85, 0.25] }}
          transition={{ duration: 1.9, delay: 0.55, repeat: Infinity, ease: 'easeOut' }}
          style={{ transformOrigin: '12px 12px' }}
        />
        {/* Core holographic orb */}
        <circle cx="12" cy="12" r="3.6" fill="#38bdf8" fillOpacity="0.92" />
        <circle cx="10.9" cy="10.8" r="1.1" fill="#ecfeff" />
      </svg>
    </button>
  );
}

/** 3. Back / Return to Options Keycap Button (replaces "Change Option" text) */
export function BackOptionsKeycapButton({
  onClick,
  testId = 'change-option-btn',
}: {
  onClick: () => void;
  testId?: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      aria-label="Return to option cards"
      title="Back to options"
      className="tactile-keycap tactile-keycap-cyan flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl text-cyan-100"
    >
      <svg viewBox="0 0 24 24" className="back-chevron-nudge h-5 w-5" fill="none" aria-hidden="true">
        <path
          d="M9 7L4 12l5 5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4.5 12H15a4.5 4.5 0 1 1 0 9h-2"
          stroke="#67e8f9"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

/** 4. Expand Module Keycap Button (replaces "Expand" text) */
export function ExpandModuleKeycapButton({
  onClick,
  ariaLabel,
  testId,
}: {
  onClick: () => void;
  ariaLabel: string;
  testId?: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      aria-label={ariaLabel}
      title="Expand to full screen"
      className="tactile-keycap tactile-keycap-cyan flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl text-cyan-200"
    >
      <svg viewBox="0 0 24 24" className="expand-brackets-breathe h-5 w-5" fill="none" aria-hidden="true">
        <path
          d="M15 4h5v5M20 4l-6 6M9 20H4v-5M4 20l6-6M4 9V4h5M4 4l5 5M20 15v5h-5M20 20l-5-5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/** 5. Minimize Module Keycap Button (replaces "Minimize" text) */
export function MinimizeModuleKeycapButton({
  onClick,
  testId = 'minimize-module-btn',
}: {
  onClick: () => void;
  testId?: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      aria-label="Minimize to card view"
      title="Minimize module"
      className="tactile-keycap tactile-keycap-cyan flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl text-cyan-100"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <path
          d="M4 14h6v6M10 14l-6 6M20 10h-6V4M14 10l6-6M10 4v6H4M10 10L4 4M14 20v-6h6M14 14l6 6"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/** 6. End Live Voice Keycap Button: crimson glowing power/disconnect glyph with energy pulse */
export function EndVoiceKeycapButton({
  onClick,
  testId = 'end-voice-btn',
  size = 'lg',
}: {
  onClick: () => void;
  testId?: string;
  size?: 'md' | 'lg';
}) {
  const dim = size === 'lg' ? 'h-14 w-14 rounded-full' : 'h-12 w-12 rounded-xl';
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      aria-label="End Live Voice Session"
      title="End Voice"
      className={`tactile-keycap tactile-keycap-crimson pointer-events-auto flex shrink-0 cursor-pointer items-center justify-center text-rose-100 ${dim}`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 overflow-visible" fill="none" aria-hidden="true">
        <motion.circle
          cx="12"
          cy="12"
          r="9.5"
          stroke="#fb7185"
          strokeWidth="1.2"
          animate={{ scale: [0.9, 1.16], opacity: [0.65, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
          style={{ transformOrigin: '12px 12px' }}
        />
        <path
          d="M12 4.5v6.5"
          stroke="#ffe4e6"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M7.6 7.4a7 7 0 1 0 8.8 0"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

/** 7. Mic Mute / Unmute Toggle Keycap in Live Voice */
export function MicToggleKeycapButton({
  isMuted,
  onClick,
  testId = 'voice-mic-toggle-btn',
}: {
  isMuted: boolean;
  onClick: () => void;
  testId?: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
      aria-pressed={!isMuted}
      title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
      className={`tactile-keycap pointer-events-auto flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-full ${
        isMuted ? 'text-slate-300' : 'tactile-keycap-cyan text-cyan-100'
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 overflow-visible" fill="none" aria-hidden="true">
        {!isMuted && (
          <motion.circle
            cx="12"
            cy="11"
            r="9"
            stroke="#22d3ee"
            strokeWidth="1.15"
            animate={{ scale: [0.88, 1.15], opacity: [0.7, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
            style={{ transformOrigin: '12px 11px' }}
          />
        )}
        <rect
          x="9"
          y="3.5"
          width="6"
          height="10.5"
          rx="3"
          stroke="currentColor"
          strokeWidth="1.9"
        />
        <path
          d="M6 11.5a6 6 0 0 0 12 0M12 17.5v3M8.5 20.5h7"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {isMuted && (
          <path
            d="M4.5 4.5l15 15"
            stroke="#fb7185"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        )}
      </svg>
    </button>
  );
}

/** 8. Close / Clear Icon-Only Keycap Button (replaces Close / Clear text) */
export function ClearIconKeycapButton({
  onClick,
  ariaLabel,
  testId,
  className = '',
}: KeycapButtonBaseProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`tactile-keycap flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-100 hover:text-white ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <path
          d="M6.5 6.5l11 11M17.5 6.5l-11 11"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

/** 9. Retry Icon-Only Keycap Button (replaces "Retry" text) */
export function RetryIconKeycapButton({
  onClick,
  ariaLabel = 'Retry action',
  testId = 'retry-action-btn',
}: {
  onClick: () => void;
  ariaLabel?: string;
  testId?: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      aria-label={ariaLabel}
      title={ariaLabel}
      className="tactile-keycap tactile-keycap-crimson flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl text-rose-100"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <path
          d="M4 12a8 8 0 1 0 2.34-5.66L4 8.75"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4 4.5v4.25h4.25"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
