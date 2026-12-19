import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Feather,
  Heart,
  Mail,
  MailOpen,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  ButterflyAccent,
  FloralSprigAccent,
  FlowerAccent,
  LavenderBlossomAccent,
  MiniButterflyAccent,
  SwallowtailButterflyAccent,
} from './Accents';
import { StudioButton } from './Primitives';

interface SavedLetter {
  id: string;
  dateLabel: string;
  greeting: string;
  message: string;
  closing: string;
  signature: string;
  createdAt: string;
}

interface LetterDraft {
  greeting: string;
  message: string;
  closing: string;
  signature: string;
}

const LETTERS_STORAGE_KEY = 'mykdp.talkToMeLetters.v1';
const DRAFT_STORAGE_KEY = 'mykdp.talkToMeDraft.v1';

const CLOSING_SUGGESTIONS = ['With love,', 'Warmly,', 'Yours truly,', 'Sweet wishes,'];

function formatLetterDate(date = new Date()): string {
  return date.toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function loadSavedLetters(): SavedLetter[] {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LETTERS_STORAGE_KEY) : null;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedLetter[]) : [];
  } catch {
    return [];
  }
}

function persistSavedLetters(letters: SavedLetter[]): void {
  try {
    localStorage.setItem(LETTERS_STORAGE_KEY, JSON.stringify(letters));
  } catch {
    // Ignore storage errors in private mode
  }
}

function loadDraft(): LetterDraft {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(DRAFT_STORAGE_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LetterDraft>;
      return {
        greeting: typeof parsed.greeting === 'string' ? parsed.greeting : 'Dear friend,',
        message: typeof parsed.message === 'string' ? parsed.message : '',
        closing: typeof parsed.closing === 'string' ? parsed.closing : 'With love,',
        signature: typeof parsed.signature === 'string' ? parsed.signature : '',
      };
    }
  } catch {
    // fallback
  }
  return {
    greeting: 'Dear friend,',
    message: '',
    closing: 'With love,',
    signature: '',
  };
}

function persistDraft(draft: LetterDraft): void {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage errors
  }
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

