import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../db/database';
import { DEFAULT_SETTINGS, ensureStudioSeeded } from '../db/seed';
import type {
  ArtworkAsset,
  ArtworkCategory,
  BindingType,
  BookProject,
  BookType,
  CoverType,
  CustomFontRecord,
  FontCategory,
  InkType,
  PaperType,
  ProjectSnapshot,
  SavedTemplate,
  SeriesProfile,
  StudioModuleId,
  StudioSettings,
  TypographyPreset,
} from '../types/studio';
import { analyzeImageBlob, suggestTagsFromFilename } from '../lib/image/analysis';
import { getRecommendedInteriorMargins } from '../lib/kdp/specs';
import { registerCustomFontFace } from '../lib/fonts/catalog';
import { ToastStack } from '../components/ui/Primitives';

export interface CreateProjectInput {
  title: string;
  subtitle?: string;
  authorName?: string;
  bookType: BookType;
  customBookTypeLabel?: string;
  creativeBrief?: string;
  description?: string;
  trimSizeId: string;
  customTrimWidthIn?: number;
  customTrimHeightIn?: number;
  bindingType: BindingType;
  pageCount: number;
  paperType: PaperType;
  inkType: InkType;
  bleed: boolean;
  seriesId?: string;
}

export interface ToastItem {
  id: string;
  tone: 'success' | 'warn' | 'error' | 'info';
  message: string;
}

interface StudioContextValue {
  ready: boolean;
  activeModule: StudioModuleId;
  setActiveModule: (module: StudioModuleId) => void;
  activeProjectId: string | null;
  setActiveProjectId: (id: string | null) => void;
  activeProject: BookProject | null;
  projects: BookProject[];
  assets: ArtworkAsset[];
  customFonts: CustomFontRecord[];
  typographyPresets: TypographyPreset[];
  seriesProfiles: SeriesProfile[];
  templates: SavedTemplate[];
  snapshots: ProjectSnapshot[];
  settings: StudioSettings;
  saveStatus: 'saved' | 'saving' | 'unsaved';
  lastSavedAt: string | null;

  // Actions
  notify: (message: string, tone?: ToastItem['tone']) => void;
  reloadAll: () => Promise<void>;
  createProject: (input: CreateProjectInput) => Promise<BookProject>;
  updateProject: (project: BookProject, immediate?: boolean) => Promise<void>;
  duplicateProject: (projectId: string) => Promise<BookProject | null>;
  deleteProject: (projectId: string) => Promise<void>;
  saveNow: () => Promise<void>;
  createSnapshot: (projectId: string, scope: 'cover' | 'interior' | 'project', label: string) => Promise<ProjectSnapshot | null>;
  restoreSnapshot: (snapshotId: string) => Promise<void>;

  importArtworkFiles: (
    files: File[],
    options?: {
      category?: ArtworkCategory;
      sourceApp?: string;
      projectId?: string;
      seriesId?: string;
    }
  ) => Promise<ArtworkAsset[]>;
  updateAsset: (asset: ArtworkAsset) => Promise<void>;
  duplicateAsset: (assetId: string) => Promise<ArtworkAsset | null>;
  deleteAsset: (assetId: string) => Promise<void>;

  saveTypographyPreset: (preset: TypographyPreset) => Promise<void>;
  deleteTypographyPreset: (id: string) => Promise<void>;

  importCustomFont: (file: File, meta: { displayName: string; categories: FontCategory[]; licenseNote: string; embeddable: boolean }) => Promise<CustomFontRecord>;
  deleteCustomFont: (id: string) => Promise<void>;

  saveSeriesProfile: (profile: SeriesProfile) => Promise<void>;
  deleteSeriesProfile: (id: string) => Promise<void>;

  saveTemplate: (tpl: SavedTemplate) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;

