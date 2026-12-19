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

/** Cute animated pastel storybook squirrel holding a lavender-capped acorn in a mini flower patch. */
export function CuteSquirrelAccent({ className = '', style }: AccentProps) {
  return (
    <svg
      viewBox="0 0 164 126"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Soft pastel meadow hillock */}
      <path
        d="M 6 116 Q 48 97 96 107 Q 130 113 158 106 L 158 126 L 6 126 Z"
        style={{ fill: 'var(--studio-blush)', stroke: 'none', opacity: 0.75 }}
      />
      <path
        d="M 8 115 Q 48 97 96 107 Q 130 113 156 106"
        style={{ fill: 'none', stroke: 'var(--studio-border-pink)', strokeWidth: 1.4 }}
      />

      {/* Tiny animated pastel sparkles */}
      <g className="studio-sparkle-pulse">
        <path
          d="M 118 28 L 120 33 L 125 35 L 120 37 L 118 42 L 116 37 L 111 35 L 116 33 Z"
          style={{ fill: 'var(--studio-pink-strong)', stroke: 'none' }}
        />
        <circle cx="131" cy="48" r="2.2" style={{ fill: 'var(--studio-lilac-deep)', opacity: 0.65 }} />
        <circle cx="26" cy="24" r="1.9" style={{ fill: 'var(--studio-pink)', opacity: 0.75 }} />
      </g>

      {/* Fluffy curled wagging tail */}
      <g className="studio-squirrel-tail">
        <path
          d="M 59 95 C 31 99, 14 83, 15 58 C 16 34, 30 19, 49 20 C 63 21, 70 33, 66 47 C 63 58, 52 63, 46 61 C 42 72, 47 80, 62 82 Z"
          fill="#E0A182"
          stroke="#724F60"
          strokeWidth={1.6}
        />
        <path
          d="M 48 28 C 34 29, 25 42, 26 58 C 27 72, 36 82, 50 86"
          fill="none"
          stroke="#FFF4EB"
          strokeWidth={5.5}
          opacity={0.72}
        />
        <path
          d="M 54 36 C 60 39, 59 49, 50 51"
          fill="none"
          stroke="#9E6E5D"
          strokeWidth={1.35}
        />
      </g>

      {/* Squirrel body, paws, acorn & animated head */}
      <g className="studio-squirrel-body">
        {/* Back foot peeking behind */}
        <ellipse cx="89" cy="105" rx="7" ry="4" fill="#D49375" stroke="#724F60" strokeWidth={1.4} />

        {/* Plump sitting body */}
        <path
          d="M 55 88 C 53 70, 61 58, 75 58 C 90 58, 97 71, 95 88 C 93 100, 85 106, 73 106 C 61 106, 56 100, 55 88 Z"
          fill="#E5A98C"
          stroke="#724F60"
          strokeWidth={1.6}
        />

        {/* Cozy cream tummy patch */}
        <ellipse cx="82" cy="86" rx="10.5" ry="15" fill="#FFF6EE" />

        {/* Cute sitting haunch & front foot */}
        <path
          d="M 56 90 C 56 81, 66 79, 73 86 C 77 91, 76 100, 69 103"
          fill="#DF9F81"
          stroke="#724F60"
          strokeWidth={1.4}
        />
        <ellipse cx="75" cy="105" rx="8.5" ry="4.4" fill="#EBB49A" stroke="#724F60" strokeWidth={1.45} />
        <path d="M 79 104 L 81 106 M 81.5 103 L 83 105" stroke="#724F60" strokeWidth={1} />

        {/* Adorable round head */}
        <g className="studio-squirrel-head">
          {/* Far ear */}
          <path
            d="M 84 34 C 86 20, 97 18, 98 30 C 98 36, 93 40, 88 40 Z"
            fill="#DC9D7E"
            stroke="#724F60"
            strokeWidth={1.5}
          />
          <path
            d="M 87 33 C 88 24, 94 24, 95 31 C 95 34, 91 36, 89 36 Z"
            style={{ fill: 'var(--studio-pink)', stroke: 'none' }}
          />

          {/* Near perky ear */}
          <g className="studio-squirrel-ear">
            <path
              d="M 60 36 C 56 20, 69 16, 74 29 C 76 35, 71 40, 64 40 Z"
              fill="#E5A98C"
              stroke="#724F60"
              strokeWidth={1.5}
            />
            <path
              d="M 63 35 C 60 25, 68 23, 71 30 C 72 34, 68 37, 65 37 Z"
              style={{ fill: 'var(--studio-pink)', stroke: 'none' }}
            />
          </g>

          {/* Round cheeks & head */}
          <path
            d="M 56 50 C 56 35, 67 28, 80 29 C 94 30, 103 39, 102 51 C 101 62, 92 68, 79 68 C 64 68, 56 61, 56 50 Z"
            fill="#E9B094"
            stroke="#724F60"
            strokeWidth={1.6}
          />

          {/* Soft cream lower muzzle & fluffy forehead tuft */}
          <ellipse cx="89" cy="57" rx="10.5" ry="7.2" fill="#FFF6EE" opacity={0.9} />
          <path d="M 75 29 Q 78 25 81 29 Q 84 26 85 30" fill="#E9B094" stroke="#724F60" strokeWidth={1.2} />

          {/* Tiny pastel blossom tucked behind the ear */}
          <g transform="translate(65, 35)">
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-4.2"
                rx="2.3"
                ry="3.6"
                transform={`rotate(${deg})`}
                style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)', strokeWidth: 0.7 }}
              />
            ))}
            <circle cx="0" cy="0" r="2" style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)', strokeWidth: 0.7 }} />
          </g>

          {/* Expressive glossy blinking eyes */}
          <g className="studio-squirrel-eyes">
            <circle cx="74" cy="49" r="4.3" fill="#3A2347" />
            <circle cx="72.5" cy="47.4" r="1.55" fill="#FFFFFF" />
            <circle cx="75.6" cy="50.6" r="0.7" fill="#FFFFFF" />

            <circle cx="92" cy="48.5" r="3.9" fill="#3A2347" />
            <circle cx="90.7" cy="47.1" r="1.4" fill="#FFFFFF" />
            <circle cx="93.3" cy="50" r="0.65" fill="#FFFFFF" />
          </g>

          {/* Soft rosy cheeks */}
          <ellipse cx="66.5" cy="56" rx="4.6" ry="2.7" style={{ fill: 'var(--studio-pink-strong)', opacity: 0.42 }} />
          <ellipse cx="97.5" cy="55" rx="3.7" ry="2.3" style={{ fill: 'var(--studio-pink-strong)', opacity: 0.4 }} />

          {/* Cute rose button nose & sweet smile */}
          <ellipse cx="85" cy="53.5" rx="2.5" ry="1.8" style={{ fill: 'var(--studio-rose)' }} />
          <path
            d="M 80.8 57.6 Q 82.9 60.2 85 57.6 Q 87.1 60.2 89.2 57.6"
            fill="none"
            stroke="#724F60"
            strokeWidth={1.35}
          />

          {/* Dainty whiskers */}
          <path
            d="M 60 54 L 54 53 M 60.5 57.5 L 54.5 58.5"
            fill="none"
            stroke="#724F60"
            strokeWidth={1}
            opacity={0.7}
          />
        </g>

        {/* Sweet pastel acorn with lavender scalloped cap */}
        <g transform="rotate(-8 97 80)">
          <ellipse cx="97" cy="82.5" rx="6.6" ry="7.6" fill="#ECC39B" stroke="#724F60" strokeWidth={1.4} />
          <ellipse cx="94.8" cy="80.5" rx="1.6" ry="2.8" fill="#FFFFFF" opacity={0.55} />
          <path
            d="M 89.4 77.5 C 90 70.8, 104 70.8, 104.6 77.5 Q 100.8 79.8 97 78.6 Q 93.2 79.8 89.4 77.5 Z"
            style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)', strokeWidth: 1.3 }}
          />
          <path
            d="M 97 71.8 Q 98 68 100.5 67"
            fill="none"
            style={{ stroke: 'var(--studio-lilac-deep)', strokeWidth: 1.4 }}
          />
        </g>

        {/* Cozy little paws hugging the acorn */}
        <ellipse
          cx="87"
          cy="81.5"
          rx="5.6"
          ry="3.7"
          transform="rotate(-12 87 81.5)"
          fill="#E9B094"
          stroke="#724F60"
          strokeWidth={1.4}
        />
        <ellipse
          cx="103"
          cy="80.5"
          rx="4.4"
          ry="3.2"
          transform="rotate(14 103 80.5)"
          fill="#DF9F81"
          stroke="#724F60"
          strokeWidth={1.4}
        />
      </g>

      {/* Blooming pastel wildflowers tucked around the squirrel */}
      <g className="studio-flower-sway">
        {/* Left blush flower & leaf */}
        <path
          d="M 27 115 C 20 113, 19 107, 25 106 C 28 109, 29 112, 27 115 Z"
          style={{ fill: 'var(--studio-lavender-soft)', stroke: 'var(--studio-lilac-deep)', strokeWidth: 0.9 }}
        />
        <g transform="translate(31, 106)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-4.5"
              rx="2.6"
              ry="4"
              transform={`rotate(${deg})`}
              style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)', strokeWidth: 0.85, fillOpacity: 0.9 }}
            />
          ))}
          <circle cx="0" cy="0" r="2.2" style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)', strokeWidth: 0.8 }} />
        </g>

        {/* Center-left tiny lavender bloom */}
        <g transform="translate(50, 112)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-3.2"
              rx="1.9"
              ry="2.9"
              transform={`rotate(${deg})`}
              style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)', strokeWidth: 0.75 }}
            />
          ))}
          <circle cx="0" cy="0" r="1.5" style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)', strokeWidth: 0.7 }} />
        </g>

        {/* Right pastel floral cluster */}
        <path
          d="M 118 114 C 122 106, 130 100, 138 99"
          fill="none"
          style={{ stroke: 'var(--studio-lilac-deep)', strokeWidth: 1.1 }}
        />
        <path
          d="M 124 111 C 129 115, 135 113, 134 108 C 130 108, 127 109, 124 111 Z"
          style={{ fill: 'var(--studio-lavender-soft)', stroke: 'var(--studio-lilac-deep)', strokeWidth: 0.9 }}
        />
        <g transform="translate(120, 105)">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-4.8"
              rx="2.5"
              ry="4.3"
              transform={`rotate(${deg})`}
              style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)', strokeWidth: 0.85, fillOpacity: 0.92 }}
            />
          ))}
          <circle cx="0" cy="0" r="2.3" style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)', strokeWidth: 0.8 }} />
        </g>
        <g transform="translate(141, 101)">
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-4"
              rx="2.3"
              ry="3.6"
              transform={`rotate(${deg})`}
              style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)', strokeWidth: 0.8, fillOpacity: 0.9 }}
            />
          ))}
          <circle cx="0" cy="0" r="1.9" style={{ fill: '#FFF9FC', stroke: 'var(--studio-rose)', strokeWidth: 0.75 }} />
        </g>
        <circle cx="106" cy="113" r="2.4" style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)', strokeWidth: 0.8 }} />
      </g>
    </svg>
  );
}

