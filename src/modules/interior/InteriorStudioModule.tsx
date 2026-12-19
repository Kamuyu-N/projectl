import React, { useState } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  LayoutTemplate,
  ShieldCheck,
  Eye,
  Sliders,
  BookOpen,
  Repeat,
  Save,
  Hash,
} from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import {
  calculateInteriorPageDimensions,
  getMinimumGutterMarginIn,
  getMinimumOutsideMarginIn,
  getRecommendedInteriorMargins,
  resolveTrimDimensions,
} from '../../lib/kdp/specs';
import {
  BUILTIN_INTERIOR_TEMPLATES,
  createPageFromTemplate,
} from '../../lib/canvas/interiorTemplates';
import { validateInteriorAndProjectQA } from '../../lib/kdp/validator';
import { BUNDLED_STUDIO_FONTS } from '../../lib/fonts/catalog';
import type { InteriorPage } from '../../types/studio';
import { BookDesignerModule } from '../designer/BookDesignerModule';
import {
  ConfirmDialog,
  EmptyState,
  StudioBadge,
  StudioButton,
  StudioInput,
  StudioModal,
  StudioSelect,
} from '../../components/ui/Primitives';
import {
  ButterflyAccent,
  FloralSprigAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  LavenderBlossomAccent,
} from '../../components/ui/Accents';

