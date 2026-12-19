import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Copy,
  Archive,
  ArchiveRestore,
  Trash2,
  BookMarked,
  FileText,
  Layers,
  ShieldCheck,
  Download,
  Upload,
  Package,
  FolderHeart,
  Clock,
} from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import {
  BOOK_TYPES,
  KDP_TRIM_SIZES,
  PROJECT_STATUSES,
  calculateKdpCoverGeometry,
  getRecommendedInteriorMargins,
  resolveTrimDimensions,
} from '../../lib/kdp/specs';
import type { BindingType, BookProject, BookType, InkType, PaperType, ProjectStatus } from '../../types/studio';
import {
  ConfirmDialog,
  EmptyState,
  StudioBadge,
  StudioButton,
  StudioInput,
  StudioSelect,
  StudioTextarea,
} from '../../components/ui/Primitives';
import { CreateProjectModal } from './CreateProjectModal';
import {
  ButterflyAccent,
  FloralSprigAccent,
  FloralVineAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  LavenderBlossomAccent,
  MiniButterflyAccent,
  SwallowtailButterflyAccent,
} from '../../components/ui/Accents';
import { exportProjectPackageBlob, importProjectPackageFile } from '../../lib/transfer/packageManager';
import { triggerBrowserDownload } from '../../lib/export/download';
import { formatBytes } from '../../lib/image/analysis';

