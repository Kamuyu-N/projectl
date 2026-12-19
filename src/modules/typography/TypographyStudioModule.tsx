import React, { useMemo, useRef, useState } from 'react';
import {
  Type,
  Upload,
  Plus,
  Sparkles,
  CheckCircle2,
  Trash2,
  Wand2,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useStudio } from '../../state/StudioContext';
import { ALL_FONT_CATEGORIES, getAllAvailableFonts } from '../../lib/fonts/catalog';
import type { FontCategory, TextLayer, TypographyPreset } from '../../types/studio';
import {
  ConfirmDialog,
  StudioBadge,
  StudioButton,
  StudioInput,
  StudioModal,
  StudioSelect,
  StudioTextarea,
} from '../../components/ui/Primitives';
import {
  ButterflyAccent,
  FloralGarlandDivider,
  FloralSprigAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  LavenderBlossomAccent,
  MiniButterflyAccent,
  SwallowtailButterflyAccent,
} from '../../components/ui/Accents';

export function TypographyStudioModule() {
  const {
    customFonts,
    typographyPresets,
    activeProject,
    updateProject,
    saveTypographyPreset,
    deleteTypographyPreset,
    importCustomFont,
    deleteCustomFont,
    notify,
  } = useStudio();

  const allFonts = useMemo(() => getAllAvailableFonts(customFonts), [customFonts]);

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [previewText, setPreviewText] = useState('Blush Botanical Daily Gratitude Journal');
  const [previewSize, setPreviewSize] = useState(28);

  // Live Multi-Font Pairing Composer
  const [titleFont, setTitleFont] = useState('Playfair Display');
  const [subtitleFont, setSubtitleFont] = useState('Dancing Script');
  const [authorFont, setAuthorFont] = useState('Plus Jakarta Sans');
  const [bodyFont, setBodyFont] = useState('Lora');
  const [accentFont, setAccentFont] = useState('Great Vibes');
  const [presetName, setPresetName] = useState('');
  const [presetMood, setPresetMood] = useState('Feminine Editorial');

  // Import Font Modal State
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [selectedFontFile, setSelectedFontFile] = useState<File | null>(null);
  const [importDisplayName, setImportDisplayName] = useState('');
  const [importCategory, setImportCategory] = useState<FontCategory>('Script');
  const [importLicenseNote, setImportLicenseNote] = useState('');
  const [importEmbeddable, setImportEmbeddable] = useState(true);
  const [deleteFontId, setDeleteFontId] = useState<string | null>(null);
  const fontFileInputRef = useRef<HTMLInputElement>(null);

  const filteredFonts = useMemo(() => {
    if (categoryFilter === 'ALL') return allFonts;
    return allFonts.filter((f) => f.categories.includes(categoryFilter as FontCategory));
  }, [allFonts, categoryFilter]);

  const handleSaveCustomPreset = async () => {
    const name = presetName.trim() || `${titleFont} + ${subtitleFont}`;
    const preset: TypographyPreset = {
      id: `preset-${crypto.randomUUID().slice(0, 8)}`,
      name,
      description: `Title: ${titleFont} · Subtitle: ${subtitleFont} · Author: ${authorFont} · Body: ${bodyFont}`,
      mood: presetMood,
      titleStyle: {
        fontFamily: titleFont,
        fontSize: 38,
        fontWeight: 700,
        fontStyle: 'normal',
        letterSpacing: 0.02,
        lineHeight: 1.15,
        color: '#3E2A3D',
      },
      subtitleStyle: {
        fontFamily: subtitleFont,
        fontSize: 24,
        fontWeight: 400,
        fontStyle: 'normal',
        letterSpacing: 0.01,
        lineHeight: 1.3,
        color: '#C85F85',
      },
      authorStyle: {
        fontFamily: authorFont,
        fontSize: 13,
        fontWeight: 600,
        fontStyle: 'normal',
        letterSpacing: 0.16,
        lineHeight: 1.4,
        color: '#6C556B',
      },
      bodyStyle: {
        fontFamily: bodyFont,
        fontSize: 11,
        fontWeight: 400,
        fontStyle: 'normal',
        letterSpacing: 0,
        lineHeight: 1.6,
        color: '#3E2A3D',
      },
      accentStyle: {
        fontFamily: accentFont,
        fontSize: 20,
        fontWeight: 400,
        fontStyle: 'normal',
        letterSpacing: 0.02,
        lineHeight: 1.25,
        color: '#8A6DB8',
      },
      isBuiltIn: false,
      createdAt: new Date().toISOString(),
    };
    await saveTypographyPreset(preset);
    setPresetName('');
  };

  /**
   * Applies a typography preset cleanly to the active project's cover text layers
   * WITHOUT losing any text content or flattening layers!
   */
  const applyPresetToActiveCover = async (preset: TypographyPreset) => {
    if (!activeProject) {
      notify('Select or create a book project first to apply a typography preset.', 'warn');
      return;
    }

    const updatedLayers = activeProject.coverDesign.layers.map((layer) => {
      if (layer.type !== 'text') return layer;
      const tl: TextLayer = { ...layer };
      const role = tl.role ?? 'custom';
      const style =
        role === 'title'
          ? preset.titleStyle
          : role === 'subtitle'
            ? preset.subtitleStyle
            : role === 'author'
              ? preset.authorStyle
              : role === 'body'
                ? preset.bodyStyle
                : preset.accentStyle;
      return {
        ...tl,
        fontFamily: style.fontFamily,
        fontWeight: style.fontWeight,
        fontStyle: style.fontStyle,
        letterSpacing: style.letterSpacing,
        lineHeight: style.lineHeight,
      };
    });

    const presetIds = Array.from(new Set([...activeProject.typographyPresetIds, preset.id]));
    await updateProject(
      {
        ...activeProject,
        typographyPresetIds: presetIds,
        coverDesign: {
          ...activeProject.coverDesign,
          layers: updatedLayers,
          updatedAt: new Date().toISOString(),
        },
      },
      true
    );
    notify(
      `Applied "${preset.name}" typography pairing to "${activeProject.title}" without changing any text content.`,
      'success'
    );
  };

  const handleImportFontSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFontFile) return;
    try {
      await importCustomFont(selectedFontFile, {
        displayName: importDisplayName || selectedFontFile.name.replace(/\.[^.]+$/, ''),
        categories: [importCategory],
        licenseNote: importLicenseNote,
        embeddable: importEmbeddable,
      });
      setImportModalOpen(false);
      setSelectedFontFile(null);
      setImportDisplayName('');
      setImportLicenseNote('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Font import failed.', 'error');
    }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--studio-plum)] flex items-center gap-2">
            Typography Studio
            <FlowerAccent className="w-6 h-6 opacity-85 shrink-0" />
            <SwallowtailButterflyAccent className="studio-butterfly-float w-7 h-6 opacity-85 shrink-0" />
          </h1>
          <p className="text-sm text-[var(--studio-plum-secondary)] mt-0.5">
            Mix multiple commercial-safe fonts across titles, subtitles, author names, and interior pages—with real PDF embedding verification.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <StudioButton variant="primary" onClick={() => setImportModalOpen(true)}>
            <Upload className="w-4 h-4" />
            Import Custom Font (.ttf / .otf / .woff)
          </StudioButton>
        </div>
      </div>

      {/* Multi-Font Book Pairing Composer */}
      <section className="studio-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-semibold text-[var(--studio-plum)] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[var(--studio-rose)]" />
              Multi-Font Book Pairing Composer
            </h2>
            <p className="text-xs text-[var(--studio-plum-muted)]">
              Preview how distinct fonts harmonize for your Title, Subtitle, Author Name, and Interior Body before saving a reusable preset.
            </p>
          </div>
          {activeProject && (
            <StudioBadge tone="lavender">Active Book: {activeProject.title}</StudioBadge>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Selectors */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              ['Title Font', titleFont, setTitleFont],
              ['Subtitle Font', subtitleFont, setSubtitleFont],
              ['Author Font', authorFont, setAuthorFont],
              ['Interior Body Font', bodyFont, setBodyFont],
              ['Decorative Accent Font', accentFont, setAccentFont],
            ].map(([label, val, setter]) => (
              <div key={label as string} className={label === 'Decorative Accent Font' ? 'sm:col-span-2' : ''}>
                <label className="block text-[11px] font-semibold text-[var(--studio-plum)] mb-1">
                  {label as string}
                </label>
                <StudioSelect
                  value={val as string}
                  onChange={(e) => (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)}
                >
                  {allFonts.map((f) => (
                    <option key={f.id} value={f.family}>
                      {f.displayName} ({f.categories[0]})
                    </option>
                  ))}
                </StudioSelect>
              </div>
            ))}

            <div className="sm:col-span-2 pt-2 flex flex-wrap gap-2">
              <StudioInput
                placeholder="Name this pairing preset…"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                className="flex-1 min-w-[160px]"
              />
              <StudioButton variant="primary" onClick={handleSaveCustomPreset}>
                <Plus className="w-4 h-4" />
                Save Preset
              </StudioButton>
            </div>
          </div>

          {/* Live Feminine Book Cover Mockup Card */}
          <div className="relative overflow-hidden lg:col-span-7 rounded-3xl border border-[var(--studio-border-pink)] bg-gradient-to-br from-[#FDF8FA] via-[#FCEBF1] to-[#F3EEFB] p-8 flex flex-col items-center justify-center text-center space-y-3 shadow-inner">
            <LavenderBlossomAccent className="pointer-events-none absolute top-4 left-5 w-9 h-9 opacity-65" />
            <ButterflyAccent className="studio-butterfly-float-alt pointer-events-none absolute top-12 left-10 w-8 h-7 opacity-60" />
            <MiniButterflyAccent className="studio-butterfly-float pointer-events-none absolute top-4 right-5 w-10 h-9 opacity-80" />
            <FlowerAccent className="pointer-events-none absolute top-14 right-10 w-6 h-6 opacity-65" />
            <FloralSprigAccent className="pointer-events-none absolute -bottom-2 left-2 w-32 h-22 opacity-55" />
            <FlowerBouquetAccent className="pointer-events-none absolute -bottom-3 right-2 w-36 h-26 -scale-x-100 opacity-55" />
            <div
              className="text-sm uppercase tracking-[0.22em] text-[var(--studio-lilac-deep)]"
              style={{ fontFamily: `"${authorFont}", sans-serif` }}
            >
              A Personal Keepsake Edition
            </div>
            <div
              className="text-4xl sm:text-5xl font-bold text-[var(--studio-plum)] leading-tight"
              style={{ fontFamily: `"${titleFont}", serif` }}
            >
              {activeProject?.title || 'Peony & Lavender Journal'}
            </div>
            <div
              className="text-2xl sm:text-3xl text-[var(--studio-rose)]"
              style={{ fontFamily: `"${subtitleFont}", cursive` }}
            >
              {activeProject?.subtitle || 'Mindful Reflections & Whimsical Daily Prompts'}
            </div>
            <div className="w-24 h-px bg-[var(--studio-pink-strong)] my-2" />
            <div
              className="text-sm text-[var(--studio-plum-secondary)] max-w-md leading-relaxed"
              style={{ fontFamily: `"${bodyFont}", serif` }}
            >
              Inside pages pair clean readability with gentle decorative flourishes for effortless daily writing.
            </div>
            <div
              className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--studio-plum)] pt-3"
              style={{ fontFamily: `"${authorFont}", sans-serif` }}
            >
              {activeProject?.authorName || 'CAMILLE ROSE ATELIER'}
            </div>
          </div>
        </div>
      </section>

      {/* Saved Reusable Typography Presets */}
      <FloralGarlandDivider className="opacity-85" />
      <section className="space-y-3.5">
        <h2 className="text-2xl font-semibold text-[var(--studio-plum)]">
          Reusable Typography Presets ({typographyPresets.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {typographyPresets.map((preset) => (
            <div key={preset.id} className="studio-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[var(--studio-plum)]">{preset.name}</div>
                    <StudioBadge tone="lavender" className="mt-1">
                      {preset.mood}
                    </StudioBadge>
                  </div>
                  {!preset.isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => deleteTypographyPreset(preset.id)}
                      aria-label={`Delete ${preset.name}`}
                      className="p-1.5 rounded-lg text-[var(--status-fail-text)] hover:bg-[var(--status-fail-bg)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="p-3.5 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-pink)] space-y-1">
                  <div
                    className="text-2xl leading-tight text-[var(--studio-plum)]"
                    style={{
                      fontFamily: `"${preset.titleStyle.fontFamily}", serif`,
                      fontWeight: preset.titleStyle.fontWeight,
                      fontStyle: preset.titleStyle.fontStyle,
                    }}
                  >
                    {preset.titleStyle.fontFamily}
                  </div>
                  <div
                    className="text-lg text-[var(--studio-rose)]"
                    style={{
                      fontFamily: `"${preset.subtitleStyle.fontFamily}", cursive`,
                      fontStyle: preset.subtitleStyle.fontStyle,
                    }}
                  >
                    {preset.subtitleStyle.fontFamily} subtitle accent
                  </div>
                  <div
                    className="text-[11px] uppercase tracking-[0.14em] text-[var(--studio-plum-secondary)]"
                    style={{ fontFamily: `"${preset.authorStyle.fontFamily}", sans-serif` }}
                  >
                    AUTHOR: {preset.authorStyle.fontFamily} · BODY: {preset.bodyStyle.fontFamily}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[var(--studio-border-pink)]">
                <StudioButton
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => applyPresetToActiveCover(preset)}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Apply to Active Cover
                </StudioButton>
                <StudioButton
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTitleFont(preset.titleStyle.fontFamily);
                    setSubtitleFont(preset.subtitleStyle.fontFamily);
                    setAuthorFont(preset.authorStyle.fontFamily);
                    setBodyFont(preset.bodyStyle.fontFamily);
                    setAccentFont(preset.accentStyle.fontFamily);
                    notify(`Loaded "${preset.name}" into Pairing Composer.`, 'info');
                  }}
                >
                  Edit Copy
                </StudioButton>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Complete Interactive Font Library Preview Panel */}
      <section className="studio-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-[var(--studio-plum)] flex items-center gap-2">
              <Type className="w-5 h-5 text-[var(--studio-rose)]" />
              Studio Font Library &amp; Live Preview ({allFonts.length} Families)
            </h2>
            <p className="text-xs text-[var(--studio-plum-muted)]">
              Bundled fonts use SIL Open Font License 1.1 (permitted for commercial KDP print embedding). No silent substitution ever happens on export.
            </p>
          </div>
        </div>

        {/* Live Sample Text Bar & Size Slider */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-4 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-lavender)]">
          <div className="md:col-span-8">
            <label className="block text-[11px] font-semibold text-[var(--studio-plum)] mb-1">
              Live Font Preview Text
            </label>
            <StudioInput
              value={previewText}
              onChange={(e) => setPreviewText(e.target.value)}
              placeholder="Type your book title or quote to preview across every font…"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-[11px] font-semibold text-[var(--studio-plum)] mb-1">
              Preview Size ({previewSize}px)
            </label>
            <input
              type="range"
              min={16}
              max={54}
              value={previewSize}
              onChange={(e) => setPreviewSize(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* 12 Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
              categoryFilter === 'ALL'
                ? 'bg-[var(--studio-rose)] text-white'
                : 'bg-[var(--studio-blush)] text-[var(--studio-plum)] hover:bg-[var(--studio-blush-deep)]'
            }`}
          >
            All Styles ({allFonts.length})
          </button>
          {ALL_FONT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                categoryFilter === cat
                  ? 'bg-[var(--studio-rose)] text-white'
                  : 'bg-[var(--studio-lavender-soft)] text-[var(--studio-plum)] hover:bg-[var(--studio-lavender)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Font Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFonts.map((font) => (
            <div
              key={font.id}
              className="rounded-2xl border border-[var(--studio-border-pink)] bg-white p-4 space-y-3 hover:border-[var(--studio-pink-strong)] transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[var(--studio-plum)]">{font.displayName}</div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {font.origin === 'bundled' ? (
                      <StudioBadge tone="pass">
                        <ShieldCheck className="w-3 h-3" /> Bundled OFL · PDF Embeddable
                      </StudioBadge>
                    ) : font.embeddable ? (
                      <StudioBadge tone="lavender">
                        <CheckCircle2 className="w-3 h-3" /> Imported · Embeddable
                      </StudioBadge>
                    ) : (
                      <StudioBadge tone="fail">
                        <AlertTriangle className="w-3 h-3" /> Imported · Restricted Embedding
                      </StudioBadge>
                    )}
                    {font.categories.slice(0, 2).map((c) => (
                      <StudioBadge key={c} tone="cream">
                        {c}
                      </StudioBadge>
                    ))}
                  </div>
                </div>

                {font.origin === 'imported' && (
                  <button
                    type="button"
                    onClick={() => setDeleteFontId(font.id)}
                    aria-label={`Remove imported font ${font.displayName}`}
                    className="p-1.5 rounded-lg text-[var(--status-fail-text)] hover:bg-[var(--status-fail-bg)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div
                className="py-2 text-[var(--studio-plum)] break-words leading-snug"
                style={{
                  fontFamily: `"${font.family}", serif`,
                  fontSize: `${previewSize}px`,
                }}
              >
                {previewText || font.sampleLine}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--studio-border-pink)] text-[11px] text-[var(--studio-plum-muted)]">
                <span className="truncate">{font.license}</span>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setTitleFont(font.family);
                      notify(`Set "${font.displayName}" as Title font in Composer.`, 'info');
                    }}
                    className="px-2 py-0.5 rounded-lg bg-[var(--studio-blush)] text-[var(--studio-rose)] font-semibold cursor-pointer"
                  >
                    Use as Title
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubtitleFont(font.family);
                      notify(`Set "${font.displayName}" as Subtitle font in Composer.`, 'info');
                    }}
                    className="px-2 py-0.5 rounded-lg bg-[var(--studio-lavender-soft)] text-[var(--studio-lilac-deep)] font-semibold cursor-pointer"
                  >
                    Use as Subtitle
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Import Custom Font Modal */}
      <StudioModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title="Import Custom Font"
        subtitle="Import legally licensed .TTF, .OTF, or .WOFF fonts for your personal publishing studio."
        maxWidth="max-w-lg"
        footer={
          <>
            <StudioButton variant="outline" onClick={() => setImportModalOpen(false)}>
              Cancel
            </StudioButton>
            <StudioButton
              variant="primary"
              type="submit"
              form="import-font-form"
              disabled={!selectedFontFile}
            >
              <Upload className="w-4 h-4" />
              Import Into Font Library
            </StudioButton>
          </>
        }
      >
        <form id="import-font-form" onSubmit={handleImportFontSubmit} className="space-y-4">
          <div>
            <input
              ref={fontFileInputRef}
              type="file"
              accept=".ttf,.otf,.woff,font/ttf,font/otf,font/woff"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setSelectedFontFile(file);
                if (file && !importDisplayName) {
                  setImportDisplayName(file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
                }
              }}
            />
            <StudioButton
              type="button"
              variant="secondary"
              onClick={() => fontFileInputRef.current?.click()}
              className="w-full"
            >
              <Upload className="w-4 h-4" />
              {selectedFontFile ? `Selected: ${selectedFontFile.name}` : 'Choose .TTF, .OTF, or .WOFF Font File'}
            </StudioButton>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
              Font Display Name
            </label>
            <StudioInput
              required
              placeholder="e.g., Atelier Rose Serif"
              value={importDisplayName}
              onChange={(e) => setImportDisplayName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
              Primary Font Category
            </label>
            <StudioSelect
              value={importCategory}
              onChange={(e) => setImportCategory(e.target.value as FontCategory)}
            >
              {ALL_FONT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </StudioSelect>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
              License Source &amp; Commercial Embedding Notes
            </label>
            <StudioTextarea
              rows={2}
              placeholder="e.g., Creative Fabrica commercial license purchased 2026 — PDF embedding permitted."
              value={importLicenseNote}
              onChange={(e) => setImportLicenseNote(e.target.value)}
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[var(--studio-plum)] p-3 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-pink)] cursor-pointer">
            <input
              type="checkbox"
              checked={importEmbeddable}
              onChange={(e) => setImportEmbeddable(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I confirm this font's license permits embedding in commercial print/PDF books. (Unchecking marks it as
              restricted and triggers a pre-export warning so the app will not violate the font's license.)
            </span>
          </label>
        </form>
      </StudioModal>

      <ConfirmDialog
        open={Boolean(deleteFontId)}
        title="Remove Imported Font?"
        message="Are you sure you want to remove this imported font? Any text layer still referencing this font will be flagged during KDP QA and before PDF export."
        confirmLabel="Remove Font"
        destructive
        onCancel={() => setDeleteFontId(null)}
        onConfirm={async () => {
          if (deleteFontId) await deleteCustomFont(deleteFontId);
          setDeleteFontId(null);
        }}
      />
    </div>
  );
}
