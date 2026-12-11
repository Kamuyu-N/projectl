import JSZip from 'jszip';
import { db } from '../../db/database';
import type {
  ArtworkAsset,
  BookProject,
  CustomFontRecord,
  ProjectSnapshot,
  SavedTemplate,
  SeriesProfile,
  StudioSettings,
  TypographyPreset,
} from '../../types/studio';
import { analyzeImageBlob } from '../image/analysis';
import { registerCustomFontFace } from '../fonts/catalog';
import { makeStudioSlug } from '../export/download';

export interface PackageManifest {
  format: 'my-kdp-studio-project' | 'my-kdp-studio-full-backup';
  schemaVersion: number;
  appVersion: string;
  exportedAt: string;
  sourceDeviceHint: string;
  projectTitle?: string;
  counts: {
    projects: number;
    assets: number;
    fonts: number;
    series: number;
    presets: number;
    snapshots: number;
    templates: number;
  };
}

interface SerializedAssetMeta extends Omit<ArtworkAsset, 'originalBlob' | 'thumbnailBlob'> {
  originalZipPath: string;
}

interface SerializedFontMeta extends Omit<CustomFontRecord, 'blob'> {
  fontZipPath: string;
}

function getDeviceHint(): string {
  if (typeof navigator === 'undefined') return 'Unknown Device';
  const ua = navigator.userAgent;
  if (/iPad|Macintosh/.test(ua) && 'ontouchend' in document) return 'iPad (Safari / iPadOS)';
  if (/Windows/.test(ua)) return 'Windows Desktop';
  return navigator.platform || 'Web Browser';
}

/**
 * Collects all asset IDs referenced anywhere inside a BookProject
 * (project artworkIds, cover layers, interior page layers, uploaded cover asset, linked series references).
 */
export function collectProjectReferencedAssetIds(
  project: BookProject,
  linkedSeries?: SeriesProfile
): Set<string> {
  const ids = new Set<string>(project.artworkIds);
  if (project.coverDesign.uploadedCoverAssetId) {
    ids.add(project.coverDesign.uploadedCoverAssetId);
  }
  for (const layer of project.coverDesign.layers) {
    if (layer.type === 'image' && layer.assetId) ids.add(layer.assetId);
    if (layer.type === 'background' && layer.assetId) ids.add(layer.assetId);
  }
  for (const page of project.interiorDesign.pages) {
    for (const layer of page.layers) {
      if (layer.type === 'image' && layer.assetId) ids.add(layer.assetId);
      if (layer.type === 'background' && layer.assetId) ids.add(layer.assetId);
    }
  }
  if (linkedSeries) {
    for (const cid of linkedSeries.characterReferenceAssetIds) ids.add(cid);
    for (const layer of linkedSeries.coverTemplateLayers) {
      if (layer.type === 'image' && layer.assetId) ids.add(layer.assetId);
      if (layer.type === 'background' && layer.assetId) ids.add(layer.assetId);
    }
  }
  return ids;
}

/**
 * Exports a single book project + all its editable layers, original artwork blobs,
 * snapshots, linked series profile, used typography presets, and custom fonts into
 * a portable `.kdpstudio.zip` package for seamless iPad <-> HP Desktop transfer.
 */
