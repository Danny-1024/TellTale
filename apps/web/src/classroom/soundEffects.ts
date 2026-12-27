export type SoundEffect = 'flip' | 'tap' | 'step' | 'correct' | 'retry' | 'celebrate' | 'save';

const STORAGE_KEY = 'telltale:sfx';

type SoundStorage = Pick<Storage, 'getItem' | 'setItem'>;

export interface SoundEffectsOptions {
  createContext?: (() => AudioContext | null) | undefined;
  storage?: SoundStorage | null | undefined;
  now?: (() => number) | undefined;
  minGapMs?: number | undefined;
}

function defaultStorage(): SoundStorage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function defaultCreateContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!ctor) return null;
  try {
    return new ctor();
  } catch {
    return null;
  }
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startAt: number,
  duration: number,
  peak: number,
  type: OscillatorType = 'sine',
  endFreq?: number,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startAt + duration);
  }
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(peak, startAt + Math.min(0.012, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.02);
}

function scheduleNoise(
  ctx: AudioContext,
  startAt: number,
  duration: number,
  peak: number,
  centerFreq: number,
  q = 1.1,
) {
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    // Gentle filtered noise feels warmer than harsh white noise
    const white = Math.random() * 2 - 1;
    last = last * 0.65 + white * 0.35;
    data[i] = last;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(centerFreq, startAt);
  filter.Q.setValueAtTime(q, startAt);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(peak, startAt + Math.min(0.015, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(startAt);
  source.stop(startAt + duration + 0.02);
}

function synthEffect(ctx: AudioContext, effect: SoundEffect) {
  const t = ctx.currentTime;
  switch (effect) {
    case 'flip':
      scheduleNoise(ctx, t, 0.065, 0.14, 1250, 0.9);
      scheduleTone(ctx, 240, t, 0.045, 0.05, 'triangle', 140);
      break;
    case 'tap':
      scheduleTone(ctx, 523.25, t, 0.085, 0.11, 'sine');
      scheduleTone(ctx, 1046.5, t, 0.05, 0.03, 'sine');
      break;
    case 'step':
      scheduleTone(ctx, 523.25, t, 0.085, 0.1, 'sine');
      scheduleTone(ctx, 783.99, t + 0.055, 0.11, 0.11, 'sine');
      break;
    case 'correct':
      scheduleTone(ctx, 523.25, t, 0.14, 0.11, 'sine');
      scheduleTone(ctx, 659.25, t + 0.07, 0.15, 0.11, 'sine');
      scheduleTone(ctx, 783.99, t + 0.14, 0.2, 0.12, 'sine');
      break;
    case 'retry':
      scheduleTone(ctx, 196, t, 0.09, 0.1, 'triangle', 174.6);
      scheduleTone(ctx, 174.6, t + 0.09, 0.1, 0.08, 'triangle', 155.6);
      break;
    case 'celebrate': {
      const notes = [523.25, 659.25, 783.99, 880, 1046.5];
      notes.forEach((freq, idx) => {
        scheduleTone(ctx, freq, t + idx * 0.075, 0.22, 0.11, 'sine');
      });
      scheduleNoise(ctx, t + 0.12, 0.48, 0.08, 1650, 0.7);
      break;
    }
    case 'save':
      scheduleTone(ctx, 659.25, t, 0.1, 0.1, 'sine');
      scheduleTone(ctx, 880, t + 0.075, 0.14, 0.11, 'sine');
      break;
  }
}

export function createSoundEffects(options: SoundEffectsOptions = {}) {
  const storage = options.storage === undefined ? defaultStorage() : options.storage;
  const createCtx = options.createContext ?? defaultCreateContext;
  const now = options.now ?? (() => Date.now());
  const minGapMs = options.minGapMs ?? 65;

  let enabled = true;
  try {
    const saved = storage?.getItem(STORAGE_KEY);
    if (saved === '0' || saved === 'false') enabled = false;
  } catch {
    enabled = true;
  }

  let ctx: AudioContext | null = null;
  const lastPlayed = new Map<SoundEffect, number>();

  function getContext(): AudioContext | null {
    if (!ctx) ctx = createCtx();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      void Promise.resolve(ctx.resume?.()).catch(() => {});
    }
    return ctx;
  }

  function isEnabled() {
    return enabled;
  }

  function setEnabled(next: boolean) {
    enabled = next;
    try {
      storage?.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage quota or private-mode errors
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function play(effect: SoundEffect): boolean {
    if (!enabled) return false;
    const timestamp = now();
    const previous = lastPlayed.get(effect);
    if (previous !== undefined && timestamp - previous < minGapMs) return false;
    const audio = getContext();
    if (!audio) return false;
    lastPlayed.set(effect, timestamp);
    try {
      synthEffect(audio, effect);
      return true;
    } catch {
      return false;
    }
  }

  function dispose() {
    const current = ctx;
    ctx = null;
    lastPlayed.clear();
    if (current) void Promise.resolve(current.close?.()).catch(() => {});
  }

  return { isEnabled, setEnabled, toggle, play, dispose };
}

export const classroomSfx = createSoundEffects();
