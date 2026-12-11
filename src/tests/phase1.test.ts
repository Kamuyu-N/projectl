import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../db/database';
import { ensureStudioSeeded } from '../db/seed';
import {
  calculateKdpCoverGeometry,
  calculateInteriorPageDimensions,
  getMinimumGutterMarginIn,
} from '../lib/kdp/specs';
import {
  exportProjectPackageBlob,
  importProjectPackageFile,
  exportFullStudioBackupBlob,
  restoreFullStudioBackupFile,
} from '../lib/transfer/packageManager';
import type { ArtworkAsset, BookProject } from '../types/studio';

describe('Phase 1 — Foundation, Local IndexedDB Persistence & Cross-Device Package Transfer', () => {
  beforeEach(async () => {
    await db.projects.clear();
    await db.assets.clear();
    await db.customFonts.clear();
    await db.typographyPresets.clear();
    await db.seriesProfiles.clear();
    await db.snapshots.clear();
    await db.settings.clear();
    await ensureStudioSeeded();
  });

  it('seeds default studio settings and built-in typography presets', async () => {
    const settings = await db.settings.get('default');
    const presets = await db.typographyPresets.toArray();
    expect(settings?.themeVariant).toBe('blush-atelier');
    expect(settings?.defaultResolutionDpi).toBe(300);
    expect(presets.length).toBeGreaterThanOrEqual(5);
  });

  it('calculates exact official KDP paperback, hardcover, ebook, and interior specs', () => {
    // 6x9 paperback, 120 pages, white B&W: spine = 120 * 0.002252 = 0.27024 -> 0.270"
    const pb = calculateKdpCoverGeometry({
      coverType: 'paperback-full-wrap',
      bindingType: 'paperback',
      trimWidthIn: 6,
      trimHeightIn: 9,
      pageCount: 120,
      paperType: 'white',
      inkType: 'bw',
    });
    expect(pb.spineWidthIn).toBeCloseTo(0.27, 3);
    expect(pb.totalWidthIn).toBeCloseTo(12.52, 3);
    expect(pb.totalHeightIn).toBeCloseTo(9.25, 3);
    expect(pb.spineAllowedText).toBe(true);
    expect(pb.barcodeRect?.width).toBe(2.0);
    expect(pb.barcodeRect?.height).toBe(1.2);

    // Under 80 pages must disallow spine text
    const thinPb = calculateKdpCoverGeometry({
      coverType: 'paperback-full-wrap',
      bindingType: 'paperback',
      trimWidthIn: 6,
      trimHeightIn: 9,
      pageCount: 60,
      paperType: 'white',
      inkType: 'bw',
    });
    expect(thinPb.spineAllowedText).toBe(false);

    // Kindle eBook ideal 1600x2560
    const eb = calculateKdpCoverGeometry({
      coverType: 'ebook-front',
      bindingType: 'ebook',
      trimWidthIn: 6,
      trimHeightIn: 9,
      pageCount: 100,
      paperType: 'white',
      inkType: 'bw',
    });
    expect(eb.targetWidthPx).toBe(1600);
    expect(eb.targetHeightPx).toBe(2560);

    // Interior bleed adds 0.125" outer width and 0.25" total height
    const interiorBleed = calculateInteriorPageDimensions(6, 9, true);
    expect(interiorBleed.pageWidthIn).toBe(6.125);
    expect(interiorBleed.pageHeightIn).toBe(9.25);
    expect(getMinimumGutterMarginIn(120)).toBe(0.375);
    expect(getMinimumGutterMarginIn(240)).toBe(0.5);
    expect(getMinimumGutterMarginIn(400)).toBe(0.625);
  });

  it('persists projects & original artwork blobs and transfers cleanly via .kdpstudio.zip package', async () => {
    const rawBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
    const originalBlob = new Blob([rawBytes], { type: 'image/png' });

    const asset: ArtworkAsset = {
      id: 'asset-floral-1',
      originalFilename: 'rose-garden.png',
      customName: 'Rose Garden Watercolor',
      mimeType: 'image/png',
      fileSize: rawBytes.byteLength,
      originalBlob,
      thumbnailBlob: originalBlob,
      widthPx: 2400,
      heightPx: 3000,
      assumedDpi: 300,
      sharpnessScore: 185,
      tags: ['floral', 'rose'],
      category: 'Cover artwork',
      collections: ['Spring Journals'],
      projectIds: ['proj-1'],
      seriesIds: [],
      importDate: new Date().toISOString(),
      sourceApp: 'Midjourney',
      rightsStatus: 'Commercial-use terms reviewed',
      licenseNotes: 'Paid commercial plan verified',
      assetNotes: 'Main cover illustration',
    };

    const project: BookProject = {
      id: 'proj-1',
      title: 'Rose Garden Gratitude Journal',
      subtitle: 'Daily Reflections',
      authorName: 'Clara Belle',
      bookType: 'Journal',
      creativeBrief: 'Pastel floral daily journal',
      description: 'A gentle journal.',
      trimSizeId: '6x9',
      bindingType: 'paperback',
      pageCount: 120,
      paperType: 'white',
      inkType: 'bw',
      bleed: true,
      aiContentDisclosure: 'ai-generated',
      coverDesign: {
        coverType: 'paperback-full-wrap',
        backgroundColor: '#FDF6F9',
        layers: [
          {
            id: 'layer-img-1',
            name: 'Cover Art',
            type: 'image',
            assetId: 'asset-floral-1',
            x: 6.5,
            y: 0.5,
            width: 5.5,
            height: 7.5,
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
        ],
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
      artworkIds: ['asset-floral-1'],
      typographyPresetIds: ['preset-paris-atelier'],
      notes: 'Ready for Phase 2',
      complianceHistory: [],
      exportHistory: [],
      status: 'In Progress',
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.assets.put(asset);
    await db.projects.put(project);

    // Export project package (.kdpstudio.zip)
    const { blob, filename, manifest } = await exportProjectPackageBlob('proj-1');
    expect(filename).toContain('rose-garden-gratitude-journal');
    expect(filename.endsWith('.kdpstudio.zip')).toBe(true);
    expect(manifest.counts.assets).toBe(1);

    // Simulate moving to a second device (wipe local DB completely!)
    await db.projects.clear();
    await db.assets.clear();
    expect(await db.projects.count()).toBe(0);

    // Import package on destination device
    const imported = await importProjectPackageFile(blob, { mode: 'merge-or-replace' });
    expect(imported.project.title).toBe('Rose Garden Gratitude Journal');
    expect(imported.project.coverDesign.layers.length).toBe(1);
    expect(imported.importedAssets).toBe(1);

    const restoredAsset = await db.assets.get('asset-floral-1');
    expect(restoredAsset?.originalFilename).toBe('rose-garden.png');
    expect(restoredAsset?.rightsStatus).toBe('Commercial-use terms reviewed');
    const restoredBytes = new Uint8Array(await restoredAsset!.originalBlob.arrayBuffer());
    expect(Array.from(restoredBytes)).toEqual(Array.from(rawBytes));

    // Also test Full Studio Backup & Restore
    const backup = await exportFullStudioBackupBlob();
    await db.projects.clear();
    await db.assets.clear();
    const restoredManifest = await restoreFullStudioBackupFile(backup.blob, true);
    expect(restoredManifest.counts.projects).toBe(1);
    expect((await db.projects.get('proj-1'))?.authorName).toBe('Clara Belle');
  });
});
