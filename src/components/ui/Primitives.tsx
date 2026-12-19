import React from 'react';
import { X, AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import {
  ButterflyAccent,
  FloralSprigAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  LavenderBlossomAccent,
  MiniButterflyAccent,
  SwallowtailButterflyAccent,
} from './Accents';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'lavender' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}

export function StudioButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[var(--studio-rose)] text-white hover:bg-[var(--studio-rose-deep)] active:scale-[0.99] shadow-sm border border-transparent',
    secondary:
      'bg-[var(--studio-blush)] text-[var(--studio-plum)] hover:bg-[var(--studio-blush-deep)] border border-[var(--studio-border-pink)]',
    lavender:
      'bg-[var(--studio-lavender-soft)] text-[var(--studio-plum)] hover:bg-[var(--studio-lavender)] border border-[var(--studio-border-lavender)]',
    outline:
      'bg-white text-[var(--studio-plum)] hover:bg-[var(--studio-bg-soft)] border border-[var(--studio-border-pink)]',
    ghost:
      'bg-transparent text-[var(--studio-plum-secondary)] hover:bg-[var(--studio-blush)] hover:text-[var(--studio-plum)] border border-transparent',
    danger:
      'bg-[var(--status-fail-bg)] text-[var(--status-fail-text)] hover:bg-[#FAD6DF] border border-[var(--status-fail-border)]',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'px-3 py-1.5 text-xs rounded-xl min-h-[34px] gap-1.5',
    md: 'px-4 py-2.5 text-sm rounded-2xl min-h-[42px] gap-2',
    lg: 'px-5 py-3 text-sm rounded-2xl min-h-[48px] gap-2.5',
  };

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed touch-target ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}

export function StudioBadge({
  tone = 'pink',
  children,
  className = '',
}: {
  tone?: 'pink' | 'lavender' | 'cream' | 'pass' | 'warn' | 'fail' | 'unknown';
  children: React.ReactNode;
  className?: string;
}) {
  const styles: Record<string, string> = {
    pink: 'bg-[var(--studio-blush)] text-[var(--studio-rose)] border-[var(--studio-border-pink)]',
    lavender: 'bg-[var(--studio-lavender-soft)] text-[var(--studio-lilac-deep)] border-[var(--studio-border-lavender)]',
    cream: 'bg-[var(--studio-cream)] text-[var(--studio-plum-secondary)] border-[var(--studio-border-pink)]',
    pass: 'bg-[var(--status-pass-bg)] text-[var(--status-pass-text)] border-[var(--status-pass-border)]',
    warn: 'bg-[var(--status-warn-bg)] text-[var(--status-warn-text)] border-[var(--status-warn-border)]',
    fail: 'bg-[var(--status-fail-bg)] text-[var(--status-fail-text)] border-[var(--status-fail-border)]',
    unknown: 'bg-[var(--status-unknown-bg)] text-[var(--status-unknown-text)] border-[var(--status-unknown-border)]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full border ${styles[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StudioInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-xl border border-[var(--studio-border-pink)] bg-white px-3.5 py-2.5 text-sm text-[var(--studio-plum)] placeholder:text-[var(--studio-plum-muted)] focus:border-[var(--studio-rose)] focus:outline-none min-h-[42px] ${props.className ?? ''}`}
    />
  );
}