export function ProjectsModule() {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    setActiveModule,
    updateProject,
    duplicateProject,
    deleteProject,
    seriesProfiles,
    assets,
    notify,
    reloadAll,
  } = useStudio();

  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showArchived, setShowArchived] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BookProject | null>(null);
  const [transferBusy, setTransferBusy] = useState(false);
  const [pageCountInput, setPageCountInput] = useState(String(activeProject?.pageCount ?? 120));
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeProject) {
      setPageCountInput(String(activeProject.pageCount));
    }
  }, [activeProject?.id, activeProject?.pageCount]);

  const filtered = projects.filter((p) => {
    if (Boolean(p.archived) !== showArchived) return false;
    if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.bookType.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleFieldChange = <K extends keyof BookProject>(key: K, value: BookProject[K]) => {
    if (!activeProject) return;
    const next: BookProject = { ...activeProject, [key]: value };
    if (key === 'bindingType') {
      const binding = value as BindingType;
      next.coverDesign = {
        ...next.coverDesign,
        coverType:
          binding === 'ebook'
            ? 'ebook-front'
            : binding === 'hardcover'
              ? 'hardcover-full-wrap'
              : 'paperback-full-wrap',
      };
    }
    if (key === 'pageCount' || key === 'bleed') {
      next.interiorDesign = {
        ...next.interiorDesign,
        bleed: next.bleed,
        margins: getRecommendedInteriorMargins(next.pageCount, next.bleed),
      };
    }
    updateProject(next);
  };

  const handleExportPackage = async (project: BookProject) => {
    setTransferBusy(true);
    try {
      const { blob, filename, manifest } = await exportProjectPackageBlob(project.id);
      triggerBrowserDownload(blob, filename);
      const record = {
        id: crypto.randomUUID(),
        exportedAt: new Date().toISOString(),
        format: 'PACKAGE' as const,
        scope: 'project-package' as const,
        filename,
        dpi: 300,
        fileSizeBytes: blob.size,
        wasCompliantAtExport: Boolean(project.complianceHistory[0]?.isKdpCompliant),
        labeledAsDraft: false,
        notes: `Cross-device package (${manifest.counts.assets} artwork asset(s), ${manifest.counts.fonts} custom font(s))`,
      };
      await updateProject({ ...project, exportHistory: [record, ...project.exportHistory] }, true);
      notify(`Exported portable project package "${filename}" (${formatBytes(blob.size)}).`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to export project package.', 'error');
    } finally {
      setTransferBusy(false);
    }
  };

  const handleImportPackage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setTransferBusy(true);
    try {
      const res = await importProjectPackageFile(file, { mode: 'merge-or-replace' });
      await reloadAll();
      setActiveProjectId(res.project.id);
      notify(
        `Imported "${res.project.title}" with ${res.importedAssets} artwork asset(s) and ${res.importedFonts} font(s) intact.`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not import project package.', 'error');
    } finally {
      setTransferBusy(false);
    }
  };

  const selectedTrim = activeProject ? resolveTrimDimensions(activeProject) : null;
  const coverGeom =
    activeProject && selectedTrim
      ? calculateKdpCoverGeometry({
          coverType: activeProject.coverDesign.coverType,
          bindingType: activeProject.bindingType,
          trimWidthIn: selectedTrim.widthIn,
          trimHeightIn: selectedTrim.heightIn,
          pageCount: activeProject.pageCount,
          paperType: activeProject.paperType,
          inkType: activeProject.inkType,
        })
      : null;

  const projectArtworkCount = activeProject
    ? assets.filter((a) => a.projectIds.includes(activeProject.id) || activeProject.artworkIds.includes(a.id)).length
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--studio-plum)] flex items-center gap-2">
            Book Projects
            <LavenderBlossomAccent className="w-6 h-6 opacity-90 shrink-0" />
            <SwallowtailButterflyAccent className="studio-butterfly-float w-7 h-6 opacity-85 shrink-0" />
          </h1>
          <p className="text-sm text-[var(--studio-plum-secondary)] mt-0.5">
            Dedicated workspace for every journal, planner, coloring book, activity book, and illustrated book.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={importInputRef}
            type="file"
            accept=".zip,.kdpstudio.zip,application/zip"
            className="hidden"
            onChange={handleImportPackage}
          />
          <StudioButton
            variant="lavender"
            disabled={transferBusy}
            onClick={() => importInputRef.current?.click()}
          >
            <Upload className="w-4 h-4" />
            Import Project Package
          </StudioButton>
          <StudioButton variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" />
            New Book Project
          </StudioButton>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="studio-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--studio-plum-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <StudioInput
            placeholder="Search projects by title, author, book type…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="w-48">
          <StudioSelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </StudioSelect>
        </div>
        <StudioButton
          variant={showArchived ? 'lavender' : 'outline'}
          onClick={() => setShowArchived(!showArchived)}
        >
          <Archive className="w-4 h-4" />
          {showArchived ? 'Showing Archived' : 'View Archived'}
        </StudioButton>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Project List Column */}
        <div className="xl:col-span-4 space-y-3">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<FolderHeart className="w-6 h-6" />}
              title={showArchived ? 'No archived books' : 'No matching book projects'}
              description={
                showArchived
                  ? 'Archived projects appear here safely without deleting your designs or artwork.'
                  : 'Create your first book project or import a .kdpstudio.zip package from your iPad or HP desktop.'
              }
              action={
                !showArchived && (
                  <StudioButton variant="primary" onClick={() => setCreateOpen(true)}>
                    <Plus className="w-4 h-4" />
                    Create New Book
                  </StudioButton>
                )
              }
            />
          ) : (
            filtered.map((proj) => {
              const selected = activeProject?.id === proj.id;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => setActiveProjectId(proj.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[var(--studio-blush)] border-[var(--studio-pink-strong)] shadow-sm'
                      : 'bg-white border-[var(--studio-border-pink)] hover:bg-[var(--studio-cream)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-editorial text-xl font-bold text-[var(--studio-plum)] truncate">
                        {proj.title}
                      </div>
                      <div className="text-xs text-[var(--studio-plum-secondary)] truncate">
                        {proj.authorName || 'Author not set'} · {proj.bookType}
                      </div>
                    </div>
                    <StudioBadge tone="lavender">{proj.status}</StudioBadge>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-[var(--studio-plum-muted)]">
                    <span>
                      {proj.bindingType} · {proj.pageCount} pages
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(proj.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </button>
              );
            })
          )}

          {/* Soft floral bouquet & butterflies filling empty vertical space beneath short project lists */}
          {filtered.length > 0 && filtered.length <= 5 && (
            <div
              aria-hidden="true"
              className="pointer-events-none hidden xl:flex flex-col items-center justify-center gap-1.5 pt-5 opacity-85 select-none"
            >
              <div className="flex items-center gap-6 -mb-2">
                <MiniButterflyAccent className="studio-butterfly-float-alt w-7 h-6 opacity-85" />
                <SwallowtailButterflyAccent className="studio-butterfly-float w-9 h-8 opacity-85" />
              </div>
              <div className="flex items-end gap-2">
                <FlowerAccent className="w-6 h-6 mb-2 opacity-85" />
                <FlowerBouquetAccent className="w-40 h-32" />
                <LavenderBlossomAccent className="w-7 h-7 mb-2 opacity-85" />
              </div>
              <FloralVineAccent className="w-60 h-9 opacity-80" />
            </div>
          )}
        </div>

        {/* Selected Project Dedicated Workspace */}
        <div className="xl:col-span-8">
          {!activeProject ? (
            <EmptyState
              title="Select or create a book project"
              description="Choose a book from the list to edit its specifications, creative brief, notes, compliance history, and cross-device packages."
            />
          ) : (
            <div className="studio-card p-6 space-y-6">
              {/* Project Header & Studio Action Strip */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[var(--studio-border-pink)]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-3xl font-bold text-[var(--studio-plum)]">{activeProject.title}</h2>
                    {activeProject.archived && <StudioBadge tone="warn">Archived</StudioBadge>}
                  </div>
                  <p className="text-xs text-[var(--studio-plum-muted)]">
                    Created {new Date(activeProject.createdAt).toLocaleDateString()} · Auto-saved to local IndexedDB ·{' '}
                    {projectArtworkCount} linked artwork asset{projectArtworkCount === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StudioButton
                    variant="secondary"
                    size="sm"
                    onClick={() => duplicateProject(activeProject.id)}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Duplicate
                  </StudioButton>
                  <StudioButton
                    variant="lavender"
                    size="sm"
                    disabled={transferBusy}
                    onClick={() => handleExportPackage(activeProject)}
                  >
                    <Package className="w-3.5 h-3.5" />
                    Export Package (.zip)
                  </StudioButton>
                  <StudioButton
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      updateProject({ ...activeProject, archived: !activeProject.archived }, true)
                    }
                  >
                    {activeProject.archived ? (
                      <>
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        Restore
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        Archive
                      </>
                    )}
                  </StudioButton>
                  <StudioButton
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteTarget(activeProject)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </StudioButton>
                </div>
              </div>

              {/* Jump Directly Into Studios */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { id: 'cover' as const, label: 'Cover Studio', icon: BookMarked },
                  { id: 'interior' as const, label: 'Interior Studio', icon: FileText },
                  { id: 'designer' as const, label: 'Book Designer', icon: Layers },
                  { id: 'compliance' as const, label: 'KDP Check', icon: ShieldCheck },
                  { id: 'export' as const, label: 'Export Files', icon: Download },
                ].map((btn) => {
                  const Icon = btn.icon;
                  return (
                    <StudioButton
                      key={btn.id}
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveModule(btn.id)}
                      className="justify-center"
                    >
                      <Icon className="w-3.5 h-3.5 text-[var(--studio-rose)]" />
                      {btn.label}
                    </StudioButton>
                  );
                })}
              </div>

              {/* Core Metadata Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Book Title
                  </label>
                  <StudioInput
                    value={activeProject.title}
                    onChange={(e) => handleFieldChange('title', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Subtitle
                  </label>
                  <StudioInput
                    value={activeProject.subtitle}
                    onChange={(e) => handleFieldChange('subtitle', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Author Name
                  </label>
                  <StudioInput
                    value={activeProject.authorName}
                    onChange={(e) => handleFieldChange('authorName', e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Project Status
                  </label>
                  <StudioSelect
                    value={activeProject.status}
                    onChange={(e) => handleFieldChange('status', e.target.value as ProjectStatus)}
                  >
                    {PROJECT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </StudioSelect>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Book Type
                  </label>
                  <StudioSelect
                    value={activeProject.bookType}
                    onChange={(e) => handleFieldChange('bookType', e.target.value as BookType)}
                  >
                    {BOOK_TYPES.map((bt) => (
                      <option key={bt} value={bt}>
                        {bt}
                      </option>
                    ))}
                  </StudioSelect>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Associated Series Profile
                  </label>
                  <StudioSelect
                    value={activeProject.seriesId ?? ''}
                    onChange={(e) => handleFieldChange('seriesId', e.target.value || undefined)}
                  >
                    <option value="">Standalone book</option>
                    {seriesProfiles.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </StudioSelect>
                </div>
              </div>

              {/* KDP Print & Trim Settings */}
              <div className="relative overflow-hidden p-4 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-lavender)] space-y-4">
                <FloralSprigAccent className="pointer-events-none absolute -top-2 right-2 w-28 h-18 opacity-40 hidden sm:block" />
                <ButterflyAccent className="studio-butterfly-float pointer-events-none absolute top-2 right-28 w-7 h-6 opacity-60 hidden md:block" />
                <FlowerAccent className="pointer-events-none absolute -bottom-2 left-2 w-6 h-6 opacity-40" />
                <div className="relative text-sm font-semibold text-[var(--studio-plum)]">
                  KDP Trim Size, Binding &amp; Paper Configuration
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs text-[var(--studio-plum-secondary)] mb-1">Binding</label>
                    <StudioSelect
                      value={activeProject.bindingType}
                      onChange={(e) => handleFieldChange('bindingType', e.target.value as BindingType)}
                    >
                      <option value="paperback">Paperback</option>
                      <option value="hardcover">Hardcover (Case Laminate)</option>
                      <option value="ebook">Kindle eBook</option>
                    </StudioSelect>
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--studio-plum-secondary)] mb-1">Trim Size</label>
                    <StudioSelect
                      value={activeProject.trimSizeId}
                      onChange={(e) => handleFieldChange('trimSizeId', e.target.value)}
                    >
                      {KDP_TRIM_SIZES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </StudioSelect>
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--studio-plum-secondary)] mb-1">
                      Page Count (Custom)
                    </label>
                    <StudioInput
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      value={pageCountInput}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === '') {
                          setPageCountInput('');
                          return;
                        }
                        const digits = raw.replace(/[^\d]/g, '');
                        setPageCountInput(digits);
                        const parsed = parseInt(digits, 10);
                        if (Number.isInteger(parsed) && parsed >= 1) {
                          handleFieldChange('pageCount', parsed);
                        }
                      }}
                      onBlur={() => {
                        const parsed = parseInt(pageCountInput, 10);
                        if (/^\d+$/.test(pageCountInput.trim()) && parsed >= 1) {
                          setPageCountInput(String(parsed));
                        } else {
                          setPageCountInput(String(activeProject.pageCount));
                        }
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--studio-plum-secondary)] mb-1">Paper Type</label>
                    <StudioSelect
                      value={activeProject.paperType}
                      onChange={(e) => handleFieldChange('paperType', e.target.value as PaperType)}
                    >
                      <option value="white">White Paper</option>
                      <option value="cream">Cream Paper</option>
                    </StudioSelect>
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--studio-plum-secondary)] mb-1">Ink Type</label>
                    <StudioSelect
                      value={activeProject.inkType}
                      onChange={(e) => handleFieldChange('inkType', e.target.value as InkType)}
                    >
                      <option value="bw">Black &amp; White</option>
                      <option value="standard-color">Standard Color</option>
                      <option value="premium-color">Premium Color</option>
                    </StudioSelect>
                  </div>
                  <div>
                    <label className="block text-xs text-[var(--studio-plum-secondary)] mb-1">
                      Interior Bleed
                    </label>
                    <StudioSelect
                      value={activeProject.bleed ? 'yes' : 'no'}
                      onChange={(e) => handleFieldChange('bleed', e.target.value === 'yes')}
                    >
                      <option value="yes">With Bleed (+0.125")</option>
                      <option value="no">No Bleed</option>
                    </StudioSelect>
                  </div>
                </div>

                {coverGeom && (
                  <div className="rounded-xl bg-white px-4 py-3 border border-[var(--studio-border-pink)] text-xs flex flex-wrap gap-x-6 gap-y-1.5">
                    <span>
                      <strong>Full Cover:</strong> {coverGeom.totalWidthIn.toFixed(3)}" ×{' '}
                      {coverGeom.totalHeightIn.toFixed(3)}" ({coverGeom.targetWidthPx}×
                      {coverGeom.targetHeightPx} px)
                    </span>
                    {coverGeom.spineWidthIn > 0 && (
                      <span>
                        <strong>Spine:</strong> {coverGeom.spineWidthIn.toFixed(3)}" (
                        {coverGeom.spineAllowedText ? 'Spine text allowed' : 'Min 80 pages for spine text'})
                      </span>
                    )}
                    <span>
                      <strong>Gutter Margin:</strong> {activeProject.interiorDesign.margins.inside}"
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[var(--studio-plum-secondary)] mb-1">
                    KDP AI-Generated Content Disclosure Reminder (for Amazon KDP submission)
                  </label>
                  <StudioSelect
                    value={activeProject.aiContentDisclosure}
                    onChange={(e) =>
                      handleFieldChange(
                        'aiContentDisclosure',
                        e.target.value as BookProject['aiContentDisclosure']
                      )
                    }
                  >
                    <option value="none">No AI-generated text or images</option>
                    <option value="ai-assisted">AI-assisted content (human-created with AI editing/refinement)</option>
                    <option value="ai-generated">Contains AI-generated artwork or text (requires disclosure on KDP)</option>
                  </StudioSelect>
                </div>
              </div>

              {/* Creative Brief, Book Description & Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Creative Brief
                  </label>
                  <StudioTextarea
                    rows={3}
                    value={activeProject.creativeBrief}
                    onChange={(e) => handleFieldChange('creativeBrief', e.target.value)}
                    placeholder="Target audience, aesthetic tone, artistic direction..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Book Description
                  </label>
                  <StudioTextarea
                    rows={3}
                    value={activeProject.description}
                    onChange={(e) => handleFieldChange('description', e.target.value)}
                    placeholder="KDP book listing & back cover blurb..."
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Production Notes
                  </label>
                  <StudioTextarea
                    rows={2}
                    value={activeProject.notes}
                    onChange={(e) => handleFieldChange('notes', e.target.value)}
                    placeholder="Personal publishing checklist, proof copy notes, pricing ideas..."
                  />
                </div>
              </div>

              {/* Compliance & Export History Summaries */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[var(--studio-border-pink)]">
                <div className="rounded-2xl bg-[var(--studio-bg-soft)] p-4 border border-[var(--studio-border-pink)]">
                  <div className="text-xs font-semibold text-[var(--studio-plum)] mb-2">
                    Compliance History ({activeProject.complianceHistory.length})
                  </div>
                  {activeProject.complianceHistory.length === 0 ? (
                    <p className="text-xs text-[var(--studio-plum-muted)]">
                      No compliance validations run yet.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-xs">
                      {activeProject.complianceHistory.slice(0, 4).map((rep) => (
                        <li key={rep.id} className="flex items-center justify-between gap-2">
                          <span className="truncate text-[var(--studio-plum-secondary)]">
                            {rep.targetLabel}
                          </span>
                          <StudioBadge
                            tone={
                              rep.overallStatus === 'FAIL'
                                ? 'fail'
                                : rep.overallStatus === 'WARNING'
                                  ? 'warn'
                                  : 'pass'
                            }
                          >
                            {rep.overallStatus}
                          </StudioBadge>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-2xl bg-[var(--studio-bg-soft)] p-4 border border-[var(--studio-border-lavender)]">
                  <div className="text-xs font-semibold text-[var(--studio-plum)] mb-2">
                    Export History ({activeProject.exportHistory.length})
                  </div>
                  {activeProject.exportHistory.length === 0 ? (
                    <p className="text-xs text-[var(--studio-plum-muted)]">
                      No exports generated yet.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 text-xs">
                      {activeProject.exportHistory.slice(0, 4).map((exp) => (
                        <li key={exp.id} className="flex items-center justify-between gap-2">
                          <span className="truncate text-[var(--studio-plum-secondary)]">
                            {exp.filename}
                          </span>
                          <StudioBadge tone="cream">{exp.format}</StudioBadge>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <CreateProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Book Project?"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"? Your original uploaded artwork in the Artwork Library will NOT be deleted, but this book's cover, interior pages, and snapshots will be removed.`}
        confirmLabel="Delete Project"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteProject(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
