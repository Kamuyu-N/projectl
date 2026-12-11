import React from 'react';
import { ShieldAlert, ArrowLeft, FileSearch, AlertCircle } from 'lucide-react';
import type { ComplianceReportRecord } from '../../types/studio';
import { StudioBadge, StudioButton, StudioModal } from '../ui/Primitives';

/**
 * STRICT BLOCKING POP-UP MODAL (Section 12 — REQUIRED)
 * Rejects any cover that fails mandatory Amazon KDP technical standards,
 * explaining every issue, why it matters, expected spec, and suggested correction.
 */
export function CoverRejectionModal({
  report,
  onReturnToEditor,
  onReviewReport,
  isUploadRejection = true,
}: {
  report: ComplianceReportRecord | null;
  onReturnToEditor: () => void;
  onReviewReport: () => void;
  isUploadRejection?: boolean;
}) {
  if (!report || report.failCount === 0) return null;

  const mandatoryIssues = report.issues.filter((i) => i.status === 'FAIL');

  return (
    <StudioModal
      open={Boolean(report)}
      onClose={onReturnToEditor}
      blocking
      maxWidth="max-w-2xl"
      title={isUploadRejection ? 'Cover Upload Rejected' : 'Cover Does Not Meet KDP Standards'}
      subtitle="This cover fails one or more mandatory Amazon KDP technical requirements and cannot be marked KDP-compliant until corrected."
      footer={
        <>
          <StudioButton variant="lavender" onClick={onReviewReport}>
            <FileSearch className="w-4 h-4" />
            Review Validation Report
          </StudioButton>
          <StudioButton variant="primary" onClick={onReturnToEditor}>
            <ArrowLeft className="w-4 h-4" />
            Return to Editor
          </StudioButton>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-[var(--status-fail-bg)] border border-[var(--status-fail-border)] p-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-white text-[var(--status-fail-text)] flex items-center justify-center shrink-0 border border-[var(--status-fail-border)]">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="text-xs text-[var(--status-fail-text)] space-y-1">
            <div className="font-bold text-sm">
              {mandatoryIssues.length} Mandatory KDP Issue{mandatoryIssues.length === 1 ? '' : 's'} Detected
            </div>
            <p className="leading-relaxed">
              Target checked: <strong>{report.targetLabel}</strong> · Expected size:{' '}
              <strong>
                {report.specSnapshot.expectedWidthIn.toFixed(3)}" ×{' '}
                {report.specSnapshot.expectedHeightIn.toFixed(3)}"
              </strong>
              {report.specSnapshot.spineWidthIn > 0
                ? ` (Spine: ${report.specSnapshot.spineWidthIn.toFixed(3)}")`
                : ''}
              . Final KDP-compliant export is locked until every mandatory error below is resolved.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {mandatoryIssues.map((issue) => (
            <div
              key={issue.id}
              className="rounded-2xl border border-[var(--status-fail-border)] bg-white p-4 space-y-2 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-sm text-[var(--studio-plum)] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[var(--status-fail-text)] shrink-0" />
                  {issue.title}
                </div>
                <StudioBadge tone="fail">FAIL</StudioBadge>
              </div>

              <p className="text-xs text-[var(--studio-plum-secondary)] leading-relaxed">
                {issue.message}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-[var(--studio-cream)] p-2.5 rounded-xl border border-[var(--studio-border-pink)]">
                {issue.expected && (
                  <div>
                    <span className="text-[var(--studio-plum-muted)] block">Expected KDP Requirement</span>
                    <strong className="text-[var(--studio-plum)]">{issue.expected}</strong>
                  </div>
                )}
                {issue.actual && (
                  <div>
                    <span className="text-[var(--studio-plum-muted)] block">Detected Value</span>
                    <strong className="text-[var(--status-fail-text)]">{issue.actual}</strong>
                  </div>
                )}
              </div>

              <div className="text-xs space-y-1 pt-1">
                <p className="text-[var(--studio-plum-secondary)]">
                  <strong className="text-[var(--studio-plum)]">Why it matters:</strong> {issue.whyItMatters}
                </p>
                <p className="text-[var(--studio-rose)]">
                  <strong>Suggested correction:</strong> {issue.suggestedFix}
                </p>
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-[var(--studio-plum-muted)] text-center">
          Please correct these mandatory issues before marking this cover as print-ready or uploading to Amazon KDP.
        </p>
      </div>
    </StudioModal>
  );
}
