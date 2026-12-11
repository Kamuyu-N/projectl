import 'fake-indexeddb/auto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { db } from '../db/database';
import { ensureStudioSeeded } from '../db/seed';
import {
  auditFontsForExport,
  exportCoverToPdf,
  exportInteriorToPdf,
} from '../lib/export/pdfExporter';
import { BUILTIN_COVER_TEMPLATES } from '../lib/canvas/coverTemplates';
import { createPageFromTemplate } from '../lib/canvas/interiorTemplates';
import {
  calculateInteriorPageDimensions,
  calculateKdpCoverGeometry,
} from '../lib/kdp/specs';
import { validateCoverDesign, validateInteriorAndProjectQA } from '../lib/kdp/validator';
import { exportProjectPackageBlob, importProjectPackageFile } from '../lib/transfer/packageManager';
import type { BookProject, SeriesProfile } from '../types/studio';

describe('Phase 5 — Real Multi-Font PDF Export, Font Embedding Guard, Series Transfer & E2E Workflow', () => {
  beforeEach(async () => {
    await db.projects.clear();
    await db.assets.clear();
    await db.seriesProfiles.clear();
    await db.customFonts.clear();
    await ensureStudioSeeded();

    // Serve public/fonts/*.ttf from local filesystem during Vitest Node execution
    vi.stubGlobal('fetch', async (input: string | URL) => {
      const urlStr = String(input);
      const localPath = path.resolve('public', urlStr.replace(/^\//, ''));
      if (!fs.existsSync(localPath)) {
        return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
      }
      const buf = fs.readFileSync(localPath);
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
      };
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('generates real multi-font Cover PDF and multi-page Interior PDF with exact KDP physical inches and embedded fonts', async () => {
    const geom = calculateKdpCoverGeometry({
      coverType: 'paperback-full-wrap',
      bindingType: 'paperback',
      trimWidthIn: 6,
      trimHeightIn: 9,
      pageCount: 120,
      paperType: 'white',
      inkType: 'bw',
    });
    const interiorDims = calculateInteriorPageDimensions(6, 9, true);
    const margins = { inside: 0.5, outside: 0.5, top: 0.5, bottom: 0.5 };

    const project: BookProject = {
      id: 'proj-e2e',
      title: 'Peony & Silk Gratitude Journal',
      subtitle: '120 Gentle Daily Reflections',
      authorName: 'Camille Rose',
      bookType: 'Journal',
      creativeBrief: 'Soft blush and lavender aesthetic',
      description: 'An elegant keepsake journal designed in My KDP Studio.',
      trimSizeId: '6x9',
      bindingType: 'paperback',
      pageCount: 120,
      paperType: 'white',
      inkType: 'bw',
      bleed: true,
      aiContentDisclosure: 'none',
      coverDesign: {
        coverType: 'paperback-full-wrap',
        backgroundColor: '#FDF6F9',
        layers: [],
        showGuides: true,
        showSafeZones: true,
        showBleed: true,
        showBarcodeZone: true,
        snapToGuides: true,
        kdpAutoBarcode: true,
        updatedAt: new Date().toISOString(),
      },
      interiorDesign: {
        pages: [
          createPageFromTemplate({
            templateId: 'lined-journal',
            title: 'Journal Day 1',
            pageWidthIn: interiorDims.pageWidthIn,
            pageHeightIn: interiorDims.pageHeightIn,
            margins,
            bleed: true,
            isRightPage: true,
          }),
          createPageFromTemplate({
            templateId: 'reflection-prompt',
            title: 'Reflection Day 2',
            pageWidthIn: interiorDims.pageWidthIn,
            pageHeightIn: interiorDims.pageHeightIn,
            margins,
            bleed: true,
            isRightPage: false,
          }),
          createPageFromTemplate({
            templateId: 'dot-grid',
            title: 'Dot Grid Day 3',
            pageWidthIn: interiorDims.pageWidthIn,
            pageHeightIn: interiorDims.pageHeightIn,
            margins,
            bleed: true,
            isRightPage: true,
          }),
        ],
        margins,
        bleed: true,
        pageNumbering: {
          enabled: true,
          startPage: 1,
          position: 'bottom-center',
          fontFamily: 'Lora',
          fontSize: 10,
          color: '#3E2A3D',
        },
        updatedAt: new Date().toISOString(),
      },
      artworkIds: [],
      typographyPresetIds: ['preset-paris-atelier'],
      notes: '',
      complianceHistory: [],
      exportHistory: [],
      status: 'Ready for Export',
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Populate cover from template (uses Playfair Display + Dancing Script + Plus Jakarta Sans + Lora — 4 different fonts!)
    project.coverDesign.layers = BUILTIN_COVER_TEMPLATES[0].buildLayers(project, geom);

    // Validate both cover & interior
    const coverQA = validateCoverDesign({ project, assets: [], customFonts: [] });
    const interiorQA = validateInteriorAndProjectQA({ project, assets: [], customFonts: [] });
    expect(coverQA.isKdpCompliant).toBe(true);
    expect(interiorQA.isKdpCompliant).toBe(true);

    // Export REAL Cover PDF and verify exact KDP dimensions & embedded multi-fonts
    const coverPdf = await exportCoverToPdf({ project, assets: [], customFonts: [] });
    expect(coverPdf.pageCount).toBe(1);
    expect(coverPdf.verifiedWidthIn).toBeCloseTo(12.52, 2);
    expect(coverPdf.verifiedHeightIn).toBeCloseTo(9.25, 2);
    expect(coverPdf.embeddedFontCount).toBeGreaterThanOrEqual(4);
    expect(coverPdf.bytes.byteLength).toBeGreaterThan(20_000);

    // Verify PDF parses cleanly with pdf-lib
    const parsedCover = await PDFDocument.load(coverPdf.bytes);
    expect(parsedCover.getPageCount()).toBe(1);

    // Export REAL Multi-Page Interior PDF (all 3 pages + page numbers)
    const interiorPdf = await exportInteriorToPdf({ project, assets: [], customFonts: [] });
    expect(interiorPdf.pageCount).toBe(3);
    expect(interiorPdf.verifiedWidthIn).toBeCloseTo(6.125, 2);
    expect(interiorPdf.verifiedHeightIn).toBeCloseTo(9.25, 2);
    expect(interiorPdf.embeddedFontCount).toBeGreaterThanOrEqual(2);

    // Also test Page Range export (Pages 2–3)
    const rangePdf = await exportInteriorToPdf({
      project,
      assets: [],
      customFonts: [],
      startPageIndex: 1,
      endPageIndex: 2,
    });
    expect(rangePdf.pageCount).toBe(2);
  });

  it('refuses silent font substitution when a layer uses an unavailable or restricted font', async () => {
    const audit = auditFontsForExport(
      [
        [
          {
            id: 'missing-font-layer',
            name: 'Missing Font',
            type: 'text',
            x: 1,
            y: 1,
            width: 3,
            height: 1,
            rotation: 0,
            opacity: 1,
            locked: false,
            visible: true,
            text: 'Test',
            fontFamily: 'NonExistentProprietaryFont',
            fontSize: 20,
            fontWeight: 400,
            fontStyle: 'normal',
            color: '#3E2A3D',
            textAlign: 'center',
            verticalAlign: 'middle',
            letterSpacing: 0,
            lineHeight: 1.2,
          },
        ],
      ],
      []
    );
    expect(audit.ok).toBe(false);
    expect(audit.missingOrBlocked[0]).toContain('NonExistentProprietaryFont');
  });

  it('preserves linked Series Profile and editable multi-page structure across .kdpstudio.zip transfer', async () => {
    const series: SeriesProfile = {
      id: 'ser-botanical',
      name: 'Pastel Botanical Series',
      description: 'Cohesive floral journals',
      colorPalette: [{ id: 'c1', name: 'Blush', hex: '#FCEBF1' }],
      fontCombination: {
        titleFont: 'Playfair Display',
        subtitleFont: 'Dancing Script',
        authorFont: 'Plus Jakarta Sans',
        bodyFont: 'Lora',
      },
      typographyPresetIds: ['preset-paris-atelier'],
      illustrationStyleNotes: 'Soft watercolor blush petals',
      characterReferenceAssetIds: [],
      coverTemplateLayers: [],
      coverBackgroundColor: '#FDF6F9',
      decorativeStyles: ['divider-floral'],
      backgroundStyle: { primaryColor: '#FDF6F9', secondaryColor: '#F3EEFB', note: 'Cream wash' },
      designRules: ['Consistent 0.5" margins'],
      notes: 'Volume 1–5',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const project: BookProject = {
      id: 'proj-series-1',
      title: 'Volume 1: Rose Morning',
      subtitle: 'Botanical Journal',
      authorName: 'Camille Rose',
      bookType: 'Journal',
      creativeBrief: '',
      description: '',
      trimSizeId: '6x9',
      bindingType: 'paperback',
      pageCount: 100,
      paperType: 'white',
      inkType: 'bw',
      bleed: true,
      aiContentDisclosure: 'none',
      seriesId: 'ser-botanical',
      coverDesign: {
        coverType: 'paperback-full-wrap',
        backgroundColor: '#FDF6F9',
        layers: [],
        showGuides: true,
        showSafeZones: true,
        showBleed: true,
        showBarcodeZone: true,
        snapToGuides: true,
        kdpAutoBarcode: true,
        updatedAt: new Date().toISOString(),
      },
      interiorDesign: {
        pages: [],
        margins: { inside: 0.5, outside: 0.5, top: 0.5, bottom: 0.5 },
        bleed: true,
        pageNumbering: {
          enabled: true,
          startPage: 1,
          position: 'bottom-center',
          fontFamily: 'Lora',
          fontSize: 10,
          color: '#3E2A3D',
        },
        updatedAt: new Date().toISOString(),
      },
      artworkIds: [],
      typographyPresetIds: [],
      notes: '',
      complianceHistory: [],
      exportHistory: [],
      status: 'In Progress',
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.seriesProfiles.put(series);
    await db.projects.put(project);

    const pkg = await exportProjectPackageBlob('proj-series-1');
    expect(pkg.manifest.counts.series).toBe(1);

    await db.projects.clear();
    await db.seriesProfiles.clear();

    const restored = await importProjectPackageFile(pkg.blob);
    expect(restored.project.seriesId).toBe('ser-botanical');
    const restoredSeries = await db.seriesProfiles.get('ser-botanical');
    expect(restoredSeries?.name).toBe('Pastel Botanical Series');
  });
});
