import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import {
  setGlitterPrefs,
  useGlitterPrefs,
  glitterPalette,
  type GlitterColorMode,
  type GlitterLength,
  type GlitterSoundVolume,
  type GlitterThickness,
} from '../../state/glitterPrefs';
import { playGlitterPreviewBurst, unlockGlitterAudio } from '../../lib/audio/glitterSound';

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <div className="text-xs font-semibold text-[var(--studio-plum)] mb-1.5">{label}</div>
      <div
        role="radiogroup"
        aria-label={label}
        className="grid gap-1 p-1 rounded-2xl bg-[var(--studio-bg-soft)] border border-[var(--studio-border-pink)]"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.value)}
              className={`min-h-[40px] rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-white text-[var(--studio-rose)] shadow-xs border border-[var(--studio-border-pink)]'
                  : 'text-[var(--studio-plum-secondary)] hover:text-[var(--studio-plum)] border border-transparent'
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const COLOR_CHOICES: { mode: Exclude<GlitterColorMode, 'custom'>; label: string; swatch: string }[] = [
  { mode: 'pink', label: 'Pink', swatch: 'linear-gradient(135deg,#EE6FAE,#F9B1D3)' },
  { mode: 'lavender', label: 'Lavender', swatch: 'linear-gradient(135deg,#8F6FC4,#D9CBF2)' },
  { mode: 'gold', label: 'Gold', swatch: 'linear-gradient(135deg,#D9A21B,#FBE29A)' },
  {
    mode: 'rainbow',
    label: 'Pastel mix',
    swatch: 'linear-gradient(135deg,#F28DBF,#B79DE6,#8FD3F4,#9BE3B5,#FBE29A)',
  },
];

/** Top-right "Glitter" settings tab with a popover for the cursor sparkle trail. */
export function GlitterSettingsMenu() {
  const prefs = useGlitterPrefs();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const palette = glitterPalette(prefs);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`inline-flex items-center gap-2 px-3.5 min-h-[42px] rounded-2xl border text-sm font-medium cursor-pointer transition-colors ${
          open
            ? 'bg-[var(--studio-blush)] border-[var(--studio-pink-strong)] text-[var(--studio-rose)]'
            : 'bg-white border-[var(--studio-border-pink)] text-[var(--studio-plum)] hover:bg-[var(--studio-blush)]'
        }`}
      >
        <Sparkles className="w-4 h-4 text-[var(--studio-rose)]" />
        <span>Glitter</span>
        <span
          aria-hidden="true"
          className={`w-2 h-2 rounded-full ${prefs.enabled ? 'bg-[var(--studio-pink-strong)]' : 'bg-[var(--studio-border-lavender)]'}`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Glitter trail settings"
          className="absolute right-0 top-full mt-2 z-50 w-[min(21rem,calc(100vw-2rem))] max-h-[calc(100vh-5.5rem)] overflow-y-auto rounded-3xl bg-white border border-[var(--studio-border-pink)] shadow-2xl p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-editorial text-xl font-bold text-[var(--studio-plum)]">Glitter trail</div>
              <p className="text-xs text-[var(--studio-plum-muted)] mt-0.5">
                Sparkles follow your cursor. Move it around to preview.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close glitter settings"
              className="p-1.5 rounded-full text-[var(--studio-plum-muted)] hover:bg-[var(--studio-blush)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-pink)] cursor-pointer">
            <span className="text-sm font-semibold text-[var(--studio-plum)]">
              {prefs.enabled ? 'Glitter trail is on' : 'Glitter trail is off'}
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={prefs.enabled}
              onChange={(e) => {
                const next = e.target.checked;
                setGlitterPrefs({ enabled: next });
                if (next && prefs.soundEnabled) unlockGlitterAudio();
              }}
              className="w-5 h-5"
              aria-label="Turn glitter trail on or off"
            />
          </label>

          <div className={`space-y-4 transition-opacity ${prefs.enabled ? '' : 'opacity-50 pointer-events-none'}`}>
            <Segmented<GlitterLength>
              label="Trail length"
              value={prefs.length}
              onChange={(length) => setGlitterPrefs({ length })}
              options={[
                { value: 'short', label: 'Short' },
                { value: 'medium', label: 'Medium' },
                { value: 'long', label: 'Long' },
              ]}
            />

            <Segmented<GlitterThickness>
              label="Thickness"
              value={prefs.thickness}
              onChange={(thickness) => setGlitterPrefs({ thickness })}
              options={[
                { value: 'thin', label: 'Thin' },
                { value: 'medium', label: 'Medium' },
                { value: 'thick', label: 'Thick' },
              ]}
            />

            <div>
              <div className="text-xs font-semibold text-[var(--studio-plum)] mb-1.5">Color</div>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_CHOICES.map((c) => {
                  const active = prefs.colorMode === c.mode;
                  return (
                    <button
                      key={c.mode}
                      type="button"
                      onClick={() => setGlitterPrefs({ colorMode: c.mode })}
                      aria-pressed={active}
                      aria-label={c.label}
                      title={c.label}
                      className={`w-10 h-10 rounded-full border-2 cursor-pointer transition-transform hover:scale-105 ${
                        active ? 'border-[var(--studio-plum)] scale-105' : 'border-white shadow-sm'
                      }`}
                      style={{ background: c.swatch }}
                    />
                  );
                })}

                <label
                  title="Pick your own color"
                  className={`relative w-10 h-10 rounded-full border-2 cursor-pointer overflow-hidden flex items-center justify-center ${
                    prefs.colorMode === 'custom'
                      ? 'border-[var(--studio-plum)] scale-105'
                      : 'border-white shadow-sm'
                  }`}
                  style={{ background: prefs.colorMode === 'custom' ? prefs.customColor : 'var(--studio-bg-soft)' }}
                >
                  {prefs.colorMode !== 'custom' && (
                    <span className="text-lg leading-none text-[var(--studio-plum-secondary)]">+</span>
                  )}
                  <input
                    type="color"
                    aria-label="Custom glitter color"
                    value={prefs.customColor}
                    onChange={(e) => setGlitterPrefs({ colorMode: 'custom', customColor: e.target.value })}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                </label>
              </div>

              <div className="flex items-center gap-1.5 mt-3" aria-hidden="true">
                {palette.slice(0, 6).map((c, i) => (
                  <span
                    key={`${c}-${i}`}
                    className="w-3.5 h-3.5 rounded-full border border-black/10"
                    style={{ backgroundColor: c }}
                  />
                ))}
                <span className="text-[11px] text-[var(--studio-plum-muted)] ml-1">sparkle colors</span>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--studio-border-pink)] space-y-3">
              <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-lavender)] cursor-pointer">
                <span className="flex items-center gap-2 text-xs font-semibold text-[var(--studio-plum)]">
                  {prefs.soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[var(--studio-rose)] shrink-0" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[var(--studio-plum-muted)] shrink-0" />
                  )}
                  <span>{prefs.soundEnabled ? 'Glitter sound is on' : 'Glitter sound is off'}</span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={prefs.soundEnabled}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setGlitterPrefs({ soundEnabled: next });
                    if (next) {
                      unlockGlitterAudio();
                      playGlitterPreviewBurst(prefs.soundVolume);
                    }
                  }}
                  className="w-5 h-5"
                  aria-label="Turn glitter sound on or off"
                />
              </label>

              {prefs.soundEnabled && (
                <Segmented<GlitterSoundVolume>
                  label="Sound volume"
                  value={prefs.soundVolume}
                  onChange={(soundVolume) => {
                    setGlitterPrefs({ soundVolume });
                    unlockGlitterAudio();
                    playGlitterPreviewBurst(soundVolume);
                  }}
                  options={[
                    { value: 'soft', label: 'Soft' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'loud', label: 'Bright' },
                  ]}
                />
              )}
            </div>
          </div>

          <p className="text-[11px] text-[var(--studio-plum-muted)] leading-snug">
            Saved on this device. Shown for mouse and Apple Pencil hover; finger touches are left alone so
            scrolling and editing stay smooth.
          </p>
        </div>
      )}
    </div>
  );
}
