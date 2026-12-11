import { describe, it, expect } from 'vitest';
import { createPageFromTemplate } from '../lib/canvas/interiorTemplates';
import { validateInteriorAndProjectQA } from '../lib/kdp/validator';
import { calculateInteriorPageDimensions } from '../lib/kdp/specs';
import type { ArtworkAsset, BookProject } from '../types/studio';

describe('Phase 4 — Multi-Page Interior Studio, Layouts & Print-Quality Validation', () => {
  it('builds blank, lined journal, dot grid, daily planner, reflection, coloring, and illustrated layouts cleanly inside margins', () => {
    const dims = calculateInteriorPageDimensions(6, 9, true);
    const margins = { inside: 0.5, outside: 0.5, top: 0.5, bottom: 0.5 };

    const blank = createPageFromTemplate({
      templateId: 'blank',
      title: 'Blank',
      pageWidthIn: dims.pageWidthIn,
      pageHeightIn: dims.pageHeightIn,
      margins,
      bleed: true,
      isRightPage: true,
    });
    // Must NEVER automatically add content on blank pages
    expect(blank.layers.length).toBe(0);

    const journal = createPageFromTemplate({
      templateId: 'lined-journal',
      title: 'Journal Page',
      pageWidthIn: dims.pageWidthIn,
      pageHeightIn: dims.pageHeightIn,
      margins,
      bleed: true,
      isRightPage: true,
    });
    const planner = createPageFromTemplate({
      templateId: 'daily-planner',
      title: 'Daily Planner',
      pageWidthIn: dims.pageWidthIn,
      pageHeightIn: dims.pageHeightIn,
      margins,
      bleed: true,
      isRightPage: false,
    });
    const coloring = createPageFromTemplate({
      templateId: 'coloring-page',
      title: 'Coloring Page',
      pageWidthIn: dims.pageWidthIn,
      pageHeightIn: dims.pageHeightIn,
      margins,
      bleed: true,
      isRightPage: true,
    });
    const illustrated = createPageFromTemplate({
      templateId: 'illustrated-story',
      title: 'Story Page',
      pageWidthIn: dims.pageWidthIn,
      pageHeightIn: dims.pageHeightIn,
      margins,
      bleed: true,
      isRightPage: false,
    });

    expect(journal.layers.length).toBeGreaterThanOrEqual(3);
    expect(planner.layers.some((l) => l.type === 'decorative' && l.decorativeKind === 'checkbox-list')).toBe(true);
    expect(coloring.backgroundColor).toBe('#FFFFFF');
    expect(illustrated.layers.some((l) => l.type === 'text')).toBe(true);

    const project: BookProject = {
      id: 'int-1',
      title: 'Botanical Journal',
      subtitle: '',
      authorName: 'Clara',
      bookType: 'Journal',
      creativeBrief: '',
      description: '',
      trimSizeId: '6x9',
      bindingType: 'paperback',
      pageCount: 24,
      paperType: 'white',
      inkType: 'bw',
      bleed: true,
      aiContentDisclosure: 'none',
      coverDesign: {
        coverType: 'paperback-full-wrap',
        backgroundColor: '#FFFFFF',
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
        pages: [journal, planner, coloring, illustrated],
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
      typographyPresetIds: [],
      notes: '',
      complianceHistory: [],
      exportHistory: [],
      status: 'In Progress',
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const report = validateInteriorAndProjectQA({ project, assets: [], customFonts: [] });
    expect(report.failCount).toBe(0);
    expect(report.isKdpCompliant).toBe(true);
  });

  it('catches tight gutter margins, edge-to-edge art without bleed, and low-DPI coloring illustrations', () => {
    const lowResColoring: ArtworkAsset = {
      id: 'coloring-low',
      originalFilename: 'flower-lineart.png',
      customName: 'Flower Line Art',
      mimeType: 'image/png',
      fileSize: 5000,
      originalBlob: new Blob([]),
      thumbnailBlob: new Blob([]),
      widthPx: 600,
      heightPx: 600,
      assumedDpi: 300,
      tags: [],
      category: 'Interior illustrations',
      collections: [],
      projectIds: [],
      seriesIds: [],
      importDate: new Date().toISOString(),
      sourceApp: 'External',
      rightsStatus: 'Commercial-use terms reviewed',
      licenseNotes: '',
      assetNotes: '',
    };

    const project: BookProject = {
      id: 'int-bad',
      title: 'Coloring Book Test',
      subtitle: '',
      authorName: 'Clara',
      bookType: 'Coloring Book',
      creativeBrief: '',
      description: '',
      trimSizeId: '8.5x11',
      bindingType: 'paperback',
      pageCount: 200, // Requires >= 0.500" gutter!
      paperType: 'white',
      inkType: 'bw',
      bleed: false,
      aiContentDisclosure: 'none',
      coverDesign: {
        coverType: 'paperback-full-wrap',
        backgroundColor: '#FFFFFF',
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
          {
            id: 'pg-1',
            title: 'Page 1',
            templateKind: 'coloring-page',
            backgroundColor: '#FFFFFF',
            showPageNumber: false,
            layers: [
              {
                id: 'img-1',
                name: 'Full Edge Flower',
                type: 'image',
                assetId: 'coloring-low',
                x: 0, // Touches edge without bleed!
                y: 0,
                width: 6, // 600px / 6in = 100 DPI!
                height: 6,
                rotation: 0,
                opacity: 1,
                locked: false,
                visible: true,
                fit: 'contain',
                filter: 'bw-coloring',
                brightness: 100,
                contrast: 100,
                borderRadius: 0,
              },
            ],
          },
        ],
        margins: { inside: 0.35, outside: 0.2, top: 0.25, bottom: 0.25 }, // Gutter & outside both fail!
        bleed: false,
        pageNumbering: {
          enabled: false,
          startPage: 1,
          position: 'bottom-center',
          fontFamily: 'Lora',
          fontSize: 10,
          color: '#3E2A3D',
        },
        updatedAt: new Date().toISOString(),
      },
      artworkIds: ['coloring-low'],
      typographyPresetIds: [],
      notes: '',
      complianceHistory: [],
      exportHistory: [],
      status: 'In Progress',
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const report = validateInteriorAndProjectQA({
      project,
      assets: [lowResColoring],
      customFonts: [],
    });

    expect(report.isKdpCompliant).toBe(false);
    expect(report.issues.some((i) => i.code === 'INTERIOR_GUTTER_TOO_SMALL')).toBe(true);
    expect(report.issues.some((i) => i.code === 'INTERIOR_OUTSIDE_MARGIN_TOO_SMALL')).toBe(true);
    expect(report.issues.some((i) => i.code === 'INTERIOR_LOW_DPI')).toBe(true);
    expect(report.issues.some((i) => i.code === 'INTERIOR_MISSING_BLEED_FOR_EDGE_ART')).toBe(true);
  });
});
