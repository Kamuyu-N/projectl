import React, { useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import {
  ShieldCheck,
  Upload,
  LayoutTemplate,
  History,
  Copy,
  Save,
  BookOpen,
  RotateCcw,
  BookmarkPlus,
} from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import {
  calculateKdpCoverGeometry,
  resolveTrimDimensions,
} from '../../lib/kdp/specs';
import {
  validateCoverDesign,
  validateUploadedCoverFile,
} from '../../lib/kdp/validator';
import { BUILTIN_COVER_TEMPLATES } from '../../lib/canvas/coverTemplates';
import { analyzeImageBlob } from '../../lib/image/analysis';
import type { ComplianceReportRecord, CoverType } from '../../types/studio';
import { BookDesignerModule } from '../designer/BookDesignerModule';
import { CoverRejectionModal } from '../../components/compliance/CoverRejectionModal';
import {
  EmptyState,
  StudioBadge,
  StudioButton,
  StudioInput,
  StudioModal,
  StudioSelect,
} from '../../components/ui/Primitives';
import {
  FloralSprigAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  MiniButterflyAccent,
  SwallowtailButterflyAccent,
} from '../../components/ui/Accents';

export function CoverStudioModule() {
  const {
    activeProject,
    updateProject,
    assets,
    customFonts,
    snapshots,
    templates,
    createSnapshot,
    restoreSnapshot,
    saveTemplate,
    importArtworkFiles,
    setActiveModule,
    notify,
  } = useStudio();

  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versionLabel, setVersionLabel] = useState('');
  const [saveTplName, setSaveTplName] = useState('');
  const [blockingReport, setBlockingReport] = useState<{
    report: ComplianceReportRecord;
    isUpload: boolean;
  } | null>(null);
  const coverUploadRef = useRef<HTMLInputElement>(null);

  if (!activeProject) {
    return (
      <EmptyState
        icon={<BookOpen className="w-6 h-6" />}
        title="Select or create a book project to open Cover Studio"
        description="Cover Studio automatically computes official KDP dimensions, spine width, bleed/wrap, safe zones, and barcode reservation areas for your active book."
        action={
          <StudioButton variant="primary" onClick={() => setActiveModule('projects')}>
            Go to Book Projects
          </StudioButton>
        }
      />
    );
  }

  const trim = resolveTrimDimensions(activeProject);
  const geom = calculateKdpCoverGeometry({
    coverType: activeProject.coverDesign.coverType,
    bindingType: activeProject.bindingType,
    trimWidthIn: trim.widthIn,
    trimHeightIn: trim.heightIn,
    pageCount: activeProject.pageCount,
    paperType: activeProject.paperType,
    inkType: activeProject.inkType,
  });

  const coverSnapshots = snapshots.filter(
    (s) => s.projectId === activeProject.id && (s.scope === 'cover' || s.scope === 'project')
  );
  const savedCoverTemplates = templates.filter((t) => t.kind === 'cover');
  const latestCoverReport = activeProject.complianceHistory.find(
    (r) => r.target === 'cover-design' || r.target === 'source-cover-image' || r.target === 'cover-pdf'
  );

  const handleCoverTypeChange = (nextCoverType: CoverType) => {
    const nextBinding =
      nextCoverType === 'ebook-front'
        ? 'ebook'
        : nextCoverType === 'hardcover-full-wrap'
          ? 'hardcover'
          : 'paperback';

    updateProject(
      {
        ...activeProject,
        bindingType: nextBinding,
        coverDesign: {
          ...activeProject.coverDesign,
          coverType: nextCoverType,
          showBarcodeZone:
            nextCoverType === 'paperback-full-wrap' || nextCoverType === 'hardcover-full-wrap',
          updatedAt: new Date().toISOString(),
        },
      },
      true
    );
  };

  const handleValidateLiveCover = async () => {
    const report = validateCoverDesign({
      project: activeProject,
      assets,
      customFonts,
    });

    await updateProject(
      {
        ...activeProject,
        complianceHistory: [report, ...activeProject.complianceHistory].slice(0, 30),
        status:
          report.isKdpCompliant && activeProject.status === 'Compliance Check'
            ? 'Ready for Export'
            : activeProject.status,
      },
      true
    );

    if (report.failCount > 0) {
      setBlockingReport({ report, isUpload: false });
    } else if (report.warningCount > 0) {
      notify(
        `Cover passed mandatory checks with ${report.warningCount} advisory warning(s). Review in KDP Compliance.`,
        'warn'
      );
    } else {
      notify('All automated KDP technical checks passed for this cover design!', 'success');
    }
  };

  /**
   * STRICT COVER UPLOAD VALIDATION:
   * Inspects uploaded PNG, JPEG, WebP, or PDF cover file against the selected KDP book specs.
   * Rejects noncompliant covers with the mandatory blocking CoverRejectionModal!
   */
  const handleUploadAndValidateCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const lower = file.name.toLowerCase();
    const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');

    let widthPx: number | undefined;
    let heightPx: number | undefined;
    let sharpnessScore: number | undefined;
    let pdfWidthIn: number | undefined;
    let pdfHeightIn: number | undefined;

    try {
      if (isPdf) {
        const bytes = await file.arrayBuffer();
        const pdfDoc = await PDFDocument.load(bytes);
        const firstPage = pdfDoc.getPage(0);
        const size = firstPage.getSize();
        pdfWidthIn = Number((size.width / 72).toFixed(3));
        pdfHeightIn = Number((size.height / 72).toFixed(3));
      } else {
        const analyzed = await analyzeImageBlob(file);
        widthPx = analyzed.widthPx;
        heightPx = analyzed.heightPx;
        sharpnessScore = analyzed.sharpnessScore;
      }
    } catch {
      notify('Could not read cover file dimensions. Please upload a valid PDF, PNG, JPEG, or WebP file.', 'error');
      return;
    }

    const report = validateUploadedCoverFile({
      project: activeProject,
      fileMeta: {
        filename: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
        widthPx,
        heightPx,
        sharpnessScore,
        isPdf,
        pdfWidthIn,
        pdfHeightIn,
      },
      validationMode: isPdf ? 'cover-pdf' : 'source-cover-image',
    });

    await updateProject(
      {
        ...activeProject,
        complianceHistory: [report, ...activeProject.complianceHistory].slice(0, 30),
        coverDesign: {
          ...activeProject.coverDesign,
          uploadedCoverValidated: report.isKdpCompliant,
        },
      },
      true
    );

    if (report.failCount > 0) {
      // MANDATORY REJECTION: Do NOT accept as valid final cover; display blocking modal!
      setBlockingReport({ report, isUpload: true });
      return;
    }

    // Passed mandatory requirements! If it's a raster image, also import cleanly into Artwork Library and place onto cover canvas
    if (!isPdf) {
      const imported = await importArtworkFiles([file], {
        category: 'Cover artwork',
        projectId: activeProject.id,
      });
      if (imported[0]) {
        const coverImgLayer = {
          id: crypto.randomUUID(),
          name: `Validated Cover: ${imported[0].customName}`,
          type: 'image' as const,
          assetId: imported[0].id,
          x: 0,
          y: 0,
          width: geom.totalWidthIn,
          height: geom.totalHeightIn,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          fit: 'cover' as const,
          filter: 'none' as const,
          brightness: 100,
          contrast: 100,
          borderRadius: 0,
        };
        await updateProject(
          {
            ...activeProject,
            complianceHistory: [report, ...activeProject.complianceHistory].slice(0, 30),
            coverDesign: {
              ...activeProject.coverDesign,
              uploadedCoverAssetId: imported[0].id,
              uploadedCoverValidated: true,
              layers: [coverImgLayer, ...activeProject.coverDesign.layers],
              updatedAt: new Date().toISOString(),
            },
          },
          true
        );
      }
    }

    notify(
      report.warningCount > 0
        ? `Cover "${file.name}" passed mandatory KDP technical checks with ${report.warningCount} warning(s).`
        : `Cover "${file.name}" passed all automated KDP technical checks!`,
      report.warningCount > 0 ? 'warn' : 'success'
    );
  };

  const applyBuiltInTemplate = async (tplId: string) => {
    const tpl = BUILTIN_COVER_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    await createSnapshot(activeProject.id, 'cover', `Auto-backup before ${tpl.name}`);
    const newLayers = tpl.buildLayers(activeProject, geom);
    await updateProject(
      {
        ...activeProject,
        coverDesign: {
          ...activeProject.coverDesign,
          backgroundColor: tpl.backgroundColor,
          layers: newLayers,
          updatedAt: new Date().toISOString(),
        },
        lastEditedTarget: 'cover',
      },
      true
    );
    setTemplatesOpen(false);
    notify(`Applied "${tpl.name}" cover template sized cleanly to ${geom.totalWidthIn.toFixed(3)}" × ${geom.totalHeightIn.toFixed(3)}".`, 'success');
  };

  const handleSaveCurrentAsTemplate = async () => {
    if (!saveTplName.trim()) return;
    await saveTemplate({
      id: crypto.randomUUID(),
      name: saveTplName.trim(),
      kind: 'cover',
      category: activeProject.bookType,
      description: `Custom ${activeProject.coverDesign.coverType} template from "${activeProject.title}"`,
      backgroundColor: activeProject.coverDesign.backgroundColor,
      layers: structuredClone(activeProject.coverDesign.layers),
      createdAt: new Date().toISOString(),
    });
    setSaveTplName('');
  };

  return (
    <div className="space-y-4">
      {/* Specialized Cover Studio Header & KDP Spec Bar */}
      <section className="relative overflow-hidden studio-card p-4 sm:p-5 space-y-4">
        <FloralSprigAccent className="pointer-events-none absolute -top-2 right-4 w-28 h-18 opacity-35 hidden md:block" />
        <FlowerBouquetAccent className="pointer-events-none absolute -bottom-3 -left-2 w-24 h-18 opacity-30 hidden sm:block" />
        <SwallowtailButterflyAccent className="studio-butterfly-float pointer-events-none absolute top-2 right-32 w-8 h-7 opacity-60 hidden lg:block" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-3xl font-bold text-[var(--studio-plum)]">Cover Studio</h1>
              <MiniButterflyAccent className="w-6 h-5 rotate-6 opacity-85 shrink-0" />
              <FlowerAccent className="w-5 h-5 opacity-85 shrink-0" />
              {latestCoverReport && (
                <StudioBadge
                  tone={
                    latestCoverReport.overallStatus === 'FAIL'
                      ? 'fail'
                      : latestCoverReport.overallStatus === 'WARNING'
                        ? 'warn'
                        : 'pass'
                  }
                >
                  KDP Check: {latestCoverReport.overallStatus}
                </StudioBadge>
              )}
            </div>
            <p className="text-xs text-[var(--studio-plum-secondary)] mt-0.5">
              Design eBook front covers, paperback full-wrap covers, and hardcover case-laminate covers with live KDP validation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={coverUploadRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf"
              className="hidden"
              onChange={handleUploadAndValidateCover}
            />
            <StudioButton
              variant="lavender"
              size="sm"
              onClick={() => coverUploadRef.current?.click()}
            >
              <Upload className="w-4 h-4" />
              Upload &amp; Validate Cover File
            </StudioButton>
            <StudioButton variant="secondary" size="sm" onClick={() => setTemplatesOpen(true)}>
              <LayoutTemplate className="w-4 h-4" />
              Templates
            </StudioButton>
            <StudioButton variant="outline" size="sm" onClick={() => setVersionsOpen(true)}>
              <History className="w-4 h-4" />
              Versions ({coverSnapshots.length})
            </StudioButton>
            <StudioButton variant="primary" size="sm" onClick={handleValidateLiveCover}>
              <ShieldCheck className="w-4 h-4" />
              Validate Cover Now
            </StudioButton>
          </div>
        </div>

        {/* Cover Format Selector & Live Official KDP Calculation Strip */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3.5 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-lavender)]">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold text-[var(--studio-plum)] mb-1">
              Cover Layout Format
            </label>
            <StudioSelect
              value={activeProject.coverDesign.coverType}
              onChange={(e) => handleCoverTypeChange(e.target.value as CoverType)}
              className="!min-h-[38px] !py-1 text-xs"
            >
              <option value="paperback-full-wrap">Paperback Full-Wrap (Back + Spine + Front)</option>
              <option value="paperback-front">Paperback Front Cover Only</option>
              <option value="hardcover-full-wrap">Hardcover Full-Wrap (Case Laminate)</option>
              <option value="ebook-front">Kindle eBook Front Cover (1600×2560)</option>
            </StudioSelect>
          </div>

          <div className="md:col-span-5 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            <div className="bg-white rounded-xl px-3 py-2 border border-[var(--studio-border-pink)]">
              <div className="text-[10px] text-[var(--studio-plum-muted)]">Full Cover Size</div>
              <div className="font-bold text-[var(--studio-plum)]">
                {geom.totalWidthIn.toFixed(3)}" × {geom.totalHeightIn.toFixed(3)}"
              </div>
              <div className="text-[10px] text-[var(--studio-plum-muted)]">
                {geom.targetWidthPx}×{geom.targetHeightPx} px
              </div>
            </div>
            <div className="bg-white rounded-xl px-3 py-2 border border-[var(--studio-border-pink)]">
              <div className="text-[10px] text-[var(--studio-plum-muted)]">Spine Width</div>
              <div className="font-bold text-[var(--studio-rose)]">
                {geom.spineWidthIn > 0 ? `${geom.spineWidthIn.toFixed(3)}"` : 'N/A'}
              </div>
              <div className="text-[10px] text-[var(--studio-plum-muted)]">
                {geom.spineWidthIn > 0
                  ? geom.spineAllowedText
                    ? 'Spine text OK'
                    : '< 80 pp no text'
                  : 'Front only'}
              </div>
            </div>
            <div className="bg-white rounded-xl px-3 py-2 border border-[var(--studio-border-pink)] col-span-2 sm:col-span-1">
              <div className="text-[10px] text-[var(--studio-plum-muted)]">
                {geom.coverType === 'hardcover-full-wrap' ? 'Wrap / Hinge' : 'Bleed / Safe'}
              </div>
              <div className="font-bold text-[var(--studio-plum)]">
                {geom.outerBleedOrWrapIn}" / {geom.safeMarginFromTrimIn}"
              </div>
              <div className="text-[10px] text-[var(--studio-plum-muted)]">
                {geom.hingeWidthIn > 0 ? `Hinge ${geom.hingeWidthIn}"` : `${activeProject.pageCount} pp ${activeProject.paperType}`}
              </div>
            </div>
          </div>

          <div className="md:col-span-3 flex flex-col gap-1.5 text-xs">
            {(geom.coverType === 'paperback-full-wrap' || geom.coverType === 'hardcover-full-wrap') && (
              <label className="flex items-center gap-2 text-[var(--studio-plum)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeProject.coverDesign.kdpAutoBarcode}
                  onChange={(e) =>
                    updateProject({
                      ...activeProject,
                      coverDesign: {
                        ...activeProject.coverDesign,
                        kdpAutoBarcode: e.target.checked,
                        showBarcodeZone: e.target.checked,
                      },
                    })
                  }
                />
                Reserve KDP Barcode Zone (2.0"×1.2")
              </label>
            )}
            <button
              type="button"
              onClick={() => setActiveModule('projects')}
              className="text-left text-[11px] font-semibold text-[var(--studio-rose)] hover:underline cursor-pointer"
            >
              Adjust trim size, page count, or paper →
            </button>
          </div>
        </div>
      </section>

      {/* Non-Destructive Layer Canvas Locked to Cover Surface */}
      <BookDesignerModule forcedSurface="cover" />

      {/* Cover Templates Modal */}
      <StudioModal
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        title="Cover Templates"
        subtitle="Start quickly with feminine editorial cover layouts automatically sized to your book's KDP trim, spine, and bleed."
        maxWidth="max-w-3xl"
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {BUILTIN_COVER_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="rounded-2xl border border-[var(--studio-border-pink)] bg-white p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-editorial text-xl font-bold text-[var(--studio-plum)]">
                      {tpl.name}
                    </span>
                    <StudioBadge tone="lavender">{tpl.styleTag}</StudioBadge>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {tpl.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="w-5 h-5 rounded-full border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-[var(--studio-plum-secondary)] leading-relaxed">
                    {tpl.description}
                  </p>
                </div>
                <StudioButton variant="secondary" size="sm" onClick={() => applyBuiltInTemplate(tpl.id)}>
                  Apply Template (Auto-Saves Backup First)
                </StudioButton>
              </div>
            ))}
          </div>

          {savedCoverTemplates.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-[var(--studio-border-pink)]">
              <div className="text-sm font-semibold text-[var(--studio-plum)]">
                Your Saved Reusable Cover Templates
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedCoverTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="rounded-2xl border border-[var(--studio-border-lavender)] bg-[var(--studio-cream)] p-3.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--studio-plum)] truncate">{tpl.name}</div>
                      <div className="text-[11px] text-[var(--studio-plum-muted)]">
                        {tpl.layers.length} layers
                      </div>
                    </div>
                    <StudioButton
                      variant="lavender"
                      size="sm"
                      onClick={async () => {
                        await createSnapshot(activeProject.id, 'cover', `Before ${tpl.name}`);
                        await updateProject(
                          {
                            ...activeProject,
                            coverDesign: {
                              ...activeProject.coverDesign,
                              backgroundColor: tpl.backgroundColor,
                              layers: structuredClone(tpl.layers).map((l) => ({
                                ...l,
                                id: crypto.randomUUID(),
                              })),
                              updatedAt: new Date().toISOString(),
                            },
                          },
                          true
                        );
                        setTemplatesOpen(false);
                        notify(`Applied custom template "${tpl.name}".`, 'success');
                      }}
                    >
                      Apply
                    </StudioButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Save Current Cover as Reusable Template */}
          <div className="p-4 rounded-2xl bg-[var(--studio-blush)]/60 border border-[var(--studio-border-pink)] flex flex-wrap items-center gap-2.5">
            <BookmarkPlus className="w-4 h-4 text-[var(--studio-rose)] shrink-0" />
            <StudioInput
              placeholder="Save current cover design as reusable template…"
              value={saveTplName}
              onChange={(e) => setSaveTplName(e.target.value)}
              className="flex-1 min-w-[180px]"
            />
            <StudioButton
              variant="primary"
              size="sm"
              disabled={!saveTplName.trim()}
              onClick={handleSaveCurrentAsTemplate}
            >
              <Save className="w-3.5 h-3.5" />
              Save Template
            </StudioButton>
          </div>
        </div>
      </StudioModal>

      {/* Cover Version History & Duplication Modal */}
      <StudioModal
        open={versionsOpen}
        onClose={() => setVersionsOpen(false)}
        title="Cover Version History & Duplication"
        subtitle="Save milestone versions or duplicate cover concepts anytime so you never lose a creative direction."
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <StudioInput
              placeholder="Version label (e.g., Soft Pink Floral v2)…"
              value={versionLabel}
              onChange={(e) => setVersionLabel(e.target.value)}
              className="flex-1"
            />
            <StudioButton
              variant="primary"
              size="sm"
              onClick={async () => {
                await createSnapshot(
                  activeProject.id,
                  'cover',
                  versionLabel.trim() || `Cover Version ${coverSnapshots.length + 1}`
                );
                setVersionLabel('');
              }}
            >
              <Copy className="w-3.5 h-3.5" />
              Save / Duplicate Version
            </StudioButton>
          </div>

          {coverSnapshots.length === 0 ? (
            <p className="text-xs text-[var(--studio-plum-muted)] py-6 text-center">
              No saved cover versions yet. Save a snapshot above before trying bold new color or font variations.
            </p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {coverSnapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="p-3 rounded-2xl border border-[var(--studio-border-pink)] bg-[var(--studio-cream)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--studio-plum)] truncate">
                      {snap.label}
                    </div>
                    <div className="text-[11px] text-[var(--studio-plum-muted)]">
                      {new Date(snap.createdAt).toLocaleString()} · {snap.coverDesign?.layers.length ?? 0} layers
                    </div>
                  </div>
                  <StudioButton
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await restoreSnapshot(snap.id);
                      setVersionsOpen(false);
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore
                  </StudioButton>
                </div>
              ))}
            </div>
          )}
        </div>
      </StudioModal>

      {/* STRICT BLOCKING COVER REJECTION POP-UP MODAL */}
      <CoverRejectionModal
        report={blockingReport?.report ?? null}
        isUploadRejection={blockingReport?.isUpload ?? false}
        onReturnToEditor={() => setBlockingReport(null)}
        onReviewReport={() => {
          setBlockingReport(null);
          setActiveModule('compliance');
        }}
      />
    </div>
  );
}