/** Lush pastel flower bouquet for gently filling empty column pockets and card corners. */
export function FlowerBouquetAccent({ className = '', style }: AccentProps) {
  return (
    <svg
      viewBox="0 0 140 108"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      strokeWidth={1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Delicate curved stems */}
      <path d="M 32 98 C 40 76, 48 56, 54 34" fill="none" style={{ stroke: 'var(--studio-lilac-deep)' }} />
      <path d="M 52 98 C 66 78, 82 62, 102 44" fill="none" style={{ stroke: 'var(--studio-lilac-deep)' }} />
      <path d="M 42 98 C 34 82, 24 72, 18 58" fill="none" style={{ stroke: 'var(--studio-pink-strong)' }} />
      <path d="M 62 98 C 82 88, 104 82, 124 74" fill="none" style={{ stroke: 'var(--studio-lilac-deep)' }} />

      {/* Soft pastel leaves */}
      <path
        d="M 41 72 C 30 68, 28 58, 39 58 C 43 63, 43 68, 41 72 Z"
        style={{ fill: 'var(--studio-lavender-soft)', stroke: 'var(--studio-lilac-deep)' }}
      />
      <path
        d="M 74 71 C 82 78, 93 74, 91 65 C 83 65, 78 67, 74 71 Z"
        style={{ fill: 'var(--studio-blush)', stroke: 'var(--studio-pink-strong)' }}
      />
      <path
        d="M 88 85 C 94 93, 105 91, 105 82 C 98 81, 92 82, 88 85 Z"
        style={{ fill: 'var(--studio-lavender-soft)', stroke: 'var(--studio-lilac-deep)' }}
      />

      {/* Main blush rose blossom */}
      <g transform="translate(55, 34)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-9.5"
            rx="5.2"
            ry="8.2"
            transform={`rotate(${deg})`}
            style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)', fillOpacity: 0.88 }}
          />
        ))}
        <circle cx="0" cy="0" r="4.2" style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)' }} />
        <circle cx="0" cy="0" r="1.4" style={{ fill: '#fff', stroke: 'none', opacity: 0.9 }} />
      </g>

      {/* Secondary 6-petal lavender blossom */}
      <g transform="translate(101, 44)">
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-8"
            rx="4"
            ry="7"
            transform={`rotate(${deg})`}
            style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)', fillOpacity: 0.9 }}
          />
        ))}
        <circle cx="0" cy="0" r="3.6" style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)' }} />
      </g>

      {/* Small side pink blossom */}
      <g transform="translate(21, 56)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-5.5"
            rx="3.1"
            ry="4.9"
            transform={`rotate(${deg})`}
            style={{ fill: 'var(--studio-blush-deep)', stroke: 'var(--studio-rose)', fillOpacity: 0.9 }}
          />
        ))}
        <circle cx="0" cy="0" r="2.4" style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)' }} />
      </g>

      {/* Dainty low cream-pink blossom */}
      <g transform="translate(121, 73)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-5"
            rx="2.8"
            ry="4.4"
            transform={`rotate(${deg})`}
            style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)', fillOpacity: 0.82 }}
          />
        ))}
        <circle cx="0" cy="0" r="2.1" style={{ fill: '#FFF9FC', stroke: 'var(--studio-rose)' }} />
      </g>

      {/* Tiny buds */}
      <circle cx="76" cy="24" r="3" style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)' }} />
      <circle cx="84" cy="28" r="2.2" style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)' }} />
      <circle cx="69" cy="64" r="2.6" style={{ fill: 'var(--studio-blush-deep)', stroke: 'var(--studio-rose)' }} />
    </svg>
  );
}

