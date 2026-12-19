import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  Download,
  ShieldCheck,
  ShieldAlert,
  FileText,
  BookMarked,
  Package,
  Archive,
  AlertTriangle,
  BookOpen,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import {
  calculateInteriorPageDimensions,
  calculateKdpCoverGeometry,
  resolveTrimDimensions,
} from '../../lib/kdp/specs';
import {
  validateCoverDesign,
  validateInteriorAndProjectQA,
} from '../../lib/kdp/validator';
import {
  auditFontsForExport,
  exportCoverToPdf,
  exportInteriorToPdf,
} from '../../lib/export/pdfExporter';
import { renderDocumentToImageBlob } from '../../lib/canvas/renderer';
import { exportProjectPackageBlob } from '../../lib/transfer/packageManager';
import { makeStudioSlug, triggerBrowserDownload } from '../../lib/export/download';
import { formatBytes } from '../../lib/image/analysis';
import type { ComplianceReportRecord, ExportHistoryRecord } from '../../types/studio';
import { CoverRejectionModal } from '../../components/compliance/CoverRejectionModal';
import {
  EmptyState,
  StudioBadge,
  StudioButton,
  StudioInput,
  StudioSelect,
} from '../../components/ui/Primitives';
import {
  ButterflyAccent,
  FloralVineAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  LavenderBlossomAccent,
  MiniButterflyAccent,
  SwallowtailButterflyAccent,
} from '../../components/ui/Accents';

type ExportScope =
  | 'cover-full-wrap'
  | 'cover-front'
  | 'interior-complete'
  | 'interior-page'
  | 'interior-range'
  | 'batch-all';

type ExportFormat = 'PDF' | 'PNG' | 'JPEG' | 'WebP';

