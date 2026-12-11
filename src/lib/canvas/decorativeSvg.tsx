import React from 'react';
import type { DecorativeLayer, ShapeLayer } from '../../types/studio';

export function DecorativeElementSvg({ layer }: { layer: DecorativeLayer }) {
  const w = Math.max(10, layer.width * 100);
  const h = Math.max(10, layer.height * 100);
  const stroke = Math.max(0.8, layer.strokeWidth * 1.4);
  const primary = layer.color || '#C85F85';
  const secondary = layer.secondaryColor || '#DDD1F0';

  switch (layer.decorativeKind) {
    case 'divider-floral':
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full overflow-visible" preserveAspectRatio="none">
          <line x1={8} y1={h / 2} x2={w / 2 - 26} y2={h / 2} stroke={primary} strokeWidth={stroke} strokeLinecap="round" />
          <line x1={w / 2 + 26} y1={h / 2} x2={w - 8} y2={h / 2} stroke={primary} strokeWidth={stroke} strokeLinecap="round" />
          <g transform={`translate(${w / 2}, ${h / 2})`}>
            <circle r={6} fill={secondary} stroke={primary} strokeWidth={stroke} />
            <ellipse cx={-14} cy={0} rx={7} ry={3.5} fill={secondary} stroke={primary} strokeWidth={stroke * 0.8} />
            <ellipse cx={14} cy={0} rx={7} ry={3.5} fill={secondary} stroke={primary} strokeWidth={stroke * 0.8} />
            <ellipse cx={0} cy={-10} rx={3.5} ry={6} fill={secondary} stroke={primary} strokeWidth={stroke * 0.8} />
            <ellipse cx={0} cy={10} rx={3.5} ry={6} fill={secondary} stroke={primary} strokeWidth={stroke * 0.8} />
          </g>
        </svg>
      );

    case 'corner-flourish':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <path
            d="M12 108 L12 24 Q12 12 24 12 L108 12"
            fill="none"
            stroke={primary}
            strokeWidth={stroke * 1.3}
            strokeLinecap="round"
          />
          <path
            d="M24 92 L24 32 Q24 24 32 24 L92 24"
            fill="none"
            stroke={secondary}
            strokeWidth={stroke}
            strokeLinecap="round"
          />
          <circle cx="24" cy="24" r="6" fill={primary} />
          <path d="M36 12 C48 2, 62 2, 72 12" fill="none" stroke={primary} strokeWidth={stroke * 0.9} />
          <path d="M12 36 C2 48, 2 62, 12 72" fill="none" stroke={primary} strokeWidth={stroke * 0.9} />
        </svg>
      );

    case 'star-cluster':
      return (
        <svg viewBox="0 0 160 80" className="w-full h-full">
          <path
            d="M80 8 L86 30 L108 36 L86 42 L80 64 L74 42 L52 36 L74 30 Z"
            fill={primary}
          />
          <path
            d="M36 24 L40 36 L52 40 L40 44 L36 56 L32 44 L20 40 L32 36 Z"
            fill={secondary}
            stroke={primary}
            strokeWidth="1"
          />
          <path
            d="M124 20 L127 30 L137 33 L127 36 L124 46 L121 36 L111 33 L121 30 Z"
            fill={secondary}
            stroke={primary}
            strokeWidth="1"
          />
          <circle cx="56" cy="18" r="3" fill={primary} opacity="0.7" />
          <circle cx="106" cy="56" r="3.5" fill={primary} opacity="0.7" />
        </svg>
      );

    case 'ribbon-banner':
      return (
        <svg viewBox="0 0 320 72" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M12 18 L52 18 L52 54 L12 54 L28 36 Z"
            fill={secondary}
            stroke={primary}
            strokeWidth={stroke}
          />
          <path
            d="M308 18 L268 18 L268 54 L308 54 L292 36 Z"
            fill={secondary}
            stroke={primary}
            strokeWidth={stroke}
          />
          <rect
            x="44"
            y="10"
            width="232"
            height="52"
            rx="10"
            fill="#FFFFFF"
            stroke={primary}
            strokeWidth={stroke * 1.1}
          />
          {layer.labelText && (
            <text
              x="160"
              y="42"
              textAnchor="middle"
              fill={primary}
              fontSize="18"
              fontFamily="Cormorant Garamond, serif"
              fontWeight="600"
            >
              {layer.labelText}
            </text>
          )}
        </svg>
      );

    case 'botanical-frame':
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
          <rect
            x={8}
            y={8}
            width={Math.max(4, w - 16)}
            height={Math.max(4, h - 16)}
            rx={18}
            fill="none"
            stroke={primary}
            strokeWidth={stroke}
          />
          <rect
            x={16}
            y={16}
            width={Math.max(4, w - 32)}
            height={Math.max(4, h - 32)}
            rx={12}
            fill="none"
            stroke={secondary}
            strokeWidth={stroke * 0.85}
            strokeDasharray="6 5"
          />
        </svg>
      );

    case 'writing-lines': {
      const spacingPx = Math.max(14, (layer.spacingIn ?? 0.32) * 100);
      const count = layer.rowCount ?? Math.max(1, Math.floor((h - 8) / spacingPx));
      const lines = Array.from({ length: count }, (_, i) => (i + 1) * spacingPx).filter((y) => y <= h);
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
          {lines.map((y, idx) => (
            <line
              key={idx}
              x1={0}
              y1={y}
              x2={w}
              y2={y}
              stroke={primary}
              strokeWidth={stroke * 0.7}
            />
          ))}
        </svg>
      );
    }

    case 'dot-grid': {
      const step = Math.max(12, (layer.spacingIn ?? 0.2) * 100);
      const cols = Math.min(80, Math.max(2, Math.floor(w / step)));
      const rows = Math.min(110, Math.max(2, Math.floor(h / step)));
      const dots: { x: number; y: number }[] = [];
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const cx = c * step + step * 0.3;
          const cy = r * step + step * 0.3;
          if (cx <= w - 2 && cy <= h - 2) dots.push({ x: cx, y: cy });
        }
      }
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full">
          {dots.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={Math.max(1.2, stroke * 0.9)} fill={primary} />
          ))}
        </svg>
      );
    }

    case 'checkbox-list': {
      const spacingPx = Math.max(20, (layer.spacingIn ?? 0.36) * 100);
      const count = layer.rowCount ?? Math.max(1, Math.floor((h - 8) / spacingPx));
      const items = Array.from({ length: count }, (_, i) => i * spacingPx + 14).filter(
        (y) => y + 14 <= h
      );
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
          {items.map((y, idx) => (
            <g key={idx}>
              <rect
                x={2}
                y={y - 10}
                width={15}
                height={15}
                rx={4}
                fill={secondary}
                fillOpacity={0.35}
                stroke={primary}
                strokeWidth={stroke * 0.9}
              />
              <line
                x1={26}
                y1={y + 4}
                x2={w - 4}
                y2={y + 4}
                stroke={primary}
                strokeWidth={stroke * 0.65}
                strokeOpacity={0.75}
              />
            </g>
          ))}
        </svg>
      );
    }

    case 'reflection-box':
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
          <rect
            x={3}
            y={3}
            width={Math.max(4, w - 6)}
            height={Math.max(4, h - 6)}
            rx={16}
            fill={secondary}
            fillOpacity={0.28}
            stroke={primary}
            strokeWidth={stroke}
          />
          {layer.labelText && (
            <text
              x={18}
              y={26}
              fill={primary}
              fontSize="14"
              fontFamily="Cormorant Garamond, serif"
              fontWeight="600"
            >
              {layer.labelText}
            </text>
          )}
        </svg>
      );

    case 'header-banner':
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
          <rect
            x={2}
            y={2}
            width={Math.max(4, w - 4)}
            height={Math.max(4, h - 4)}
            rx={h / 2}
            fill={secondary}
            stroke={primary}
            strokeWidth={stroke}
          />
          {layer.labelText && (
            <text
              x={w / 2}
              y={h / 2 + 5}
              textAnchor="middle"
              fill={primary}
              fontSize="15"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="600"
            >
              {layer.labelText}
            </text>
          )}
        </svg>
      );
  }
}