/** Graceful horizontal floral vine for filling empty header strips and section gaps. */
export function FloralVineAccent({ className = '', style }: AccentProps) {
  return (
    <svg
      viewBox="0 0 280 42"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      strokeWidth={1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M 8 24 C 46 10, 86 34, 134 21 C 180 9, 224 31, 272 19"
        fill="none"
        style={{ stroke: 'var(--studio-border-lavender)', strokeWidth: 1.5 }}
      />
      {/* Leaves along the vine */}
      <path
        d="M 38 19 C 35 11, 43 8, 49 14 C 46 18, 42 19, 38 19 Z"
        style={{ fill: 'var(--studio-lavender-soft)', stroke: 'var(--studio-lilac-deep)' }}
      />
      <path
        d="M 96 26 C 102 33, 110 31, 108 24 C 103 23, 99 24, 96 26 Z"
        style={{ fill: 'var(--studio-blush)', stroke: 'var(--studio-pink-strong)' }}
      />
      <path
        d="M 164 17 C 161 9, 170 7, 175 13 C 172 17, 168 18, 164 17 Z"
        style={{ fill: 'var(--studio-lavender-soft)', stroke: 'var(--studio-lilac-deep)' }}
      />
      <path
        d="M 224 25 C 230 32, 238 30, 236 23 C 231 22, 227 23, 224 25 Z"
        style={{ fill: 'var(--studio-blush)', stroke: 'var(--studio-pink-strong)' }}
      />

      {/* Four varied pastel blossoms along the vine */}
      {[
        { x: 24, y: 20, pink: true, s: 0.78 },
        { x: 76, y: 24, pink: false, s: 0.92 },
        { x: 140, y: 20, pink: true, s: 1.0 },
        { x: 198, y: 22, pink: false, s: 0.86 },
        { x: 254, y: 20, pink: true, s: 0.76 },
      ].map((b, idx) => (
        <g key={idx} transform={`translate(${b.x}, ${b.y}) scale(${b.s})`}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-5.5"
              rx="3.1"
              ry="4.9"
              transform={`rotate(${deg})`}
              style={{
                fill: b.pink ? 'var(--studio-pink)' : 'var(--studio-lavender)',
                stroke: b.pink ? 'var(--studio-rose)' : 'var(--studio-lilac-deep)',
                fillOpacity: 0.88,
              }}
            />
          ))}
          <circle
            cx="0"
            cy="0"
            r="2.4"
            style={{
              fill: b.pink ? 'var(--studio-lavender)' : 'var(--studio-pink)',
              stroke: b.pink ? 'var(--studio-lilac-deep)' : 'var(--studio-rose)',
            }}
          />
        </g>
      ))}
      <circle cx="54" cy="18" r="2.1" style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)' }} />
      <circle cx="116" cy="24" r="2.1" style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)' }} />
      <circle cx="176" cy="18" r="2.1" style={{ fill: 'var(--studio-pink)', stroke: 'var(--studio-rose)' }} />
      <circle cx="232" cy="24" r="2" style={{ fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)' }} />
    </svg>
  );
}