export async function exportProjectPackageBlob(projectId: string): Promise<{
  blob: Blob;
  filename: string;
  manifest: PackageManifest;
}> {
  const project = await db.projects.get(projectId);
  if (!project) {
    throw new Error('Book project not found.');
  }

  const linkedSeries = project.seriesId ? await db.seriesProfiles.get(project.seriesId) : undefined;
  const referencedAssetIds = collectProjectReferencedAssetIds(project, linkedSeries);
  const allAssets = await db.assets.toArray();
  const projectAssets = allAssets.filter(
    (a) => referencedAssetIds.has(a.id) || a.projectIds.includes(project.id)
  );

  const presets = await db.typographyPresets.toArray();
  const customFonts = await db.customFonts.toArray();
  const snapshots = await db.snapshots.where('projectId').equals(project.id).toArray();

  const zip = new JSZip();

  const serializedAssets: SerializedAssetMeta[] = [];
  for (const asset of projectAssets) {
    const ext = asset.originalFilename.split('.').pop() || 'png';
    const zipPath = `assets/${asset.id}.${ext}`;
    zip.file(zipPath, asset.originalBlob);
    const { originalBlob: _orig, thumbnailBlob: _thumb, ...meta } = asset;
    serializedAssets.push({ ...meta, originalZipPath: zipPath });
  }

  const serializedFonts: SerializedFontMeta[] = [];
  for (const font of customFonts) {
    const zipPath = `fonts/${font.id}-${font.fileName}`;
    zip.file(zipPath, font.blob);
    const { blob: _b, ...meta } = font;
    serializedFonts.push({ ...meta, fontZipPath: zipPath });
  }

  const manifest: PackageManifest = {
    format: 'my-kdp-studio-project',
    schemaVersion: 1,
    appVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    sourceDeviceHint: getDeviceHint(),
    projectTitle: project.title,
    counts: {
      projects: 1,
      assets: serializedAssets.length,
      fonts: serializedFonts.length,
      series: linkedSeries ? 1 : 0,
      presets: presets.length,
      snapshots: snapshots.length,
      templates: 0,
    },
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('project.json', JSON.stringify(project, null, 2));
  zip.file('assets.json', JSON.stringify(serializedAssets, null, 2));
  zip.file('fonts.json', JSON.stringify(serializedFonts, null, 2));
  zip.file('presets.json', JSON.stringify(presets, null, 2));
  zip.file('snapshots.json', JSON.stringify(snapshots, null, 2));
  if (linkedSeries) {
    zip.file('series.json', JSON.stringify(linkedSeries, null, 2));
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 5 } });
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `${makeStudioSlug(project.title)}-${dateStamp}.kdpstudio.zip`;

  return { blob, filename, manifest };
}

/**
 * Imports a `.kdpstudio.zip` project package on iPad or HP Desktop,
 * restoring editable layers, original binary artwork, fonts, series, and presets.
 */
