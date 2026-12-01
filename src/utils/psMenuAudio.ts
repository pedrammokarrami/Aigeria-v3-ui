// Zero-dependency PlayStation-inspired Web Audio system menu synthesizer.
// Automatically unlocks on first user gesture and fails silently in headless/muted contexts.

let audioCtx: AudioContext | null = null;
let listenersAttached = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

export function unlockPsMenuAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

export function initPsMenuAudioUnlock(): () => void {
  if (typeof window === 'undefined' || listenersAttached) {
    return () => {};
  }
  listenersAttached = true;

  const onFirstGesture = () => {
    unlockPsMenuAudio();
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('touchstart', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
    listenersAttached = false;
  };

  window.addEventListener('pointerdown', onFirstGesture, { passive: true });
  window.addEventListener('touchstart', onFirstGesture, { passive: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true });

  return () => {
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('touchstart', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
    listenersAttached = false;
  };
}

let lastNavigateAt = 0;

/** Soft airy sub-bass tick + glassy shimmer on typing / option focus switch */
export function playPsNavigate(): void {
  const nowMs = performance.now();
  if (nowMs - lastNavigateAt < 48) return;
  lastNavigateAt = nowMs;

  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  try {
    const t = ctx.currentTime;
    const tickOsc = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tickOsc.type = 'sine';
    tickOsc.frequency.setValueAtTime(160, t);
    tickOsc.frequency.exponentialRampToValueAtTime(64, t + 0.055);
    tickGain.gain.setValueAtTime(0.04, t);
    tickGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.06);
    tickOsc.connect(tickGain);
    tickGain.connect(ctx.destination);
    tickOsc.start(t);
    tickOsc.stop(t + 0.065);

    const glassOsc = ctx.createOscillator();
    const glassGain = ctx.createGain();
    glassOsc.type = 'triangle';
    glassOsc.frequency.setValueAtTime(1320, t);
    glassOsc.frequency.exponentialRampToValueAtTime(1760, t + 0.045);
    glassGain.gain.setValueAtTime(0.014, t);
    glassGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.05);
    glassOsc.connect(glassGain);
    glassGain.connect(ctx.destination);
    glassOsc.start(t);
    glassOsc.stop(t + 0.055);
  } catch {
    // Silent fallback
  }
}

/** Crisp, warm crystalline dual-harmonic chime on square card tap, expand, or confirm */
export function playPsSelect(): void {
  unlockPsMenuAudio();
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  try {
    const t = ctx.currentTime;
    const freqs = [587.33, 880, 1174.66];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const onset = t + idx * 0.022;
      osc.type = idx === 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, onset);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, onset + 0.16);
      gain.gain.setValueAtTime(0.0005, onset);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.048 : 0.03, onset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0006, onset + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(onset);
      osc.stop(onset + 0.21);
    });
  } catch {
    // Silent fallback
  }
}

/** Gentle descending warm tone on modal close, return to options, or ending Live Voice */
export function playPsBack(): void {
  unlockPsMenuAudio();
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  try {
    const t = ctx.currentTime;
    const notes = [659.25, 440];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const onset = t + idx * 0.036;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, onset);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.88, onset + 0.13);
      gain.gain.setValueAtTime(0.0005, onset);
      gain.gain.linearRampToValueAtTime(0.038, onset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0006, onset + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(onset);
      osc.stop(onset + 0.16);
    });
  } catch {
    // Silent fallback
  }
}

/** Deep cinematic spatial chord + filtered sweep on entering Social Chat World or Live Voice */
export function playPsPortalWhoosh(): void {
  unlockPsMenuAudio();
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  try {
    const t = ctx.currentTime;

    // Spatial harmonic pad chord
    const chord = [196, 293.66, 440, 587.33];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = i === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq * 0.92, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.36);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, t);
      filter.frequency.exponentialRampToValueAtTime(2400, t + 0.32);
      filter.frequency.exponentialRampToValueAtTime(750, t + 0.72);

      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.032 : 0.022, t + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.75);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.78);
    });
  } catch {
    // Silent fallback
  }
}