  updateSettings: (patch: Partial<StudioSettings>) => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

function defaultCoverTypeForBinding(binding: BindingType): CoverType {
  if (binding === 'ebook') return 'ebook-front';
  if (binding === 'hardcover') return 'hardcover-full-wrap';
  return 'paperback-full-wrap';
}

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [activeModule, setActiveModule] = useState<StudioModuleId>('dashboard');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [projects, setProjects] = useState<BookProject[]>([]);
  const [assets, setAssets] = useState<ArtworkAsset[]>([]);
  const [customFonts, setCustomFonts] = useState<CustomFontRecord[]>([]);
  const [typographyPresets, setTypographyPresets] = useState<TypographyPreset[]>([]);
  const [seriesProfiles, setSeriesProfiles] = useState<SeriesProfile[]>([]);
  const [templates, setTemplates] = useState<SavedTemplate[]>([]);
  const [snapshots, setSnapshots] = useState<ProjectSnapshot[]>([]);
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const saveTimersRef = useRef<Map<string, number>>(new Map());
  const pendingProjectsRef = useRef<Map<string, BookProject>>(new Map());

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const reloadAll = useCallback(async () => {
    const seededSettings = await ensureStudioSeeded();
    const [p, a, cf, tp, sp, tpl, snaps] = await Promise.all([
      db.projects.orderBy('updatedAt').reverse().toArray(),
      db.assets.orderBy('importDate').reverse().toArray(),
      db.customFonts.orderBy('importedAt').reverse().toArray(),
      db.typographyPresets.toArray(),
      db.seriesProfiles.orderBy('updatedAt').reverse().toArray(),
      db.templates.orderBy('createdAt').reverse().toArray(),
      db.snapshots.orderBy('createdAt').reverse().toArray(),
    ]);

    for (const font of cf) {
      await registerCustomFontFace(font);
    }

    setSettings(seededSettings);
    setProjects(p);
    setAssets(a);
    setCustomFonts(cf);
    setTypographyPresets(tp);
    setSeriesProfiles(sp);
    setTemplates(tpl);
    setSnapshots(snaps);

    setActiveProjectId((current) => {
      if (current && p.some((proj) => proj.id === current)) return current;
      const firstActive = p.find((proj) => !proj.archived);
      return firstActive?.id ?? p[0]?.id ?? null;
    });
  }, []);