export async function importProjectPackageFile(
  file: Blob,
  options: { mode: 'merge-or-replace' | 'import-as-copy' } = { mode: 'merge-or-replace' }
): Promise<{ project: BookProject; importedAssets: number; importedFonts: number }> {
  const zip = await JSZip.loadAsync(file);
  const manifestText = await zip.file('manifest.json')?.async('text');
  if (!manifestText) {
    throw new Error('Invalid project package: missing manifest.json.');
  }
  const manifest = JSON.parse(manifestText) as PackageManifest;
  if (manifest.format !== 'my-kdp-studio-project') {
    throw new Error('This file is a full workspace backup, not a single project package. Use Full Backup Restore instead.');
  }

  const projectText = await zip.file('project.json')?.async('text');
  if (!projectText) {
    throw new Error('Invalid project package: missing project.json.');
  }
  const parsedProject = JSON.parse(projectText) as BookProject;

  const projectToSave: BookProject =
    options.mode === 'import-as-copy'
      ? {
          ...parsedProject,
          id: crypto.randomUUID(),
          title: `${parsedProject.title} (Imported Copy)`,
          updatedAt: new Date().toISOString(),
        }
      : {
          ...parsedProject,
          updatedAt: new Date().toISOString(),
        };

  // Restore assets with original binary blobs intact
  let importedAssets = 0;
  const assetsText = await zip.file('assets.json')?.async('text');
  if (assetsText) {
    const assetMetas = JSON.parse(assetsText) as SerializedAssetMeta[];
    for (const meta of assetMetas) {
      const zipEntry = zip.file(meta.originalZipPath);
      if (!zipEntry) continue;
      const rawBytes = await zipEntry.async('arraybuffer');
      const originalBlob = new Blob([rawBytes], { type: meta.mimeType || 'image/png' });
      let thumbnailBlob = originalBlob;
      let widthPx = meta.widthPx;
      let heightPx = meta.heightPx;
      let sharpnessScore = meta.sharpnessScore;

      try {
        if (typeof document !== 'undefined') {
          const analyzed = await analyzeImageBlob(originalBlob);
          thumbnailBlob = analyzed.thumbnailBlob;
          widthPx = analyzed.widthPx;
          heightPx = analyzed.heightPx;
          sharpnessScore = analyzed.sharpnessScore;
        }
      } catch {
        // Keep stored metadata if running in non-DOM test environment
      }

      const { originalZipPath: _path, ...rest } = meta;
      const updatedProjectIds = Array.from(new Set([...(rest.projectIds || []), projectToSave.id]));
      const assetRecord: ArtworkAsset = {
        ...rest,
        widthPx,
        heightPx,
        sharpnessScore,
        projectIds: updatedProjectIds,
        originalBlob,
        thumbnailBlob,
      };
      await db.assets.put(assetRecord);
      importedAssets++;
    }
  }

  // Restore custom fonts
  let importedFonts = 0;
  const fontsText = await zip.file('fonts.json')?.async('text');
  if (fontsText) {
    const fontMetas = JSON.parse(fontsText) as SerializedFontMeta[];
    for (const meta of fontMetas) {
      const zipEntry = zip.file(meta.fontZipPath);
      if (!zipEntry) continue;
      const rawBytes = await zipEntry.async('arraybuffer');
      const fontBlob = new Blob([rawBytes], { type: meta.mimeType || 'font/ttf' });
      const { fontZipPath: _p, ...rest } = meta;
      const fontRecord: CustomFontRecord = { ...rest, blob: fontBlob };
      await db.customFonts.put(fontRecord);
      await registerCustomFontFace(fontRecord);
      importedFonts++;
    }
  }

  // Restore presets (non-destructively)
  const presetsText = await zip.file('presets.json')?.async('text');
  if (presetsText) {
    const presets = JSON.parse(presetsText) as TypographyPreset[];
    for (const p of presets) {
      const existing = await db.typographyPresets.get(p.id);
      if (!existing) {
        await db.typographyPresets.put(p);
      }
    }
  }

  // Restore linked series profile
  const seriesText = await zip.file('series.json')?.async('text');
  if (seriesText) {
    const series = JSON.parse(seriesText) as SeriesProfile;
    await db.seriesProfiles.put(series);
  }

  // Restore snapshots
  const snapshotsText = await zip.file('snapshots.json')?.async('text');
  if (snapshotsText) {
    const snapshots = JSON.parse(snapshotsText) as ProjectSnapshot[];
    for (const snap of snapshots) {
      await db.snapshots.put({ ...snap, projectId: projectToSave.id });
    }
  }

  await db.projects.put(projectToSave);

  return {
    project: projectToSave,
    importedAssets,
    importedFonts,
  };
}

/**
 * Exports the ENTIRE My KDP Studio IndexedDB workspace into a single backup archive.
 */
export async function exportFullStudioBackupBlob(): Promise<{
  blob: Blob;
  filename: string;
  manifest: PackageManifest;
}> {
  const [projects, assets, customFonts, typographyPresets, seriesProfiles, templates, snapshots, settings] =
    await Promise.all([
      db.projects.toArray(),
      db.assets.toArray(),
      db.customFonts.toArray(),
      db.typographyPresets.toArray(),
      db.seriesProfiles.toArray(),
      db.templates.toArray(),
      db.snapshots.toArray(),
      db.settings.get('default'),
    ]);

  const zip = new JSZip();

  const serializedAssets: SerializedAssetMeta[] = [];
  for (const asset of assets) {
    const ext = asset.originalFilename.split('.').pop() || 'png';
    const zipPath = `assets/${asset.id}.${ext}`;
    zip.file(zipPath, asset.originalBlob);
    const { originalBlob: _o, thumbnailBlob: _t, ...meta } = asset;
    serializedAssets.push({ ...meta, originalZipPath: zipPath });
  }

  const serializedFonts: SerializedFontMeta[] = [];
  for (const font of customFonts) {
    const zipPath = `fonts/${font.id}-${font.fileName}`;
    zip.file(zipPath, font.blob);
    const { blob: _b, ...meta } = font;
    serializedFonts.push({ ...meta, fontZipPath: zipPath });
  }

  const manifest: PackageManifest = {
    format: 'my-kdp-studio-full-backup',
    schemaVersion: 1,
    appVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    sourceDeviceHint: getDeviceHint(),
    counts: {
      projects: projects.length,
      assets: serializedAssets.length,
      fonts: serializedFonts.length,
      series: seriesProfiles.length,
      presets: typographyPresets.length,
      snapshots: snapshots.length,
      templates: templates.length,
    },
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('projects.json', JSON.stringify(projects, null, 2));
  zip.file('assets.json', JSON.stringify(serializedAssets, null, 2));
  zip.file('fonts.json', JSON.stringify(serializedFonts, null, 2));
  zip.file('presets.json', JSON.stringify(typographyPresets, null, 2));
  zip.file('series.json', JSON.stringify(seriesProfiles, null, 2));
  zip.file('templates.json', JSON.stringify(templates, null, 2));
  zip.file('snapshots.json', JSON.stringify(snapshots, null, 2));
  if (settings) {
    zip.file('settings.json', JSON.stringify(settings, null, 2));
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 5 } });
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `my-kdp-studio-backup-${dateStamp}.kdpstudio-backup.zip`;

  return { blob, filename, manifest };
}