/** Top navigation button shown across all studio pages. */
export function TalkToMeButton({
  onClick,
  compact = false,
}: {
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-2xl border border-[var(--studio-border-pink)] bg-[var(--studio-blush)]/75 hover:bg-[var(--studio-blush)] text-[var(--studio-plum)] font-medium cursor-pointer transition-all shadow-xs hover:border-[var(--studio-pink-strong)] whitespace-nowrap ${
        compact ? 'px-3 min-h-[42px] text-xs sm:text-sm' : 'px-3.5 min-h-[42px] text-sm'
      }`}
    >
      <Mail className="w-4 h-4 text-[var(--studio-rose)] shrink-0" />
      <span>Talk to me</span>
    </button>
  );
}

/** 3D Pastel Envelope animation used both when opening a letter and when sealing one. */
function AnimatedEnvelopeStage({
  mode,
  greetingPreview,
  signaturePreview,
}: {
  mode: 'opening' | 'sealing' | 'sealed';
  greetingPreview: string;
  signaturePreview: string;
}) {
  const isOpening = mode === 'opening';
  const isSealing = mode === 'sealing';

  return (
    <div className="flex flex-col items-center justify-center py-6 px-4 select-none">
      <div className="letter-envelope-scene studio-envelope-appear relative w-[min(24rem,86vw)] h-[16.5rem]">
        {/* Ambient butterflies & flowers dancing around the envelope */}
        <MiniButterflyAccent className="studio-butterfly-float-alt pointer-events-none absolute -top-6 -left-4 w-10 h-9 opacity-90" />
        <SwallowtailButterflyAccent className="studio-butterfly-float pointer-events-none absolute -top-5 -right-5 w-12 h-11 opacity-90" />
        <FlowerAccent className="pointer-events-none absolute -bottom-3 -left-4 w-8 h-8 opacity-85" />
        <LavenderBlossomAccent className="pointer-events-none absolute -bottom-3 -right-4 w-9 h-9 opacity-85" />

        {/* Envelope back panel */}
        <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-[#FBE2EE] via-[#FDF2F8] to-[#EFE8FB] border-2 border-[var(--studio-pink-strong)] shadow-2xl" />

        {/* Stationery letter sheet sliding out (or tucking back in) */}
        {mode !== 'sealed' && (
          <div
            className={`absolute inset-x-4 top-4 bottom-4 rounded-2xl letter-ruled-paper border border-[var(--studio-border-pink)] shadow-lg px-5 py-4 overflow-hidden ${
              isOpening ? 'studio-letter-slide-out' : 'studio-letter-slide-in'
            }`}
          >
            <FloralSprigAccent className="pointer-events-none absolute top-1 right-1 w-16 h-11 opacity-45" />
            <div className="font-letter-cursive text-xl font-bold text-[var(--studio-rose)] truncate">
              {greetingPreview || 'Dear friend,'}
            </div>
            <div className="mt-2 space-y-2.5 opacity-60">
              <div className="h-2 w-4/5 rounded-full bg-[var(--studio-pink)]/45" />
              <div className="h-2 w-3/4 rounded-full bg-[var(--studio-lavender)]/60" />
              <div className="h-2 w-2/3 rounded-full bg-[var(--studio-pink)]/40" />
            </div>
            {signaturePreview && (
              <div className="font-letter-signature text-2xl text-[var(--studio-rose)] text-right mt-3 truncate">
                {signaturePreview}
              </div>
            )}
          </div>
        )}

        {/* Front envelope pocket folds (SVG for crisp borders on all screens) */}
        <svg
          viewBox="0 0 384 264"
          className="pointer-events-none absolute inset-0 w-full h-full rounded-3xl overflow-hidden z-10"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Left fold */}
          <polygon
            points="0,0 192,146 0,264"
            fill="#FFF5FA"
            stroke="#F29EC8"
            strokeWidth="2"
          />
          {/* Right fold */}
          <polygon
            points="384,0 192,146 384,264"
            fill="#F9EEFC"
            stroke="#D6BFEA"
            strokeWidth="2"
          />
          {/* Bottom center fold */}
          <polygon
            points="0,264 192,126 384,264"
            fill="#FFF9FC"
            stroke="#EE8CBC"
            strokeWidth="2.2"
          />
        </svg>

        {/* Top 3D triangular envelope flap */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-[56%] z-20 ${
            isOpening
              ? 'studio-envelope-flap-open'
              : isSealing
                ? 'studio-envelope-flap-close'
                : ''
          }`}
        >
          <svg
            viewBox="0 0 384 150"
            className="w-full h-full drop-shadow-sm"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polygon
              points="2,2 382,2 192,144"
              fill="#FFEAF4"
              stroke="#EE6FAE"
              strokeWidth="2.4"
            />
          </svg>
        </div>

        {/* Rose Heart Wax Seal */}
        <div
          className={`pointer-events-none absolute left-1/2 top-[52%] z-30 w-14 h-14 rounded-full bg-gradient-to-br from-[#EE6FAE] to-[#B82E73] border-2 border-[#FFD7EA] shadow-lg flex items-center justify-center text-white ${
            isOpening
              ? 'studio-wax-seal-pop'
              : isSealing
                ? 'studio-wax-seal-stamp'
                : '-translate-x-1/2 -translate-y-1/2'
          }`}
        >
          <Heart className="w-6 h-6 fill-white/90 text-white" />
        </div>
      </div>

      <p className="font-letter-cursive text-2xl sm:text-3xl text-white drop-shadow-xs mt-5 text-center">
        {isOpening
          ? 'Unfolding your letter…'
          : isSealing
            ? 'Sealing your letter with love…'
            : 'Your letter is sealed & saved'}
      </p>
    </div>
  );
}

