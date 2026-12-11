import type {
  ArtworkAsset,
  CanvasLayer,
  DecorativeLayer,
  ImageLayer,
  ShapeLayer,
  TextLayer,
} from '../../types/studio';
import { loadHtmlImage } from '../image/analysis';

export interface RenderDocumentOptions {
  widthIn: number;
  heightIn: number;
  dpi: number;
  backgroundColor: string;
  layers: CanvasLayer[];
  assets: ArtworkAsset[];
  /** Optional override pixel dimensions (e.g. exact 1600x2560 for Kindle eBook) */
  exactWidthPx?: number;
  exactHeightPx?: number;
  pageNumberOverlay?: {
    text: string;
    position: 'bottom-center' | 'bottom-outer' | 'top-outer';
    isRightPage: boolean;
    fontFamily: string;
    fontSize: number;
    color: string;
    marginBottomIn: number;
    marginTopIn: number;
    marginOutsideIn: number;
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

async function drawImageLayer(
  ctx: CanvasRenderingContext2D,
  layer: ImageLayer,
  assets: ArtworkAsset[],
  w: number,
  h: number,
  pxPerIn: number
) {
  const asset = assets.find((a) => a.id === layer.assetId);
  if (!asset) return;
  const url = URL.createObjectURL(asset.originalBlob);
  try {
    const img = await loadHtmlImage(url);
    ctx.save();
    if (layer.borderRadius > 0) {
      drawRoundedRectPath(ctx, 0, 0, w, h, layer.borderRadius * pxPerIn);
      ctx.clip();
    }

    const filterParts: string[] = [];
    if (layer.filter === 'grayscale') filterParts.push('grayscale(100%)');
    if (layer.filter === 'bw-coloring') filterParts.push('grayscale(100%) contrast(185%) brightness(112%)');
    if (layer.filter === 'soft-warm') filterParts.push('sepia(18%) saturate(92%) brightness(103%)');
    if (layer.brightness !== 100) filterParts.push(`brightness(${layer.brightness}%)`);
    if (layer.contrast !== 100) filterParts.push(`contrast(${layer.contrast}%)`);
    ctx.filter = filterParts.join(' ') || 'none';

    const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const boxAspect = w / Math.max(1, h);

    if (layer.fit === 'fill') {
      ctx.drawImage(img, 0, 0, w, h);
    } else if (layer.fit === 'contain') {
      let dw = w;
      let dh = h;
      let dx = 0;
      let dy = 0;
      if (imgAspect > boxAspect) {
        dh = w / imgAspect;
        dy = (h - dh) / 2;
      } else {
        dw = h * imgAspect;
        dx = (w - dw) / 2;
      }
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      // cover
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (imgAspect > boxAspect) {
        sw = img.naturalHeight * boxAspect;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / boxAspect;
        sy = (img.naturalHeight - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    }
    ctx.restore();
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawShapeLayer(
  ctx: CanvasRenderingContext2D,
  layer: ShapeLayer,
  w: number,
  h: number,
  pxPerIn: number
) {
  const sw = layer.strokeWidth * (pxPerIn / 72);
  ctx.save();
  ctx.fillStyle = layer.fill;
  ctx.strokeStyle = layer.stroke;
  ctx.lineWidth = sw;

  if (layer.shapeKind === 'ellipse') {
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, Math.max(1, w / 2 - sw / 2), Math.max(1, h / 2 - sw / 2), 0, 0, Math.PI * 2);
    if (layer.fill !== 'transparent') ctx.fill();
    if (sw > 0) ctx.stroke();
  } else if (layer.shapeKind === 'line') {
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.lineCap = 'round';
    ctx.strokeStyle = layer.stroke || layer.fill;
    ctx.lineWidth = Math.max(1, sw);
    ctx.stroke();
  } else if (layer.shapeKind === 'arch') {
    const r = Math.min(w / 2 - sw, h * 0.55);
    ctx.beginPath();
    ctx.moveTo(sw / 2, h - sw / 2);
    ctx.lineTo(sw / 2, r + sw / 2);
    ctx.arc(w / 2, r + sw / 2, Math.max(1, w / 2 - sw / 2), Math.PI, 0, false);
    ctx.lineTo(w - sw / 2, h - sw / 2);
    ctx.closePath();
    if (layer.fill !== 'transparent') ctx.fill();
    if (sw > 0) ctx.stroke();
  } else if (layer.shapeKind === 'frame') {
    drawRoundedRectPath(ctx, sw / 2, sw / 2, Math.max(1, w - sw), Math.max(1, h - sw), Math.max(6, layer.borderRadius * pxPerIn));
    ctx.stroke();
  } else {
    const r = layer.shapeKind === 'rounded-rect' ? Math.max(0.18 * pxPerIn, layer.borderRadius * pxPerIn) : layer.borderRadius * pxPerIn;
    drawRoundedRectPath(ctx, sw / 2, sw / 2, Math.max(1, w - sw), Math.max(1, h - sw), r);
    if (layer.fill !== 'transparent') ctx.fill();
    if (sw > 0) ctx.stroke();
  }

  ctx.restore();
}

function drawDecorativeLayer(
  ctx: CanvasRenderingContext2D,
  layer: DecorativeLayer,
  w: number,
  h: number,
  pxPerIn: number
) {
  const sw = Math.max(1, layer.strokeWidth * (pxPerIn / 72));
  const primary = layer.color || '#C85F85';
  const secondary = layer.secondaryColor || '#DDD1F0';

  ctx.save();
  ctx.strokeStyle = primary;
  ctx.fillStyle = primary;
  ctx.lineWidth = sw;
  ctx.lineCap = 'round';

  switch (layer.decorativeKind) {
    case 'writing-lines': {
      const step = Math.max(10, (layer.spacingIn ?? 0.32) * pxPerIn);
      const count = layer.rowCount ?? Math.max(1, Math.floor((h - 4) / step));
      for (let i = 1; i <= count; i++) {
        const y = i * step;
        if (y > h) break;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      break;
    }

    case 'dot-grid': {
      const step = Math.max(8, (layer.spacingIn ?? 0.2) * pxPerIn);
      const radius = Math.max(1, sw * 0.7);
      for (let y = step * 0.3; y <= h - 2; y += step) {
        for (let x = step * 0.3; x <= w - 2; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'checkbox-list': {
      const step = Math.max(14, (layer.spacingIn ?? 0.36) * pxPerIn);
      const boxSz = Math.min(step * 0.52, 0.17 * pxPerIn);
      const count = layer.rowCount ?? Math.max(1, Math.floor((h - 4) / step));
      for (let i = 0; i < count; i++) {
        const y = i * step + boxSz;
        if (y + boxSz > h) break;
        drawRoundedRectPath(ctx, 2, y - boxSz * 0.65, boxSz, boxSz, boxSz * 0.25);
        ctx.save();
        ctx.globalAlpha *= 0.35;
        ctx.fillStyle = secondary;
        ctx.fill();
        ctx.restore();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(boxSz + 0.1 * pxPerIn, y + boxSz * 0.3);
        ctx.lineTo(w - 2, y + boxSz * 0.3);
        ctx.stroke();
      }
      break;
    }

    case 'reflection-box': {
      drawRoundedRectPath(ctx, sw, sw, Math.max(2, w - sw * 2), Math.max(2, h - sw * 2), 0.16 * pxPerIn);
      ctx.save();
      ctx.globalAlpha *= 0.28;
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.restore();
      ctx.stroke();
      if (layer.labelText) {
        ctx.font = `600 ${Math.round(13 * (pxPerIn / 72))}px "Cormorant Garamond", serif`;
        ctx.fillStyle = primary;
        ctx.fillText(layer.labelText, 0.18 * pxPerIn, 0.28 * pxPerIn);
      }
      break;
    }

    case 'header-banner': {
      drawRoundedRectPath(ctx, sw, sw, Math.max(2, w - sw * 2), Math.max(2, h - sw * 2), h / 2);
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.stroke();
      if (layer.labelText) {
        ctx.font = `600 ${Math.round(11.5 * (pxPerIn / 72))}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = primary;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(layer.labelText, w / 2, h / 2);
      }
      break;
    }

    case 'botanical-frame': {
      const inset1 = 0.08 * pxPerIn;
      const inset2 = 0.16 * pxPerIn;
      drawRoundedRectPath(ctx, inset1, inset1, Math.max(4, w - inset1 * 2), Math.max(4, h - inset1 * 2), 0.18 * pxPerIn);
      ctx.strokeStyle = primary;
      ctx.stroke();
      ctx.setLineDash([0.08 * pxPerIn, 0.06 * pxPerIn]);
      drawRoundedRectPath(ctx, inset2, inset2, Math.max(4, w - inset2 * 2), Math.max(4, h - inset2 * 2), 0.12 * pxPerIn);
      ctx.strokeStyle = secondary;
      ctx.stroke();
      break;
    }

    case 'ribbon-banner': {
      const padX = w * 0.14;
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.25);
      ctx.lineTo(padX, h * 0.25);
      ctx.lineTo(padX, h * 0.75);
      ctx.lineTo(0, h * 0.75);
      ctx.lineTo(padX * 0.45, h * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(w, h * 0.25);
      ctx.lineTo(w - padX, h * 0.25);
      ctx.lineTo(w - padX, h * 0.75);
      ctx.lineTo(w, h * 0.75);
      ctx.lineTo(w - padX * 0.45, h * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawRoundedRectPath(ctx, padX * 0.85, h * 0.12, w - padX * 1.7, h * 0.76, 0.1 * pxPerIn);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.stroke();

      if (layer.labelText) {
        ctx.font = `600 ${Math.round(13 * (pxPerIn / 72))}px "Cormorant Garamond", serif`;
        ctx.fillStyle = primary;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(layer.labelText, w / 2, h / 2);
      }
      break;
    }

    case 'star-cluster': {
      const drawStar = (cx: number, cy: number, outerR: number, fill: string) => {
        ctx.beginPath();
        const innerR = outerR * 0.24;
        ctx.moveTo(cx, cy - outerR);
        ctx.lineTo(cx + innerR, cy - innerR);
        ctx.lineTo(cx + outerR, cy);
        ctx.lineTo(cx + innerR, cy + innerR);
        ctx.lineTo(cx, cy + outerR);
        ctx.lineTo(cx - innerR, cy + innerR);
        ctx.lineTo(cx - outerR, cy);
        ctx.lineTo(cx - innerR, cy - innerR);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };
      drawStar(w * 0.5, h * 0.5, Math.min(w, h) * 0.42, primary);
      drawStar(w * 0.24, h * 0.56, Math.min(w, h) * 0.24, secondary);
      drawStar(w * 0.76, h * 0.44, Math.min(w, h) * 0.22, secondary);
      break;
    }

    case 'corner-flourish': {
      ctx.beginPath();
      ctx.moveTo(sw * 2, h - sw * 2);
      ctx.lineTo(sw * 2, h * 0.22);
      ctx.quadraticCurveTo(sw * 2, sw * 2, w * 0.22, sw * 2);
      ctx.lineTo(w - sw * 2, sw * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w * 0.2, h * 0.2, Math.min(w, h) * 0.06, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'divider-floral':
    default: {
      const midY = h / 2;
      const gap = Math.min(w * 0.16, 0.26 * pxPerIn);
      ctx.beginPath();
      ctx.moveTo(4, midY);
      ctx.lineTo(w / 2 - gap, midY);
      ctx.moveTo(w / 2 + gap, midY);
      ctx.lineTo(w - 4, midY);
      ctx.stroke();

      const r = Math.min(h * 0.22, 0.065 * pxPerIn);
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.ellipse(w / 2 - r * 2.1, midY, r * 1.1, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(w / 2 + r * 2.1, midY, r * 1.1, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w / 2, midY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  layer: TextLayer,
  w: number,
  h: number,
  pxPerIn: number
) {
  const ptToPx = pxPerIn / 72;
  ctx.save();

  if (layer.shadowColor && (layer.shadowBlur || layer.shadowOffsetX || layer.shadowOffsetY)) {
    ctx.shadowColor = layer.shadowColor;
    ctx.shadowBlur = (layer.shadowBlur ?? 0) * (pxPerIn / 96);
    ctx.shadowOffsetX = (layer.shadowOffsetX ?? 0) * (pxPerIn / 96);
    ctx.shadowOffsetY = (layer.shadowOffsetY ?? 0) * (pxPerIn / 96);
  }

  // Normalize into styled segments (either multi-font runs or single text)
  const segments =
    layer.runs && layer.runs.length > 0
      ? layer.runs.map((r) => ({
          text: r.text,
          fontFamily: r.fontFamily ?? layer.fontFamily,
          fontSizePx: (r.fontSize ?? layer.fontSize) * ptToPx,
          fontWeight: r.fontWeight ?? layer.fontWeight,
          fontStyle: r.fontStyle ?? layer.fontStyle,
          color: r.color ?? layer.color,
        }))
      : [
          {
            text: layer.text,
            fontFamily: layer.fontFamily,
            fontSizePx: layer.fontSize * ptToPx,
            fontWeight: layer.fontWeight,
            fontStyle: layer.fontStyle,
            color: layer.color,
          },
        ];

  // Tokenize into styled words preserving explicit newlines
  interface StyledToken {
    text: string;
    font: string;
    fontSizePx: number;
    color: string;
    width: number;
    isNewline?: boolean;
  }

  const tokens: StyledToken[] = [];
  for (const seg of segments) {
    const font = `${seg.fontStyle} ${seg.fontWeight} ${seg.fontSizePx}px "${seg.fontFamily}", serif`;
    ctx.font = font;
    const parts = seg.text.split(/(\n|\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (part === '\n') {
        tokens.push({ text: '', font, fontSizePx: seg.fontSizePx, color: seg.color, width: 0, isNewline: true });
      } else {
        const extraTracking = layer.letterSpacing ? seg.fontSizePx * layer.letterSpacing * part.length : 0;
        tokens.push({
          text: part,
          font,
          fontSizePx: seg.fontSizePx,
          color: seg.color,
          width: ctx.measureText(part).width + extraTracking,
        });
      }
    }
  }

  // Word-wrap styled tokens into lines
  const lines: { items: StyledToken[]; width: number; maxFontPx: number }[] = [];
  let currItems: StyledToken[] = [];
  let currW = 0;
  let currMaxFont = layer.fontSize * ptToPx;

  const flushLine = () => {
    lines.push({ items: currItems, width: currW, maxFontPx: currMaxFont });
    currItems = [];
    currW = 0;
    currMaxFont = layer.fontSize * ptToPx;
  };

  for (const tok of tokens) {
    if (tok.isNewline) {
      flushLine();
      continue;
    }
    const isWhitespace = /^\s+$/.test(tok.text);
    if (currItems.length > 0 && !isWhitespace && currW + tok.width > w) {
      flushLine();
    }
    if (currItems.length === 0 && isWhitespace) continue;
    currItems.push(tok);
    currW += tok.width;
    currMaxFont = Math.max(currMaxFont, tok.fontSizePx);
  }
  if (currItems.length > 0 || lines.length === 0) {
    flushLine();
  }

  const lineHeights = lines.map((ln) => ln.maxFontPx * layer.lineHeight);
  const totalHeight = lineHeights.reduce((a, b) => a + b, 0);

  let yCursor = 0;
  if (layer.verticalAlign === 'middle') {
    yCursor = Math.max(0, (h - totalHeight) / 2);
  } else if (layer.verticalAlign === 'bottom') {
    yCursor = Math.max(0, h - totalHeight);
  }

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  lines.forEach((line, idx) => {
    const lh = lineHeights[idx];
    const baselineY = yCursor + line.maxFontPx * 0.88;
    let xCursor = 0;
    if (layer.textAlign === 'center') {
      xCursor = (w - line.width) / 2;
    } else if (layer.textAlign === 'right') {
      xCursor = w - line.width;
    }

    for (const tok of line.items) {
      ctx.font = tok.font;
      ctx.fillStyle = tok.color;
      if (layer.outlineWidth && layer.outlineWidth > 0 && layer.outlineColor) {
        ctx.strokeStyle = layer.outlineColor;
        ctx.lineWidth = layer.outlineWidth * ptToPx * 2;
        ctx.lineJoin = 'round';
        ctx.strokeText(tok.text, xCursor, baselineY);
      }
      ctx.fillText(tok.text, xCursor, baselineY);
      xCursor += tok.width;
    }

    yCursor += lh;
  });

  ctx.restore();
}

/**
 * Renders a complete cover or interior page onto an offscreen HTMLCanvasElement at exact DPI.
 */
export async function renderDocumentToCanvas(
  opts: RenderDocumentOptions
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // continue
    }
  }

  const widthPx = opts.exactWidthPx ?? Math.max(1, Math.round(opts.widthIn * opts.dpi));
  const heightPx = opts.exactHeightPx ?? Math.max(1, Math.round(opts.heightIn * opts.dpi));
  const pxPerIn = widthPx / Math.max(0.1, opts.widthIn);

  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  // Base background
  ctx.fillStyle = opts.backgroundColor || '#FFFFFF';
  ctx.fillRect(0, 0, widthPx, heightPx);

  for (const layer of opts.layers) {
    if (!layer.visible) continue;

    const x = layer.x * pxPerIn;
    const y = layer.y * pxPerIn;
    const w = layer.width * pxPerIn;
    const h = layer.height * pxPerIn;

    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.translate(x + w / 2, y + h / 2);
    if (layer.rotation) {
      ctx.rotate((layer.rotation * Math.PI) / 180);
    }
    ctx.translate(-w / 2, -h / 2);

    if (layer.type === 'background') {
      if (layer.fillType === 'gradient') {
        const rad = (((layer.gradientAngle ?? 135) - 90) * Math.PI) / 180;
        const dx = Math.cos(rad) * w * 0.5;
        const dy = Math.sin(rad) * h * 0.5;
        const grad = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
        grad.addColorStop(0, layer.color);
        grad.addColorStop(1, layer.gradientEnd ?? '#F3EEFB');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      } else if (layer.fillType === 'image' && layer.assetId) {
        await drawImageLayer(
          ctx,
          {
            id: layer.id,
            name: layer.name,
            type: 'image',
            assetId: layer.assetId,
            x: 0,
            y: 0,
            width: layer.width,
            height: layer.height,
            rotation: 0,
            opacity: 1,
            locked: false,
            visible: true,
            fit: 'cover',
            filter: 'none',
            brightness: 100,
            contrast: 100,
            borderRadius: 0,
          },
          opts.assets,
          w,
          h,
          pxPerIn
        );
      } else {
        ctx.fillStyle = layer.color;
        ctx.fillRect(0, 0, w, h);
      }
    } else if (layer.type === 'image') {
      await drawImageLayer(ctx, layer, opts.assets, w, h, pxPerIn);
    } else if (layer.type === 'shape') {
      drawShapeLayer(ctx, layer, w, h, pxPerIn);
    } else if (layer.type === 'decorative') {
      drawDecorativeLayer(ctx, layer, w, h, pxPerIn);
    } else if (layer.type === 'text') {
      drawTextLayer(ctx, layer, w, h, pxPerIn);
    }

    ctx.restore();
  }

  // Optional Interior Page Numbering
  if (opts.pageNumberOverlay) {
    const pn = opts.pageNumberOverlay;
    ctx.save();
    ctx.font = `400 ${pn.fontSize * (pxPerIn / 72)}px "${pn.fontFamily}", serif`;
    ctx.fillStyle = pn.color;
    ctx.textBaseline = 'middle';
    const isTop = pn.position === 'top-outer';
    const py = isTop
      ? Math.max(0.28 * pxPerIn, pn.marginTopIn * 0.55 * pxPerIn)
      : heightPx - Math.max(0.28 * pxPerIn, pn.marginBottomIn * 0.55 * pxPerIn);
    let px = widthPx / 2;
    ctx.textAlign = 'center';
    if (pn.position === 'bottom-outer' || pn.position === 'top-outer') {
      if (pn.isRightPage) {
        px = widthPx - pn.marginOutsideIn * pxPerIn;
        ctx.textAlign = 'right';
      } else {
        px = pn.marginOutsideIn * pxPerIn;
        ctx.textAlign = 'left';
      }
    }
    ctx.fillText(pn.text, px, py);
    ctx.restore();
  }

  return canvas;
}

export async function renderDocumentToImageBlob(
  opts: RenderDocumentOptions,
  format: 'PNG' | 'JPEG' | 'WebP'
): Promise<Blob> {
  const canvas = await renderDocumentToCanvas(opts);
  const mime =
    format === 'PNG' ? 'image/png' : format === 'WebP' ? 'image/webp' : 'image/jpeg';
  const quality = format === 'PNG' ? undefined : 0.95;

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Browser could not encode ${format} image.`));
      },
      mime,
      quality
    );
  });
}