/**
 * Restores a full workspace backup (either merging into current studio or replacing all data).
 */
export async function restoreFullStudioBackupFile(
  file: Blob,
  replaceExisting = false
): Promise<PackageManifest> {
  const zip = await JSZip.loadAsync(file);
  const manifestText = await zip.file('manifest.json')?.async('text');
  if (!manifestText) {
    throw new Error('Invalid backup archive: missing manifest.json.');
  }
  const manifest = JSON.parse(manifestText) as PackageManifest;
  if (manifest.format !== 'my-kdp-studio-full-backup') {
    throw new Error('This file is a single project package. Please use Import Project Package instead.');
  }

  if (replaceExisting) {
    await Promise.all([
      db.projects.clear(),
      db.assets.clear(),
      db.customFonts.clear(),
      db.typographyPresets.clear(),
      db.seriesProfiles.clear(),
      db.templates.clear(),
      db.snapshots.clear(),
    ]);
  }

  const readJson = async <T,>(name: string, fallback: T): Promise<T> => {
    const t = await zip.file(name)?.async('text');
    return t ? (JSON.parse(t) as T) : fallback;
  };

  const projects = await readJson<BookProject[]>('projects.json', []);
  const assetMetas = await readJson<SerializedAssetMeta[]>('assets.json', []);
  const fontMetas = await readJson<SerializedFontMeta[]>('fonts.json', []);
  const presets = await readJson<TypographyPreset[]>('presets.json', []);
  const series = await readJson<SeriesProfile[]>('series.json', []);
  const templates = await readJson<SavedTemplate[]>('templates.json', []);
  const snapshots = await readJson<ProjectSnapshot[]>('snapshots.json', []);
  const settings = await readJson<StudioSettings | null>('settings.json', null);

  for (const meta of assetMetas) {
    const entry = zip.file(meta.originalZipPath);
    if (!entry) continue;
    const raw = await entry.async('arraybuffer');
    const originalBlob = new Blob([raw], { type: meta.mimeType || 'image/png' });
    let thumbnailBlob = originalBlob;
    try {
      if (typeof document !== 'undefined') {
        const analyzed = await analyzeImageBlob(originalBlob);
        thumbnailBlob = analyzed.thumbnailBlob;
      }
    } catch {
      // fallback
    }
    const { originalZipPath: _p, ...rest } = meta;
    await db.assets.put({ ...rest, originalBlob, thumbnailBlob });
  }

  for (const meta of fontMetas) {
    const entry = zip.file(meta.fontZipPath);
    if (!entry) continue;
    const raw = await entry.async('arraybuffer');
    const fontBlob = new Blob([raw], { type: meta.mimeType || 'font/ttf' });
    const { fontZipPath: _p, ...rest } = meta;
    const record: CustomFontRecord = { ...rest, blob: fontBlob };
    await db.customFonts.put(record);
    await registerCustomFontFace(record);
  }

  if (projects.length) await db.projects.bulkPut(projects);
  if (presets.length) await db.typographyPresets.bulkPut(presets);
  if (series.length) await db.seriesProfiles.bulkPut(series);
  if (templates.length) await db.templates.bulkPut(templates);
  if (snapshots.length) await db.snapshots.bulkPut(snapshots);
  if (settings) await db.settings.put(settings);

  return manifest;
}