/** Full interactive "Talk to me" letter modal with envelope-opening animation & cursive stationery. */
export function TalkToMeLetterModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<'opening' | 'open' | 'sealing' | 'sealed'>('opening');
  const [showArchive, setShowArchive] = useState(false);
  const [draft, setDraft] = useState<LetterDraft>(() => loadDraft());
  const [savedLetters, setSavedLetters] = useState<SavedLetter[]>(() => loadSavedLetters());
  const [viewingLetter, setViewingLetter] = useState<SavedLetter | null>(null);
  const [sealingPreview, setSealingPreview] = useState<{ greeting: string; signature: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [animNonce, setAnimNonce] = useState(0);
  const timerRef = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const triggerOpeningAnimation = () => {
    clearTimer();
    setShowArchive(false);
    setViewingLetter(null);
    if (prefersReducedMotion()) {
      setPhase('open');
      return;
    }
    setAnimNonce((n) => n + 1);
    setPhase('opening');
    timerRef.current = window.setTimeout(() => {
      setPhase('open');
      timerRef.current = null;
    }, 980);
  };

  useEffect(() => {
    if (!open) {
      clearTimer();
      return;
    }
    triggerOpeningAnimation();
    return clearTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open && phase === 'open' && !showArchive && !viewingLetter) {
      const id = window.setTimeout(() => textareaRef.current?.focus(), 140);
      return () => window.clearTimeout(id);
    }
  }, [open, phase, showArchive, viewingLetter]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const updateDraft = (patch: Partial<LetterDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      persistDraft(next);
      return next;
    });
  };

  const formatPlainLetter = (item: Pick<SavedLetter, 'dateLabel' | 'greeting' | 'message' | 'closing' | 'signature'>) => {
    const parts = [
      item.dateLabel,
      '',
      item.greeting.trim(),
      '',
      item.message.trim(),
      '',
      item.closing.trim(),
      item.signature.trim(),
    ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));
    return parts.join('\n').trim();
  };

  const handleCopy = async (source?: SavedLetter) => {
    const text = formatPlainLetter(
      source ?? {
        dateLabel: formatLetterDate(),
        ...draft,
      }
    );
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleSealAndSave = () => {
    if (!draft.message.trim() && !draft.signature.trim()) return;
    const entry: SavedLetter = {
      id: crypto.randomUUID(),
      dateLabel: formatLetterDate(),
      greeting: draft.greeting.trim() || 'Dear friend,',
      message: draft.message.trim(),
      closing: draft.closing.trim() || 'With love,',
      signature: draft.signature.trim() || 'Signed with warmth',
      createdAt: new Date().toISOString(),
    };
    const nextLetters = [entry, ...savedLetters].slice(0, 50);
    setSavedLetters(nextLetters);
    persistSavedLetters(nextLetters);
    setSealingPreview({ greeting: entry.greeting, signature: entry.signature });

    const cleared: LetterDraft = {
      greeting: 'Dear friend,',
      message: '',
      closing: draft.closing || 'With love,',
      signature: '',
    };
    setDraft(cleared);
    persistDraft(cleared);

    clearTimer();
    if (prefersReducedMotion()) {
      setPhase('sealed');
      return;
    }
    setAnimNonce((n) => n + 1);
    setPhase('sealing');
    timerRef.current = window.setTimeout(() => {
      setPhase('sealed');
      timerRef.current = null;
    }, 1150);
  };

  const handleDeleteLetter = (id: string) => {
    const next = savedLetters.filter((l) => l.id !== id);
    setSavedLetters(next);
    persistSavedLetters(next);
    if (viewingLetter?.id === id) setViewingLetter(null);
  };

  if (!open) return null;

  const todayLabel = formatLetterDate();
  const canSeal = Boolean(draft.message.trim() || draft.signature.trim());

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-[#3A2347]/48 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Talk to me letter"
      onClick={onClose}
    >
      <div className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
        {/* Phase 1 & 3: 3D Envelope Opening / Sealing / Sealed */}
        {(phase === 'opening' || phase === 'sealing' || phase === 'sealed') && (
          <div className="flex flex-col items-center">
            <AnimatedEnvelopeStage
              key={`${phase}-${animNonce}`}
              mode={phase}
              greetingPreview={phase === 'opening' ? draft.greeting : sealingPreview?.greeting ?? draft.greeting}
              signaturePreview={phase === 'opening' ? draft.signature : sealingPreview?.signature ?? draft.signature}
            />

            {phase === 'sealed' && (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
                <StudioButton variant="primary" onClick={triggerOpeningAnimation}>
                  <Feather className="w-4 h-4" />
                  Write Another Letter
                </StudioButton>
                {savedLetters.length > 0 && (
                  <StudioButton
                    variant="lavender"
                    onClick={() => {
                      setPhase('open');
                      setShowArchive(true);
                    }}
                  >
                    <MailOpen className="w-4 h-4" />
                    Read Saved Letters ({savedLetters.length})
                  </StudioButton>
                )}
                <StudioButton variant="outline" onClick={onClose}>
                  Close
                </StudioButton>
              </div>
            )}
          </div>
        )}

        {/* Phase 2: Open Cursive Stationery Letter */}
        {phase === 'open' && (
          <div className="studio-letter-unfold relative max-h-[90vh] flex flex-col rounded-[1.85rem] bg-[#FFFDF9] border-2 border-[var(--studio-border-pink)] shadow-2xl overflow-hidden">
            {/* Soft stationery frame florals & butterflies */}
            <FloralSprigAccent className="pointer-events-none absolute top-11 left-2 w-24 h-16 opacity-35" />
            <FloralSprigAccent className="pointer-events-none absolute bottom-14 right-2 w-24 h-16 -scale-x-100 opacity-35" />
            <MiniButterflyAccent className="studio-butterfly-float-alt pointer-events-none absolute top-14 right-6 w-8 h-7 opacity-75" />
            <ButterflyAccent className="studio-butterfly-float pointer-events-none absolute bottom-16 left-5 w-10 h-9 opacity-60 hidden sm:block" />

            {/* Top Stationery Bar */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-5 sm:px-7 py-3.5 bg-gradient-to-r from-[var(--studio-blush)]/75 via-[var(--studio-cream)] to-[var(--studio-lavender-soft)]/75 border-b border-[var(--studio-border-pink)]">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-2xl bg-white border border-[var(--studio-border-pink)] text-[var(--studio-rose)] flex items-center justify-center shadow-xs">
                  <MailOpen className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-letter-cursive text-2xl sm:text-3xl font-bold text-[var(--studio-plum)] leading-none">
                    Talk to me
                  </h2>
                  <p className="text-[11px] text-[var(--studio-plum-muted)] mt-0.5">
                    Write a handwritten cursive note &amp; sign off below
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {savedLetters.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setViewingLetter(null);
                      setShowArchive((prev) => !prev);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      showArchive
                        ? 'bg-[var(--studio-rose)] text-white border-transparent'
                        : 'bg-white text-[var(--studio-plum)] border-[var(--studio-border-pink)] hover:bg-[var(--studio-blush)]'
                    }`}
                  >
                    {showArchive ? 'Back to Letter' : `Saved (${savedLetters.length})`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={triggerOpeningAnimation}
                  title="Replay letter opening animation"
                  aria-label="Replay letter opening animation"
                  className="p-2 rounded-full text-[var(--studio-plum-muted)] hover:bg-white hover:text-[var(--studio-rose)] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close letter"
                  className="p-2 rounded-full text-[var(--studio-plum-muted)] hover:bg-white hover:text-[var(--studio-plum)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body: Saved Letters Archive OR Active Cursive Letter */}
            <div className="relative z-10 flex-1 overflow-y-auto p-5 sm:p-8">
              {showArchive && !viewingLetter ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-editorial text-2xl font-bold text-[var(--studio-plum)] flex items-center gap-2">
                      <FlowerAccent className="w-5 h-5 opacity-85" />
                      Your Sealed Letters ({savedLetters.length})
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {savedLetters.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-white border border-[var(--studio-border-pink)] p-4 flex items-start justify-between gap-3 shadow-xs hover:border-[var(--studio-pink-strong)] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => setViewingLetter(item)}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-letter-cursive text-xl font-bold text-[var(--studio-rose)] truncate">
                              {item.greeting}
                            </span>
                            <span className="text-[11px] text-[var(--studio-plum-muted)] shrink-0">
                              {item.dateLabel}
                            </span>
                          </div>
                          <p className="font-letter-cursive text-lg text-[var(--studio-plum)] line-clamp-2 mt-1">
                            {item.message || '(Signed note)'}
                          </p>
                          <div className="font-letter-signature text-2xl text-[var(--studio-lilac-deep)] mt-1">
                            — {item.signature}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLetter(item.id)}
                          aria-label="Delete saved letter"
                          className="p-2 rounded-xl text-[var(--status-fail-text)] hover:bg-[var(--status-fail-bg)] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : viewingLetter ? (
                /* Read-only view of a previously saved cursive letter */
                <div className="rounded-3xl border border-[var(--studio-border-lavender)] letter-ruled-paper p-6 sm:p-8 shadow-inner space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingLetter(null)}
                      className="text-xs font-semibold text-[var(--studio-rose)] hover:underline cursor-pointer"
                    >
                      ← All Saved Letters
                    </button>
                    <span className="font-letter-cursive text-xl text-[var(--studio-plum-muted)]">
                      {viewingLetter.dateLabel}
                    </span>
                  </div>
                  <div className="font-letter-cursive text-2xl sm:text-3xl font-bold text-[var(--studio-rose)]">
                    {viewingLetter.greeting}
                  </div>
                  <div className="font-letter-cursive text-2xl leading-[36px] text-[var(--studio-plum)] whitespace-pre-wrap min-h-[144px]">
                    {viewingLetter.message}
                  </div>
                  <div className="pt-4 text-right space-y-1">
                    <div className="font-letter-cursive text-2xl text-[var(--studio-plum-secondary)]">
                      {viewingLetter.closing}
                    </div>
                    <div className="font-letter-signature text-4xl text-[var(--studio-rose)]">
                      {viewingLetter.signature}
                    </div>
                  </div>
                </div>
              ) : (
                /* Interactive Cursive Letter Composer */
                <div className="rounded-3xl border border-[var(--studio-border-lavender)] bg-[#FFFDF9]/95 p-5 sm:p-7 shadow-inner space-y-4">
                  {/* Date & Greeting row */}
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <input
                      type="text"
                      aria-label="Letter greeting"
                      value={draft.greeting}
                      onChange={(e) => updateDraft({ greeting: e.target.value })}
                      placeholder="Dear friend,"
                      className="font-letter-cursive text-2xl sm:text-[1.75rem] font-bold text-[var(--studio-rose)] bg-transparent border-b border-dashed border-[var(--studio-border-pink)] focus:border-[var(--studio-rose)] focus:outline-none pb-0.5 flex-1 min-w-[180px]"
                    />
                    <span className="font-letter-cursive text-xl text-[var(--studio-plum-muted)] shrink-0">
                      {todayLabel}
                    </span>
                  </div>

                  {/* Ruled Cursive Message Paper */}
                  <div className="letter-ruled-paper rounded-2xl px-3 sm:px-4 py-1 border border-[var(--studio-border-pink)]/60">
                    <textarea
                      ref={textareaRef}
                      rows={6}
                      aria-label="Your cursive letter message"
                      value={draft.message}
                      onChange={(e) => updateDraft({ message: e.target.value })}
                      placeholder="Write your message here in cursive… share what's on your mind, a little pep talk, or a sweet note."
                      className="w-full min-h-[216px] resize-y bg-transparent font-letter-cursive text-2xl sm:text-[1.6rem] leading-[36px] text-[var(--studio-plum)] placeholder:text-[var(--studio-plum-muted)]/65 focus:outline-none"
                    />
                  </div>

                  {/* Cursive Sign-Off Section */}
                  <div className="pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-[var(--studio-plum-muted)] mr-1">Sign-off:</span>
                      {CLOSING_SUGGESTIONS.map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          onClick={() => updateDraft({ closing: phrase })}
                          className={`px-2.5 py-1 rounded-full text-xs cursor-pointer transition-colors border ${
                            draft.closing === phrase
                              ? 'bg-[var(--studio-blush)] border-[var(--studio-pink-strong)] text-[var(--studio-rose)] font-medium'
                              : 'bg-white border-[var(--studio-border-pink)] text-[var(--studio-plum-secondary)] hover:bg-[var(--studio-blush)]/50'
                          }`}
                        >
                          {phrase}
                        </button>
                      ))}
                    </div>

                    <div className="sm:w-64 space-y-1 text-right">
                      <input
                        type="text"
                        aria-label="Sign-off closing phrase"
                        value={draft.closing}
                        onChange={(e) => updateDraft({ closing: e.target.value })}
                        placeholder="With love,"
                        className="w-full text-right font-letter-cursive text-2xl text-[var(--studio-plum-secondary)] bg-transparent border-b border-transparent focus:border-[var(--studio-border-pink)] focus:outline-none"
                      />
                      <input
                        type="text"
                        aria-label="Your cursive signature"
                        value={draft.signature}
                        onChange={(e) => updateDraft({ signature: e.target.value })}
                        placeholder="Sign your name…"
                        className="w-full text-right font-letter-signature text-4xl text-[var(--studio-rose)] placeholder:font-letter-cursive placeholder:text-xl placeholder:text-[var(--studio-plum-muted)]/65 bg-transparent border-b-2 border-dashed border-[var(--studio-pink)] focus:border-[var(--studio-rose)] focus:outline-none pb-1"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Stationery Actions */}
            <div className="relative z-10 px-5 sm:px-7 py-3.5 bg-[var(--studio-bg-soft)] border-t border-[var(--studio-border-pink)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <StudioButton
                  variant="outline"
                  size="sm"
                  disabled={viewingLetter ? false : !canSeal}
                  onClick={() => handleCopy(viewingLetter ?? undefined)}
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[var(--status-pass-text)]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy'}
                </StudioButton>
                {!showArchive && !viewingLetter && canSeal && (
                  <StudioButton
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      updateDraft({
                        greeting: 'Dear friend,',
                        message: '',
                        closing: 'With love,',
                        signature: '',
                      })
                    }
                  >
                    Clear
                  </StudioButton>
                )}
              </div>

              <div className="flex items-center gap-2">
                <StudioButton variant="outline" size="sm" onClick={onClose}>
                  Close
                </StudioButton>
                {!showArchive && !viewingLetter && (
                  <StudioButton variant="primary" size="sm" disabled={!canSeal} onClick={handleSealAndSave}>
                    <Send className="w-3.5 h-3.5" />
                    Seal &amp; Save Letter
                  </StudioButton>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
