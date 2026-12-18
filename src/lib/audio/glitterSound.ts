import type { GlitterSoundVolume, GlitterThickness } from '../../state/glitterPrefs';

/**
 * Zero-dependency Web Audio shimmer synthesizer for the cursor glitter trail.
 * Creates delicate, crystalline chime notes with gentle decay and subtle stereo placement.
 */

type AudioContextCtor = typeof AudioContext;

// Dreamy high-register major pentatonic / Lydian sparkle frequencies (C6 -> G7)
const SPARKLE_NOTES_HZ = [
  1046.5, // C6
  1174.66, // D6
  1318.51, // E6
  1567.98, // G6
  1760.0, // A6
  1975.53, // B6
  2093.0, // C7
  2349.32, // D7
  2637.02, // E7
  3135.96, // G7
];

const VOLUME_GAIN: Record<GlitterSoundVolume, number> = {
  soft: 0.032,
  medium: 0.068,
  loud: 0.125,
};

let audioCtx: AudioContext | null = null;
let lastPlayMs = 0;
let noteIndex = 0;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as Window & { webkitAudioContext?: AudioContextCtor };
  return window.AudioContext ?? w.webkitAudioContext ?? null;
}

function getOrCreateContext(): AudioContext | null {
  if (audioCtx) return audioCtx;
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;
  try {
    audioCtx = new Ctor();
    return audioCtx;
  } catch {
    return null;
  }
}

/** Safely create or resume the shared AudioContext inside a user gesture. */
export function unlockGlitterAudio(): boolean {
  const ctx = getOrCreateContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => undefined);
  }
  return ctx.state !== 'closed';
}

function scheduleSparkleVoice(
  ctx: AudioContext,
  startAt: number,
  freqHz: number,
  peakGain: number,
  durationSec: number,
  pan: number
) {
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, startAt);
  masterGain.gain.linearRampToValueAtTime(peakGain, startAt + 0.009);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

  // Primary bell-like sine tone
  const oscMain = ctx.createOscillator();
  oscMain.type = 'sine';
  oscMain.frequency.setValueAtTime(freqHz, startAt);
  oscMain.frequency.exponentialRampToValueAtTime(freqHz * 1.006, startAt + durationSec);

  // Delicate high overtone shimmer (slightly detuned octave)
  const oscOvertone = ctx.createOscillator();
  oscOvertone.type = 'sine';
  oscOvertone.frequency.setValueAtTime(freqHz * 2.004, startAt);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(0.24, startAt);
  overtoneGain.gain.exponentialRampToValueAtTime(0.001, startAt + durationSec * 0.65);

  oscMain.connect(masterGain);
  oscOvertone.connect(overtoneGain);
  overtoneGain.connect(masterGain);

  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-0.4, Math.min(0.4, pan)), startAt);
    masterGain.connect(panner);
    panner.connect(ctx.destination);
  } else {
    masterGain.connect(ctx.destination);
  }

  oscMain.start(startAt);
  oscOvertone.start(startAt);
  oscMain.stop(startAt + durationSec + 0.02);
  oscOvertone.stop(startAt + durationSec + 0.02);
}

/** Play a single rate-limited sparkle chime tied to cursor movement. */
export function playGlitterSparkle(opts: {
  volume: GlitterSoundVolume;
  xRatio?: number;
  speed?: number;
  thickness?: GlitterThickness;
}): void {
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
  const ctx = audioCtx;
  if (!ctx || ctx.state !== 'running') return;

  const nowMs = performance.now();
  const minIntervalMs = opts.thickness === 'thick' ? 72 : opts.thickness === 'thin' ? 105 : 86;
  if (nowMs - lastPlayMs < minIntervalMs) return;
  lastPlayMs = nowMs;

  try {
    // Advance melodically with gentle sparkle variation so swirls sound musical
    const step = Math.random() < 0.72 ? 1 : 2;
    noteIndex = (noteIndex + step) % SPARKLE_NOTES_HZ.length;
    if (Math.random() < 0.25) {
      noteIndex = Math.floor(Math.random() * SPARKLE_NOTES_HZ.length);
    }

    const baseFreq = SPARKLE_NOTES_HZ[noteIndex];
    const detuneFactor = 0.994 + Math.random() * 0.012;
    const speedBoost = opts.speed ? Math.min(1.22, 0.85 + opts.speed / 120) : 1;
    const peakGain = VOLUME_GAIN[opts.volume] * speedBoost * (0.85 + Math.random() * 0.25);
    const durationSec = 0.17 + Math.random() * 0.11;
    const pan = opts.xRatio !== undefined ? (opts.xRatio - 0.5) * 0.7 : 0;

    scheduleSparkleVoice(ctx, ctx.currentTime, baseFreq * detuneFactor, peakGain, durationSec, pan);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

/** Play a gentle 3-note ascending fairy-dust sparkle preview when toggling sound on or adjusting volume. */
export function playGlitterPreviewBurst(volume: GlitterSoundVolume): void {
  const ctx = getOrCreateContext();
  if (!ctx || ctx.state === 'closed') return;

  const playBurst = () => {
    try {
      const now = ctx.currentTime;
      const notes = [1318.51, 1760.0, 2637.02]; // E6, A6, E7 airy shimmer
      const gain = VOLUME_GAIN[volume];
      notes.forEach((hz, i) => {
        scheduleSparkleVoice(ctx, now + i * 0.065, hz, gain * (0.9 + i * 0.08), 0.24, (i - 1) * 0.18);
      });
    } catch {
      // Ignore audio errors
    }
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(playBurst).catch(() => undefined);
  } else {
    playBurst();
  }
}