export function InteriorStudioModule() {
  const {
    activeProject,
    updateProject,
    assets,
    customFonts,
    templates,
    saveTemplate,
    setActiveModule,
    notify,
  } = useStudio();

  const [activePageIndex, setActivePageIndex] = useState(0);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [templateApplyMode, setTemplateApplyMode] = useState<'add-page' | 'replace-current'>('add-page');
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [previewAllOpen, setPreviewAllOpen] = useState(false);
  const [repeatModalOpen, setRepeatModalOpen] = useState(false);
  const [repeatCount, setRepeatCount] = useState(10);
  const [saveTplName, setSaveTplName] = useState('');
  const [deleteIdx, setDeleteIdx] = useState<number | null>(null);

  if (!activeProject) {
    return (
      <EmptyState
        icon={<BookOpen className="w-6 h-6" />}
        title="Select or create a book project to open Interior Studio"
        description="Design multi-page journals, planners, coloring books, activity books, and illustrated books with KDP margins, bleed, and page numbering."
        action={
          <StudioButton variant="primary" onClick={() => setActiveModule('projects')}>
            Go to Book Projects
          </StudioButton>
        }
      />
    );
  }

  const trim = resolveTrimDimensions(activeProject);
  const pages = activeProject.interiorDesign.pages;
  const safeIndex = Math.min(activePageIndex, Math.max(0, pages.length - 1));
  const currentPage = pages[safeIndex];
  const interiorDims = calculateInteriorPageDimensions(
    trim.widthIn,
    trim.heightIn,
    activeProject.interiorDesign.bleed
  );
  const minGutter = getMinimumGutterMarginIn(activeProject.pageCount);
  const minOuter = getMinimumOutsideMarginIn(activeProject.interiorDesign.bleed);
  const savedInteriorTemplates = templates.filter((t) => t.kind === 'interior');

  const commitPages = async (nextPages: InteriorPage[], focusIndex?: number) => {
    await updateProject(
      {
        ...activeProject,
        interiorDesign: {
          ...activeProject.interiorDesign,
          pages: nextPages,
          updatedAt: new Date().toISOString(),
        },
        lastEditedTarget: 'interior',
      },
      true
    );
    if (focusIndex !== undefined) {
      setActivePageIndex(Math.max(0, Math.min(focusIndex, nextPages.length - 1)));
    }
  };

  const addBlankPage = async (afterCurrent = true) => {
    const insertAt = afterCurrent ? safeIndex + 1 : pages.length;
    const newPage = createPageFromTemplate({
      templateId: 'blank',
      title: `Page ${insertAt + 1}`,
      pageWidthIn: interiorDims.pageWidthIn,
      pageHeightIn: interiorDims.pageHeightIn,
      margins: activeProject.interiorDesign.margins,
      bleed: activeProject.interiorDesign.bleed,
      isRightPage: insertAt % 2 === 0,
    });
    const next = [...pages];
    next.splice(insertAt, 0, newPage);
    await commitPages(next, insertAt);
    notify(`Added blank page at position ${insertAt + 1}.`, 'success');
  };

  const duplicateCurrentPage = async () => {
    if (!currentPage) return;
    const clone: InteriorPage = {
      ...structuredClone(currentPage),
      id: crypto.randomUUID(),
      title: `${currentPage.title} (Copy)`,
      layers: currentPage.layers.map((l) => ({ ...structuredClone(l), id: crypto.randomUUID() })),
    };
    const next = [...pages];
    next.splice(safeIndex + 1, 0, clone);
    await commitPages(next, safeIndex + 1);
    notify(`Duplicated "${currentPage.title}".`, 'success');
  };

  const handleRepeatPage = async () => {
    if (!currentPage || repeatCount < 1) return;
    const clamped = Math.min(200, repeatCount);
    const copies: InteriorPage[] = Array.from({ length: clamped }, (_, i) => ({
      ...structuredClone(currentPage),
      id: crypto.randomUUID(),
      title: `Page ${pages.length + i + 1}`,
      layers: currentPage.layers.map((l) => ({ ...structuredClone(l), id: crypto.randomUUID() })),
    }));
    const next = [...pages, ...copies];
    await commitPages(next, next.length - 1);
    setRepeatModalOpen(false);
    notify(`Added ${clamped} repeated copies of "${currentPage.title}" (${next.length} pages total).`, 'success');
  };

  const movePage = async (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= pages.length) return;
    const next = [...pages];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    await commitPages(next, target);
  };

  const deletePageAt = async (idx: number) => {
    if (pages.length <= 1) {
      notify('A book interior keeps at least one page. Clear its layers instead if needed.', 'warn');
      return;
    }
    const next = pages.filter((_, i) => i !== idx);
    await commitPages(next, Math.max(0, idx - 1));
    notify('Deleted page from interior.', 'info');
  };

  const applyBuiltInTemplate = async (templateId: InteriorPage['templateKind']) => {
    const targetIdx = templateApplyMode === 'add-page' ? pages.length : safeIndex;
    const built = createPageFromTemplate({
      templateId,
      title:
        templateApplyMode === 'add-page'
          ? `Page ${pages.length + 1}`
          : currentPage?.title || `Page ${safeIndex + 1}`,
      pageWidthIn: interiorDims.pageWidthIn,
      pageHeightIn: interiorDims.pageHeightIn,
      margins: activeProject.interiorDesign.margins,
      bleed: activeProject.interiorDesign.bleed,
      isRightPage: targetIdx % 2 === 0,
    });

    if (templateApplyMode === 'add-page') {
      await commitPages([...pages, built], pages.length);
      notify(`Added "${templateId}" page to interior.`, 'success');
    } else {
      const next = pages.map((p, i) => (i === safeIndex ? built : p));
      await commitPages(next, safeIndex);
      notify(`Applied "${templateId}" layout to Page ${safeIndex + 1}.`, 'success');
    }
    setTemplateModalOpen(false);
  };

  const runInteriorQA = async () => {
    const report = validateInteriorAndProjectQA({
      project: activeProject,
      assets,
      customFonts,
    });
    await updateProject(
      {
        ...activeProject,
        complianceHistory: [report, ...activeProject.complianceHistory].slice(0, 30),
      },
      true
    );
    if (report.failCount > 0) {
      notify(
        `Interior QA found ${report.failCount} mandatory issue(s). Opening KDP Compliance report…`,
        'error'
      );
      setActiveModule('compliance');
    } else if (report.warningCount > 0) {
      notify(`Interior passed mandatory checks with ${report.warningCount} advisory warning(s).`, 'warn');
    } else {
      notify('Interior pages passed all KDP margin, bleed, font, and resolution checks!', 'success');
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Interior Studio Header */}
      <section className="relative overflow-hidden studio-card p-4 sm:p-5 space-y-4">
        <FloralSprigAccent className="pointer-events-none absolute -top-2 right-4 w-28 h-18 opacity-35 hidden md:block" />
        <FlowerBouquetAccent className="pointer-events-none absolute -bottom-3 -left-2 w-24 h-18 opacity-30 hidden sm:block" />
        <LavenderBlossomAccent className="pointer-events-none absolute top-2 right-32 w-7 h-7 opacity-45 hidden lg:block" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-3xl font-bold text-[var(--studio-plum)]">Interior Studio</h1>
              <FlowerAccent className="w-5 h-5 opacity-90 shrink-0" />
              <ButterflyAccent className="studio-butterfly-float-alt w-7 h-6 opacity-80 shrink-0" />
              <StudioBadge tone="lavender">
                {pages.length} Designed Page{pages.length === 1 ? '' : 's'} (Target: {activeProject.pageCount} pp)
              </StudioBadge>
              <StudioBadge tone="cream">
                {interiorDims.pageWidthIn.toFixed(3)}" × {interiorDims.pageHeightIn.toFixed(3)}"
                {activeProject.interiorDesign.bleed ? ' (With Bleed)' : ' (No Bleed)'}
              </StudioBadge>
            </div>
            <p className="text-xs text-[var(--studio-plum-secondary)] mt-0.5">
              Multi-page workspace for journals, planners, coloring books, activity books, and illustrated editions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StudioButton variant="secondary" size="sm" onClick={() => addBlankPage(true)}>
              <Plus className="w-3.5 h-3.5" />
              Blank Page
            </StudioButton>
            <StudioButton
              variant="lavender"
              size="sm"
              onClick={() => {
                setTemplateApplyMode('add-page');
                setTemplateModalOpen(true);
              }}
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              Page Templates
            </StudioButton>
            <StudioButton variant="outline" size="sm" onClick={() => setRepeatModalOpen(true)}>
              <Repeat className="w-3.5 h-3.5" />
              Repeat Layout
            </StudioButton>
            <StudioButton variant="outline" size="sm" onClick={() => setSettingsModalOpen(true)}>
              <Sliders className="w-3.5 h-3.5" />
              Margins &amp; Numbers
            </StudioButton>
            <StudioButton variant="outline" size="sm" onClick={() => setPreviewAllOpen(true)}>
              <Eye className="w-3.5 h-3.5" />
              All Pages
            </StudioButton>
            <StudioButton variant="primary" size="sm" onClick={runInteriorQA}>
              <ShieldCheck className="w-3.5 h-3.5" />
              Validate Interior
            </StudioButton>
          </div>
        </div>

        {/* Multi-Page Sequence Filmstrip (Scrollable Touch & Desktop Strip) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-1">
          {pages.map((pg, idx) => {
            const active = idx === safeIndex;
            return (
              <div
                key={pg.id}
                onClick={() => setActivePageIndex(idx)}
                className={`shrink-0 w-44 rounded-2xl border p-2.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--studio-blush)] border-[var(--studio-rose)] shadow-xs'
                    : 'bg-[var(--studio-cream)] border-[var(--studio-border-pink)] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-[var(--studio-plum)] truncate">
                    #{idx + 1} · {pg.title}
                  </span>
                  <span className="text-[10px] text-[var(--studio-plum-muted)]">
                    {idx % 2 === 0 ? 'R' : 'L'}
                  </span>
                </div>
                <div className="text-[10px] text-[var(--studio-plum-muted)] mt-0.5 flex items-center justify-between">
                  <span>{pg.templateKind}</span>
                  <span>{pg.layers.length} layers</span>
                </div>

                {active && (
                  <div
                    className="flex items-center justify-between gap-1 mt-2 pt-1.5 border-t border-[var(--studio-border-pink)]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePage(idx, -1)}
                      title="Move page earlier"
                      className="p-1 rounded-lg bg-white border border-[var(--studio-border-pink)] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3 -rotate-90" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === pages.length - 1}
                      onClick={() => movePage(idx, 1)}
                      title="Move page later"
                      className="p-1 rounded-lg bg-white border border-[var(--studio-border-pink)] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3 -rotate-90" />
                    </button>
                    <button
                      type="button"
                      onClick={duplicateCurrentPage}
                      title="Duplicate page"
                      className="p-1 rounded-lg bg-white border border-[var(--studio-border-pink)] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteIdx(idx)}
                      title="Delete page"
                      className="p-1 rounded-lg bg-white border border-[var(--status-fail-border)] text-[var(--status-fail-text)] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Current Page Quick Controls (Title, Page Number Toggle, Sync Target Page Count) */}
        {currentPage && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[var(--studio-border-pink)] text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-semibold text-[var(--studio-plum)]">Editing Page {safeIndex + 1}:</span>
              <StudioInput
                aria-label="Current page title"
                value={currentPage.title}
                onChange={(e) => {
                  const val = e.target.value;
                  const next = pages.map((p, i) => (i === safeIndex ? { ...p, title: val } : p));
                  commitPages(next);
                }}
                className="!w-44 !min-h-[34px] !py-1 text-xs"
              />
              <label className="flex items-center gap-1.5 text-[var(--studio-plum-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={currentPage.showPageNumber}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    const next = pages.map((p, i) =>
                      i === safeIndex ? { ...p, showPageNumber: checked } : p
                    );
                    commitPages(next);
                  }}
                />
                Show Page # on this page
              </label>
            </div>

            {pages.length !== activeProject.pageCount && activeProject.bindingType !== 'ebook' && (
              <StudioButton
                variant="outline"
                size="sm"
                onClick={() =>
                  updateProject({ ...activeProject, pageCount: Math.max(24, pages.length) }, true)
                }
              >
                <Hash className="w-3.5 h-3.5" />
                Sync Book Page Count to {pages.length} pp
              </StudioButton>
            )}
          </div>
        )}
      </section>

      {/* Non-Destructive Layer Canvas Locked to Active Interior Page */}
      <BookDesignerModule forcedSurface="interior" forcedPageIndex={safeIndex} />

      {/* Page Templates Modal */}
      <StudioModal
        open={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        title="Interior Page Templates"
        subtitle="Layouts are strictly optional and never added automatically unless you choose one."
        maxWidth="max-w-3xl"
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StudioButton
              variant={templateApplyMode === 'add-page' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setTemplateApplyMode('add-page')}
            >
              Add as New Page
            </StudioButton>
            <StudioButton
              variant={templateApplyMode === 'replace-current' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setTemplateApplyMode('replace-current')}
            >
              Apply to Current Page (#{safeIndex + 1})
            </StudioButton>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {BUILTIN_INTERIOR_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-2xl border border-[var(--studio-border-pink)] bg-white p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-editorial text-xl font-bold text-[var(--studio-plum)]">
                      {tpl.name}
                    </span>
                    <StudioBadge tone="lavender">{tpl.category}</StudioBadge>
                  </div>
                  <p className="text-xs text-[var(--studio-plum-secondary)] leading-relaxed">
                    {tpl.description}
                  </p>
                </div>
                <StudioButton variant="secondary" size="sm" onClick={() => applyBuiltInTemplate(tpl.id)}>
                  {templateApplyMode === 'add-page' ? 'Add Page with Layout' : 'Apply to Page'}
                </StudioButton>
              </div>
            ))}
          </div>

          {savedInteriorTemplates.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-[var(--studio-border-pink)]">
              <div className="text-sm font-semibold text-[var(--studio-plum)]">
                Your Saved Reusable Page Templates
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedInteriorTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="rounded-2xl border border-[var(--studio-border-lavender)] bg-[var(--studio-cream)] p-3.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--studio-plum)] truncate">{tpl.name}</div>
                      <div className="text-[10px] text-[var(--studio-plum-muted)]">
                        {tpl.layers.length} layers
                      </div>
                    </div>
                    <StudioButton
                      variant="lavender"
                      size="sm"
                      onClick={async () => {
                        const built: InteriorPage = {
                          id: crypto.randomUUID(),
                          title: tpl.name,
                          templateKind: 'custom',
                          backgroundColor: tpl.backgroundColor,
                          layers: structuredClone(tpl.layers).map((l) => ({
                            ...l,
                            id: crypto.randomUUID(),
                          })),
                          showPageNumber: true,
                        };
                        if (templateApplyMode === 'add-page') {
                          await commitPages([...pages, built], pages.length);
                        } else {
                          await commitPages(
                            pages.map((p, i) => (i === safeIndex ? built : p)),
                            safeIndex
                          );
                        }
                        setTemplateModalOpen(false);
                        notify(`Applied custom page template "${tpl.name}".`, 'success');
                      }}
                    >
                      Use
                    </StudioButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Save Current Page as Reusable Interior Template */}
          {currentPage && (
            <div className="p-4 rounded-2xl bg-[var(--studio-blush)]/60 border border-[var(--studio-border-pink)] flex flex-wrap items-center gap-2.5">
              <StudioInput
                placeholder="Save current page as reusable interior template…"
                value={saveTplName}
                onChange={(e) => setSaveTplName(e.target.value)}
                className="flex-1 min-w-[180px]"
              />
              <StudioButton
                variant="primary"
                size="sm"
                disabled={!saveTplName.trim()}
                onClick={async () => {
                  await saveTemplate({
                    id: crypto.randomUUID(),
                    name: saveTplName.trim(),
                    kind: 'interior',
                    category: activeProject.bookType,
                    description: `Saved from "${activeProject.title}"`,
                    backgroundColor: currentPage.backgroundColor,
                    layers: structuredClone(currentPage.layers),
                    createdAt: new Date().toISOString(),
                  });
                  setSaveTplName('');
                }}
              >
                <Save className="w-3.5 h-3.5" />
                Save Template
              </StudioButton>
            </div>
          )}
        </div>
      </StudioModal>

      {/* Repeat Page Layout Modal (for Journals, Planners, Notebooks) */}
      <StudioModal
        open={repeatModalOpen}
        onClose={() => setRepeatModalOpen(false)}
        title="Repeat Current Page Layout"
        subtitle={`Duplicate "${currentPage?.title ?? 'Page'}" multiple times to quickly assemble your journal, planner, or notebook manuscript.`}
        maxWidth="max-w-md"
        footer={
          <>
            <StudioButton variant="outline" onClick={() => setRepeatModalOpen(false)}>
              Cancel
            </StudioButton>
            <StudioButton variant="primary" onClick={handleRepeatPage}>
              <Repeat className="w-4 h-4" />
              Add {repeatCount} Copies
            </StudioButton>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-[var(--studio-plum)]">
            Number of repeated copies to append (1–200)
          </label>
          <StudioInput
            type="number"
            min={1}
            max={200}
            value={repeatCount}
            onChange={(e) => setRepeatCount(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
          />
          <p className="text-xs text-[var(--studio-plum-muted)]">
            Current total: {pages.length} page(s). After repeating: {pages.length + repeatCount} page(s). Every repeated
            page stays independently editable.
          </p>
        </div>
      </StudioModal>

      {/* Interior Margins, Bleed & Page Numbering Modal */}
      <StudioModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        title="Interior Margins, Bleed & Page Numbering"
        subtitle={`KDP minimums for ${activeProject.pageCount} pages: Gutter ≥ ${minGutter}", Outside/Top/Bottom ≥ ${minOuter}"`}
        maxWidth="max-w-xl"
        footer={
          <>
            <StudioButton
              variant="lavender"
              onClick={() => {
                const rec = getRecommendedInteriorMargins(
                  activeProject.pageCount,
                  activeProject.interiorDesign.bleed
                );
                updateProject(
                  {
                    ...activeProject,
                    interiorDesign: { ...activeProject.interiorDesign, margins: rec },
                  },
                  true
                );
                notify('Applied KDP recommended safe interior margins.', 'success');
              }}
            >
              Reset to KDP Recommended Margins
            </StudioButton>
            <StudioButton variant="primary" onClick={() => setSettingsModalOpen(false)}>
              Done
            </StudioButton>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                Inside / Gutter Margin (min {minGutter}")
              </label>
              <StudioInput
                type="number"
                step="0.05"
                min={0.25}
                max={2}
                value={activeProject.interiorDesign.margins.inside}
                onChange={(e) =>
                  updateProject({
                    ...activeProject,
                    interiorDesign: {
                      ...activeProject.interiorDesign,
                      margins: {
                        ...activeProject.interiorDesign.margins,
                        inside: Number(e.target.value) || 0.375,
                      },
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                Outside Margin (min {minOuter}")
              </label>
              <StudioInput
                type="number"
                step="0.05"
                min={0.2}
                max={2}
                value={activeProject.interiorDesign.margins.outside}
                onChange={(e) =>
                  updateProject({
                    ...activeProject,
                    interiorDesign: {
                      ...activeProject.interiorDesign,
                      margins: {
                        ...activeProject.interiorDesign.margins,
                        outside: Number(e.target.value) || 0.375,
                      },
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                Top Margin (min {minOuter}")
              </label>
              <StudioInput
                type="number"
                step="0.05"
                min={0.2}
                max={2}
                value={activeProject.interiorDesign.margins.top}
                onChange={(e) =>
                  updateProject({
                    ...activeProject,
                    interiorDesign: {
                      ...activeProject.interiorDesign,
                      margins: {
                        ...activeProject.interiorDesign.margins,
                        top: Number(e.target.value) || 0.375,
                      },
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                Bottom Margin (min {minOuter}")
              </label>
              <StudioInput
                type="number"
                step="0.05"
                min={0.2}
                max={2}
                value={activeProject.interiorDesign.margins.bottom}
                onChange={(e) =>
                  updateProject({
                    ...activeProject,
                    interiorDesign: {
                      ...activeProject.interiorDesign,
                      margins: {
                        ...activeProject.interiorDesign.margins,
                        bottom: Number(e.target.value) || 0.375,
                      },
                    },
                  })
                }
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[var(--studio-plum)] p-3 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-pink)] cursor-pointer">
            <input
              type="checkbox"
              checked={activeProject.interiorDesign.bleed}
              onChange={(e) =>
                updateProject({
                  ...activeProject,
                  bleed: e.target.checked,
                  interiorDesign: { ...activeProject.interiorDesign, bleed: e.target.checked },
                })
              }
            />
            Enable Interior Bleed (+0.125" top, bottom, and outer edge for full-bleed art &amp; backgrounds)
          </label>

          {/* Page Numbering */}
          <div className="p-4 rounded-2xl bg-[var(--studio-lavender-soft)]/60 border border-[var(--studio-border-lavender)] space-y-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-[var(--studio-plum)] cursor-pointer">
              <input
                type="checkbox"
                checked={activeProject.interiorDesign.pageNumbering.enabled}
                onChange={(e) =>
                  updateProject({
                    ...activeProject,
                    interiorDesign: {
                      ...activeProject.interiorDesign,
                      pageNumbering: {
                        ...activeProject.interiorDesign.pageNumbering,
                        enabled: e.target.checked,
                      },
                    },
                  })
                }
              />
              Enable Automatic Page Numbering on Export
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] text-[var(--studio-plum-muted)]">Position</label>
                <StudioSelect
                  value={activeProject.interiorDesign.pageNumbering.position}
                  onChange={(e) =>
                    updateProject({
                      ...activeProject,
                      interiorDesign: {
                        ...activeProject.interiorDesign,
                        pageNumbering: {
                          ...activeProject.interiorDesign.pageNumbering,
                          position: e.target.value as 'bottom-center' | 'bottom-outer' | 'top-outer',
                        },
                      },
                    })
                  }
                >
                  <option value="bottom-center">Bottom Center</option>
                  <option value="bottom-outer">Bottom Outer Corner</option>
                  <option value="top-outer">Top Outer Corner</option>
                </StudioSelect>
              </div>
              <div>
                <label className="text-[11px] text-[var(--studio-plum-muted)]">Font</label>
                <StudioSelect
                  value={activeProject.interiorDesign.pageNumbering.fontFamily}
                  onChange={(e) =>
                    updateProject({
                      ...activeProject,
                      interiorDesign: {
                        ...activeProject.interiorDesign,
                        pageNumbering: {
                          ...activeProject.interiorDesign.pageNumbering,
                          fontFamily: e.target.value,
                        },
                      },
                    })
                  }
                >
                  {BUNDLED_STUDIO_FONTS.map((f) => (
                    <option key={f.id} value={f.family}>
                      {f.displayName}
                    </option>
                  ))}
                </StudioSelect>
              </div>
              <div>
                <label className="text-[11px] text-[var(--studio-plum-muted)]">Start #</label>
                <StudioInput
                  type="number"
                  min={1}
                  value={activeProject.interiorDesign.pageNumbering.startPage}
                  onChange={(e) =>
                    updateProject({
                      ...activeProject,
                      interiorDesign: {
                        ...activeProject.interiorDesign,
                        pageNumbering: {
                          ...activeProject.interiorDesign.pageNumbering,
                          startPage: Math.max(1, Number(e.target.value) || 1),
                        },
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </StudioModal>

      {/* Multi-Page Preview Grid Modal */}
      <StudioModal
        open={previewAllOpen}
        onClose={() => setPreviewAllOpen(false)}
        title={`Page Sequence Overview (${pages.length} Pages)`}
        subtitle="Click any page to jump straight to it in the editor."
        maxWidth="max-w-4xl"
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {pages.map((pg, idx) => (
            <button
              key={pg.id}
              type="button"
              onClick={() => {
                setActivePageIndex(idx);
                setPreviewAllOpen(false);
              }}
              className={`rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                idx === safeIndex
                  ? 'border-[var(--studio-rose)] bg-[var(--studio-blush)]'
                  : 'border-[var(--studio-border-pink)] bg-white hover:bg-[var(--studio-cream)]'
              }`}
            >
              <div
                className="aspect-[6/9] rounded-xl border border-[var(--studio-border-lavender)] mb-2 flex flex-col items-center justify-center p-2 text-center"
                style={{ backgroundColor: pg.backgroundColor }}
              >
                <span className="font-editorial text-lg font-bold text-[var(--studio-plum)]">
                  p. {idx + 1}
                </span>
                <span className="text-[10px] text-[var(--studio-plum-muted)] mt-0.5">
                  {pg.layers.length} layer{pg.layers.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="text-xs font-semibold text-[var(--studio-plum)] truncate">{pg.title}</div>
              <div className="text-[10px] text-[var(--studio-plum-muted)]">{pg.templateKind}</div>
            </button>
          ))}
        </div>
      </StudioModal>

      <ConfirmDialog
        open={deleteIdx !== null}
        title="Delete Interior Page?"
        message={`Delete Page ${(deleteIdx ?? 0) + 1} ("${deleteIdx !== null ? pages[deleteIdx]?.title : ''}") from your manuscript?`}
        confirmLabel="Delete Page"
        destructive
        onCancel={() => setDeleteIdx(null)}
        onConfirm={async () => {
          if (deleteIdx !== null) await deletePageAt(deleteIdx);
          setDeleteIdx(null);
        }}
      />
    </div>
  );
}
