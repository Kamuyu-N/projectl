import React, { useMemo, useRef, useState } from 'react';
import {
  Upload,
  Search,
  Image as ImageIcon,
  Copy,
  Trash2,
  Eye,
  Tag,
  ShieldAlert,
  Download,
  Plus,
  BookMarked,
  FileText,
  CheckCircle2,
  FolderPlus,
} from 'lucide-react';
import { useStudio, useAssetBlobUrl } from '../../state/StudioContext';
import type { ArtworkAsset, ArtworkCategory, AssetRightsStatus } from '../../types/studio';
import {
  ConfirmDialog,
  EmptyState,
  StudioBadge,
  StudioButton,
  StudioInput,
  StudioModal,
  StudioSelect,
  StudioTextarea,
} from '../../components/ui/Primitives';
import { formatBytes } from '../../lib/image/analysis';
import { triggerBrowserDownload } from '../../lib/export/download';
import { resolveTrimDimensions } from '../../lib/kdp/specs';
import {
  ButterflyAccent,
  FloralSprigAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  LavenderBlossomAccent,
  MiniButterflyAccent,
  SwallowtailButterflyAccent,
} from '../../components/ui/Accents';

export const ARTWORK_CATEGORIES: ArtworkCategory[] = [
  'Cover artwork',
  'Interior illustrations',
  'Backgrounds',
  'Decorative elements',
  'Characters',
  'Patterns',
  'Textures',
  'Reference images',
  'Other',
];

export const RIGHTS_STATUSES: AssetRightsStatus[] = [
  'Not reviewed',
  'Reviewing terms',
  'Commercial-use terms reviewed',
  'Restricted use',
  'Permission required',
];

function rightsTone(status: AssetRightsStatus): 'pass' | 'warn' | 'fail' | 'unknown' {
  switch (status) {
    case 'Commercial-use terms reviewed':
      return 'pass';
    case 'Reviewing terms':
      return 'warn';
    case 'Restricted use':
    case 'Permission required':
      return 'fail';
    default:
      return 'unknown';
  }
}

