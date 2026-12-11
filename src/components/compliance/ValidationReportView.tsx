import React from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import type { ComplianceReportRecord, ValidationIssue } from '../../types/studio';
import { StudioBadge } from '../ui/Primitives';

export function ValidationReportView({
  report,
  onToggleManualConfirm,
}: {
  report: ComplianceReportRecord;
  onToggleManualConfirm?: (issueId: string, confirmed: boolean) => void;
}) {
  const fails = report.issues.filter((i) => i.status === 'FAIL');
  const warnings = report.issues.filter((i) => i.status === 'WARNING');
  const unable = report.issues.filter((i) => i.status === 'UNABLE_TO_VERIFY');
  const passes = report.issues.filter((i) => i.status === 'PASS');

  const renderIssueCard = (issue: ValidationIssue) => {
    const tone =
      issue.status === 'FAIL'
        ? 'fail'
        : issue.status === 'WARNING'
          ? 'warn'
          : issue.status === 'UNABLE_TO_VERIFY'
            ? 'unknown'
            : 'pass';

    const borderClass =
      issue.status === 'FAIL'
        ? 'border-[var(--status-fail-border)]'
        : issue.status === 'WARNING'
          ? 'border-[var(--status-warn-border)]'
          : issue.status === 'UNABLE_TO_VERIFY'
            ? 'border-[var(--status-unknown-border)]'
            : 'border-[var(--status-pass-border)]';

    return (
      <div key={issue.id} className={`rounded-2xl bg-white border ${borderClass} p-4 space-y-2`}>
        <div className="flex items-start justify-between gap-2">
          <div className="font-semibold text-sm text-[var(--studio-plum)]">{issue.title}</div>
          <StudioBadge tone={tone}>
            {issue.status === 'UNABLE_TO_VERIFY' ? 'Unable to verify' : issue.status}
          </StudioBadge>
        </div>

        <p className="text-xs text-[var(--studio-plum-secondary)] leading-relaxed">{issue.message}</p>

        {(issue.expected || issue.actual) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-[var(--studio-cream)] p-2.5 rounded-xl border border-[var(--studio-border-pink)]">
            {issue.expected && (
              <div>
                <span className="text-[var(--studio-plum-muted)] block">Expected</span>
                <strong className="text-[var(--studio-plum)]">{issue.expected}</strong>
              </div>
            )}
            {issue.actual && (
              <div>
                <span className="text-[var(--studio-plum-muted)] block">Detected</span>
                <strong className="text-[var(--studio-plum)]">{issue.actual}</strong>
              </div>
            )}
          </div>
        )}

        <div className="text-xs space-y-1">
          <p className="text-[var(--studio-plum-muted)]">
            <strong className="text-[var(--studio-plum)]">Why it matters:</strong> {issue.whyItMatters}
          </p>
          {issue.status !== 'PASS' && (
            <p className="text-[var(--studio-rose)]">
              <strong>Suggested action:</strong> {issue.suggestedFix}
            </p>
          )}
        </div>

        {issue.status === 'UNABLE_TO_VERIFY' && onToggleManualConfirm && (
          <label className="mt-2 pt-2 border-t border-[var(--studio-border-lavender)] flex items-center gap-2 text-xs text-[var(--studio-plum)] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(issue.manualConfirmed)}
              onChange={(e) => onToggleManualConfirm(issue.id, e.target.checked)}
            />
            I have manually verified this item myself (stays labeled "Unable to verify automatically")
          </label>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Report Summary Banner */}
      <div
        className={`rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-4 ${
          report.overallStatus === 'FAIL'
            ? 'bg-[var(--status-fail-bg)] border-[var(--status-fail-border)]'
            : report.overallStatus === 'WARNING'
              ? 'bg-[var(--status-warn-bg)] border-[var(--status-warn-border)]'
              : 'bg-[var(--status-pass-bg)] border-[var(--status-pass-border)]'
        }`}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-editorial text-2xl font-bold text-[var(--studio-plum)]">
              {report.targetLabel}
            </span>
            <StudioBadge
              tone={
                report.overallStatus === 'FAIL'
                  ? 'fail'
                  : report.overallStatus === 'WARNING'
                    ? 'warn'
                    : 'pass'
              }
            >
              {report.overallStatus === 'FAIL'
                ? 'FAIL — Not KDP Compliant'
                : report.overallStatus === 'WARNING'
                  ? 'PASS WITH WARNINGS'
                  : 'TECHNICAL CHECKS PASSED'}
            </StudioBadge>
          </div>
          <div className="text-xs text-[var(--studio-plum-secondary)]">
            Checked {new Date(report.createdAt).toLocaleString()} · Spec:{' '}
            {report.specSnapshot.trimWidthIn}"×{report.specSnapshot.trimHeightIn}" {report.specSnapshot.bindingType},{' '}
            {report.specSnapshot.pageCount} pp · Cover:{' '}
            {report.specSnapshot.expectedWidthIn.toFixed(3)}"×{report.specSnapshot.expectedHeightIn.toFixed(3)}"
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <StudioBadge tone="fail">{fails.length} Fail</StudioBadge>
          <StudioBadge tone="warn">{warnings.length} Warning</StudioBadge>
          <StudioBadge tone="unknown">{unable.length} Manual Check</StudioBadge>
          <StudioBadge tone="pass">{passes.length} Pass</StudioBadge>
        </div>
      </div>

      {fails.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-lg font-semibold text-[var(--status-fail-text)] flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" />
            FAIL — Mandatory Requirements Not Met ({fails.length})
          </h3>
          <div className="space-y-2.5">{fails.map(renderIssueCard)}</div>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-lg font-semibold text-[var(--status-warn-text)] flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            WARNING — Potential Quality or Policy Issues ({warnings.length})
          </h3>
          <div className="space-y-2.5">{warnings.map(renderIssueCard)}</div>
        </div>
      )}

      {unable.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-lg font-semibold text-[var(--status-unknown-text)] flex items-center gap-2">
            <HelpCircle className="w-5 h-5" />
            Unable to Verify Automatically — Manual Confirmation ({unable.length})
          </h3>
          <div className="space-y-2.5">{unable.map(renderIssueCard)}</div>
        </div>
      )}

      {passes.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-lg font-semibold text-[var(--status-pass-text)] flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            PASS — Verified Technical Requirements ({passes.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">{passes.map(renderIssueCard)}</div>
        </div>
      )}

      <p className="text-[11px] text-[var(--studio-plum-muted)] leading-relaxed pt-2 border-t border-[var(--studio-border-pink)]">
        Honest Compliance Scope: My KDP Studio verifies measurable KDP dimensions, spine formulas, safe-zone math,
        barcode clearance, font embedding, and pixel resolution against current Amazon KDP technical guidelines. It does
        not provide legal advice or guarantee KDP review approval.
      </p>
    </div>
  );
}
