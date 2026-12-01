import { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Gamepad2,
  Map,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { SavedGuideItem } from '../types/hub';

interface PlaybookDetailModalProps {
  guide: SavedGuideItem | null;
  onClose: () => void;
}

export function PlaybookDetailModal({ guide, onClose }: PlaybookDetailModalProps) {
  const [isPlayingMedia, setIsPlayingMedia] = useState(false);
  const [mediaProgress, setMediaProgress] = useState(22);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isSequenceRunning, setIsSequenceRunning] = useState(false);
  const [activePhase, setActivePhase] = useState<'all' | 1 | 2 | 3>('all');
  const playerContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!guide) return;
    setIsPlayingMedia(false);
    setMediaProgress(22);
    setIsFullscreen(false);
    setActiveStepIdx(0);
    setIsSequenceRunning(false);
    setActivePhase('all');
  }, [guide?.id]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!guide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onCloseRef.current();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guide, isFullscreen]);

  useEffect(() => {
    if (!isPlayingMedia) return;
    const id = window.setInterval(() => {
      setMediaProgress((prev) => (prev >= 100 ? 0 : prev + 2));
    }, 250);
    return () => window.clearInterval(id);
  }, [isPlayingMedia]);

  useEffect(() => {
    if (!isSequenceRunning || !guide?.controllerSequence?.length) return;
    const total = guide.controllerSequence.length;
    const id = window.setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % total);
    }, 1100);
    return () => window.clearInterval(id);
  }, [isSequenceRunning, guide]);

  const handleToggleFullscreen = async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (playerContainerRef.current && document.fullscreenEnabled) {
          await playerContainerRef.current.requestFullscreen();
        }
      } catch {
        // Fallback CSS fullscreen overlay already active inside iframe
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // Safe fallback
      }
    }
  };

  return (
    <AnimatePresence>
      {guide && (
        <motion.div
          key="playbook-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="playbook-modal-title"
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-white/12 bg-[#0D111B] shadow-2xl sm:rounded-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/8 px-5 py-4 sm:px-6">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                  <span className="font-medium text-cyan-300">{guide.game}</span>
                  <span aria-hidden="true">·</span>
                  <span>{guide.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>By {guide.creatorHandle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{guide.difficulty}</span>
                </div>
                <h2
                  id="playbook-modal-title"
                  className="font-display text-xl font-semibold tracking-tight text-slate-50 sm:text-2xl"
                >
                  {guide.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close playbook drawer"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Quick Section Jump Bar */}
            <div className="flex flex-wrap items-center gap-2 border-b border-white/8 bg-[#0A0E17] px-5 py-2.5 text-xs sm:px-6">
              <a
                href="#playbook-section-media"
                className="rounded-md px-2.5 py-1 font-medium text-cyan-300 transition-colors hover:bg-white/6 whitespace-nowrap"
              >
                01. External Media
              </a>
              {guide.controllerSequence && guide.controllerSequence.length > 0 && (
                <a
                  href="#playbook-section-inputs"
                  className="rounded-md px-2.5 py-1 font-medium text-violet-300 transition-colors hover:bg-white/6 whitespace-nowrap"
                >
                  02. Controller Inputs ({guide.controllerSequence.length})
                </a>
              )}
              {guide.tacticalMap && (
                <a
                  href="#playbook-section-map"
                  className="rounded-md px-2.5 py-1 font-medium text-emerald-300 transition-colors hover:bg-white/6 whitespace-nowrap"
                >
                  03. Tactical Map
                </a>
              )}
            </div>

            {/* Scrollable Body with PlayStation-Store-inspired staggered sections */}
            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6 sm:py-5">
              {/* Section 1: External Media Embed Player with Fullscreen Toggle */}
              <motion.section
                id="playbook-section-media"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.04 }}
                aria-label="External Media Player"
                className="space-y-3"
              >
                <div
                  ref={playerContainerRef}
                  className={
                    isFullscreen
                      ? 'fixed inset-0 z-[60] flex flex-col bg-[#06080D] p-4 sm:p-6'
                      : 'relative overflow-hidden rounded-xl border border-white/10 bg-[#070A10]'
                  }
                >
                  <div
                    className={`relative w-full overflow-hidden bg-slate-950 ${
                      isFullscreen ? 'flex-1 rounded-xl' : 'aspect-video max-h-[340px]'
                    }`}
                  >
                    <img
                      src={guide.media.previewImage}
                      alt={`${guide.title} video preview frame`}
                      referrerPolicy="no-referrer"
                      className={`h-full w-full object-cover transition-transform duration-500 ${
                        isPlayingMedia ? 'scale-[1.03]' : 'scale-100'
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/35" />

                    {/* Top metadata strip */}
                    <div className="absolute inset-x-0 top-0 flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs text-slate-200">
                      <span className="font-medium">
                        {guide.media.provider} · {guide.media.resolution}
                      </span>
                      <span className="font-mono text-[11px] text-cyan-300">
                        {guide.media.storageNotice}
                      </span>
                    </div>

                    {/* Center Play Overlay */}
                    <button
                      type="button"
                      onClick={() => setIsPlayingMedia((p) => !p)}
                      aria-label={isPlayingMedia ? 'Pause external clip preview' : 'Play external clip preview'}
                      className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-cyan-300/50 bg-slate-950/75 text-cyan-300 backdrop-blur-md transition-transform hover:scale-105 hover:bg-cyan-400 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      {isPlayingMedia ? (
                        <Pause className="h-6 w-6" aria-hidden="true" />
                      ) : (
                        <Play className="h-6 w-6 translate-x-0.5" aria-hidden="true" />
                      )}
                    </button>

                    {/* Player Controls */}
                    <div className="absolute inset-x-0 bottom-0 space-y-2 p-3.5">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                        <div
                          className="h-full bg-cyan-400 transition-all duration-200"
                          style={{ width: `${mediaProgress}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 text-xs text-slate-200">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setIsPlayingMedia((p) => !p)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1 font-medium text-white hover:bg-white/20"
                          >
                            {isPlayingMedia ? (
                              <>
                                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Pause</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Play Preview</span>
                              </>
                            )}
                          </button>
                          <span className="font-mono text-xs text-slate-300 tabular-nums">
                            {isPlayingMedia ? 'Streaming Embed' : 'Ready'} · {guide.media.durationLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <a
                            href={guide.media.externalLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hidden sm:inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1 text-xs font-medium text-slate-200 hover:bg-white/20"
                          >
                            <span>Source URL</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            onClick={handleToggleFullscreen}
                            aria-label={isFullscreen ? 'Exit fullscreen preview' : 'Enter fullscreen preview'}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-cyan-400/20 px-3 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-400/30"
                          >
                            {isFullscreen ? (
                              <>
                                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Exit Fullscreen</span>
                              </>
                            ) : (
                              <>
                                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Fullscreen</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-slate-300">{guide.summary}</p>
                <p className="truncate font-mono text-xs text-slate-500">
                  Embed reference: {guide.media.embedUrl}
                </p>
              </motion.section>

              {/* Section 2: Timed Controller / Input Sequence Guide */}
              {guide.controllerSequence && guide.controllerSequence.length > 0 && (
                <motion.section
                  id="playbook-section-inputs"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: 0.12 }}
                  aria-label="Timed Controller Input Sequence"
                  className="space-y-3 border-t border-white/8 pt-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Gamepad2 className="h-4 w-4 text-violet-400" aria-hidden="true" />
                      <h3 className="font-display text-base font-semibold text-slate-100">
                        Timed Controller &amp; Input Sequence
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsSequenceRunning((r) => !r)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-violet-400/40 bg-violet-400/15 px-3 py-1.5 text-xs font-medium text-violet-200 transition-colors hover:bg-violet-400/25"
                      >
                        {isSequenceRunning ? (
                          <>
                            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Pause Rhythm</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Step Timing</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsSequenceRunning(false);
                          setActiveStepIdx(0);
                        }}
                        aria-label="Reset input sequence to start"
                        className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-white/10 bg-white/5 px-2.5 text-slate-300 hover:bg-white/10"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {guide.controllerSequence.map((step, idx) => {
                      const isActive = idx === activeStepIdx;
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => {
                            setIsSequenceRunning(false);
                            setActiveStepIdx(idx);
                          }}
                          className={`flex flex-col gap-2 rounded-xl border p-3.5 text-left transition-colors ${
                            isActive
                              ? 'border-violet-400/60 bg-violet-500/12'
                              : 'border-white/8 bg-[#121726] hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-violet-300 tabular-nums">
                              Step 0{idx + 1} · {step.timingLabel}
                            </span>
                            <div className="flex flex-wrap items-center gap-1">
                              {step.inputs.map((inp) => (
                                <kbd
                                  key={inp}
                                  className="rounded border border-white/15 bg-[#090B10] px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-200"
                                >
                                  {inp}
                                </kbd>
                              ))}
                            </div>
                          </div>
                          <p className="text-sm font-medium text-slate-100">{step.action}</p>
                          <p className="text-xs text-slate-400">{step.windowNote}</p>
                        </button>
                      );
                    })}
                  </div>
                </motion.section>
              )}

              {/* Section 3: Tactical Map & Motion Breakdown */}
              {guide.tacticalMap && (
                <motion.section
                  id="playbook-section-map"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: 0.2 }}
                  aria-label="Tactical Map and Motion Breakdown"
                  className="space-y-3 border-t border-white/8 pt-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Map className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      <div>
                        <h3 className="font-display text-base font-semibold text-slate-100">
                          Tactical Map &amp; Motion Breakdown
                        </h3>
                        <p className="text-xs text-slate-400">
                          {guide.tacticalMap.mapName} · {guide.tacticalMap.mode}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 rounded-lg bg-[#090C13] p-1 border border-white/8">
                      {(['all', 1, 2, 3] as const).map((phase) => (
                        <button
                          key={String(phase)}
                          type="button"
                          onClick={() => setActivePhase(phase)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                            activePhase === phase
                              ? 'bg-cyan-400 text-slate-950'
                              : 'text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          {phase === 'all' ? 'All Phases' : `Phase ${phase}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-white/10 bg-[#080B12] p-3">
                    <svg
                      viewBox="0 0 100 90"
                      className="h-56 w-full sm:h-64"
                      role="img"
                      aria-label={`Tactical motion diagram for ${guide.tacticalMap.mapName}`}
                    >
                      <defs>
                        <pattern
                          id="tac-grid"
                          width="10"
                          height="10"
                          patternUnits="userSpaceOnUse"
                        >
                          <path
                            d="M 10 0 L 0 0 0 10"
                            fill="none"
                            stroke="rgba(148,163,184,0.08)"
                            strokeWidth="0.35"
                          />
                        </pattern>
                        <marker
                          id="arrow-cyan"
                          viewBox="0 0 10 10"
                          refX="8"
                          refY="5"
                          markerWidth="4.5"
                          markerHeight="4.5"
                          orient="auto-start-reverse"
                        >
                          <path d="M 0 1 L 10 5 L 0 9 z" fill="#22D3EE" />
                        </marker>
                        <marker
                          id="arrow-violet"
                          viewBox="0 0 10 10"
                          refX="8"
                          refY="5"
                          markerWidth="4.5"
                          markerHeight="4.5"
                          orient="auto-start-reverse"
                        >
                          <path d="M 0 1 L 10 5 L 0 9 z" fill="#A78BFA" />
                        </marker>
                        <marker
                          id="arrow-emerald"
                          viewBox="0 0 10 10"
                          refX="8"
                          refY="5"
                          markerWidth="4.5"
                          markerHeight="4.5"
                          orient="auto-start-reverse"
                        >
                          <path d="M 0 1 L 10 5 L 0 9 z" fill="#34D399" />
                        </marker>
                      </defs>

                      <rect x="0" y="0" width="100" height="90" fill="url(#tac-grid)" />

                      {/* Zones */}
                      {guide.tacticalMap.zones.map((zone) => (
                        <g key={zone.id}>
                          <rect
                            x={zone.x}
                            y={zone.y}
                            width={zone.w}
                            height={zone.h}
                            rx="2"
                            fill="rgba(30, 41, 59, 0.45)"
                            stroke="rgba(148, 163, 184, 0.25)"
                            strokeWidth="0.5"
                          />
                          <text
                            x={zone.x + zone.w / 2}
                            y={zone.y + zone.h / 2 + 1}
                            textAnchor="middle"
                            fill="#94A3B8"
                            fontSize="3.1"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {zone.label}
                          </text>
                        </g>
                      ))}

                      {/* Motion Vectors */}
                      {guide.tacticalMap.vectors
                        .filter((v) => activePhase === 'all' || v.phase === activePhase)
                        .map((vector) => {
                          const stroke =
                            vector.role === 'entry'
                              ? '#22D3EE'
                              : vector.role === 'flank'
                              ? '#A78BFA'
                              : '#34D399';
                          const marker =
                            vector.role === 'entry'
                              ? 'url(#arrow-cyan)'
                              : vector.role === 'flank'
                              ? 'url(#arrow-violet)'
                              : 'url(#arrow-emerald)';
                          const d = vector.curve
                            ? `M ${vector.from.x} ${vector.from.y} Q ${vector.curve.x} ${vector.curve.y} ${vector.to.x} ${vector.to.y}`
                            : `M ${vector.from.x} ${vector.from.y} L ${vector.to.x} ${vector.to.y}`;
                          return (
                            <g key={vector.id}>
                              <motion.path
                                d={d}
                                fill="none"
                                stroke={stroke}
                                strokeWidth="1.2"
                                strokeDasharray={vector.role === 'utility' ? '2 1.5' : undefined}
                                markerEnd={marker}
                                initial={{ pathLength: 0, opacity: 0.4 }}
                                animate={{ pathLength: 1, opacity: 1 }}
                                transition={{ duration: 0.55, ease: 'easeOut' }}
                              />
                              <circle cx={vector.from.x} cy={vector.from.y} r="1.7" fill={stroke} />
                              <text
                                x={(vector.from.x + vector.to.x) / 2}
                                y={(vector.from.y + vector.to.y) / 2 - 2.2}
                                textAnchor="middle"
                                fill="#E2E8F0"
                                fontSize="2.7"
                                fontFamily="Plus Jakarta Sans, sans-serif"
                              >
                                {vector.label}
                              </text>
                            </g>
                          );
                        })}
                    </svg>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-300">
                    {guide.tacticalMap.summary}
                  </p>
                </motion.section>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