export function StudioTextarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-xl border border-[var(--studio-border-pink)] bg-white px-3.5 py-2.5 text-sm text-[var(--studio-plum)] placeholder:text-[var(--studio-plum-muted)] focus:border-[var(--studio-rose)] focus:outline-none ${props.className ?? ''}`}
    />
  );
}

export function StudioSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`w-full rounded-xl border border-[var(--studio-border-pink)] bg-white px-3.5 py-2.5 text-sm text-[var(--studio-plum)] focus:border-[var(--studio-rose)] focus:outline-none min-h-[42px] cursor-pointer ${props.className ?? ''}`}
    />
  );
}

export function StudioModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-2xl',
  blocking = false,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  blocking?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3A2347]/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => {
        if (!blocking) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col bg-white rounded-3xl border border-[var(--studio-border-pink)] shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative overflow-hidden flex items-start justify-between gap-4 px-6 py-5 bg-[var(--studio-cream)] border-b border-[var(--studio-border-pink)]">
          {!blocking && (
            <>
              <FloralSprigAccent className="pointer-events-none absolute -bottom-2 right-12 w-24 h-16 opacity-45" />
              <MiniButterflyAccent className="pointer-events-none absolute top-2 right-14 w-6 h-5 rotate-12 opacity-70" />
              <FlowerAccent className="pointer-events-none absolute -bottom-1 left-2 w-6 h-6 opacity-35" />
            </>
          )}
          <div className="relative">
            <h2 className="text-2xl font-semibold text-[var(--studio-plum)]">{title}</h2>
            {subtitle && (
              <p className="text-sm text-[var(--studio-plum-secondary)] mt-0.5">{subtitle}</p>
            )}
          </div>
          {!blocking && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="relative p-2 rounded-full text-[var(--studio-plum-muted)] hover:bg-[var(--studio-blush)] hover:text-[var(--studio-plum)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="px-6 py-4 bg-[var(--studio-bg-soft)] border-t border-[var(--studio-border-pink)] flex flex-wrap items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <StudioModal
      open={open}
      onClose={onCancel}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <StudioButton variant="outline" onClick={onCancel}>
            {cancelLabel}
          </StudioButton>
          <StudioButton variant={destructive ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </StudioButton>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div
          className={`p-2.5 rounded-2xl shrink-0 ${
            destructive
              ? 'bg-[var(--status-fail-bg)] text-[var(--status-fail-text)]'
              : 'bg-[var(--studio-lavender-soft)] text-[var(--studio-lilac-deep)]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm leading-relaxed text-[var(--studio-plum-secondary)]">{message}</p>
      </div>
    </StudioModal>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden studio-card-cream p-10 text-center flex flex-col items-center justify-center">
      <FlowerAccent className="pointer-events-none absolute top-3 right-4 w-8 h-8 opacity-75" />
      <SwallowtailButterflyAccent className="studio-butterfly-float pointer-events-none absolute top-4 right-14 w-9 h-8 opacity-70" />
      <FlowerBouquetAccent className="pointer-events-none absolute -bottom-3 right-2 w-28 h-22 -scale-x-100 opacity-50" />
      <LavenderBlossomAccent className="pointer-events-none absolute bottom-10 right-6 w-6 h-6 opacity-60" />
      <ButterflyAccent className="studio-butterfly-float-alt pointer-events-none absolute bottom-3 left-5 w-11 h-10 opacity-70" />
      <MiniButterflyAccent className="pointer-events-none absolute top-4 left-12 w-6 h-5 -rotate-12 opacity-65" />
      <FloralSprigAccent className="pointer-events-none absolute -top-1 left-2 w-24 h-16 -scale-x-100 opacity-45" />
      <div className="w-14 h-14 rounded-2xl bg-[var(--studio-blush)] text-[var(--studio-rose)] flex items-center justify-center mb-4 border border-[var(--studio-border-pink)]">
        {icon ?? <Sparkles className="w-6 h-6" />}
      </div>
      <h3 className="text-2xl font-semibold text-[var(--studio-plum)]">{title}</h3>
      <p className="text-sm text-[var(--studio-plum-secondary)] max-w-md mt-2 leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: { id: string; tone: 'success' | 'warn' | 'error' | 'info'; message: string }[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((t) => {
        const toneStyles =
          t.tone === 'success'
            ? 'bg-[var(--status-pass-bg)] border-[var(--status-pass-border)] text-[var(--status-pass-text)]'
            : t.tone === 'error'
              ? 'bg-[var(--status-fail-bg)] border-[var(--status-fail-border)] text-[var(--status-fail-text)]'
              : t.tone === 'warn'
                ? 'bg-[var(--status-warn-bg)] border-[var(--status-warn-border)] text-[var(--status-warn-text)]'
                : 'bg-white border-[var(--studio-border-lavender)] text-[var(--studio-plum)]';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-2xl border shadow-lg text-sm ${toneStyles}`}
          >
            {t.tone === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
            {t.tone === 'error' && <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
            {t.tone === 'warn' && <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
            {t.tone === 'info' && <Info className="w-4 h-4 shrink-0 mt-0.5" />}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