export function ExportCenterModule() {
  const {
    activeProject,
    updateProject,
    assets,
    customFonts,
    settings,
    setActiveModule,
    notify,
  } = useStudio();

  const [scope, setScope] = useState<ExportScope>('cover-full-wrap');
  const [format, setFormat] = useState<ExportFormat>(settings.defaultExportFormat);
  const [dpi, setDpi] = useState<number>(settings.defaultResolutionDpi);
  const [singlePageNumber, setSinglePageNumber] = useState(1);
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [blockingReport, setBlockingReport] = useState<ComplianceReportRecord | null>(null);

  const coverReport = useMemo(() => {
    if (!activeProject) return null;
    return validateCoverDesign({ project: activeProject, assets, customFonts });
  }, [activeProject, assets, customFonts]);

  const interiorReport = useMemo(() => {
    if (!activeProject) return null;
    return validateInteriorAndProjectQA({ project: activeProject, assets, customFonts });
  }, [activeProject, assets, customFonts]);

  const fontAudit = useMemo(() => {
    if (!activeProject) return null;
    return auditFontsForExport(
      [activeProject.coverDesign.layers, ...activeProject.interiorDesign.pages.map((p) => p.layers)],
      customFonts,
      activeProject.interiorDesign.pageNumbering.enabled
        ? [activeProject.interiorDesign.pageNumbering.fontFamily]
        : []
    );
  }, [activeProject, customFonts]);

  if (!activeProject || !coverReport || !interiorReport || !fontAudit) {
    return (
      <EmptyState
        icon={<BookOpen className="w-6 h-6" />}
        title="Select a book project to open Export Center"
        description="Generate real print-ready PDFs, 300 DPI PNG/JPEG/WebP files, batch ZIP bundles, and cross-device .kdpstudio.zip project packages."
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
  const interiorDims = calculateInteriorPageDimensions(
    trim.widthIn,
    trim.heightIn,
    activeProject.interiorDesign.bleed
  );
  const totalPages = activeProject.interiorDesign.pages.length;
  const slug = makeStudioSlug(activeProject.title);

  const isCoverScope = scope === 'cover-full-wrap' || scope === 'cover-front' || scope === 'batch-all';
  const isInteriorScope =
    scope === 'interior-complete' ||
    scope === 'interior-page' ||
    scope === 'interior-range' ||
    scope === 'batch-all';

  const relevantFailCount =
    (isCoverScope ? coverReport.failCount : 0) + (isInteriorScope ? interiorReport.failCount : 0);
  const isPrintReadyEligible = relevantFailCount === 0 && fontAudit.ok;

  const projectAssets = assets.filter(
    (a) => a.projectIds.includes(activeProject.id) || activeProject.artworkIds.includes(a.id)
  );
  const unreviewedAssets = projectAssets.filter((a) => a.rightsStatus !== 'Commercial-use terms reviewed');

  const logExport = async (record: ExportHistoryRecord, attachedReport?: ComplianceReportRecord) => {
    await updateProject(
      {
        ...activeProject,
        exportHistory: [record, ...activeProject.exportHistory].slice(0, 40),
        complianceHistory: attachedReport
          ? [attachedReport, ...activeProject.complianceHistory].slice(0, 30)
          : activeProject.complianceHistory,
      },
      true
    );
  };

  const applyExportPreset = (preset: 'kdp-print' | 'kindle-ebook' | 'social-png' | 'draft-webp') => {
    if (preset === 'kdp-print') {
      setScope('batch-all');
      setFormat('PDF');
      setDpi(300);
    } else if (preset === 'kindle-ebook') {
      setScope('cover-front');
      setFormat('JPEG');
      setDpi(300);
    } else if (preset === 'social-png') {
      setScope('cover-front');
      setFormat('PNG');
      setDpi(300);
    } else {
      setScope('interior-complete');
      setFormat('WebP');
      setDpi(150);
    }
    notify('Export preset applied.', 'info');
  };

  const runExport = async (allowDraftBypass = false) => {
    // STRICT BLOCKING: Never export or label as Print-Ready KDP if mandatory errors exist!
    if (!allowDraftBypass && settings.strictComplianceBlock && relevantFailCount > 0) {
      if (isCoverScope && coverReport.failCount > 0) {
        setBlockingReport(coverReport);
      } else {
        setBlockingReport(interiorReport);
      }
      return;
    }

    if (format === 'PDF' && !fontAudit.ok) {
      notify(
        `Export stopped: Font(s) cannot be embedded (${fontAudit.missingOrBlocked.join(', ')}). My KDP Studio never silently substitutes fonts.`,
        'error'
      );
      return;
    }

    setExporting(true);
    const draftSuffix = allowDraftBypass && relevantFailCount > 0 ? '-DRAFT-NOT-KDP-COMPLIANT' : '';

    try {
      // 1. COVER EXPORT (Full-wrap or Front)
      if (scope === 'cover-full-wrap' || scope === 'cover-front') {
        const ext = format.toLowerCase();
        const filename = `${slug}-${scope}-${dpi}dpi${draftSuffix}.${ext}`;
        let outBlob: Blob;

        if (format === 'PDF') {
          const pdf = await exportCoverToPdf({
            project: activeProject,
            assets,
            customFonts,
            dpi,
          });
          outBlob = pdf.blob;
          notify(
            `Exported verified cover PDF (${pdf.verifiedWidthIn}" × ${pdf.verifiedHeightIn}", ${pdf.embeddedFontCount} embedded font(s)).`,
            'success'
          );
        } else {
          outBlob = await renderDocumentToImageBlob(
            {
              widthIn: geom.totalWidthIn,
              heightIn: geom.totalHeightIn,
              dpi,
              exactWidthPx:
                activeProject.coverDesign.coverType === 'ebook-front' ? 1600 : undefined,
              exactHeightPx:
                activeProject.coverDesign.coverType === 'ebook-front' ? 2560 : undefined,
              backgroundColor: activeProject.coverDesign.backgroundColor,
              layers: activeProject.coverDesign.layers,
              assets,
            },
            format
          );
          notify(`Exported ${format} cover (${formatBytes(outBlob.size)}).`, 'success');
        }

        triggerBrowserDownload(outBlob, filename);
        await logExport(
          {
            id: crypto.randomUUID(),
            exportedAt: new Date().toISOString(),
            format,
            scope,
            filename,
            dpi,
            fileSizeBytes: outBlob.size,
            wasCompliantAtExport: relevantFailCount === 0,
            labeledAsDraft: Boolean(draftSuffix),
          },
          coverReport
        );
      }

      // 2. INTERIOR SINGLE PAGE / PAGE RANGE / COMPLETE INTERIOR
      else if (scope === 'interior-complete' || scope === 'interior-page' || scope === 'interior-range') {
        if (totalPages === 0) {
          throw new Error('This book has 0 designed interior pages.');
        }
        const fromIdx =
          scope === 'interior-page'
            ? Math.max(0, Math.min(totalPages - 1, singlePageNumber - 1))
            : scope === 'interior-range'
              ? Math.max(0, Math.min(totalPages - 1, rangeStart - 1))
              : 0;
        const toIdx =
          scope === 'interior-page'
            ? fromIdx
            : scope === 'interior-range'
              ? Math.max(fromIdx, Math.min(totalPages - 1, rangeEnd - 1))
              : totalPages - 1;

        if (format === 'PDF') {
          const pdf = await exportInteriorToPdf({
            project: activeProject,
            assets,
            customFonts,
            startPageIndex: fromIdx,
            endPageIndex: toIdx,
            dpi,
          });
          const labelPart =
            scope === 'interior-page'
              ? `page-${fromIdx + 1}`
              : scope === 'interior-range'
                ? `pages-${fromIdx + 1}-${toIdx + 1}`
                : `interior-${pdf.pageCount}pp`;
          const filename = `${slug}-${labelPart}-${dpi}dpi${draftSuffix}.pdf`;
          triggerBrowserDownload(pdf.blob, filename);
          await logExport(
            {
              id: crypto.randomUUID(),
              exportedAt: new Date().toISOString(),
              format: 'PDF',
              scope,
              filename,
              dpi,
              fileSizeBytes: pdf.blob.size,
              wasCompliantAtExport: interiorReport.failCount === 0,
              labeledAsDraft: Boolean(draftSuffix),
            },
            interiorReport
          );
          notify(
            `Exported ${pdf.pageCount}-page Interior PDF (${pdf.verifiedWidthIn}" × ${pdf.verifiedHeightIn}").`,
            'success'
          );
        } else if (fromIdx === toIdx) {
          const pg = activeProject.interiorDesign.pages[fromIdx];
          const pnCfg = activeProject.interiorDesign.pageNumbering;
          const imgBlob = await renderDocumentToImageBlob(
            {
              widthIn: interiorDims.pageWidthIn,
              heightIn: interiorDims.pageHeightIn,
              dpi,
              backgroundColor: pg.backgroundColor,
              layers: pg.layers,
              assets,
              pageNumberOverlay:
                pnCfg.enabled && pg.showPageNumber
                  ? {
                      text: String(pnCfg.startPage + fromIdx),
                      position: pnCfg.position,
                      isRightPage: fromIdx % 2 === 0,
                      fontFamily: pnCfg.fontFamily,
                      fontSize: pnCfg.fontSize,
                      color: pnCfg.color,
                      marginBottomIn: activeProject.interiorDesign.margins.bottom,
                      marginTopIn: activeProject.interiorDesign.margins.top,
                      marginOutsideIn: activeProject.interiorDesign.margins.outside + interiorDims.bleedOutsideIn,
                    }
                  : undefined,
            },
            format
          );
          const filename = `${slug}-page-${fromIdx + 1}-${dpi}dpi${draftSuffix}.${format.toLowerCase()}`;
          triggerBrowserDownload(imgBlob, filename);
          await logExport({
            id: crypto.randomUUID(),
            exportedAt: new Date().toISOString(),
            format,
            scope,
            filename,
            dpi,
            fileSizeBytes: imgBlob.size,
            wasCompliantAtExport: interiorReport.failCount === 0,
            labeledAsDraft: Boolean(draftSuffix),
          });
          notify(`Exported Page ${fromIdx + 1} as ${format}.`, 'success');
        } else {
          // Multi-page image batch into ZIP
          const zip = new JSZip();
          const pnCfg = activeProject.interiorDesign.pageNumbering;
          for (let pIdx = fromIdx; pIdx <= toIdx; pIdx++) {
            const pg = activeProject.interiorDesign.pages[pIdx];
            const imgBlob = await renderDocumentToImageBlob(
              {
                widthIn: interiorDims.pageWidthIn,
                heightIn: interiorDims.pageHeightIn,
                dpi,
                backgroundColor: pg.backgroundColor,
                layers: pg.layers,
                assets,
                pageNumberOverlay:
                  pnCfg.enabled && pg.showPageNumber
                    ? {
                        text: String(pnCfg.startPage + pIdx),
                        position: pnCfg.position,
                        isRightPage: pIdx % 2 === 0,
                        fontFamily: pnCfg.fontFamily,
                        fontSize: pnCfg.fontSize,
                        color: pnCfg.color,
                        marginBottomIn: activeProject.interiorDesign.margins.bottom,
                        marginTopIn: activeProject.interiorDesign.margins.top,
                        marginOutsideIn: activeProject.interiorDesign.margins.outside + interiorDims.bleedOutsideIn,
                      }
                    : undefined,
              },
              format
            );
            zip.file(`page-${String(pIdx + 1).padStart(3, '0')}.${format.toLowerCase()}`, imgBlob);
          }
          const zipBlob = await zip.generateAsync({ type: 'blob' });
          const filename = `${slug}-pages-${fromIdx + 1}-${toIdx + 1}-${format.toLowerCase()}${draftSuffix}.zip`;
          triggerBrowserDownload(zipBlob, filename);
          await logExport({
            id: crypto.randomUUID(),
            exportedAt: new Date().toISOString(),
            format: 'ZIP',
            scope,
            filename,
            dpi,
            fileSizeBytes: zipBlob.size,
            wasCompliantAtExport: interiorReport.failCount === 0,
            labeledAsDraft: Boolean(draftSuffix),
          });
          notify(`Exported ${toIdx - fromIdx + 1} page images as ZIP archive.`, 'success');
        }
      }

      // 3. COMPLETE BATCH EXPORT (Cover PDF + Interior PDF + Cover Preview PNG + Final Compliance Report!)
      else if (scope === 'batch-all') {
        const zip = new JSZip();
        const coverPdf = await exportCoverToPdf({ project: activeProject, assets, customFonts, dpi });
        zip.file(`${slug}-cover-${dpi}dpi${draftSuffix}.pdf`, coverPdf.bytes);

        if (totalPages > 0) {
          const interiorPdf = await exportInteriorToPdf({
            project: activeProject,
            assets,
            customFonts,
            dpi,
          });
          zip.file(`${slug}-interior-${interiorPdf.pageCount}pp-${dpi}dpi${draftSuffix}.pdf`, interiorPdf.bytes);
        }

        const coverPreviewPng = await renderDocumentToImageBlob(
          {
            widthIn: geom.totalWidthIn,
            heightIn: geom.totalHeightIn,
            dpi: 150,
            backgroundColor: activeProject.coverDesign.backgroundColor,
            layers: activeProject.coverDesign.layers,
            assets,
          },
          'PNG'
        );
        zip.file(`${slug}-cover-preview.png`, coverPreviewPng);

        const complianceSummary = {
          generatedAt: new Date().toISOString(),
          bookTitle: activeProject.title,
          labeledAsDraft: Boolean(draftSuffix),
          kdpCompliantTechnicalChecks: isPrintReadyEligible,
          coverReport,
          interiorReport,
          fontEmbeddingAudit: fontAudit,
          disclaimer:
            'Automated checks verify technical KDP specifications only and do not constitute legal advice or guarantee KDP acceptance.',
        };
        zip.file(`${slug}-compliance-report.json`, JSON.stringify(complianceSummary, null, 2));

        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const filename = `${slug}-kdp-export-bundle${draftSuffix}.zip`;
        triggerBrowserDownload(zipBlob, filename);
        await logExport(
          {
            id: crypto.randomUUID(),
            exportedAt: new Date().toISOString(),
            format: 'ZIP',
            scope: 'batch-all',
            filename,
            dpi,
            fileSizeBytes: zipBlob.size,
            wasCompliantAtExport: isPrintReadyEligible,
            labeledAsDraft: Boolean(draftSuffix),
          },
          coverReport
        );
        notify(`Exported complete KDP batch bundle "${filename}" (${formatBytes(zipBlob.size)}).`, 'success');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleExportProjectPackage = async () => {
    setExporting(true);
    try {
      const { blob, filename } = await exportProjectPackageBlob(activeProject.id);
      triggerBrowserDownload(blob, filename);
      await logExport({
        id: crypto.randomUUID(),
        exportedAt: new Date().toISOString(),
        format: 'PACKAGE',
        scope: 'project-package',
        filename,
        dpi: 300,
        fileSizeBytes: blob.size,
        wasCompliantAtExport: isPrintReadyEligible,
        labeledAsDraft: false,
      });
      notify(`Exported cross-device project package "${filename}".`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Package export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--studio-plum)] flex items-center gap-2">
            Export Center
            <MiniButterflyAccent className="studio-butterfly-float-alt w-6 h-5 opacity-85 shrink-0" />
            <LavenderBlossomAccent className="w-6 h-6 opacity-85 shrink-0" />
          </h1>
          <p className="text-sm text-[var(--studio-plum-secondary)] mt-0.5">
            Generate real KDP print-ready PDFs (with embedded fonts), 300 DPI PNG/JPEG/WebP files, batch ZIP bundles, and iPad ↔ Desktop project packages.
          </p>
        </div>

        <StudioButton variant="lavender" disabled={exporting} onClick={handleExportProjectPackage}>
          <Package className="w-4 h-4" />
          Export Cross-Device Package (.kdpstudio.zip)
        </StudioButton>
      </div>

      {/* Export Presets Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            id: 'kdp-print' as const,
            title: 'KDP Print-Ready Bundle',
            desc: '300 DPI Cover + Interior PDFs + QA Report',
            badge: 'PDF · 300 DPI',
          },
          {
            id: 'kindle-ebook' as const,
            title: 'Kindle eBook Cover',
            desc: 'Ideal 1600 × 2560 px RGB JPEG',
            badge: 'JPEG · 1.6:1',
          },
          {
            id: 'social-png' as const,
            title: 'High-Res PNG Proof',
            desc: 'Lossless 300 DPI front cover image',
            badge: 'PNG · 300 DPI',
          },
          {
            id: 'draft-webp' as const,
            title: 'Compact WebP Review',
            desc: 'Lightweight 150 DPI interior preview pack',
            badge: 'WebP · 150 DPI',
          },
        ].map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => applyExportPreset(p.id)}
            className="studio-card p-4 text-left hover:border-[var(--studio-rose)] transition-all cursor-pointer space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--studio-plum)]">{p.title}</span>
              <StudioBadge tone="lavender">{p.badge}</StudioBadge>
            </div>
            <p className="text-xs text-[var(--studio-plum-muted)]">{p.desc}</p>
          </button>
        ))}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Export Configuration & Action Controls */}
        <section className="xl:col-span-7 studio-card p-6 space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-2xl font-semibold text-[var(--studio-plum)]">
              Configure Export for "{activeProject.title}"
            </h2>
            <StudioBadge tone={isPrintReadyEligible ? 'pass' : 'fail'}>
              {isPrintReadyEligible ? 'Technical Checks Passed' : `${relevantFailCount} Mandatory Issue(s)`}
            </StudioBadge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                What to Export
              </label>
              <StudioSelect value={scope} onChange={(e) => setScope(e.target.value as ExportScope)}>
                <option value="cover-full-wrap">Full-Wrap Cover ({geom.totalWidthIn.toFixed(3)}"×{geom.totalHeightIn.toFixed(3)}")</option>
                <option value="cover-front">Front Cover ({activeProject.coverDesign.coverType})</option>
                <option value="interior-complete">Complete Interior ({totalPages} pages)</option>
                <option value="interior-page">Individual Interior Page</option>
                <option value="interior-range">Interior Page Range</option>
                <option value="batch-all">Batch Export Bundle (Cover PDF + Interior PDF + Report ZIP)</option>
              </StudioSelect>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                Output File Format
              </label>
              <StudioSelect
                value={format}
                disabled={scope === 'batch-all'}
                onChange={(e) => setFormat(e.target.value as ExportFormat)}
              >
                <option value="PDF">PDF (Print-Ready with Embedded Fonts)</option>
                <option value="PNG">PNG (Lossless High-Res)</option>
                <option value="JPEG">JPEG (Kindle eBook / Proof)</option>
                <option value="WebP">WebP (Compact Image)</option>
              </StudioSelect>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                Export Resolution (DPI)
              </label>
              <StudioSelect value={dpi} onChange={(e) => setDpi(Number(e.target.value))}>
                <option value={300}>300 DPI — Official Amazon KDP Print Standard</option>
                <option value={350}>350 DPI — Ultra-Crisp Print Detail</option>
                <option value={150}>150 DPI — Quick Proof / Draft Preview Only</option>
              </StudioSelect>
            </div>

            {scope === 'interior-page' && (
              <div>
                <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                  Page Number (1–{Math.max(1, totalPages)})
                </label>
                <StudioInput
                  type="number"
                  min={1}
                  max={Math.max(1, totalPages)}
                  value={singlePageNumber}
                  onChange={(e) => setSinglePageNumber(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
            )}

            {scope === 'interior-range' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">From Page</label>
                  <StudioInput
                    type="number"
                    min={1}
                    max={Math.max(1, totalPages)}
                    value={rangeStart}
                    onChange={(e) => setRangeStart(Math.max(1, Number(e.target.value) || 1))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">To Page</label>
                  <StudioInput
                    type="number"
                    min={rangeStart}
                    max={Math.max(1, totalPages)}
                    value={rangeEnd}
                    onChange={(e) => setRangeEnd(Math.max(rangeStart, Number(e.target.value) || rangeStart))}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Pre-Export Font Embedding & Licensing Reminders */}
          <div className="space-y-2.5 pt-2">
            <div
              className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                fontAudit.ok
                  ? 'bg-[var(--status-pass-bg)] border-[var(--status-pass-border)] text-[var(--status-pass-text)]'
                  : 'bg-[var(--status-fail-bg)] border-[var(--status-fail-border)] text-[var(--status-fail-text)]'
              }`}
            >
              {fontAudit.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div>
                <strong>
                  {fontAudit.ok
                    ? `Font Embedding Verified (${fontAudit.checkedFonts.length} font family${fontAudit.checkedFonts.length === 1 ? '' : 'ies'})`
                    : 'Font Embedding Blocked — Silent Substitution Prevented'}
                </strong>
                <div className="opacity-90 mt-0.5">
                  {fontAudit.ok
                    ? fontAudit.checkedFonts.map((f) => `${f.family} (${f.origin})`).join(' · ') ||
                      'No text layers present.'
                    : fontAudit.missingOrBlocked.join(', ')}
                </div>
              </div>
            </div>

            {settings.remindRightsBeforeExport && unreviewedAssets.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-[var(--status-warn-bg)] border border-[var(--status-warn-border)] text-xs text-[var(--status-warn-text)] flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Licensing Reminder:</strong> {unreviewedAssets.length} artwork file(s) in this book are not
                  yet marked "Commercial-use terms reviewed". Verify commercial publishing rights before uploading to KDP.
                </span>
              </div>
            )}
          </div>

          {/* Primary Export Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[var(--studio-border-pink)]">
            <StudioButton
              variant="primary"
              size="lg"
              disabled={exporting}
              onClick={() => runExport(false)}
            >
              {isPrintReadyEligible ? (
                <Download className="w-4 h-4" />
              ) : (
                <ShieldAlert className="w-4 h-4" />
              )}
              {exporting
                ? 'Generating Real File…'
                : isPrintReadyEligible
                  ? `Export ${scope === 'batch-all' ? 'KDP Bundle (.zip)' : `${format} File`}`
                  : 'Review Mandatory KDP Errors (Blocked)'}
            </StudioButton>

            {!isPrintReadyEligible && (
              <StudioButton
                variant="outline"
                size="md"
                disabled={exporting || (format === 'PDF' && !fontAudit.ok)}
                onClick={() => runExport(true)}
              >
                <Archive className="w-4 h-4" />
                Export Draft Only (Not KDP Print-Ready)
              </StudioButton>
            )}
          </div>

          <p className="text-[11px] text-[var(--studio-plum-muted)] leading-relaxed">
            Files download cleanly to your Windows Desktop Downloads folder or iPad Safari Files app. All editable
            layers and original artwork remain preserved in your studio after export.
          </p>
        </section>

        {/* Right: Final Compliance Snapshot & Export History */}
        <aside className="xl:col-span-5 space-y-5">
          <div className="studio-card p-5 space-y-3.5">
            <h3 className="text-xl font-semibold text-[var(--studio-plum)] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[var(--studio-rose)]" />
              Live Final Compliance Status
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-pink)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookMarked className="w-4 h-4 text-[var(--studio-rose)]" />
                  <div>
                    <div className="font-semibold text-[var(--studio-plum)]">Cover Design</div>
                    <div className="text-[10px] text-[var(--studio-plum-muted)]">
                      {coverReport.failCount} Fail · {coverReport.warningCount} Warn · {coverReport.passCount} Pass
                    </div>
                  </div>
                </div>
                <StudioBadge tone={coverReport.failCount > 0 ? 'fail' : coverReport.warningCount > 0 ? 'warn' : 'pass'}>
                  {coverReport.overallStatus}
                </StudioBadge>
              </div>

              <div className="p-3 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-lavender)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[var(--studio-lilac-deep)]" />
                  <div>
                    <div className="font-semibold text-[var(--studio-plum)]">Interior Manuscript</div>
                    <div className="text-[10px] text-[var(--studio-plum-muted)]">
                      {interiorReport.failCount} Fail · {interiorReport.warningCount} Warn · {interiorReport.passCount} Pass
                    </div>
                  </div>
                </div>
                <StudioBadge
                  tone={interiorReport.failCount > 0 ? 'fail' : interiorReport.warningCount > 0 ? 'warn' : 'pass'}
                >
                  {interiorReport.overallStatus}
                </StudioBadge>
              </div>
            </div>

            <StudioButton variant="secondary" size="sm" onClick={() => setActiveModule('compliance')} className="w-full">
              Open Full Validation &amp; Policy Report
            </StudioButton>
          </div>

          <div className="studio-card p-5 space-y-3">
            <h3 className="text-xl font-semibold text-[var(--studio-plum)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--studio-rose)]" />
              Export History ({activeProject.exportHistory.length})
            </h3>
            {activeProject.exportHistory.length === 0 ? (
              <p className="text-xs text-[var(--studio-plum-muted)]">
                Your generated PDFs, high-res images, and project packages will be logged here.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {activeProject.exportHistory.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-pink)] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--studio-plum)] truncate">{item.filename}</span>
                      <StudioBadge tone={item.labeledAsDraft ? 'warn' : 'lavender'}>
                        {item.format}
                      </StudioBadge>
                    </div>
                    <div className="text-[10px] text-[var(--studio-plum-muted)] flex items-center justify-between">
                      <span>{new Date(item.exportedAt).toLocaleString()}</span>
                      <span>
                        {formatBytes(item.fileSizeBytes)} · {item.dpi} DPI
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none hidden xl:flex flex-col items-center justify-center gap-1.5 pt-2 opacity-80 select-none"
          >
            <div className="flex items-center gap-6 -mb-2">
              <ButterflyAccent className="studio-butterfly-float w-8 h-7 opacity-80" />
              <SwallowtailButterflyAccent className="studio-butterfly-float-alt w-8 h-7 opacity-80" />
            </div>
            <div className="flex items-end gap-2">
              <FlowerAccent className="w-6 h-6 mb-2 opacity-85" />
              <FlowerBouquetAccent className="w-36 h-28" />
              <LavenderBlossomAccent className="w-7 h-7 mb-2 opacity-85" />
            </div>
            <FloralVineAccent className="w-56 h-8 opacity-75" />
          </div>
        </aside>
      </div>

      <CoverRejectionModal
        report={blockingReport}
        isUploadRejection={false}
        onReturnToEditor={() => {
          setBlockingReport(null);
          setActiveModule(isCoverScope ? 'cover' : 'interior');
        }}
        onReviewReport={() => {
          setBlockingReport(null);
          setActiveModule('compliance');
        }}
      />
    </div>
  );
}
