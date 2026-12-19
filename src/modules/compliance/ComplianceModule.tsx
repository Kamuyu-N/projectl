import React, { useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import {
  ShieldCheck,
  Upload,
  FileText,
  BookMarked,
  Scale,
  Clock,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import {
  validateCoverDesign,
  validateInteriorAndProjectQA,
  validateUploadedCoverFile,
} from '../../lib/kdp/validator';
import { analyzeImageBlob } from '../../lib/image/analysis';
import type { ComplianceReportRecord } from '../../types/studio';
import { CoverRejectionModal } from '../../components/compliance/CoverRejectionModal';
import { ValidationReportView } from '../../components/compliance/ValidationReportView';
import { EmptyState, StudioBadge, StudioButton } from '../../components/ui/Primitives';
import {
  FloralVineAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  LavenderBlossomAccent,
  MiniButterflyAccent,
  SwallowtailButterflyAccent,
} from '../../components/ui/Accents';

const POLICY_CHECKLIST_ITEMS = [
  {
    id: 'kdp-cover-specs',
    title: 'Cover Specifications & Safe Zones',
    detail: 'Confirm trim size, spine width, bleed/wrap, 300 DPI resolution, and clear 2.0"×1.2" back-cover barcode space.',
  },
  {
    id: 'kdp-interior-specs',
    title: 'Interior Manuscript Specifications',
    detail: 'Verify interior PDF page count matches cover spine calculation, plus gutter/outside margins and bleed setting.',
  },
  {
    id: 'kdp-ip-copyright',
    title: 'Intellectual Property, Copyright & Trademark Rights',
    detail: 'Confirm you hold valid commercial publishing rights for every uploaded illustration, font, title, and subtitle.',
  },
  {
    id: 'kdp-ai-disclosure',
    title: 'Amazon KDP AI-Generated Content Disclosure',
    detail: 'Amazon KDP requires authors to disclose AI-generated text, images, or translations during book setup.',
  },
  {
    id: 'kdp-content-quality',
    title: 'Content Quality & Reader Experience',
    detail: 'Confirm crisp non-blurry artwork, legible typography contrast, proper page ordering, and no prohibited or misleading content.',
  },
];

export function ComplianceModule() {
  const { activeProject, updateProject, assets, customFonts, setActiveModule, notify } = useStudio();
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [blockingModal, setBlockingModal] = useState<{
    report: ComplianceReportRecord;
    isUpload: boolean;
  } | null>(null);
  const [policyChecks, setPolicyChecks] = useState<Record<string, boolean>>({});
  const coverFileInputRef = useRef<HTMLInputElement>(null);

  if (!activeProject) {
    return (
      <EmptyState
        icon={<BookOpen className="w-6 h-6" />}
        title="Select a book project to run KDP Compliance & QA"
        description="Validate your cover files, interior pages, image resolution, margins, fonts, and commercial licensing records."
        action={
          <StudioButton variant="primary" onClick={() => setActiveModule('projects')}>
            Go to Book Projects
          </StudioButton>
        }
      />
    );
  }

  const activeReport =
    activeProject.complianceHistory.find((r) => r.id === selectedReportId) ??
    activeProject.complianceHistory[0] ??
    null;

  const saveReport = async (report: ComplianceReportRecord, isUpload = false) => {
    await updateProject(
      {
        ...activeProject,
        complianceHistory: [report, ...activeProject.complianceHistory].slice(0, 30),
      },
      true
    );
    setSelectedReportId(report.id);

    if (report.failCount > 0 && (report.target === 'cover-design' || report.target === 'source-cover-image' || report.target === 'cover-pdf')) {
      setBlockingModal({ report, isUpload });
    } else if (report.failCount > 0) {
      notify(`QA detected ${report.failCount} mandatory error(s). Review the report below.`, 'error');
    } else if (report.warningCount > 0) {
      notify(`Passed mandatory checks with ${report.warningCount} advisory warning(s).`, 'warn');
    } else {
      notify('All automated technical checks passed!', 'success');
    }
  };

  const runCoverDesignValidation = () => {
    const report = validateCoverDesign({ project: activeProject, assets, customFonts });
    saveReport(report, false);
  };

  const runInteriorValidation = () => {
    const report = validateInteriorAndProjectQA({ project: activeProject, assets, customFonts });
    saveReport(report, false);
  };

  const handleUploadCoverForCheck = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
        const doc = await PDFDocument.load(bytes);
        const sz = doc.getPage(0).getSize();
        pdfWidthIn = Number((sz.width / 72).toFixed(3));
        pdfHeightIn = Number((sz.height / 72).toFixed(3));
      } else {
        const analyzed = await analyzeImageBlob(file);
        widthPx = analyzed.widthPx;
        heightPx = analyzed.heightPx;
        sharpnessScore = analyzed.sharpnessScore;
      }
    } catch {
      notify('Could not parse uploaded file. Upload a valid PDF, PNG, JPEG, or WebP cover.', 'error');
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

    await saveReport(report, true);
  };

  const handleToggleManualConfirm = async (issueId: string, confirmed: boolean) => {
    if (!activeReport) return;
    const nextHistory = activeProject.complianceHistory.map((rep) =>
      rep.id === activeReport.id
        ? {
            ...rep,
            issues: rep.issues.map((i) =>
              i.id === issueId ? { ...i, manualConfirmed: confirmed } : i
            ),
          }
        : rep
    );
    await updateProject({ ...activeProject, complianceHistory: nextHistory }, true);
  };

  const projectAssets = assets.filter(
    (a) => a.projectIds.includes(activeProject.id) || activeProject.artworkIds.includes(a.id)
  );
  const unreviewedCount = projectAssets.filter((a) => a.rightsStatus !== 'Commercial-use terms reviewed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--studio-plum)] flex items-center gap-2 flex-wrap">
            KDP Compliance &amp; Quality Assurance
            <FlowerAccent className="w-6 h-6 opacity-85 shrink-0" />
            <MiniButterflyAccent className="studio-butterfly-float-alt w-6 h-5 opacity-80 shrink-0" />
          </h1>
          <p className="text-sm text-[var(--studio-plum-secondary)] mt-0.5">
            Strict technical checks for covers, uploaded cover files, interiors, fonts, resolution, and publishing readiness for{' '}
            <strong>{activeProject.title}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={coverFileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf,.png,.jpg,.jpeg,.webp,.pdf"
            className="hidden"
            onChange={handleUploadCoverForCheck}
          />
          <StudioButton variant="primary" onClick={runCoverDesignValidation}>
            <BookMarked className="w-4 h-4" />
            Validate Cover Design
          </StudioButton>
          <StudioButton variant="lavender" onClick={() => coverFileInputRef.current?.click()}>
            <Upload className="w-4 h-4" />
            Validate Uploaded Cover File
          </StudioButton>
          <StudioButton variant="secondary" onClick={runInteriorValidation}>
            <FileText className="w-4 h-4" />
            Validate Interior Pages
          </StudioButton>
        </div>
      </div>

      {/* Main Split: Validation Report + History & Legal Policy Checklist */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 space-y-6">
          {!activeReport ? (
            <EmptyState
              icon={<ShieldCheck className="w-6 h-6" />}
              title="Run your first KDP compliance inspection"
              description="Validate your Cover Studio layers, test an externally uploaded cover image or print-ready PDF, or run full Quality Assurance across your multi-page interior."
              action={
                <div className="flex flex-wrap justify-center gap-2.5">
                  <StudioButton variant="primary" onClick={runCoverDesignValidation}>
                    Validate Cover Design
                  </StudioButton>
                  <StudioButton variant="secondary" onClick={runInteriorValidation}>
                    Validate Interior
                  </StudioButton>
                </div>
              }
            />
          ) : (
            <div className="studio-card p-5 sm:p-6">
              <ValidationReportView
                report={activeReport}
                onToggleManualConfirm={handleToggleManualConfirm}
              />
            </div>
          )}

          {/* Legal & Amazon KDP Policy Checklist (Human Review Panel) */}
          <section className="studio-card-cream p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-2xl font-semibold text-[var(--studio-plum)] flex items-center gap-2">
                <Scale className="w-5 h-5 text-[var(--studio-rose)]" />
                Legal, Licensing &amp; Amazon KDP Policy Review
              </h2>
              <StudioBadge tone="unknown">Human Review Required</StudioBadge>
            </div>

            {unreviewedCount > 0 && (
              <div className="p-3.5 rounded-2xl bg-[var(--status-warn-bg)] border border-[var(--status-warn-border)] text-xs text-[var(--status-warn-text)] flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>{unreviewedCount} artwork asset(s)</strong> linked to this book have not been marked
                  "Commercial-use terms reviewed". Review licensing notes in the Artwork Library before uploading to KDP.
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {POLICY_CHECKLIST_ITEMS.map((item) => (
                <label
                  key={item.id}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-white border border-[var(--studio-border-pink)] cursor-pointer hover:bg-[var(--studio-bg-soft)]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(policyChecks[item.id])}
                    onChange={(e) =>
                      setPolicyChecks((prev) => ({ ...prev, [item.id]: e.target.checked }))
                    }
                    className="mt-1"
                  />
                  <div>
                    <div className="text-sm font-semibold text-[var(--studio-plum)]">{item.title}</div>
                    <div className="text-xs text-[var(--studio-plum-secondary)] mt-0.5 leading-relaxed">
                      {item.detail}
                    </div>
                  </div>
                </label>
              ))}
            </div>

            <p className="text-[11px] text-[var(--studio-plum-muted)] leading-relaxed">
              This checklist is a personal publishing reminder aligned with official Amazon KDP policies. My KDP Studio
              is not officially affiliated with or endorsed by Amazon, does not provide legal advice, and cannot guarantee
              approval by KDP.
            </p>
          </section>
        </div>

        {/* Right Sidebar: Compliance History Timeline */}
        <aside className="xl:col-span-4 space-y-4">
          <div className="studio-card p-5 space-y-3.5">
            <h2 className="text-xl font-semibold text-[var(--studio-plum)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--studio-rose)]" />
              Compliance History ({activeProject.complianceHistory.length})
            </h2>

            {activeProject.complianceHistory.length === 0 ? (
              <p className="text-xs text-[var(--studio-plum-muted)]">
                Each cover, PDF, and interior validation run is saved here for audit reference.
              </p>
            ) : (
              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {activeProject.complianceHistory.map((rep) => {
                  const selected = activeReport?.id === rep.id;
                  return (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => setSelectedReportId(rep.id)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                        selected
                          ? 'bg-[var(--studio-blush)] border-[var(--studio-pink-strong)]'
                          : 'bg-[var(--studio-cream)] border-[var(--studio-border-pink)] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--studio-plum)] line-clamp-2">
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
                      </div>
                      <div className="text-[10px] text-[var(--studio-plum-muted)] mt-1.5 flex items-center justify-between">
                        <span>{new Date(rep.createdAt).toLocaleString()}</span>
                        <span>
                          {rep.failCount}F · {rep.warningCount}W · {rep.passCount}P
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="studio-card p-5 space-y-2.5 text-xs text-[var(--studio-plum-secondary)]">
            <div className="font-semibold text-[var(--studio-plum)] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--status-pass-text)]" />
              Source Cover vs. Print-Ready PDF
            </div>
            <p className="leading-relaxed">
              My KDP Studio explicitly distinguishes validating an uploaded <strong>source cover image</strong> (checking
              pixel dimensions, 300 DPI, aspect ratio, and sharpness) from validating a complete{' '}
              <strong>print-ready cover PDF</strong> or editable Cover Studio layout.
            </p>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none hidden xl:flex flex-col items-center justify-center gap-1.5 pt-3 opacity-80 select-none"
          >
            <div className="flex items-center gap-5 -mb-2">
              <MiniButterflyAccent className="studio-butterfly-float-alt w-6 h-5 opacity-85" />
              <SwallowtailButterflyAccent className="studio-butterfly-float w-8 h-7 opacity-85" />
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
        report={blockingModal?.report ?? null}
        isUploadRejection={blockingModal?.isUpload ?? true}
        onReturnToEditor={() => {
          setBlockingModal(null);
          setActiveModule('cover');
        }}
        onReviewReport={() => setBlockingModal(null)}
      />
    </div>
  );
}