function AssetCard({
  asset,
  selected,
  onInspect,
  onDuplicate,
  onDelete,
}: {
  asset: ArtworkAsset;
  selected: boolean;
  onInspect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const thumbUrl = useAssetBlobUrl(asset.thumbnailBlob);
  const printWIn = (asset.widthPx / 300).toFixed(2);
  const printHIn = (asset.heightPx / 300).toFixed(2);

  return (
    <div
      className={`studio-card overflow-hidden flex flex-col transition-all ${
        selected ? 'ring-2 ring-[var(--studio-rose)]' : 'hover:border-[var(--studio-pink-strong)]'
      }`}
    >
      <button
        type="button"
        onClick={onInspect}
        className="relative aspect-[4/3] bg-[var(--studio-bg-soft)] overflow-hidden cursor-pointer group"
      >
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={asset.customName}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[var(--studio-plum-muted)]">
            <ImageIcon className="w-8 h-8" />
          </div>
        )}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/92 text-[var(--studio-plum)] border border-[var(--studio-border-pink)]">
            {asset.widthPx} × {asset.heightPx} px
          </span>
        </div>
        <div className="absolute top-2 right-2">
          <StudioBadge tone={rightsTone(asset.rightsStatus)}>{asset.rightsStatus}</StudioBadge>
        </div>
      </button>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="font-semibold text-sm text-[var(--studio-plum)] truncate" title={asset.customName}>
            {asset.customName}
          </div>
          <div className="text-[11px] text-[var(--studio-plum-muted)] flex items-center justify-between gap-2">
            <span>{asset.category}</span>
            <span>
              {printWIn}" × {printHIn}" @ 300 DPI
            </span>
          </div>
          {asset.sourceApp && (
            <div className="text-[11px] text-[var(--studio-lilac-deep)] truncate">
              Source: {asset.sourceApp}
            </div>
          )}
          {asset.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {asset.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--studio-blush)] text-[var(--studio-plum-secondary)]"
                >
                  #{tag}
                </span>
              ))}
              {asset.tags.length > 3 && (
                <span className="text-[10px] text-[var(--studio-plum-muted)]">
                  +{asset.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-1.5 pt-2.5 border-t border-[var(--studio-border-pink)]">
          <StudioButton variant="secondary" size="sm" onClick={onInspect} className="flex-1">
            <Eye className="w-3.5 h-3.5" />
            Details
          </StudioButton>
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplicate asset record"
            aria-label={`Duplicate ${asset.customName}`}
            className="p-2 rounded-xl border border-[var(--studio-border-pink)] hover:bg-[var(--studio-blush)] text-[var(--studio-plum-secondary)] cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Delete asset"
            aria-label={`Delete ${asset.customName}`}
            className="p-2 rounded-xl border border-[var(--status-fail-border)] hover:bg-[var(--status-fail-bg)] text-[var(--status-fail-text)] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function AssetInspectorModal({
  asset,
  onClose,
}: {
  asset: ArtworkAsset | null;
  onClose: () => void;
}) {
  const {
    projects,
    seriesProfiles,
    activeProject,
    updateAsset,
    updateProject,
    setActiveModule,
    notify,
  } = useStudio();
  const fullUrl = useAssetBlobUrl(asset?.originalBlob);
  const [newTag, setNewTag] = useState('');
  const [newCollection, setNewCollection] = useState('');

  if (!asset) return null;

  const patch = (updates: Partial<ArtworkAsset>) => {
    updateAsset({ ...asset, ...updates });
  };

  const toggleProjectAssign = (projectId: string) => {
    const exists = asset.projectIds.includes(projectId);
    const nextIds = exists
      ? asset.projectIds.filter((id) => id !== projectId)
      : [...asset.projectIds, projectId];
    patch({ projectIds: nextIds });
  };

  const toggleSeriesAssign = (seriesId: string) => {
    const exists = asset.seriesIds.includes(seriesId);
    const nextIds = exists
      ? asset.seriesIds.filter((id) => id !== seriesId)
      : [...asset.seriesIds, seriesId];
    patch({ seriesIds: nextIds });
  };

  const placeOnActiveCover = async () => {
    if (!activeProject) {
      notify('Select or create a book project first to place artwork onto a cover.', 'warn');
      return;
    }
    const trim = resolveTrimDimensions(activeProject);
    const aspect = asset.widthPx / Math.max(1, asset.heightPx);
    const targetW = Math.min(trim.widthIn * 0.75, 4.5);
    const targetH = Number((targetW / aspect).toFixed(3));
    const newLayer = {
      id: crypto.randomUUID(),
      name: asset.customName,
      type: 'image' as const,
      assetId: asset.id,
      x: 0.75,
      y: 1.0,
      width: Number(targetW.toFixed(3)),
      height: targetH,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fit: 'contain' as const,
      filter: 'none' as const,
      brightness: 100,
      contrast: 100,
      borderRadius: 0,
    };
    const nextArtworkIds = Array.from(new Set([...activeProject.artworkIds, asset.id]));
    await updateProject(
      {
        ...activeProject,
        artworkIds: nextArtworkIds,
        coverDesign: {
          ...activeProject.coverDesign,
          layers: [...activeProject.coverDesign.layers, newLayer],
          updatedAt: new Date().toISOString(),
        },
        lastEditedTarget: 'cover',
      },
      true
    );
    if (!asset.projectIds.includes(activeProject.id)) {
      patch({ projectIds: [...asset.projectIds, activeProject.id] });
    }
    notify(`Placed "${asset.customName}" onto "${activeProject.title}" Cover Studio.`, 'success');
    onClose();
    setActiveModule('cover');
  };

  const placeOnActiveInterior = async () => {
    if (!activeProject) {
      notify('Select or create a book project first to place artwork onto an interior page.', 'warn');
      return;
    }
    const trim = resolveTrimDimensions(activeProject);
    const aspect = asset.widthPx / Math.max(1, asset.heightPx);
    const targetW = Math.min(trim.widthIn - 1.2, 4.5);
    const targetH = Number((targetW / aspect).toFixed(3));
    const newLayer = {
      id: crypto.randomUUID(),
      name: asset.customName,
      type: 'image' as const,
      assetId: asset.id,
      x: Number(((trim.widthIn - targetW) / 2).toFixed(3)),
      y: 1.0,
      width: Number(targetW.toFixed(3)),
      height: targetH,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fit: 'contain' as const,
      filter: activeProject.bookType === 'Coloring Book' ? ('bw-coloring' as const) : ('none' as const),
      brightness: 100,
      contrast: 100,
      borderRadius: 0,
    };
    const pages = [...activeProject.interiorDesign.pages];
    if (pages.length === 0) {
      pages.push({
        id: crypto.randomUUID(),
        title: 'Page 1',
        templateKind: 'blank',
        backgroundColor: '#FFFFFF',
        layers: [newLayer],
        showPageNumber: true,
      });
    } else {
      pages[0] = { ...pages[0], layers: [...pages[0].layers, newLayer] };
    }
    const nextArtworkIds = Array.from(new Set([...activeProject.artworkIds, asset.id]));
    await updateProject(
      {
        ...activeProject,
        artworkIds: nextArtworkIds,
        interiorDesign: {
          ...activeProject.interiorDesign,
          pages,
          updatedAt: new Date().toISOString(),
        },
        lastEditedTarget: 'interior',
      },
      true
    );
    if (!asset.projectIds.includes(activeProject.id)) {
      patch({ projectIds: [...asset.projectIds, activeProject.id] });
    }
    notify(`Placed "${asset.customName}" onto Page 1 of "${activeProject.title}".`, 'success');
    onClose();
    setActiveModule('interior');
  };

  return (
    <StudioModal
      open={Boolean(asset)}
      onClose={onClose}
      title={asset.customName}
      subtitle={`Original file preserved untouched: ${asset.originalFilename} (${formatBytes(asset.fileSize)})`}
      maxWidth="max-w-4xl"
      footer={
        <>
          <StudioButton
            variant="outline"
            onClick={() => triggerBrowserDownload(asset.originalBlob, asset.originalFilename)}
          >
            <Download className="w-4 h-4" />
            Download Original
          </StudioButton>
          <StudioButton variant="lavender" onClick={placeOnActiveInterior}>
            <FileText className="w-4 h-4" />
            Use on Interior Page
          </StudioButton>
          <StudioButton variant="primary" onClick={placeOnActiveCover}>
            <BookMarked className="w-4 h-4" />
            Use on Cover
          </StudioButton>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* High-res original preview */}
        <div className="lg:col-span-5 space-y-3">
          <div className="rounded-2xl border border-[var(--studio-border-pink)] bg-[var(--studio-bg-soft)] p-3 flex items-center justify-center min-h-[240px]">
            {fullUrl ? (
              <img
                src={fullUrl}
                alt={asset.customName}
                className="max-h-[340px] max-w-full rounded-xl object-contain shadow-xs"
              />
            ) : (
              <ImageIcon className="w-10 h-10 text-[var(--studio-plum-muted)]" />
            )}
          </div>

          <div className="rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-lavender)] p-3.5 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[var(--studio-plum-muted)]">Pixel Dimensions</span>
              <strong>
                {asset.widthPx} × {asset.heightPx} px
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--studio-plum-muted)]">Max Print Size @ 300 DPI</span>
              <strong>
                {(asset.widthPx / 300).toFixed(2)}" × {(asset.heightPx / 300).toFixed(2)}"
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--studio-plum-muted)]">Format</span>
              <strong>{asset.mimeType}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--studio-plum-muted)]">Import Date</span>
              <strong>{new Date(asset.importDate).toLocaleString()}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--studio-plum-muted)]">Sharpness Metric</span>
              <strong>
                {asset.sharpnessScore !== undefined
                  ? `${asset.sharpnessScore} (${asset.sharpnessScore < 28 ? 'Potentially soft/blurry' : 'Crisp'})`
                  : 'Not measured'}
              </strong>
            </div>
          </div>
        </div>

        {/* Editable Asset Metadata & Rights */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                Custom Display Name
              </label>
              <StudioInput
                value={asset.customName}
                onChange={(e) => patch({ customName: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                Category
              </label>
              <StudioSelect
                value={asset.category}
                onChange={(e) => patch({ category: e.target.value as ArtworkCategory })}
              >
                {ARTWORK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </StudioSelect>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                Source Application / External Image Generator
              </label>
              <StudioInput
                placeholder="e.g., Midjourney v6, Procreate, Adobe Firefly, Canva, Hand-drawn scan"
                value={asset.sourceApp}
                onChange={(e) => patch({ sourceApp: e.target.value })}
              />
            </div>
          </div>

          {/* Commercial-Use Rights Tracking (User-Managed Record) */}
          <div className="p-4 rounded-2xl bg-[var(--studio-blush)]/60 border border-[var(--studio-border-pink)] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-semibold text-[var(--studio-plum)] flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-[var(--studio-rose)]" />
                Commercial-Use Verification &amp; Licensing Record
              </span>
              <StudioBadge tone={rightsTone(asset.rightsStatus)}>{asset.rightsStatus}</StudioBadge>
            </div>

            <StudioSelect
              value={asset.rightsStatus}
              onChange={(e) => patch({ rightsStatus: e.target.value as AssetRightsStatus })}
            >
              {RIGHTS_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </StudioSelect>

            <StudioTextarea
              rows={2}
              placeholder="Record license terms, plan tier, prompt/source reference, or permission notes..."
              value={asset.licenseNotes}
              onChange={(e) => patch({ licenseNotes: e.target.value })}
            />
            <p className="text-[11px] text-[var(--studio-plum-secondary)] leading-snug">
              Reminder: Rights statuses are your personal audit records, not legal advice or automatic legal
              determinations. Verify commercial publishing rights before uploading to Amazon KDP.
            </p>
          </div>

          {/* Tags & Collections */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                Tags
              </label>
              <div className="flex gap-1.5 mb-2">
                <StudioInput
                  placeholder="Add tag…"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newTag.trim()) {
                      e.preventDefault();
                      patch({ tags: Array.from(new Set([...asset.tags, newTag.trim().toLowerCase()])) });
                      setNewTag('');
                    }
                  }}
                />
                <StudioButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (!newTag.trim()) return;
                    patch({ tags: Array.from(new Set([...asset.tags, newTag.trim().toLowerCase()])) });
                    setNewTag('');
                  }}
                >
                  <Plus className="w-4 h-4" />
                </StudioButton>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {asset.tags.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => patch({ tags: asset.tags.filter((x) => x !== t) })}
                    className="px-2.5 py-1 rounded-full text-xs bg-[var(--studio-blush)] text-[var(--studio-plum)] hover:bg-[var(--status-fail-bg)] cursor-pointer"
                    title="Click to remove tag"
                  >
                    #{t} ×
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                Collections
              </label>
              <div className="flex gap-1.5 mb-2">
                <StudioInput
                  placeholder="Add collection…"
                  value={newCollection}
                  onChange={(e) => setNewCollection(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newCollection.trim()) {
                      e.preventDefault();
                      patch({
                        collections: Array.from(new Set([...asset.collections, newCollection.trim()])),
                      });
                      setNewCollection('');
                    }
                  }}
                />
                <StudioButton
                  type="button"
                  variant="lavender"
                  size="sm"
                  onClick={() => {
                    if (!newCollection.trim()) return;
                    patch({
                      collections: Array.from(new Set([...asset.collections, newCollection.trim()])),
                    });
                    setNewCollection('');
                  }}
                >
                  <FolderPlus className="w-4 h-4" />
                </StudioButton>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {asset.collections.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => patch({ collections: asset.collections.filter((x) => x !== col) })}
                    className="px-2.5 py-1 rounded-full text-xs bg-[var(--studio-lavender-soft)] text-[var(--studio-plum)] hover:bg-[var(--status-fail-bg)] cursor-pointer"
                    title="Click to remove from collection"
                  >
                    {col} ×
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Assign to Book Projects & Series */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1.5">
                Assigned Book Projects
              </label>
              {projects.length === 0 ? (
                <p className="text-xs text-[var(--studio-plum-muted)]">No book projects created yet.</p>
              ) : (
                <div className="max-h-28 overflow-y-auto space-y-1 p-2 rounded-xl border border-[var(--studio-border-pink)] bg-[var(--studio-cream)]">
                  {projects.map((p) => {
                    const assigned = asset.projectIds.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className="flex items-center gap-2 text-xs text-[var(--studio-plum)] cursor-pointer py-0.5"
                      >
                        <input
                          type="checkbox"
                          checked={assigned}
                          onChange={() => toggleProjectAssign(p.id)}
                        />
                        <span className="truncate">{p.title}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1.5">
                Assigned Series Profiles
              </label>
              {seriesProfiles.length === 0 ? (
                <p className="text-xs text-[var(--studio-plum-muted)]">No series profiles yet.</p>
              ) : (
                <div className="max-h-28 overflow-y-auto space-y-1 p-2 rounded-xl border border-[var(--studio-border-lavender)] bg-[var(--studio-cream)]">
                  {seriesProfiles.map((s) => {
                    const assigned = asset.seriesIds.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className="flex items-center gap-2 text-xs text-[var(--studio-plum)] cursor-pointer py-0.5"
                      >
                        <input
                          type="checkbox"
                          checked={assigned}
                          onChange={() => toggleSeriesAssign(s.id)}
                        />
                        <span className="truncate">{s.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
              Asset Notes
            </label>
            <StudioTextarea
              rows={2}
              placeholder="Color mood, placement ideas, print notes..."
              value={asset.assetNotes}
              onChange={(e) => patch({ assetNotes: e.target.value })}
            />
          </div>
        </div>
      </div>
    </StudioModal>
  );
}

export function ArtworkLibraryModule() {
  const {
    assets,
    projects,
    seriesProfiles,
    activeProject,
    settings,
    importArtworkFiles,
    duplicateAsset,
    deleteAsset,
  } = useStudio();

  const [dragActive, setDragActive] = useState(false);
  const [importCategory, setImportCategory] = useState<ArtworkCategory>(settings.defaultArtworkCategory);
  const [importSourceApp, setImportSourceApp] = useState('');
  const [importProjectId, setImportProjectId] = useState(activeProject?.id ?? '');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [rightsFilter, setRightsFilter] = useState('ALL');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [collectionFilter, setCollectionFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name' | 'resolution'>('newest');
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ArtworkAsset | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const inspectedAsset = useMemo(
    () => assets.find((a) => a.id === inspectedId) ?? null,
    [assets, inspectedId]
  );

  const allCollections = useMemo(
    () => Array.from(new Set(assets.flatMap((a) => a.collections))).sort(),
    [assets]
  );

  const filteredAssets = useMemo(() => {
    return assets
      .filter((a) => {
        if (categoryFilter !== 'ALL' && a.category !== categoryFilter) return false;
        if (rightsFilter !== 'ALL' && a.rightsStatus !== rightsFilter) return false;
        if (projectFilter !== 'ALL' && !a.projectIds.includes(projectFilter)) return false;
        if (collectionFilter !== 'ALL' && !a.collections.includes(collectionFilter)) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            a.customName.toLowerCase().includes(q) ||
            a.originalFilename.toLowerCase().includes(q) ||
            a.sourceApp.toLowerCase().includes(q) ||
            a.tags.some((t) => t.toLowerCase().includes(q)) ||
            a.collections.some((c) => c.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'oldest') return a.importDate.localeCompare(b.importDate);
        if (sortBy === 'name') return a.customName.localeCompare(b.customName);
        if (sortBy === 'resolution') return b.widthPx * b.heightPx - a.widthPx * a.heightPx;
        return b.importDate.localeCompare(a.importDate);
      });
  }, [assets, categoryFilter, collectionFilter, projectFilter, rightsFilter, search, sortBy]);

  const handleFiles = async (fileList: FileList | File[]) => {
    const arr = Array.from(fileList);
    if (arr.length === 0) return;
    await importArtworkFiles(arr, {
      category: importCategory,
      sourceApp: importSourceApp.trim(),
      projectId: importProjectId || undefined,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--studio-plum)] flex items-center gap-2">
            Artwork Library
            <FlowerAccent className="w-6 h-6 opacity-85 shrink-0" />
            <MiniButterflyAccent className="studio-butterfly-float-alt w-6 h-5 opacity-85 shrink-0" />
          </h1>
          <p className="text-sm text-[var(--studio-plum-secondary)] mt-0.5">
            Upload artwork from your external image generators (PNG, JPEG, WebP, SVG). Originals are always preserved untouched.
          </p>
        </div>
        <StudioButton variant="primary" onClick={() => fileInputRef.current?.click()}>
          <Upload className="w-4 h-4" />
          Import Images (Files / Desktop)
        </StudioButton>
      </div>

      {/* Multi-Image Import Dropzone + Direct Project Assignment */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.length) {
            handleFiles(e.dataTransfer.files);
          }
        }}
        className={`relative overflow-hidden rounded-3xl border-2 border-dashed p-6 transition-all ${
          dragActive
            ? 'border-[var(--studio-rose)] bg-[var(--studio-blush)]'
            : 'border-[var(--studio-border-lavender)] bg-[var(--studio-cream)]'
        }`}
      >
        <ButterflyAccent className="studio-butterfly-float pointer-events-none absolute top-2 right-3 w-10 h-9 opacity-75 hidden sm:block" />
        <SwallowtailButterflyAccent className="studio-butterfly-float-alt pointer-events-none absolute top-2 left-3 w-8 h-7 opacity-65 hidden sm:block" />
        <LavenderBlossomAccent className="pointer-events-none absolute top-11 right-12 w-6 h-6 opacity-50 hidden md:block" />
        <FloralSprigAccent className="pointer-events-none absolute -bottom-2 left-2 w-28 h-18 opacity-45" />
        <FlowerBouquetAccent className="pointer-events-none absolute -bottom-3 right-2 w-32 h-24 -scale-x-100 opacity-45 hidden sm:block" />
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white border border-[var(--studio-border-pink)] text-[var(--studio-rose)] flex items-center justify-center shrink-0 shadow-xs">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <div className="font-editorial text-2xl font-bold text-[var(--studio-plum)]">
                Drop artwork here or browse Files
              </div>
              <p className="text-xs text-[var(--studio-plum-secondary)] mt-0.5">
                Supports multi-image PNG, JPEG, WebP, and SVG uploads from iPad Files app, Photos, or Windows Explorer.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[var(--studio-plum-secondary)] mb-1">
                Category on Import
              </label>
              <StudioSelect
                value={importCategory}
                onChange={(e) => setImportCategory(e.target.value as ArtworkCategory)}
              >
                {ARTWORK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </StudioSelect>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--studio-plum-secondary)] mb-1">
                Import Into Project
              </label>
              <StudioSelect
                value={importProjectId}
                onChange={(e) => setImportProjectId(e.target.value)}
              >
                <option value="">Global Library Only</option>
                {projects
                  .filter((p) => !p.archived)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
              </StudioSelect>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--studio-plum-secondary)] mb-1">
                Source Generator / App
              </label>
              <StudioInput
                placeholder="e.g., Midjourney, Procreate"
                value={importSourceApp}
                onChange={(e) => setImportSourceApp(e.target.value)}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Search, Filter & Sort Controls */}
      <div className="studio-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-[var(--studio-plum-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <StudioInput
            placeholder="Search name, tag, source app…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        <StudioSelect value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="ALL">All Categories</option>
          {ARTWORK_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </StudioSelect>

        <StudioSelect value={rightsFilter} onChange={(e) => setRightsFilter(e.target.value)}>
          <option value="ALL">All Rights Statuses</option>
          {RIGHTS_STATUSES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </StudioSelect>

        <StudioSelect value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}>
          <option value="ALL">All Book Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </StudioSelect>

        <StudioSelect
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'name' | 'resolution')}
        >
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
          <option value="name">Sort: Name (A–Z)</option>
          <option value="resolution">Sort: Highest Resolution</option>
        </StudioSelect>

        {allCollections.length > 0 && (
          <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-medium text-[var(--studio-plum-muted)] flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" /> Collections:
            </span>
            <button
              type="button"
              onClick={() => setCollectionFilter('ALL')}
              className={`px-3 py-1 rounded-full text-xs cursor-pointer ${
                collectionFilter === 'ALL'
                  ? 'bg-[var(--studio-rose)] text-white'
                  : 'bg-[var(--studio-lavender-soft)] text-[var(--studio-plum)]'
              }`}
            >
              All ({assets.length})
            </button>
            {allCollections.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCollectionFilter(c)}
                className={`px-3 py-1 rounded-full text-xs cursor-pointer ${
                  collectionFilter === c
                    ? 'bg-[var(--studio-rose)] text-white'
                    : 'bg-[var(--studio-lavender-soft)] text-[var(--studio-plum)]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Asset Gallery Grid */}
      {filteredAssets.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="w-6 h-6" />}
          title={assets.length === 0 ? 'Your Artwork Library is ready' : 'No artwork matches these filters'}
          description={
            assets.length === 0
              ? 'Upload externally generated illustrations, watercolor backgrounds, characters, coloring pages, or decorative frames. Every original file is safely stored in your local IndexedDB library.'
              : 'Try clearing a filter or searching by another tag.'
          }
          action={
            assets.length === 0 && (
              <StudioButton variant="primary" onClick={() => fileInputRef.current?.click()}>
                <Upload className="w-4 h-4" />
                Upload Your First Artwork
              </StudioButton>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredAssets.map((asset) => (
            <AssetCard
              key={asset.id}
              asset={asset}
              selected={inspectedId === asset.id}
              onInspect={() => setInspectedId(asset.id)}
              onDuplicate={() => duplicateAsset(asset.id)}
              onDelete={() => setDeleteTarget(asset)}
            />
          ))}
        </div>
      )}

      {/* Commercial Rights Friendly Reminder Footer */}
      {assets.some((a) => a.rightsStatus === 'Not reviewed') && (
        <div className="rounded-2xl bg-[var(--status-warn-bg)] border border-[var(--status-warn-border)] px-4 py-3 flex items-center gap-3 text-xs text-[var(--status-warn-text)]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            You have{' '}
            <strong>{assets.filter((a) => a.rightsStatus === 'Not reviewed').length}</strong> artwork
            file(s) marked "Not reviewed". Click any asset to record source generator and commercial-use licensing notes
            before publishing to Amazon KDP.
          </span>
        </div>
      )}

      <AssetInspectorModal asset={inspectedAsset} onClose={() => setInspectedId(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Artwork Asset?"
        message={`Delete "${deleteTarget?.customName}" (${deleteTarget?.originalFilename}) from your Artwork Library? If any cover or interior layer currently references this asset, it will be flagged as missing during QA.`}
        confirmLabel="Delete Artwork"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            if (inspectedId === deleteTarget.id) setInspectedId(null);
            await deleteAsset(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