export function ShapeElementSvg({ layer }: { layer: ShapeLayer }) {
  const w = Math.max(10, layer.width * 100);
  const h = Math.max(10, layer.height * 100);
  const sw = Math.max(0, layer.strokeWidth * 1.38);
  const rx = Math.max(0, layer.borderRadius * 100);

  switch (layer.shapeKind) {
    case 'ellipse':
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
          <ellipse
            cx={w / 2}
            cy={h / 2}
            rx={Math.max(1, w / 2 - sw)}
            ry={Math.max(1, h / 2 - sw)}
            fill={layer.fill}
            stroke={sw > 0 ? layer.stroke : 'none'}
            strokeWidth={sw}
          />
        </svg>
      );
    case 'line':
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
          <line
            x1={2}
            y1={h / 2}
            x2={w - 2}
            y2={h / 2}
            stroke={layer.stroke || layer.fill}
            strokeWidth={Math.max(1.5, sw)}
            strokeLinecap="round"
          />
        </svg>
      );
    case 'arch': {
      const r = Math.min(w / 2 - sw, h * 0.55);
      const d = `M ${sw} ${h - sw} L ${sw} ${r + sw} A ${r} ${r} 0 0 1 ${w - sw} ${r + sw} L ${w - sw} ${h - sw} Z`;
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
          <path d={d} fill={layer.fill} stroke={sw > 0 ? layer.stroke : 'none'} strokeWidth={sw} />
        </svg>
      );
    }
    case 'frame':
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
          <rect
            x={sw / 2 + 2}
            y={sw / 2 + 2}
            width={Math.max(2, w - sw - 4)}
            height={Math.max(2, h - sw - 4)}
            rx={rx || 8}
            fill="none"
            stroke={layer.stroke || '#C85F85'}
            strokeWidth={Math.max(1.5, sw)}
          />
        </svg>
      );
    case 'rounded-rect':
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
          <rect
            x={sw / 2}
            y={sw / 2}
            width={Math.max(2, w - sw)}
            height={Math.max(2, h - sw)}
            rx={rx || 18}
            fill={layer.fill}
            stroke={sw > 0 ? layer.stroke : 'none'}
            strokeWidth={sw}
          />
        </svg>
      );
    case 'rectangle':
    default:
      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
          <rect
            x={sw / 2}
            y={sw / 2}
            width={Math.max(2, w - sw)}
            height={Math.max(2, h - sw)}
            rx={rx}
            fill={layer.fill}
            stroke={sw > 0 ? layer.stroke : 'none'}
            strokeWidth={sw}
          />
        </svg>
      );
  }
}
