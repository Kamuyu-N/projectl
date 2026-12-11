import React from 'react';

/**
 * Subtle decorative accents (butterfly, flower, open book).
 * All colors come from the theme tokens so they follow the selected palette.
 * Purely decorative: hidden from assistive tech.
 */

interface AccentProps {
  className?: string;
  style?: React.CSSProperties;
}

export function ButterflyAccent({ className = '', style }: AccentProps) {
  const upper = { fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)' };
  const lower = { fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)' };
  return (
    <svg
      viewBox="0 0 64 56"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      strokeWidth={1.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M32 26 C26 8, 8 2, 5 14 C3 24, 17 30, 32 28 Z" style={upper} />
      <path d="M32 26 C38 8, 56 2, 59 14 C61 24, 47 30, 32 28 Z" style={upper} />
      <path d="M32 29 C20 30, 9 36, 14 46 C20 54, 30 46, 32 32 Z" style={lower} />
      <path d="M32 29 C44 30, 55 36, 50 46 C44 54, 34 46, 32 32 Z" style={lower} />
      <circle cx="16" cy="14" r="2.4" style={{ fill: '#fff', stroke: 'none', opacity: 0.8 }} />
      <circle cx="48" cy="14" r="2.4" style={{ fill: '#fff', stroke: 'none', opacity: 0.8 }} />
      <ellipse cx="32" cy="30" rx="1.7" ry="10" style={{ fill: 'var(--studio-plum-secondary)', stroke: 'none' }} />
      <path
        d="M32 20 C30 13, 27 9, 24 7 M32 20 C34 13, 37 9, 40 7"
        style={{ fill: 'none', stroke: 'var(--studio-plum-secondary)' }}
      />
    </svg>
  );
}

export function FlowerAccent({ className = '', style }: AccentProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      strokeWidth={1.1}
    >
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx="24"
          cy="12"
          rx="6.5"
          ry="10"
          transform={`rotate(${deg} 24 24)`}
          style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)', fillOpacity: 0.85 }}
        />
      ))}
      <circle cx="24" cy="24" r="5" style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)' }} />
    </svg>
  );
}

export function BookAccent({ className = '', style }: AccentProps) {
  const page = { fill: 'var(--studio-surface)', stroke: 'var(--studio-lilac-deep)' };
  return (
    <svg
      viewBox="0 0 56 44"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M28 10 C20 6, 10 6, 4 9 L4 36 C10 33, 20 33, 28 37 Z" style={page} />
      <path d="M28 10 C36 6, 46 6, 52 9 L52 36 C46 33, 36 33, 28 37 Z" style={page} />
      <path d="M28 10 L28 37" style={{ fill: 'none', stroke: 'var(--studio-rose)' }} />
      <path
        d="M9 15 C14 13, 20 14, 24 16 M9 21 C14 19, 20 20, 24 22 M32 16 C36 14, 42 13, 47 15 M32 22 C36 20, 42 19, 47 21"
        style={{ fill: 'none', stroke: 'var(--studio-pink)' }}
      />
    </svg>
  );
}

/** Thin rule with a tiny flower in the middle — used sparingly under key headings. */
export function FlowerDivider({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-3 ${className}`}>
      <span className="h-px flex-1 bg-[var(--studio-border-pink)]" />
      <FlowerAccent className="w-5 h-5" />
      <span className="h-px flex-1 bg-[var(--studio-border-pink)]" />
    </div>
  );
}
