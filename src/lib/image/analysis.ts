/**
 * Client-side image metadata analysis, thumbnail creation,
 * quantitative Laplacian-variance blur estimation, and WCAG color contrast utilities.
 */

export interface AnalyzedImageResult {
  widthPx: number;
  heightPx: number;
  thumbnailBlob: Blob;
  sharpnessScore: number;
}

export async function analyzeImageBlob(blob: Blob): Promise<AnalyzedImageResult> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await loadHtmlImage(objectUrl);
    const widthPx = img.naturalWidth || img.width || 1000;
    const heightPx = img.naturalHeight || img.height || 1000;

    // Generate lightweight thumbnail (max 420px longest side) while preserving originalBlob untouched
    const maxThumb = 420;
    const scale = Math.min(1, maxThumb / Math.max(widthPx, heightPx));
    const thumbW = Math.max(1, Math.round(widthPx * scale));
    const thumbH = Math.max(1, Math.round(heightPx * scale));

    const canvas = document.createElement('canvas');
    canvas.width = thumbW;
    canvas.height = thumbH;
    const ctx = canvas.getContext('2d');

    let sharpnessScore = 150;
    let thumbnailBlob: Blob = blob;

    if (ctx) {
      ctx.drawImage(img, 0, 0, thumbW, thumbH);
      sharpnessScore = computeLaplacianSharpness(ctx, thumbW, thumbH);
      thumbnailBlob = await new Promise<Blob>((resolve) => {
        canvas.toBlob(
          (b) => resolve(b ?? blob),
          blob.type === 'image/png' || blob.type === 'image/svg+xml' ? 'image/png' : 'image/jpeg',
          0.84
        );
      });
    }

    return {
      widthPx,
      heightPx,
      thumbnailBlob,
      sharpnessScore,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

/**
 * Computes discrete 2D Laplacian variance over downsampled grayscale luminance.
 * Very low variance (< 28) on photographic/detailed images indicates blurriness or soft upscaling.
 */
export function computeLaplacianSharpness(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): number {
  const sampleW = Math.min(width, 200);
  const sampleH = Math.min(height, 200);
  const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
  const gray = new Float32Array(sampleW * sampleH);

  for (let i = 0; i < sampleW * sampleH; i++) {
    const idx = i * 4;
    gray[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  }

  let sum = 0;
  let sumSq = 0;
  let count = 0;

  for (let y = 1; y < sampleH - 1; y++) {
    for (let x = 1; x < sampleW - 1; x++) {
      const c = y * sampleW + x;
      const lap =
        gray[c - sampleW] +
        gray[c + sampleW] +
        gray[c - 1] +
        gray[c + 1] -
        4 * gray[c];
      sum += lap;
      sumSq += lap * lap;
      count++;
    }
  }

  if (count === 0) return 100;
  const mean = sum / count;
  const variance = sumSq / count - mean * mean;
  return Number(Math.max(0, variance).toFixed(1));
}

/**
 * Parses a hex color (#RGB or #RRGGBB) to RGB tuple [0..255].
 */
export function hexToRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    return [
      parseInt(cleaned[0] + cleaned[0], 16) || 0,
      parseInt(cleaned[1] + cleaned[1], 16) || 0,
      parseInt(cleaned[2] + cleaned[2], 16) || 0,
    ];
  }
  if (cleaned.length >= 6) {
    return [
      parseInt(cleaned.slice(0, 2), 16) || 0,
      parseInt(cleaned.slice(2, 4), 16) || 0,
      parseInt(cleaned.slice(4, 6), 16) || 0,
    ];
  }
  return [62, 42, 61];
}

function channelToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/**
 * WCAG 2.1 contrast ratio between two hex colors (1.0 to 21.0).
 */
export function computeContrastRatio(fgHex: string, bgHex: string): number {
  const [r1, g1, b1] = hexToRgb(fgHex);
  const [r2, g2, b2] = hexToRgb(bgHex);
  const l1 = 0.2126 * channelToLinear(r1) + 0.7152 * channelToLinear(g1) + 0.0722 * channelToLinear(b1);
  const l2 = 0.2126 * channelToLinear(r2) + 0.7152 * channelToLinear(g2) + 0.0722 * channelToLinear(b2);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function suggestTagsFromFilename(filename: string): string[] {
  const base = filename.replace(/\.[^.]+$/, '');
  const tokens = base
    .split(/[\s_\-.]+/)
    .map((t) => t.toLowerCase().trim())
    .filter((t) => t.length >= 3 && !/^\d+$/.test(t) && !['img', 'image', 'png', 'jpg', 'jpeg', 'webp'].includes(t));
  return Array.from(new Set(tokens)).slice(0, 5);
}
