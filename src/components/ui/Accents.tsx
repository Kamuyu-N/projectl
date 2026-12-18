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

export function MiniButterflyAccent({ className = '', style }: AccentProps) {
  const upper = { fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)' };
  const lower = { fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)' };
  return (
    <svg
      viewBox="0 0 48 44"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      strokeWidth={1.15}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M24 22 C18 7, 4 5, 4 15 C4 23, 14 26, 24 24 Z" style={upper} />
      <path d="M24 22 C30 7, 44 5, 44 15 C44 23, 34 26, 24 24 Z" style={upper} />
      <path d="M24 25 C15 26, 8 32, 12 38 C17 43, 23 36, 24 27 Z" style={lower} />
      <path d="M24 25 C33 26, 40 32, 36 38 C31 43, 25 36, 24 27 Z" style={lower} />
      <circle cx="13" cy="15" r="1.8" style={{ fill: '#fff', stroke: 'none', opacity: 0.85 }} />
      <circle cx="35" cy="15" r="1.8" style={{ fill: '#fff', stroke: 'none', opacity: 0.85 }} />
      <ellipse cx="24" cy="25" rx="1.3" ry="7.5" style={{ fill: 'var(--studio-plum-secondary)', stroke: 'none' }} />
      <path
        d="M24 18 C22.5 13, 20.5 10, 18.5 8.5 M24 18 C25.5 13, 27.5 10, 29.5 8.5"
        style={{ fill: 'none', stroke: 'var(--studio-plum-secondary)' }}
      />
    </svg>
  );
}

export function LavenderBlossomAccent({ className = '', style }: AccentProps) {
  return (
    <svg
      viewBox="0 0 56 56"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      strokeWidth={1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M14 38 C6 36, 4 28, 12 24 C17 28, 18 34, 14 38 Z"
        style={{ fill: 'var(--studio-blush)', stroke: 'var(--studio-pink-strong)' }}
      />
      <path
        d="M42 38 C50 36, 52 28, 44 24 C39 28, 38 34, 42 38 Z"
        style={{ fill: 'var(--studio-blush)', stroke: 'var(--studio-pink-strong)' }}
      />
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <ellipse
          key={deg}
          cx="28"
          cy="15"
          rx="5.2"
          ry="9.5"
          transform={`rotate(${deg} 28 28)`}
          style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)', fillOpacity: 0.9 }}
        />
      ))}
      <circle cx="28" cy="28" r="5" style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)' }} />
      <circle cx="28" cy="28" r="1.8" style={{ fill: '#fff', stroke: 'none', opacity: 0.85 }} />
    </svg>
  );
}

export function FloralSprigAccent({ className = '', style }: AccentProps) {
  return (
    <svg
      viewBox="0 0 110 76"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      strokeWidth={1.15}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M12 66 C32 58, 52 44, 72 28 C82 20, 92 16, 100 14"
        style={{ fill: 'none', stroke: 'var(--studio-lilac-deep)' }}
      />
      <path
        d="M30 56 C24 47, 29 39, 39 42 C38 50, 34 54, 30 56 Z"
        style={{ fill: 'var(--studio-lavender-soft)', stroke: 'var(--studio-lilac-deep)' }}
      />
      <path
        d="M52 43 C58 51, 68 49, 68 40 C61 39, 56 41, 52 43 Z"
        style={{ fill: 'var(--studio-lavender-soft)', stroke: 'var(--studio-lilac-deep)' }}
      />
      <path
        d="M72 28 C67 19, 73 12, 82 15 C80 22, 76 26, 72 28 Z"
        style={{ fill: 'var(--studio-blush)', stroke: 'var(--studio-pink-strong)' }}
      />
      <g transform="translate(56, 32)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-8"
            rx="4.2"
            ry="6.8"
            transform={`rotate(${deg})`}
            style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)', fillOpacity: 0.88 }}
          />
        ))}
        <circle cx="0" cy="0" r="3.4" style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)' }} />
      </g>
      <g transform="translate(86, 18)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-5.5"
            rx="3"
            ry="4.8"
            transform={`rotate(${deg})`}
            style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)', fillOpacity: 0.9 }}
          />
        ))}
        <circle cx="0" cy="0" r="2.4" style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)' }} />
      </g>
      <circle cx="24" cy="60" r="3.5" style={{ fill: 'var(--studio-blush-deep)', stroke: 'var(--studio-rose)' }} />
      <circle cx="99" cy="14" r="2.5" style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)' }} />
    </svg>
  );
}

/** Thin rule with a delicate butterfly flanked by two tiny flowers. */
export function ButterflyDivider({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-2.5 ${className}`}>
      <span className="h-px flex-1 bg-[var(--studio-border-pink)]" />
      <FlowerAccent className="w-4 h-4 opacity-75" />
      <MiniButterflyAccent className="w-6 h-5 -rotate-6 opacity-90" />
      <FlowerAccent className="w-4 h-4 opacity-75" />
      <span className="h-px flex-1 bg-[var(--studio-border-pink)]" />
    </div>
  );
}
