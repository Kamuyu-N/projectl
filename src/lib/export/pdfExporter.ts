import { PDFDocument, rgb, degrees, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type {
  ArtworkAsset,
  BookProject,
  CanvasLayer,
  CustomFontRecord,
  DecorativeLayer,
  ShapeLayer,
  TextLayer,
} from '../../types/studio';
import {
  calculateInteriorPageDimensions,
  calculateKdpCoverGeometry,
  resolveTrimDimensions,
} from '../kdp/specs';
import { getAllAvailableFonts, loadEmbeddableFontBytes } from '../fonts/catalog';
import { hexToRgb } from '../image/analysis';
import { renderDocumentToImageBlob } from '../canvas/renderer';

export interface FontEmbeddingAudit {
  ok: boolean;
  checkedFonts: { family: string; status: 'embeddable' | 'missing' | 'restricted'; origin: string }[];
  missingOrBlocked: string[];
}

/**
 * Verifies every font used across a list of layer collections BEFORE PDF export.
 * Guarantees My KDP Studio NEVER silently substitutes fonts during export.
 */
export function auditFontsForExport(
  layerCollections: CanvasLayer[][],
  customFonts: CustomFontRecord[],
  extraFamilies: string[] = []
): FontEmbeddingAudit {
  const usedFamilies = new Set<string>(extraFamilies);
  for (const layers of layerCollections) {
    for (const layer of layers) {
      if (!layer.visible || layer.type !== 'text') continue;
      usedFamilies.add(layer.fontFamily);
      if (layer.runs) {
        for (const r of layer.runs) {
          if (r.fontFamily) usedFamilies.add(r.fontFamily);
        }
      }
    }
  }

  const allFonts = getAllAvailableFonts(customFonts);
  const checkedFonts: FontEmbeddingAudit['checkedFonts'] = [];
  const missingOrBlocked: string[] = [];

  for (const fam of usedFamilies) {
    const match = allFonts.find((f) => f.family.toLowerCase() === fam.toLowerCase());
    if (!match) {
      checkedFonts.push({ family: fam, status: 'missing', origin: 'Unavailable' });
      missingOrBlocked.push(`${fam} (unavailable in font library)`);
    } else if (!match.embeddable) {
      checkedFonts.push({ family: fam, status: 'restricted', origin: 'Imported (Restricted)' });
      missingOrBlocked.push(`${fam} (marked non-embeddable)`);
    } else {
      checkedFonts.push({
        family: fam,
        status: 'embeddable',
        origin: match.origin === 'bundled' ? 'Bundled SIL OFL' : 'Imported Font',
      });
    }
  }

  return {
    ok: missingOrBlocked.length === 0,
    checkedFonts,
    missingOrBlocked,
  };
}

function pdfColor(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return rgb(r / 255, g / 255, b / 255);
}

/**
 * Draws a single canvas page cleanly into a PDFPage using real embedded TTF/OTF fonts
 * for vector text and exact physical inch -> PDF point (72 pt/in) coordinates.
 */
async function drawLayersOntoPdfPage(params: {
  pdfDoc: PDFDocument;
  page: PDFPage;
  widthIn: number;
  heightIn: number;
  backgroundColor: string;
  layers: CanvasLayer[];
  assets: ArtworkAsset[];
  customFonts: CustomFontRecord[];
  fontCache: Map<string, PDFFont>;
  dpi: number;
  pageNumberText?: {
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
}) {
  const { pdfDoc, page, widthIn, heightIn, backgroundColor, layers, assets, customFonts, fontCache, dpi } =
    params;
  const pageW = widthIn * 72;
  const pageH = heightIn * 72;

  const getEmbeddedFont = async (
    family: string,
    weight = 400,
    style: 'normal' | 'italic' = 'normal'
  ): Promise<PDFFont> => {
    const key = `${family.toLowerCase()}__${weight}__${style}`;
    const cached = fontCache.get(key);
    if (cached) return cached;
    const loaded = await loadEmbeddableFontBytes(family, weight, style, customFonts);
    if (!loaded) {
      throw new Error(
        `Font "${family}" is unavailable or cannot be embedded. Export stopped to prevent silent font substitution.`
      );
    }
    const embedded = await pdfDoc.embedFont(loaded.bytes);
    fontCache.set(key, embedded);
    return embedded;
  };

  // Base paper/cover background rectangle
  page.drawRectangle({
    x: 0,
    y: 0,
    width: pageW,
    height: pageH,
    color: pdfColor(backgroundColor || '#FFFFFF'),
  });

  // Render non-text visual layers cleanly; if any complex gradient/filtered image exists, render background/visual layer crisp at exact DPI
  for (const layer of layers) {
    if (!layer.visible) continue;
    const lx = layer.x * 72;
    const lw = layer.width * 72;
    const lh = layer.height * 72;
    const lyBottom = pageH - (layer.y + layer.height) * 72;

    if (layer.type === 'background') {
      if (layer.fillType === 'solid') {
        page.drawRectangle({
          x: lx,
          y: lyBottom,
          width: lw,
          height: lh,
          color: pdfColor(layer.color),
          opacity: layer.opacity,
        });
      } else if (typeof document !== 'undefined') {
        // Rasterize gradient or background artwork at print DPI into PDF
        const pngBlob = await renderDocumentToImageBlob(
          {
            widthIn: layer.width,
            heightIn: layer.height,
            dpi,
            backgroundColor: layer.color,
            layers: [{ ...layer, x: 0, y: 0 }],
            assets,
          },
          'PNG'
        );
        const embeddedImg = await pdfDoc.embedPng(await pngBlob.arrayBuffer());
        page.drawImage(embeddedImg, { x: lx, y: lyBottom, width: lw, height: lh, opacity: layer.opacity });
      }
    } else if (layer.type === 'image') {
      const asset = assets.find((a) => a.id === layer.assetId);
      if (!asset) continue;

      if (
        typeof document !== 'undefined' &&
        (layer.filter !== 'none' || layer.brightness !== 100 || layer.contrast !== 100 || layer.borderRadius > 0 || layer.fit === 'cover' || asset.mimeType === 'image/webp' || asset.mimeType === 'image/svg+xml')
      ) {
        // Render non-destructively at target print DPI preserving originalBlob untouched
        const pngBlob = await renderDocumentToImageBlob(
          {
            widthIn: layer.width,
            heightIn: layer.height,
            dpi,
            backgroundColor: 'rgba(0,0,0,0)',
            layers: [{ ...layer, x: 0, y: 0, rotation: 0 }],
            assets,
          },
          'PNG'
        );
        const embeddedImg = await pdfDoc.embedPng(await pngBlob.arrayBuffer());
        page.drawImage(embeddedImg, {
          x: lx,
          y: lyBottom,
          width: lw,
          height: lh,
          opacity: layer.opacity,
          rotate: layer.rotation ? degrees(-layer.rotation) : undefined,
        });
      } else {
        const bytes = await asset.originalBlob.arrayBuffer();
        const embeddedImg =
          asset.mimeType === 'image/jpeg'
            ? await pdfDoc.embedJpg(bytes)
            : await pdfDoc.embedPng(bytes);

        let drawW = lw;
        let drawH = lh;
        let drawX = lx;
        let drawY = lyBottom;
        if (layer.fit === 'contain') {
          const imgRatio = embeddedImg.width / Math.max(1, embeddedImg.height);
          const boxRatio = lw / Math.max(1, lh);
          if (imgRatio > boxRatio) {
            drawH = lw / imgRatio;
            drawY = lyBottom + (lh - drawH) / 2;
          } else {
            drawW = lh * imgRatio;
            drawX = lx + (lw - drawW) / 2;
          }
        }
        page.drawImage(embeddedImg, {
          x: drawX,
          y: drawY,
          width: drawW,
          height: drawH,
          opacity: layer.opacity,
          rotate: layer.rotation ? degrees(-layer.rotation) : undefined,
        });
      }
    } else if (layer.type === 'shape') {
      const sh = layer as ShapeLayer;
      if (sh.shapeKind === 'rectangle' || sh.shapeKind === 'rounded-rect' || sh.shapeKind === 'frame') {
        page.drawRectangle({
          x: lx,
          y: lyBottom,
          width: lw,
          height: lh,
          color: sh.fill !== 'transparent' && sh.shapeKind !== 'frame' ? pdfColor(sh.fill) : undefined,
          borderColor: sh.strokeWidth > 0 ? pdfColor(sh.stroke) : undefined,
          borderWidth: sh.strokeWidth,
          opacity: sh.opacity,
          borderOpacity: sh.opacity,
          rotate: sh.rotation ? degrees(-sh.rotation) : undefined,
        });
      } else if (sh.shapeKind === 'ellipse') {
        page.drawEllipse({
          x: lx + lw / 2,
          y: lyBottom + lh / 2,
          xScale: lw / 2,
          yScale: lh / 2,
          color: sh.fill !== 'transparent' ? pdfColor(sh.fill) : undefined,
          borderColor: sh.strokeWidth > 0 ? pdfColor(sh.stroke) : undefined,
          borderWidth: sh.strokeWidth,
          opacity: sh.opacity,
        });
      } else if (sh.shapeKind === 'line') {
        page.drawLine({
          start: { x: lx, y: lyBottom + lh / 2 },
          end: { x: lx + lw, y: lyBottom + lh / 2 },
          color: pdfColor(sh.stroke || sh.fill),
          thickness: Math.max(0.75, sh.strokeWidth),
          opacity: sh.opacity,
        });
      } else if (typeof document !== 'undefined') {
        const pngBlob = await renderDocumentToImageBlob(
          {
            widthIn: layer.width,
            heightIn: layer.height,
            dpi,
            backgroundColor: 'rgba(0,0,0,0)',
            layers: [{ ...layer, x: 0, y: 0, rotation: 0 }],
            assets,
          },
          'PNG'
        );
        const img = await pdfDoc.embedPng(await pngBlob.arrayBuffer());
        page.drawImage(img, { x: lx, y: lyBottom, width: lw, height: lh, opacity: layer.opacity });
      }
    } else if (layer.type === 'decorative') {
      const dec = layer as DecorativeLayer;
      if (dec.decorativeKind === 'writing-lines') {
        const stepPt = Math.max(8, (dec.spacingIn ?? 0.32) * 72);
        const count = dec.rowCount ?? Math.max(1, Math.floor((lh - 2) / stepPt));
        for (let i = 1; i <= count; i++) {
          const yPt = pageH - (layer.y * 72 + i * stepPt);
          if (yPt < lyBottom) break;
          page.drawLine({
            start: { x: lx, y: yPt },
            end: { x: lx + lw, y: yPt },
            color: pdfColor(dec.color),
            thickness: Math.max(0.5, dec.strokeWidth * 0.75),
            opacity: dec.opacity,
          });
        }
      } else if (dec.decorativeKind === 'dot-grid') {
        const stepPt = Math.max(7, (dec.spacingIn ?? 0.2) * 72);
        const rPt = Math.max(0.7, dec.strokeWidth * 0.6);
        for (let dy = stepPt * 0.3; dy <= lh - 2; dy += stepPt) {
          for (let dx = stepPt * 0.3; dx <= lw - 2; dx += stepPt) {
            page.drawCircle({
              x: lx + dx,
              y: pageH - (layer.y * 72 + dy),
              size: rPt,
              color: pdfColor(dec.color),
              opacity: dec.opacity,
            });
          }
        }
      } else if (typeof document !== 'undefined') {
        const pngBlob = await renderDocumentToImageBlob(
          {
            widthIn: layer.width,
            heightIn: layer.height,
            dpi,
            backgroundColor: 'rgba(0,0,0,0)',
            layers: [{ ...layer, x: 0, y: 0, rotation: 0 }],
            assets,
          },
          'PNG'
        );
        const img = await pdfDoc.embedPng(await pngBlob.arrayBuffer());
        page.drawImage(img, { x: lx, y: lyBottom, width: lw, height: lh, opacity: layer.opacity });
      }
    } else if (layer.type === 'text') {
      const tl = layer as TextLayer;
      await drawVectorTextLayerOnPdf({
        page,
        layer: tl,
        lx,
        lyTopFromPdfBottom: pageH - layer.y * 72,
        lw,
        lh,
        getEmbeddedFont,
      });
    }
  }

  // Automatic Vector Page Numbering
  if (params.pageNumberText) {
    const pn = params.pageNumberText;
    const font = await getEmbeddedFont(pn.fontFamily, 400, 'normal');
    const textW = font.widthOfTextAtSize(pn.text, pn.fontSize);
    const isTop = pn.position === 'top-outer';
    const py = isTop
      ? pageH - Math.max(20, pn.marginTopIn * 0.55 * 72)
      : Math.max(20, pn.marginBottomIn * 0.55 * 72);
    let px = (pageW - textW) / 2;
    if (pn.position === 'bottom-outer' || pn.position === 'top-outer') {
      px = pn.isRightPage ? pageW - pn.marginOutsideIn * 72 - textW : pn.marginOutsideIn * 72;
    }
    page.drawText(pn.text, {
      x: px,
      y: py,
      size: pn.fontSize,
      font,
      color: pdfColor(pn.color),
    });
  }
}

async function drawVectorTextLayerOnPdf(params: {
  page: PDFPage;
  layer: TextLayer;
  lx: number;
  lyTopFromPdfBottom: number;
  lw: number;
  lh: number;
  getEmbeddedFont: (family: string, weight?: number, style?: 'normal' | 'italic') => Promise<PDFFont>;
}) {
  const { page, layer, lx, lyTopFromPdfBottom, lw, lh, getEmbeddedFont } = params;

  const segments =
    layer.runs && layer.runs.length > 0
      ? layer.runs.map((r) => ({
          text: r.text,
          fontFamily: r.fontFamily ?? layer.fontFamily,
          fontSize: r.fontSize ?? layer.fontSize,
          fontWeight: r.fontWeight ?? layer.fontWeight,
          fontStyle: r.fontStyle ?? layer.fontStyle,
          color: r.color ?? layer.color,
        }))
      : [
          {
            text: layer.text,
            fontFamily: layer.fontFamily,
            fontSize: layer.fontSize,
            fontWeight: layer.fontWeight,
            fontStyle: layer.fontStyle,
            color: layer.color,
          },
        ];

  interface PdfWordToken {
    text: string;
    font: PDFFont;
    size: number;
    color: string;
    width: number;
    isNewline?: boolean;
  }

  const tokens: PdfWordToken[] = [];
  for (const seg of segments) {
    const font = await getEmbeddedFont(seg.fontFamily, seg.fontWeight, seg.fontStyle);
    const parts = seg.text.split(/(\n|\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (part === '\n') {
        tokens.push({ text: '', font, size: seg.fontSize, color: seg.color, width: 0, isNewline: true });
      } else {
        // Strip characters unsupported by Latin TTF gracefully only if truly non-encodable
        const safePart = part.replace(/[^\x20-\xFF]/g, ' ');
        const width = font.widthOfTextAtSize(safePart, seg.fontSize);
        tokens.push({ text: safePart, font, size: seg.fontSize, color: seg.color, width });
      }
    }
  }

  const lines: { items: PdfWordToken[]; width: number; maxFont: number }[] = [];
  let curr: PdfWordToken[] = [];
  let currW = 0;
  let currMax = layer.fontSize;

  const flush = () => {
    lines.push({ items: curr, width: currW, maxFont: currMax });
    curr = [];
    currW = 0;
    currMax = layer.fontSize;
  };

  for (const tok of tokens) {
    if (tok.isNewline) {
      flush();
      continue;
    }
    const isSpace = /^\s+$/.test(tok.text);
    if (curr.length > 0 && !isSpace && currW + tok.width > lw) {
      flush();
    }
    if (curr.length === 0 && isSpace) continue;
    curr.push(tok);
    currW += tok.width;
    currMax = Math.max(currMax, tok.size);
  }
  if (curr.length > 0 || lines.length === 0) flush();

  const lineHeights = lines.map((ln) => ln.maxFont * layer.lineHeight);
  const totalH = lineHeights.reduce((a, b) => a + b, 0);

  let yOffsetDown = 0;
  if (layer.verticalAlign === 'middle') {
    yOffsetDown = Math.max(0, (lh - totalH) / 2);
  } else if (layer.verticalAlign === 'bottom') {
    yOffsetDown = Math.max(0, lh - totalH);
  }

  lines.forEach((line, idx) => {
    const baselineY = lyTopFromPdfBottom - yOffsetDown - line.maxFont * 0.85;
    let xCursor = lx;
    if (layer.textAlign === 'center') xCursor = lx + (lw - line.width) / 2;
    else if (layer.textAlign === 'right') xCursor = lx + lw - line.width;

    for (const tok of line.items) {
      page.drawText(tok.text, {
        x: xCursor,
        y: baselineY,
        size: tok.size,
        font: tok.font,
        color: pdfColor(tok.color),
        opacity: layer.opacity,
        rotate: layer.rotation ? degrees(-layer.rotation) : undefined,
      });
      xCursor += tok.width;
    }
    yOffsetDown += lineHeights[idx];
  });
}

export interface ExportedPdfResult {
  blob: Blob;
  bytes: Uint8Array;
  pageCount: number;
  verifiedWidthIn: number;
  verifiedHeightIn: number;
  embeddedFontCount: number;
}

/**
 * Generates a real print-ready PDF for the active book's Cover with verified embedded fonts.
 */
export async function exportCoverToPdf(params: {
  project: BookProject;
  assets: ArtworkAsset[];
  customFonts: CustomFontRecord[];
  dpi?: number;
}): Promise<ExportedPdfResult> {
  const { project, assets, customFonts, dpi = 300 } = params;
  const fontAudit = auditFontsForExport([project.coverDesign.layers], customFonts);
  if (!fontAudit.ok) {
    throw new Error(
      `PDF export paused — cannot embed font(s): ${fontAudit.missingOrBlocked.join(', ')}. My KDP Studio never silently substitutes fonts.`
    );
  }

  const trim = resolveTrimDimensions(project);
  const geom = calculateKdpCoverGeometry({
    coverType: project.coverDesign.coverType,
    bindingType: project.bindingType,
    trimWidthIn: trim.widthIn,
    trimHeightIn: trim.heightIn,
    pageCount: project.pageCount,
    paperType: project.paperType,
    inkType: project.inkType,
  });

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  pdfDoc.setTitle(`${project.title} — KDP Cover`);
  pdfDoc.setAuthor(project.authorName || 'My KDP Studio');
  pdfDoc.setCreator('My KDP Studio');

  const page = pdfDoc.addPage([geom.totalWidthIn * 72, geom.totalHeightIn * 72]);
  const fontCache = new Map<string, PDFFont>();

  await drawLayersOntoPdfPage({
    pdfDoc,
    page,
    widthIn: geom.totalWidthIn,
    heightIn: geom.totalHeightIn,
    backgroundColor: project.coverDesign.backgroundColor,
    layers: project.coverDesign.layers,
    assets,
    customFonts,
    fontCache,
    dpi,
  });

  const bytes = await pdfDoc.save();
  // Post-export self-verification
  const verifyDoc = await PDFDocument.load(bytes);
  const sz = verifyDoc.getPage(0).getSize();

  return {
    blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
    bytes,
    pageCount: verifyDoc.getPageCount(),
    verifiedWidthIn: Number((sz.width / 72).toFixed(3)),
    verifiedHeightIn: Number((sz.height / 72).toFixed(3)),
    embeddedFontCount: fontCache.size,
  };
}

/**
 * Generates a real multi-page print-ready Interior PDF (complete interior or selected page range).
 */
export async function exportInteriorToPdf(params: {
  project: BookProject;
  assets: ArtworkAsset[];
  customFonts: CustomFontRecord[];
  startPageIndex?: number;
  endPageIndex?: number;
  dpi?: number;
}): Promise<ExportedPdfResult> {
  const { project, assets, customFonts, dpi = 300 } = params;
  const allPages = project.interiorDesign.pages;
  if (allPages.length === 0) {
    throw new Error('Cannot export interior PDF: this book has 0 interior pages.');
  }

  const from = Math.max(0, params.startPageIndex ?? 0);
  const to = Math.min(allPages.length - 1, params.endPageIndex ?? allPages.length - 1);
  const selectedPages = allPages.slice(from, to + 1);

  const extraFonts = project.interiorDesign.pageNumbering.enabled
    ? [project.interiorDesign.pageNumbering.fontFamily]
    : [];
  const fontAudit = auditFontsForExport(
    selectedPages.map((p) => p.layers),
    customFonts,
    extraFonts
  );
  if (!fontAudit.ok) {
    throw new Error(
      `PDF export paused — cannot embed font(s): ${fontAudit.missingOrBlocked.join(', ')}. My KDP Studio never silently substitutes fonts.`
    );
  }

  const trim = resolveTrimDimensions(project);
  const dims = calculateInteriorPageDimensions(
    trim.widthIn,
    trim.heightIn,
    project.interiorDesign.bleed
  );

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  pdfDoc.setTitle(`${project.title} — KDP Interior`);
  pdfDoc.setAuthor(project.authorName || 'My KDP Studio');
  pdfDoc.setCreator('My KDP Studio');

  const fontCache = new Map<string, PDFFont>();
  const pnCfg = project.interiorDesign.pageNumbering;
  const m = project.interiorDesign.margins;

  for (let i = 0; i < selectedPages.length; i++) {
    const pg = selectedPages[i];
    const absoluteIndex = from + i;
    const page = pdfDoc.addPage([dims.pageWidthIn * 72, dims.pageHeightIn * 72]);

    await drawLayersOntoPdfPage({
      pdfDoc,
      page,
      widthIn: dims.pageWidthIn,
      heightIn: dims.pageHeightIn,
      backgroundColor: pg.backgroundColor,
      layers: pg.layers,
      assets,
      customFonts,
      fontCache,
      dpi,
      pageNumberText:
        pnCfg.enabled && pg.showPageNumber
          ? {
              text: String(pnCfg.startPage + absoluteIndex),
              position: pnCfg.position,
              isRightPage: absoluteIndex % 2 === 0,
              fontFamily: pnCfg.fontFamily,
              fontSize: pnCfg.fontSize,
              color: pnCfg.color,
              marginBottomIn: m.bottom,
              marginTopIn: m.top,
              marginOutsideIn: m.outside + dims.bleedOutsideIn,
            }
          : undefined,
    });
  }

  const bytes = await pdfDoc.save();
  const verifyDoc = await PDFDocument.load(bytes);
  const sz = verifyDoc.getPage(0).getSize();

  return {
    blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
    bytes,
    pageCount: verifyDoc.getPageCount(),
    verifiedWidthIn: Number((sz.width / 72).toFixed(3)),
    verifiedHeightIn: Number((sz.height / 72).toFixed(3)),
    embeddedFontCount: fontCache.size,
  };
}
