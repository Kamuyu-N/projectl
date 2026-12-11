import { describe, it, expect } from 'vitest';
import { validateCoverDesign, validateUploadedCoverFile } from '../lib/kdp/validator';
import { BUILTIN_COVER_TEMPLATES } from '../lib/canvas/coverTemplates';
import { calculateKdpCoverGeometry } from '../lib/kdp/specs';
import type { ArtworkAsset, BookProject } from '../types/studio';

function makeProject(overrides: Partial<BookProject> = {}): BookProject {
  return {
    id: 'p-test',
    title: 'Rosewood Daily Journal',
    subtitle: 'Mindful Reflections',
    authorName: 'Clara Belle',
    bookType: 'Journal',
    creativeBrief: '',
    description: 'A gentle journal.',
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
    ...overrides,
  };
}

describe('Phase 3 — Cover Studio & Strict KDP Compliance Validation', () => {
  it('passes valid full-wrap cover built from Cover Studio template', () => {
    const project = makeProject();
    const geom = calculateKdpCoverGeometry({
      coverType: 'paperback-full-wrap',
      bindingType: 'paperback',
      trimWidthIn: 6,
      trimHeightIn: 9,
      pageCount: 120,
      paperType: 'white',
      inkType: 'bw',
    });
    project.coverDesign.layers = BUILTIN_COVER_TEMPLATES[0].buildLayers(project, geom);

    const report = validateCoverDesign({ project, assets: [], customFonts: [] });
    expect(report.failCount).toBe(0);
    expect(report.isKdpCompliant).toBe(true);
    expect(report.unableToVerifyCount).toBeGreaterThan(0);
  });

  it('rejects uploaded covers with incorrect dimensions, missing bleed, wrong spine width, or low resolution', () => {
    const project = makeProject(); // expects 12.520" x 9.250" => 3756 x 2775 px @ 300 DPI

    // 1. Exact matching cover passes mandatory checks (with honest UNABLE_TO_VERIFY for flattened safe zone)
    const ok = validateUploadedCoverFile({
      project,
      fileMeta: {
        filename: 'exact-cover.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 5_000_000,
        isPdf: true,
        pdfWidthIn: 12.52,
        pdfHeightIn: 9.25,
      },
    });
    expect(ok.failCount).toBe(0);
    expect(ok.isKdpCompliant).toBe(true);
    expect(ok.issues.some((i) => i.status === 'UNABLE_TO_VERIFY')).toBe(true);

    // 2. Missing bleed (12.27" x 9.00") -> MANDATORY FAIL
    const noBleed = validateUploadedCoverFile({
      project,
      fileMeta: {
        filename: 'missing-bleed.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 2_000_000,
        isPdf: true,
        pdfWidthIn: 12.27,
        pdfHeightIn: 9.0,
      },
    });
    expect(noBleed.failCount).toBeGreaterThan(0);
    expect(noBleed.isKdpCompliant).toBe(false);
    expect(noBleed.issues.some((i) => i.code === 'COVER_MISSING_BLEED')).toBe(true);

    // 3. Wrong spine width (height matches 9.25", width off by 0.25") -> MANDATORY FAIL
    const badSpine = validateUploadedCoverFile({
      project,
      fileMeta: {
        filename: 'wrong-spine.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 2_000_000,
        isPdf: true,
        pdfWidthIn: 12.82,
        pdfHeightIn: 9.25,
      },
    });
    expect(badSpine.isKdpCompliant).toBe(false);
    expect(badSpine.issues.some((i) => i.code === 'COVER_INCORRECT_SPINE_WIDTH')).toBe(true);

    // 4. Low-resolution raster image (1500 x 1108 px => ~120 DPI) -> MANDATORY FAIL
    const lowDpi = validateUploadedCoverFile({
      project,
      fileMeta: {
        filename: 'blurry-lowres.png',
        mimeType: 'image/png',
        fileSizeBytes: 400_000,
        widthPx: 1500,
        heightPx: 1108,
        sharpnessScore: 15,
      },
    });
    expect(lowDpi.isKdpCompliant).toBe(false);
    expect(lowDpi.issues.some((i) => i.code === 'COVER_LOW_RESOLUTION')).toBe(true);
    expect(lowDpi.issues.some((i) => i.code === 'COVER_BLUR_WARNING')).toBe(true);

    // 5. Kindle eBook cover uploaded as PNG or wrong aspect ratio -> MANDATORY FAIL
    const ebookProj = makeProject({
      bindingType: 'ebook',
      coverDesign: { ...makeProject().coverDesign, coverType: 'ebook-front' },
    });
    const badEbook = validateUploadedCoverFile({
      project: ebookProj,
      fileMeta: {
        filename: 'wrong.png',
        mimeType: 'image/png',
        fileSizeBytes: 500_000,
        widthPx: 500,
        heightPx: 500,
      },
    });
    expect(badEbook.isKdpCompliant).toBe(false);
    expect(badEbook.issues.some((i) => i.code === 'EBOOK_INVALID_FORMAT')).toBe(true);
    expect(badEbook.issues.some((i) => i.code === 'EBOOK_RESOLUTION_TOO_LOW')).toBe(true);
    expect(badEbook.issues.some((i) => i.code === 'EBOOK_ASPECT_RATIO_FAIL')).toBe(true);
  });

  it('catches text outside safe zones, barcode-area conflicts, spine text under 80 pages, and low-DPI placed art', () => {
    const project = makeProject({ pageCount: 60 }); // < 80 pages!
    const lowResAsset: ArtworkAsset = {
      id: 'low-art',
      originalFilename: 'tiny.png',
      customName: 'Tiny Art',
      mimeType: 'image/png',
      fileSize: 1000,
      originalBlob: new Blob([]),
      thumbnailBlob: new Blob([]),
      widthPx: 400,
      heightPx: 400,
      assumedDpi: 300,
      tags: [],
      category: 'Cover artwork',
      collections: [],
      projectIds: [],
      seriesIds: [],
      importDate: new Date().toISOString(),
      sourceApp: 'External',
      rightsStatus: 'Not reviewed',
      licenseNotes: '',
      assetNotes: '',
    };

    project.coverDesign.layers = [
      // Text outside safe zone (X=6.25 is too close to edge; Y=0.05 is inside bleed!)
      {
        id: 'bad-text-safe',
        name: 'Edge Title',
        type: 'text',
        role: 'title',
        x: 6.8,
        y: 0.05,
        width: 5.5,
        height: 1.0,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        text: 'Too Close To Edge',
        fontFamily: 'Playfair Display',
        fontSize: 32,
        fontWeight: 700,
        fontStyle: 'normal',
        color: '#3E2A3D',
        textAlign: 'center',
        verticalAlign: 'middle',
        letterSpacing: 0,
        lineHeight: 1.2,
      },
      // Text overlapping back cover barcode area (bottom-right of back cover)
      {
        id: 'bad-barcode',
        name: 'Back Footer',
        type: 'text',
        role: 'body',
        x: 3.8,
        y: 7.7,
        width: 2.0,
        height: 0.9,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        text: 'Hits barcode zone',
        fontFamily: 'Lora',
        fontSize: 11,
        fontWeight: 400,
        fontStyle: 'normal',
        color: '#3E2A3D',
        textAlign: 'center',
        verticalAlign: 'middle',
        letterSpacing: 0,
        lineHeight: 1.4,
      },
      // Spine text on 60-page book (forbidden < 80 pages)
      {
        id: 'bad-spine',
        name: 'Thin Spine',
        type: 'text',
        role: 'spine',
        x: 6.13,
        y: 3.0,
        width: 0.1,
        height: 2.0,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        text: 'Forbidden Spine',
        fontFamily: 'Playfair Display',
        fontSize: 9,
        fontWeight: 400,
        fontStyle: 'normal',
        color: '#3E2A3D',
        textAlign: 'center',
        verticalAlign: 'middle',
        letterSpacing: 0,
        lineHeight: 1.1,
      },
      // Low-DPI placed image (400px over 4 inches = 100 DPI)
      {
        id: 'bad-img',
        name: 'Tiny Placed Art',
        type: 'image',
        assetId: 'low-art',
        x: 7.0,
        y: 2.0,
        width: 4.0,
        height: 4.0,
        rotation: 0,
        opacity: 1,
        locked: false,
        visible: true,
        fit: 'contain',
        filter: 'none',
        brightness: 100,
        contrast: 100,
        borderRadius: 0,
      },
    ];

    const report = validateCoverDesign({ project, assets: [lowResAsset], customFonts: [] });
    expect(report.isKdpCompliant).toBe(false);
    expect(report.issues.some((i) => i.code === 'TEXT_OUTSIDE_SAFE_ZONE')).toBe(true);
    expect(report.issues.some((i) => i.code === 'BARCODE_AREA_CONFLICT')).toBe(true);
    expect(report.issues.some((i) => i.code === 'SPINE_TEXT_UNDER_MIN_PAGES')).toBe(true);
    expect(report.issues.some((i) => i.code === 'PLACED_IMAGE_LOW_DPI')).toBe(true);
  });
});