/** Soft pastel flower meadow band for gently filling empty bottom workspace space. */
export function FlowerMeadowStrip({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none flex items-end justify-between gap-3 select-none ${className}`}>
      <div className="flex items-end gap-1.5">
        <FlowerBouquetAccent className="w-28 h-22 opacity-75" />
        <FloralSprigAccent className="w-24 h-16 -ml-4 opacity-70" />
        <FlowerAccent className="w-6 h-6 mb-2 opacity-80" />
        <LavenderBlossomAccent className="w-7 h-7 mb-1.5 opacity-80" />
        <MiniButterflyAccent className="studio-butterfly-float-alt w-7 h-6 mb-7 -ml-2 opacity-85" />
      </div>
      <div className="hidden md:flex items-center gap-2.5 mb-2 opacity-80">
        <FlowerAccent className="w-5 h-5 opacity-80" />
        <FloralVineAccent className="w-56 h-9" />
        <SwallowtailButterflyAccent className="studio-butterfly-float w-9 h-8 opacity-85" />
        <FloralVineAccent className="w-40 h-8 hidden xl:block -scale-x-100" />
        <LavenderBlossomAccent className="w-5 h-5 opacity-80" />
      </div>
      <div className="flex items-end gap-1.5">
        <ButterflyAccent className="studio-butterfly-float w-9 h-8 mb-7 -mr-2 opacity-80" />
        <FlowerAccent className="w-6 h-6 mb-2 opacity-75" />
        <LavenderBlossomAccent className="w-7 h-7 mb-1.5 opacity-80" />
        <FloralSprigAccent className="w-24 h-16 -mr-4 -scale-x-100 opacity-70" />
        <FlowerBouquetAccent className="w-28 h-22 -scale-x-100 opacity-75" />
      </div>
    </div>
  );
}

/** Graceful pastel swallowtail butterfly variant for extra visual variety. */
export function SwallowtailButterflyAccent({ className = '', style }: AccentProps) {
  const upper = { fill: 'var(--studio-blush-deep)', stroke: 'var(--studio-rose)' };
  const lower = { fill: 'var(--studio-lavender)', stroke: 'var(--studio-lilac-deep)' };
  return (
    <svg
      viewBox="0 0 68 62"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={style}
      strokeWidth={1.15}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M34 26 C26 7, 6 3, 4 17 C2 28, 17 32, 34 29 Z" style={upper} />
      <path d="M34 26 C42 7, 62 3, 64 17 C66 28, 51 32, 34 29 Z" style={upper} />
      <path d="M34 30 C22 31, 11 38, 15 48 C18 54, 21 52, 20 58 C25 56, 31 47, 34 34 Z" style={lower} />
      <path d="M34 30 C46 31, 57 38, 53 48 C50 54, 47 52, 48 58 C43 56, 37 47, 34 34 Z" style={lower} />
      <circle cx="15" cy="17" r="2.6" style={{ fill: '#fff', stroke: 'none', opacity: 0.85 }} />
      <circle cx="53" cy="17" r="2.6" style={{ fill: '#fff', stroke: 'none', opacity: 0.85 }} />
      <circle cx="21" cy="41" r="1.8" style={{ fill: 'var(--studio-pink)', stroke: 'none', opacity: 0.9 }} />
      <circle cx="47" cy="41" r="1.8" style={{ fill: 'var(--studio-pink)', stroke: 'none', opacity: 0.9 }} />
      <ellipse cx="34" cy="31" rx="1.6" ry="10.5" style={{ fill: 'var(--studio-plum-secondary)', stroke: 'none' }} />
      <path
        d="M34 20 C32 13, 28 9, 25 7 M34 20 C36 13, 40 9, 43 7"
        style={{ fill: 'none', stroke: 'var(--studio-plum-secondary)' }}
      />
    </svg>
  );
}

/** Richer floral & twin-butterfly horizontal divider. */
export function FloralGarlandDivider({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-2.5 ${className}`}>
      <span className="h-px flex-1 bg-[var(--studio-border-pink)]" />
      <FlowerAccent className="w-4 h-4 opacity-80" />
      <MiniButterflyAccent className="w-6 h-5 -rotate-12 opacity-85" />
      <LavenderBlossomAccent className="w-5 h-5 opacity-85" />
      <FlowerAccent className="w-5 h-5 opacity-90" />
      <LavenderBlossomAccent className="w-5 h-5 opacity-85" />
      <MiniButterflyAccent className="w-6 h-5 rotate-12 opacity-85" />
      <FlowerAccent className="w-4 h-4 opacity-80" />
      <span className="h-px flex-1 bg-[var(--studio-border-pink)]" />
    </div>
  );
}

