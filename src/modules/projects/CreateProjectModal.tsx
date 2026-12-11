import React, { useState } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import {
  BOOK_TYPES,
  KDP_TRIM_SIZES,
  calculateKdpCoverGeometry,
  getKdpPageCountLimits,
} from '../../lib/kdp/specs';
import type { BindingType, BookType, InkType, PaperType } from '../../types/studio';
import { StudioButton, StudioInput, StudioModal, StudioSelect, StudioTextarea } from '../../components/ui/Primitives';

export function CreateProjectModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (projectId: string) => void;
}) {
  const { createProject, settings, seriesProfiles } = useStudio();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [bookType, setBookType] = useState<BookType>(settings.defaultBookType);
  const [customBookTypeLabel, setCustomBookTypeLabel] = useState('');
  const [bindingType, setBindingType] = useState<BindingType>('paperback');
  const [trimSizeId, setTrimSizeId] = useState(settings.defaultTrimSizeId);
  const [customTrimWidthIn, setCustomTrimWidthIn] = useState(6);
  const [customTrimHeightIn, setCustomTrimHeightIn] = useState(9);
  const [pageCount, setPageCount] = useState(120);
  const [paperType, setPaperType] = useState<PaperType>('white');
  const [inkType, setInkType] = useState<InkType>('bw');
  const [bleed, setBleed] = useState(true);
  const [seriesId, setSeriesId] = useState('');
  const [creativeBrief, setCreativeBrief] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedTrim = KDP_TRIM_SIZES.find((t) => t.id === trimSizeId) ?? KDP_TRIM_SIZES[2];
  const trimW = trimSizeId === 'custom' ? customTrimWidthIn : selectedTrim.widthIn;
  const trimH = trimSizeId === 'custom' ? customTrimHeightIn : selectedTrim.heightIn;
  const limits = getKdpPageCountLimits(bindingType, inkType);
  const previewGeom = calculateKdpCoverGeometry({
    coverType:
      bindingType === 'ebook'
        ? 'ebook-front'
        : bindingType === 'hardcover'
          ? 'hardcover-full-wrap'
          : 'paperback-full-wrap',
    bindingType,
    trimWidthIn: trimW,
    trimHeightIn: trimH,
    pageCount,
    paperType,
    inkType,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const created = await createProject({
        title,
        subtitle,
        authorName,
        bookType,
        customBookTypeLabel: bookType === 'Custom' ? customBookTypeLabel : undefined,
        creativeBrief,
        description,
        trimSizeId,
        customTrimWidthIn: trimSizeId === 'custom' ? customTrimWidthIn : undefined,
        customTrimHeightIn: trimSizeId === 'custom' ? customTrimHeightIn : undefined,
        bindingType,
        pageCount,
        paperType,
        inkType,
        bleed,
        seriesId: seriesId || undefined,
      });
      setTitle('');
      setSubtitle('');
      setCreativeBrief('');
      setDescription('');
      onCreated?.(created.id);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StudioModal
      open={open}
      onClose={onClose}
      title="Create a New Book Project"
      subtitle="Set your book format and KDP print specifications — every setting remains editable anytime."
      maxWidth="max-w-3xl"
      footer={
        <>
          <StudioButton variant="outline" onClick={onClose} type="button">
            Cancel
          </StudioButton>
          <StudioButton
            variant="primary"
            type="submit"
            form="create-book-form"
            disabled={!title.trim() || submitting}
          >
            <Sparkles className="w-4 h-4" />
            {submitting ? 'Creating Studio…' : 'Create Book Project'}
          </StudioButton>
        </>
      }
    >
      <form id="create-book-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1.5">
              Book Title *
            </label>
            <StudioInput
              required
              placeholder="e.g., Blush Botanical Daily Gratitude Journal"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1.5">
              Subtitle
            </label>
            <StudioInput
              placeholder="e.g., 120 Mindful Prompts & Reflection Pages"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1.5">
              Author / Studio Name
            </label>
            <StudioInput
              placeholder="e.g., Camille Rose Press"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1.5">
              Book Type
            </label>
            <StudioSelect value={bookType} onChange={(e) => setBookType(e.target.value as BookType)}>
              {BOOK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </StudioSelect>
          </div>

          {bookType === 'Custom' ? (
            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1.5">
                Custom Book Type Label
              </label>
              <StudioInput
                placeholder="e.g., Recipe Keepsake Book"
                value={customBookTypeLabel}
                onChange={(e) => setCustomBookTypeLabel(e.target.value)}
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1.5">
                Link to Series Profile (Optional)
              </label>
              <StudioSelect value={seriesId} onChange={(e) => setSeriesId(e.target.value)}>
                <option value="">Standalone book</option>
                {seriesProfiles.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </StudioSelect>
            </div>
          )}
        </div>

        {/* KDP Physical Specifications */}
        <div className="p-4 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-lavender)] space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--studio-plum)]">
              <BookOpen className="w-4 h-4 text-[var(--studio-rose)]" />
              Amazon KDP Format & Print Specifications
            </div>
            <span className="text-xs text-[var(--studio-plum-muted)]">
              Official KDP math previewed live
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--studio-plum-secondary)] mb-1">
                Binding Type
              </label>
              <StudioSelect
                value={bindingType}
                onChange={(e) => {
                  const next = e.target.value as BindingType;
                  setBindingType(next);
                  if (next === 'hardcover') {
                    if (!selectedTrim.supportsHardcover) setTrimSizeId('6x9');
                    if (pageCount < 75) setPageCount(100);
                  }
                }}
              >
                <option value="paperback">Paperback</option>
                <option value="hardcover">Hardcover (Case Laminate)</option>
                <option value="ebook">Kindle eBook</option>
              </StudioSelect>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--studio-plum-secondary)] mb-1">
                Trim Size
              </label>
              <StudioSelect value={trimSizeId} onChange={(e) => setTrimSizeId(e.target.value)}>
                {KDP_TRIM_SIZES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                    {bindingType === 'hardcover' && !t.supportsHardcover ? ' (Paperback only)' : ''}
                  </option>
                ))}
              </StudioSelect>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--studio-plum-secondary)] mb-1">
                Page Count ({limits.min}–{limits.max})
              </label>
              <StudioInput
                type="number"
                min={1}
                max={2000}
                value={pageCount}
                onChange={(e) => setPageCount(Math.max(1, Number(e.target.value) || 24))}
              />
            </div>

            {trimSizeId === 'custom' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[var(--studio-plum-secondary)] mb-1">
                    Custom Width (in)
                  </label>
                  <StudioInput
                    type="number"
                    step="0.01"
                    min={4}
                    max={8.5}
                    value={customTrimWidthIn}
                    onChange={(e) => setCustomTrimWidthIn(Number(e.target.value) || 6)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--studio-plum-secondary)] mb-1">
                    Custom Height (in)
                  </label>
                  <StudioInput
                    type="number"
                    step="0.01"
                    min={6}
                    max={11.69}
                    value={customTrimHeightIn}
                    onChange={(e) => setCustomTrimHeightIn(Number(e.target.value) || 9)}
                  />
                </div>
              </>
            )}

            {bindingType !== 'ebook' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[var(--studio-plum-secondary)] mb-1">
                    Interior Paper Type
                  </label>
                  <StudioSelect
                    value={paperType}
                    onChange={(e) => setPaperType(e.target.value as PaperType)}
                  >
                    <option value="white">White Paper</option>
                    <option value="cream">Cream Paper (B&amp;W only)</option>
                  </StudioSelect>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--studio-plum-secondary)] mb-1">
                    Ink Type
                  </label>
                  <StudioSelect value={inkType} onChange={(e) => setInkType(e.target.value as InkType)}>
                    <option value="bw">Black &amp; White</option>
                    <option value="standard-color">Standard Color (White Paper)</option>
                    <option value="premium-color">Premium Color (White Paper)</option>
                  </StudioSelect>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--studio-plum-secondary)] mb-1">
                    Interior Bleed
                  </label>
                  <StudioSelect
                    value={bleed ? 'bleed' : 'no-bleed'}
                    onChange={(e) => setBleed(e.target.value === 'bleed')}
                  >
                    <option value="bleed">With Bleed (+0.125" outer/top/bottom)</option>
                    <option value="no-bleed">No Bleed (Standard Margins)</option>
                  </StudioSelect>
                </div>
              </>
            )}
          </div>

          {/* Live Calculated KDP Dimension Readout */}
          <div className="rounded-xl bg-white px-4 py-3 border border-[var(--studio-border-pink)] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="text-[var(--studio-plum-muted)]">Calculated Cover Canvas: </span>
              <strong className="text-[var(--studio-plum)]">
                {previewGeom.totalWidthIn.toFixed(3)}" × {previewGeom.totalHeightIn.toFixed(3)}"
              </strong>
              <span className="text-[var(--studio-plum-muted)]">
                {' '}
                ({previewGeom.targetWidthPx} × {previewGeom.targetHeightPx} px @ {previewGeom.targetDpi} DPI)
              </span>
            </div>
            {previewGeom.spineWidthIn > 0 && (
              <div>
                <span className="text-[var(--studio-plum-muted)]">Spine: </span>
                <strong className="text-[var(--studio-rose)]">
                  {previewGeom.spineWidthIn.toFixed(3)}"
                </strong>{' '}
                <span className="text-[var(--studio-plum-muted)]">
                  ({previewGeom.spineAllowedText ? 'Spine text allowed' : 'Under 80 pp — no spine text'})
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1.5">
              Creative Brief
            </label>
            <StudioTextarea
              rows={3}
              placeholder="Aesthetic mood, illustration style, target reader, color palette notes..."
              value={creativeBrief}
              onChange={(e) => setCreativeBrief(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1.5">
              Book Description (KDP Blurb Draft)
            </label>
            <StudioTextarea
              rows={3}
              placeholder="Back cover summary or Amazon listing blurb..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
      </form>
    </StudioModal>
  );
}
