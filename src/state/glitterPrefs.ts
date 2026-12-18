import { useSyncExternalStore } from 'react';

/**
 * Cursor glitter-trail preferences (UI-only, persisted in this browser via localStorage).
 * Small external store so the trail canvas and the settings menu stay in sync instantly.
 */

export type GlitterLength = 'short' | 'medium' | 'long';
export type GlitterThickness = 'thin' | 'medium' | 'thick';
export type GlitterColorMode = 'pink' | 'lavender' | 'gold' | 'rainbow' | 'custom';
export type GlitterSoundVolume = 'soft' | 'medium' | 'loud';

export interface GlitterPrefs {
  enabled: boolean;
  length: GlitterLength;
  thickness: GlitterThickness;
  colorMode: GlitterColorMode;
  customColor: string;
  soundEnabled: boolean;
  soundVolume: GlitterSoundVolume;
}

const STORAGE_KEY = 'mykdp.glitterTrail.v1';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function defaultGlitterPrefs(): GlitterPrefs {
  return {
    // On by default, except when the device asks for reduced motion (user can still switch it on).
    enabled: !prefersReducedMotion(),
    length: 'medium',
    thickness: 'medium',
    colorMode: 'pink',
    customColor: '#D03A87',
    soundEnabled: false,
    soundVolume: 'medium',
  };
}

function load(): GlitterPrefs {
  const defaults = defaultGlitterPrefs();
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GlitterPrefs>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : defaults.enabled,
      length: (['short', 'medium', 'long'] as const).includes(parsed.length as GlitterLength)
        ? (parsed.length as GlitterLength)
        : defaults.length,
      thickness: (['thin', 'medium', 'thick'] as const).includes(parsed.thickness as GlitterThickness)
        ? (parsed.thickness as GlitterThickness)
        : defaults.thickness,
      colorMode: (['pink', 'lavender', 'gold', 'rainbow', 'custom'] as const).includes(
        parsed.colorMode as GlitterColorMode
      )
        ? (parsed.colorMode as GlitterColorMode)
        : defaults.colorMode,
      customColor: /^#[0-9a-fA-F]{6}$/.test(parsed.customColor ?? '') ? (parsed.customColor as string) : defaults.customColor,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : defaults.soundEnabled,
      soundVolume: (['soft', 'medium', 'loud'] as const).includes(parsed.soundVolume as GlitterSoundVolume)
        ? (parsed.soundVolume as GlitterSoundVolume)
        : defaults.soundVolume,
    };
  } catch {
    return defaults;
  }
}

let current: GlitterPrefs = load();
const listeners = new Set<() => void>();

export function getGlitterPrefs(): GlitterPrefs {
  return current;
}

export function setGlitterPrefs(patch: Partial<GlitterPrefs>): void {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Storage may be unavailable (private mode); the preference still applies for this session.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useGlitterPrefs(): GlitterPrefs {
  return useSyncExternalStore(subscribe, getGlitterPrefs, getGlitterPrefs);
}

/** Mix a hex color toward white (amount 0..1) for lighter sparkle highlights. */
export function lightenHex(hex: string, amount: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

export function glitterPalette(prefs: Pick<GlitterPrefs, 'colorMode' | 'customColor'>): string[] {
  switch (prefs.colorMode) {
    case 'pink':
      return ['#D03A87', '#EE6FAE', '#F9B1D3', '#FFFFFF', '#F28DBF'];
    case 'lavender':
      return ['#8F6FC4', '#B79DE6', '#D9CBF2', '#FFFFFF', '#A98BDD'];
    case 'gold':
      return ['#D9A21B', '#F2C94C', '#FBE29A', '#FFFFFF', '#E8B63A'];
    case 'rainbow':
      return ['#F28DBF', '#B79DE6', '#8FD3F4', '#9BE3B5', '#FBE29A', '#FFB88C'];
    case 'custom':
    default:
      return [
        prefs.customColor,
        lightenHex(prefs.customColor, 0.35),
        lightenHex(prefs.customColor, 0.65),
        '#FFFFFF',
      ];
  }
}

export const GLITTER_LENGTH_MS: Record<GlitterLength, number> = {
  short: 380,
  medium: 750,
  long: 1400,
};

export const GLITTER_SIZE_PX: Record<GlitterThickness, { min: number; max: number; spacing: number }> = {
  thin: { min: 1, max: 2.4, spacing: 7 },
  medium: { min: 2, max: 4.2, spacing: 5 },
  thick: { min: 3.5, max: 7.5, spacing: 4 },
};
