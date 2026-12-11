import Dexie, { type Table } from 'dexie';
import type {
  ArtworkAsset,
  BookProject,
  CustomFontRecord,
  ProjectSnapshot,
  SavedTemplate,
  SeriesProfile,
  StudioSettings,
  TypographyPreset,
} from '../types/studio';

export class MyKDPStudioDatabase extends Dexie {
  projects!: Table<BookProject, string>;
  assets!: Table<ArtworkAsset, string>;
  customFonts!: Table<CustomFontRecord, string>;
  typographyPresets!: Table<TypographyPreset, string>;
  seriesProfiles!: Table<SeriesProfile, string>;
  templates!: Table<SavedTemplate, string>;
  snapshots!: Table<ProjectSnapshot, string>;
  settings!: Table<StudioSettings, string>;

  constructor() {
    super('MyKDPStudioDB');

    this.version(1).stores({
      projects: 'id, title, status, bookType, seriesId, archived, updatedAt',
      assets: 'id, customName, category, importDate, rightsStatus, *tags, *projectIds, *seriesIds, *collections',
      customFonts: 'id, family, importedAt',
      typographyPresets: 'id, name, isBuiltIn, createdAt',
      seriesProfiles: 'id, name, updatedAt',
      templates: 'id, kind, category, name, createdAt',
      snapshots: 'id, projectId, scope, createdAt',
      settings: 'id',
    });
  }
}

export const db = new MyKDPStudioDatabase();

export async function getStorageEstimate(): Promise<{
  usageBytes: number;
  quotaBytes: number;
  percentUsed: number;
  persisted: boolean;
}> {
  let usageBytes = 0;
  let quotaBytes = 0;
  let persisted = false;

  if (typeof navigator !== 'undefined' && navigator.storage) {
    try {
      const est = await navigator.storage.estimate();
      usageBytes = est.usage ?? 0;
      quotaBytes = est.quota ?? 0;
    } catch {
      // Ignore if browser blocks estimate
    }
    try {
      if (typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
      }
    } catch {
      // Ignore
    }
  }

  return {
    usageBytes,
    quotaBytes,
    percentUsed: quotaBytes > 0 ? Math.min(100, (usageBytes / quotaBytes) * 100) : 0,
    persisted,
  };
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
    try {
      return await navigator.storage.persist();
    } catch {
      return false;
    }
  }
  return false;
}