  useEffect(() => {
    reloadAll().then(() => setReady(true));
  }, [reloadAll]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.themeVariant);
  }, [settings.themeVariant]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const flushProjectSave = useCallback(async (project: BookProject) => {
    setSaveStatus('saving');
    await db.projects.put(project);
    pendingProjectsRef.current.delete(project.id);
    setSaveStatus(pendingProjectsRef.current.size === 0 ? 'saved' : 'unsaved');
    setLastSavedAt(new Date().toISOString());
  }, []);

  const updateProject = useCallback(
    async (project: BookProject, immediate = false) => {
      const stamped: BookProject = {
        ...project,
        updatedAt: new Date().toISOString(),
      };
      setProjects((prev) =>
        prev
          .map((item) => (item.id === stamped.id ? stamped : item))
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      );

      pendingProjectsRef.current.set(stamped.id, stamped);
      const existingTimer = saveTimersRef.current.get(stamped.id);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
        saveTimersRef.current.delete(stamped.id);
      }

      if (immediate || !settings.autoSaveEnabled) {
        await flushProjectSave(stamped);
        return;
      }

      setSaveStatus('saving');
      const timer = window.setTimeout(() => {
        saveTimersRef.current.delete(stamped.id);
        const latest = pendingProjectsRef.current.get(stamped.id);
        if (latest) {
          flushProjectSave(latest);
        }
      }, 650);
      saveTimersRef.current.set(stamped.id, timer);
    },
    [flushProjectSave, settings.autoSaveEnabled]
  );

  const saveNow = useCallback(async () => {
    const entries = Array.from(pendingProjectsRef.current.values());
    for (const timer of saveTimersRef.current.values()) {
      window.clearTimeout(timer);
    }
    saveTimersRef.current.clear();
    if (entries.length > 0) {
      setSaveStatus('saving');
      await db.projects.bulkPut(entries);
      pendingProjectsRef.current.clear();
    } else if (activeProject) {
      setSaveStatus('saving');
      await db.projects.put({ ...activeProject, updatedAt: new Date().toISOString() });
    }
    setSaveStatus('saved');
    setLastSavedAt(new Date().toISOString());
    notify('Project changes saved safely to local studio storage.', 'success');
  }, [activeProject, notify]);

  const createProject = useCallback(
    async (input: CreateProjectInput): Promise<BookProject> => {
      const now = new Date().toISOString();
      const id = crypto.randomUUID();
      const coverType = defaultCoverTypeForBinding(input.bindingType);
      const margins = getRecommendedInteriorMargins(input.pageCount, input.bleed);

      const newProject: BookProject = {
        id,
        title: input.title.trim() || 'Untitled Book Project',
        subtitle: input.subtitle?.trim() || '',
        authorName: input.authorName?.trim() || '',
        bookType: input.bookType,
        customBookTypeLabel: input.customBookTypeLabel?.trim(),
        creativeBrief: input.creativeBrief?.trim() || '',
        description: input.description?.trim() || '',
        trimSizeId: input.trimSizeId,
        customTrimWidthIn: input.customTrimWidthIn,
        customTrimHeightIn: input.customTrimHeightIn,
        bindingType: input.bindingType,
        pageCount: input.pageCount,
        paperType: input.paperType,
        inkType: input.inkType,
        bleed: input.bleed,
        aiContentDisclosure: 'none',
        coverDesign: {
          coverType,
          backgroundColor: '#FDF6F9',
          layers: [],
          showGuides: true,
          showSafeZones: true,
          showBleed: true,
          showBarcodeZone: coverType === 'paperback-full-wrap' || coverType === 'hardcover-full-wrap',
          snapToGuides: settings.snapToGuidesDefault,
          kdpAutoBarcode: true,
          updatedAt: now,
        },
        interiorDesign: {
          pages: [
            {
              id: crypto.randomUUID(),
              title: 'Page 1',
              templateKind: 'blank',
              backgroundColor: '#FFFFFF',
              layers: [],
              showPageNumber: false,
            },
          ],
          margins,
          bleed: input.bleed,
          pageNumbering: {
            enabled: true,
            startPage: 1,
            position: 'bottom-center',
            fontFamily: 'Lora',
            fontSize: 10,
            color: '#6C556B',
          },
          updatedAt: now,
        },
        artworkIds: [],
        typographyPresetIds: ['preset-paris-atelier'],
        seriesId: input.seriesId,
        notes: '',
        complianceHistory: [],
        exportHistory: [],
        status: 'Idea',
        archived: false,
        createdAt: now,
        updatedAt: now,
      };

      await db.projects.put(newProject);
      setProjects((prev) => [newProject, ...prev]);
      setActiveProjectId(newProject.id);
      setLastSavedAt(now);
      notify(`Created book project "${newProject.title}".`, 'success');
      return newProject;
    },
    [notify, settings.snapToGuidesDefault]
  );

  const duplicateProject = useCallback(
    async (projectId: string): Promise<BookProject | null> => {
      const source = projects.find((p) => p.id === projectId);
      if (!source) return null;
      const now = new Date().toISOString();
      const copy: BookProject = {
        ...structuredClone(source),
        id: crypto.randomUUID(),
        title: `${source.title} (Copy)`,
        archived: false,
        createdAt: now,
        updatedAt: now,
      };
      await db.projects.put(copy);
      setProjects((prev) => [copy, ...prev]);
      setActiveProjectId(copy.id);
      notify(`Duplicated "${source.title}".`, 'success');
      return copy;
    },
    [notify, projects]
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      const target = projects.find((p) => p.id === projectId);
      await db.projects.delete(projectId);
      await db.snapshots.where('projectId').equals(projectId).delete();
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setSnapshots((prev) => prev.filter((s) => s.projectId !== projectId));
      setActiveProjectId((curr) => {
        if (curr !== projectId) return curr;
        const remaining = projects.filter((p) => p.id !== projectId && !p.archived);
        return remaining[0]?.id ?? null;
      });
      if (target) {
        notify(`Deleted project "${target.title}". Original artwork assets remain safe in Artwork Library.`, 'info');
      }
    },
    [notify, projects]
  );

  const createSnapshot = useCallback(
    async (projectId: string, scope: 'cover' | 'interior' | 'project', label: string) => {
      const project = projects.find((p) => p.id === projectId);
      if (!project) return null;
      const snap: ProjectSnapshot = {
        id: crypto.randomUUID(),
        projectId,
        scope,
        label: label.trim() || `${scope} version ${new Date().toLocaleTimeString()}`,
        createdAt: new Date().toISOString(),
        coverDesign: scope === 'cover' || scope === 'project' ? structuredClone(project.coverDesign) : undefined,
        interiorDesign:
          scope === 'interior' || scope === 'project' ? structuredClone(project.interiorDesign) : undefined,
        pageCount: project.pageCount,
      };
      await db.snapshots.put(snap);
      setSnapshots((prev) => [snap, ...prev]);
      notify(`Saved version snapshot "${snap.label}".`, 'success');
      return snap;
    },
    [notify, projects]
  );

  const restoreSnapshot = useCallback(
    async (snapshotId: string) => {
      const snap = snapshots.find((s) => s.id === snapshotId);
      if (!snap) return;
      const project = projects.find((p) => p.id === snap.projectId);
      if (!project) return;
      const restored: BookProject = {
        ...project,
        coverDesign: snap.coverDesign ? structuredClone(snap.coverDesign) : project.coverDesign,
        interiorDesign: snap.interiorDesign ? structuredClone(snap.interiorDesign) : project.interiorDesign,
        pageCount: snap.pageCount ?? project.pageCount,
      };
      await updateProject(restored, true);
      notify(`Restored snapshot "${snap.label}".`, 'success');
    },
    [notify, projects, snapshots, updateProject]
  );

  const importArtworkFiles = useCallback(
    async (
      files: File[],
      options?: {
        category?: ArtworkCategory;
        sourceApp?: string;
        projectId?: string;
        seriesId?: string;
      }
    ): Promise<ArtworkAsset[]> => {
      const validTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
      const imported: ArtworkAsset[] = [];
      let skipped = 0;

      for (const file of files) {
        const lower = file.name.toLowerCase();
        const isAllowed =
          validTypes.includes(file.type) ||
          lower.endsWith('.png') ||
          lower.endsWith('.jpg') ||
          lower.endsWith('.jpeg') ||
          lower.endsWith('.webp') ||
          lower.endsWith('.svg');

        if (!isAllowed) {
          skipped++;
          continue;
        }

        const originalBlob = file.slice(0, file.size, file.type || 'image/png');
        const analyzed = await analyzeImageBlob(originalBlob);
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || file.name;

        const asset: ArtworkAsset = {
          id: crypto.randomUUID(),
          originalFilename: file.name,
          customName: cleanName,
          mimeType: file.type || (lower.endsWith('.svg') ? 'image/svg+xml' : 'image/png'),
          fileSize: file.size,
          originalBlob,
          thumbnailBlob: analyzed.thumbnailBlob,
          widthPx: analyzed.widthPx,
          heightPx: analyzed.heightPx,
          assumedDpi: 300,
          sharpnessScore: analyzed.sharpnessScore,
          tags: settings.autoTagFromFilename ? suggestTagsFromFilename(file.name) : [],
          category: options?.category ?? settings.defaultArtworkCategory,
          collections: [],
          projectIds: options?.projectId ? [options.projectId] : [],
          seriesIds: options?.seriesId ? [options.seriesId] : [],
          importDate: new Date().toISOString(),
          sourceApp: options?.sourceApp ?? '',
          rightsStatus: 'Not reviewed',
          licenseNotes: '',
          assetNotes: '',
        };

        await db.assets.put(asset);
        imported.push(asset);
      }

      if (imported.length > 0) {
        setAssets((prev) => [...imported, ...prev]);

        if (options?.projectId) {
          const target = projects.find((p) => p.id === options.projectId);
          if (target) {
            const mergedIds = Array.from(new Set([...target.artworkIds, ...imported.map((a) => a.id)]));
            await updateProject({ ...target, artworkIds: mergedIds }, true);
          }
        }
        notify(
          `Imported ${imported.length} original artwork file${imported.length > 1 ? 's' : ''}.${
            skipped > 0 ? ` Skipped ${skipped} unsupported file(s).` : ''
          }`,
          'success'
        );
      } else if (skipped > 0) {
        notify('Only PNG, JPEG, WebP, and SVG artwork files can be imported into the Artwork Library.', 'warn');
      }

      return imported;
    },
    [notify, projects, settings.autoTagFromFilename, settings.defaultArtworkCategory, updateProject]
  );

  const updateAsset = useCallback(async (asset: ArtworkAsset) => {
    await db.assets.put(asset);
    setAssets((prev) => prev.map((a) => (a.id === asset.id ? asset : a)));
  }, []);

  const duplicateAsset = useCallback(
    async (assetId: string): Promise<ArtworkAsset | null> => {
      const source = assets.find((a) => a.id === assetId);
      if (!source) return null;
      const copy: ArtworkAsset = {
        ...source,
        id: crypto.randomUUID(),
        customName: `${source.customName} (Copy)`,
        importDate: new Date().toISOString(),
        tags: [...source.tags],
        collections: [...source.collections],
        projectIds: [...source.projectIds],
        seriesIds: [...source.seriesIds],
      };
      await db.assets.put(copy);
      setAssets((prev) => [copy, ...prev]);
      notify(`Duplicated artwork "${source.customName}".`, 'success');
      return copy;
    },
    [assets, notify]
  );

  const deleteAsset = useCallback(
    async (assetId: string) => {
      const target = assets.find((a) => a.id === assetId);
      await db.assets.delete(assetId);
      setAssets((prev) => prev.filter((a) => a.id !== assetId));
      if (target) {
        notify(`Removed "${target.customName}" from Artwork Library.`, 'info');
      }
    },
    [assets, notify]
  );

  const saveTypographyPreset = useCallback(
    async (preset: TypographyPreset) => {
      await db.typographyPresets.put(preset);
      setTypographyPresets((prev) => {
        const exists = prev.some((p) => p.id === preset.id);
        return exists ? prev.map((p) => (p.id === preset.id ? preset : p)) : [preset, ...prev];
      });
      notify(`Saved typography preset "${preset.name}".`, 'success');
    },
    [notify]
  );

  const deleteTypographyPreset = useCallback(
    async (id: string) => {
      await db.typographyPresets.delete(id);
      setTypographyPresets((prev) => prev.filter((p) => p.id !== id));
      notify('Deleted typography preset.', 'info');
    },
    [notify]
  );

  const importCustomFont = useCallback(
    async (
      file: File,
      meta: { displayName: string; categories: FontCategory[]; licenseNote: string; embeddable: boolean }
    ): Promise<CustomFontRecord> => {
      const family =
        meta.displayName.trim() ||
        file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() ||
        'Custom Studio Font';
      const record: CustomFontRecord = {
        id: crypto.randomUUID(),
        family,
        displayName: family,
        fileName: file.name,
        mimeType: file.type || 'font/ttf',
        blob: file.slice(0, file.size, file.type || 'font/ttf'),
        categories: meta.categories.length > 0 ? meta.categories : ['Decorative'],
        origin: 'imported',
        licenseNote: meta.licenseNote.trim(),
        embeddable: meta.embeddable,
        importedAt: new Date().toISOString(),
      };
      const loaded = await registerCustomFontFace(record);
      if (!loaded) {
        throw new Error('Could not parse this font file. Please upload a valid TTF, OTF, or WOFF font.');
      }
      await db.customFonts.put(record);
      setCustomFonts((prev) => [record, ...prev]);
      notify(`Imported font "${record.displayName}" into your studio font library.`, 'success');
      return record;
    },
    [notify]
  );

  const deleteCustomFont = useCallback(
    async (id: string) => {
      await db.customFonts.delete(id);
      setCustomFonts((prev) => prev.filter((f) => f.id !== id));
      notify('Removed imported font from library.', 'info');
    },
    [notify]
  );

  const saveSeriesProfile = useCallback(
    async (profile: SeriesProfile) => {
      const stamped = { ...profile, updatedAt: new Date().toISOString() };
      await db.seriesProfiles.put(stamped);
      setSeriesProfiles((prev) => {
        const exists = prev.some((s) => s.id === stamped.id);
        return exists ? prev.map((s) => (s.id === stamped.id ? stamped : s)) : [stamped, ...prev];
      });
      notify(`Saved series profile "${stamped.name}".`, 'success');
    },
    [notify]
  );

  const deleteSeriesProfile = useCallback(
    async (id: string) => {
      await db.seriesProfiles.delete(id);
      setSeriesProfiles((prev) => prev.filter((s) => s.id !== id));
      notify('Deleted series profile.', 'info');
    },
    [notify]
  );

  const saveTemplate = useCallback(
    async (tpl: SavedTemplate) => {
      await db.templates.put(tpl);
      setTemplates((prev) => [tpl, ...prev.filter((t) => t.id !== tpl.id)]);
      notify(`Saved reusable template "${tpl.name}".`, 'success');
    },
    [notify]
  );

  const deleteTemplate = useCallback(
    async (id: string) => {
      await db.templates.delete(id);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      notify('Deleted template.', 'info');
    },
    [notify]
  );

  const updateSettings = useCallback(
    async (patch: Partial<StudioSettings>) => {
      const next = { ...settings, ...patch, id: 'default' as const };
      await db.settings.put(next);
      setSettings(next);
      notify('Studio preferences updated.', 'success');
    },
    [notify, settings]
  );

  const value: StudioContextValue = {
    ready,
    activeModule,
    setActiveModule,
    activeProjectId,
    setActiveProjectId,
    activeProject,
    projects,
    assets,
    customFonts,
    typographyPresets,
    seriesProfiles,
    templates,
    snapshots,
    settings,
    saveStatus,
    lastSavedAt,
    notify,
    reloadAll,
    createProject,
    updateProject,
    duplicateProject,
    deleteProject,
    saveNow,
    createSnapshot,
    restoreSnapshot,
    importArtworkFiles,
    updateAsset,
    duplicateAsset,
    deleteAsset,
    saveTypographyPreset,
    deleteTypographyPreset,
    importCustomFont,
    deleteCustomFont,
    saveSeriesProfile,
    deleteSeriesProfile,
    saveTemplate,
    deleteTemplate,
    updateSettings,
  };

  return (
    <StudioContext.Provider value={value}>
      {children}
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </StudioContext.Provider>
  );
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}

/**
 * Cleanly creates and revokes an ObjectURL for an ArtworkAsset's thumbnail or original Blob.
 */
export function useAssetBlobUrl(blob: Blob | undefined | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const created = URL.createObjectURL(blob);
    setUrl(created);
    return () => {
      URL.revokeObjectURL(created);
    };
  }, [blob]);

  return url;
}