/**
 * Ambient pastel background flowers & gently drifting butterflies rendered behind workspace cards.
 * Purely decorative, click-through, and theme-aware so it softens empty background spaces everywhere.
 */
export function StudioFloralBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
    >
      {/* Upper corners & margins */}
      <FlowerBouquetAccent className="absolute -top-2 -left-4 w-44 h-36 opacity-[0.26]" />
      <SwallowtailButterflyAccent className="studio-butterfly-float absolute top-14 left-[18%] w-12 h-11 opacity-[0.30]" />
      <FlowerAccent className="absolute top-24 left-[5%] w-11 h-11 opacity-[0.22]" />
      <FloralSprigAccent className="absolute top-6 right-[8%] w-40 h-28 -scale-x-100 opacity-[0.26]" />
      <MiniButterflyAccent className="studio-butterfly-float-alt absolute top-20 right-[22%] w-10 h-9 opacity-[0.32]" />
      <LavenderBlossomAccent className="absolute top-36 right-[3%] w-14 h-14 opacity-[0.24]" />

      {/* Upper-middle soft background drift */}
      <ButterflyAccent className="studio-butterfly-float-alt absolute top-[26%] left-[2%] w-14 h-12 opacity-[0.26]" />
      <FlowerAccent className="absolute top-[30%] left-[44%] w-14 h-14 opacity-[0.15]" />
      <FloralSprigAccent className="absolute top-[28%] right-[1%] w-36 h-24 opacity-[0.24]" />
      <MiniButterflyAccent className="studio-butterfly-float absolute top-[34%] right-[32%] w-9 h-8 opacity-[0.22]" />

      {/* Mid-page background florals & butterflies */}
      <FlowerBouquetAccent className="absolute top-[48%] -left-5 w-44 h-36 opacity-[0.24]" />
      <LavenderBlossomAccent className="absolute top-[52%] left-[28%] w-16 h-16 opacity-[0.15]" />
      <SwallowtailButterflyAccent className="studio-butterfly-float absolute top-[50%] right-[12%] w-14 h-12 opacity-[0.26]" />
      <FlowerAccent className="absolute top-[56%] right-[4%] w-12 h-12 opacity-[0.24]" />

      {/* Lower-page background florals & butterflies */}
      <MiniButterflyAccent className="studio-butterfly-float-alt absolute top-[72%] left-[12%] w-11 h-10 opacity-[0.28]" />
      <FloralSprigAccent className="absolute top-[74%] left-[42%] w-36 h-24 opacity-[0.17]" />
      <FlowerBouquetAccent className="absolute top-[70%] -right-4 w-44 h-36 -scale-x-100 opacity-[0.24]" />
      <ButterflyAccent className="studio-butterfly-float absolute top-[82%] right-[24%] w-12 h-11 opacity-[0.26]" />

      {/* Soft lower corners */}
      <LavenderBlossomAccent className="absolute bottom-20 left-[4%] w-14 h-14 opacity-[0.25]" />
      <FlowerAccent className="absolute bottom-24 right-[6%] w-12 h-12 opacity-[0.24]" />
    </div>
  );
}
