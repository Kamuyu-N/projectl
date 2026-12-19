import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  Wand2,
  Image as ImageIcon,
  BookMarked,
  Check,
  Palette,
  Layers,
} from 'lucide-react';
import { useStudio, useAssetBlobUrl } from '../../state/StudioContext';
import { getAllAvailableFonts } from '../../lib/fonts/catalog';
import type { ArtworkAsset, BookProject, DecorativeKind, SeriesProfile } from '../../types/studio';
import {
  ConfirmDialog,
  EmptyState,
  StudioBadge,
  StudioButton,
  StudioInput,
  StudioModal,
  StudioSelect,
  StudioTextarea,
} from '../../components/ui/Primitives';
import {
  ButterflyAccent,
  FloralSprigAccent,
  FloralVineAccent,
  FlowerAccent,
  FlowerBouquetAccent,
  LavenderBlossomAccent,
  MiniButterflyAccent,
  SwallowtailButterflyAccent,
} from '../../components/ui/Accents';

function CharacterRefThumb({
  asset,
  selected,
  onToggle,
}: {
  asset: ArtworkAsset;
  selected: boolean;
  onToggle: () => void;
}) {
  const url = useAssetBlobUrl(asset.thumbnailBlob);
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`rounded-2xl border overflow-hidden text-left transition-all cursor-pointer ${
        selected
          ? 'border-[var(--studio-rose)] ring-2 ring-[var(--studio-pink)] bg-[var(--studio-blush)]'
          : 'border-[var(--studio-border-pink)] bg-white hover:bg-[var(--studio-cream)]'
      }`}
    >
      <div className="aspect-square bg-[var(--studio-bg-soft)] relative overflow-hidden">
        {url && <img src={url} alt={asset.customName} className="w-full h-full object-cover" />}
        {selected && (
          <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[var(--studio-rose)] text-white flex items-center justify-center">
            <Check className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
      <div className="p-2 text-[11px] font-medium text-[var(--studio-plum)] truncate">
        {asset.customName}
      </div>
    </button>
  );
}

export function SeriesStudioModule() {
  const {
    seriesProfiles,
    saveSeriesProfile,
    deleteSeriesProfile,
    projects,
    activeProject,
    updateProject,
    createSnapshot,
    assets,
    customFonts,
    typographyPresets,
    notify,
  } = useStudio();

  const allFonts = useMemo(() => getAllAvailableFonts(customFonts), [customFonts]);
  const [selectedId, setSelectedId] = useState<string | null>(seriesProfiles[0]?.id ?? null);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#F4B6C9');
  const [newRule, setNewRule] = useState('');
  const [refPickerOpen, setRefPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SeriesProfile | null>(null);

  // Preview-Before-Apply Modal State (Never overwrite existing work without confirmation!)
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [targetProjectId, setTargetProjectId] = useState<string>(activeProject?.id ?? '');
  const [applyFonts, setApplyFonts] = useState(true);
  const [applyBackground, setApplyBackground] = useState(true);
  const [applyCoverTemplate, setApplyCoverTemplate] = useState(false);

  const current = seriesProfiles.find((s) => s.id === selectedId) ?? seriesProfiles[0] ?? null;
  const targetProject: BookProject | undefined = projects.find((p) => p.id === targetProjectId) ?? activeProject ?? undefined;

  const createNewSeries = async () => {
    const now = new Date().toISOString();
    const profile: SeriesProfile = {
      id: crypto.randomUUID(),
      name: `Pastel Series ${seriesProfiles.length + 1}`,
      description: 'Cohesive feminine visual identity across multiple KDP books.',
      colorPalette: [
        { id: crypto.randomUUID(), name: 'Blush Petal', hex: '#FCEBF1' },
        { id: crypto.randomUUID(), name: 'Rose Accent', hex: '#C85F85' },
        { id: crypto.randomUUID(), name: 'Pale Lavender', hex: '#DDD1F0' },
        { id: crypto.randomUUID(), name: 'Deep Plum Ink', hex: '#3E2A3D' },
      ],
      fontCombination: {
        titleFont: 'Playfair Display',
        subtitleFont: 'Dancing Script',
        authorFont: 'Plus Jakarta Sans',
        bodyFont: 'Lora',
      },
      typographyPresetIds: ['preset-paris-atelier'],
      illustrationStyleNotes: 'Soft watercolor florals, gentle blush & lavender accents, delicate ink linework.',
      characterReferenceAssetIds: [],
      coverTemplateLayers: [],
      coverBackgroundColor: '#FDF6F9',
      decorativeStyles: ['divider-floral', 'botanical-frame'],
      backgroundStyle: {
        primaryColor: '#FDF6F9',
        secondaryColor: '#F3EEFB',
        note: 'Warm cream-blush base with pale lilac corner borders',
      },
      designRules: [
        'Keep book titles centered inside front cover safe zone with Playfair Display Bold.',
        'Use Dancing Script exclusively for subtitles and reflection headers.',
        'Maintain uniform 0.5" margins across every book in the series.',
      ],
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    await saveSeriesProfile(profile);
    setSelectedId(profile.id);
  };

  const patchSeries = (patch: Partial<SeriesProfile>) => {
    if (!current) return;
    saveSeriesProfile({ ...current, ...patch });
  };

  const captureActiveCoverIntoSeries = () => {
    if (!current || !activeProject) {
      notify('Select an active book project with cover layers first.', 'warn');
      return;
    }
    patchSeries({
      coverTemplateLayers: structuredClone(activeProject.coverDesign.layers),
      coverBackgroundColor: activeProject.coverDesign.backgroundColor,
    });
    notify(
      `Captured "${activeProject.title}" cover layout (${activeProject.coverDesign.layers.length} layers) as this series cover template.`,
      'success'
    );
  };

  const handleConfirmApplyToProject = async () => {
    if (!current || !targetProject) return;

    // Always create a safety version snapshot before modifying an existing book!
    await createSnapshot(
      targetProject.id,
      'project',
      `Backup before applying Series "${current.name}"`
    );

    let nextCoverLayers = targetProject.coverDesign.layers;
    if (applyCoverTemplate && current.coverTemplateLayers.length > 0) {
      nextCoverLayers = structuredClone(current.coverTemplateLayers).map((l) => ({
        ...l,
        id: crypto.randomUUID(),
      }));
    } else if (applyFonts) {
      nextCoverLayers = nextCoverLayers.map((l) => {
        if (l.type !== 'text') return l;
        const fontFamily =
          l.role === 'title'
            ? current.fontCombination.titleFont
            : l.role === 'subtitle'
              ? current.fontCombination.subtitleFont
              : l.role === 'author'
                ? current.fontCombination.authorFont
                : current.fontCombination.bodyFont;
        return { ...l, fontFamily };
      });
    }

    const nextPages = applyFonts
      ? targetProject.interiorDesign.pages.map((pg) => ({
          ...pg,
          layers: pg.layers.map((l) =>
            l.type === 'text'
              ? {
                  ...l,
                  fontFamily:
                    l.role === 'heading'
                      ? current.fontCombination.titleFont
                      : l.role === 'prompt'
                        ? current.fontCombination.subtitleFont
                        : current.fontCombination.bodyFont,
                }
              : l
          ),
        }))
      : targetProject.interiorDesign.pages;

    await updateProject(
      {
        ...targetProject,
        seriesId: current.id,
        typographyPresetIds: Array.from(
          new Set([...targetProject.typographyPresetIds, ...current.typographyPresetIds])
        ),
        coverDesign: {
          ...targetProject.coverDesign,
          backgroundColor: applyBackground
            ? current.backgroundStyle.primaryColor
            : targetProject.coverDesign.backgroundColor,
          layers: nextCoverLayers,
          updatedAt: new Date().toISOString(),
        },
        interiorDesign: {
          ...targetProject.interiorDesign,
          pages: nextPages,
          pageNumbering: {
            ...targetProject.interiorDesign.pageNumbering,
            fontFamily: applyFonts
              ? current.fontCombination.bodyFont
              : targetProject.interiorDesign.pageNumbering.fontFamily,
          },
          updatedAt: new Date().toISOString(),
        },
      },
      true
    );

    setApplyModalOpen(false);
    notify(
      `Applied Series "${current.name}" to "${targetProject.title}" (automatic restore snapshot saved first).`,
      'success'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--studio-plum)] flex items-center gap-2">
            Series Studio
            <ButterflyAccent className="studio-butterfly-float w-7 h-6 opacity-90 shrink-0" />
            <LavenderBlossomAccent className="w-6 h-6 opacity-85 shrink-0" />
          </h1>
          <p className="text-sm text-[var(--studio-plum-secondary)] mt-0.5">
            Maintain cohesive palettes, multi-font combinations, character references, cover layouts, and design rules across every book in a series.
          </p>
        </div>

        <StudioButton variant="primary" onClick={createNewSeries}>
          <Plus className="w-4 h-4" />
          New Series Profile
        </StudioButton>
      </div>

      {seriesProfiles.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-6 h-6" />}
          title="Create your first Book Series Profile"
          description="Define shared color swatches, font pairings, character reference artwork, cover templates, and visual rules so every new journal, planner, or coloring book looks unmistakably part of your signature collection."
          action={
            <StudioButton variant="primary" onClick={createNewSeries}>
              <Plus className="w-4 h-4" />
              Create Series Profile
            </StudioButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Series List */}
          <div className="xl:col-span-4 space-y-3">
            {seriesProfiles.map((sp) => {
              const linkedBooks = projects.filter((p) => p.seriesId === sp.id && !p.archived).length;
              const isSelected = current?.id === sp.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setSelectedId(sp.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--studio-blush)] border-[var(--studio-pink-strong)] shadow-xs'
                      : 'bg-white border-[var(--studio-border-pink)] hover:bg-[var(--studio-cream)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-editorial text-xl font-bold text-[var(--studio-plum)] truncate">
                      {sp.name}
                    </div>
                    <StudioBadge tone="lavender">{linkedBooks} books</StudioBadge>
                  </div>
                  <div className="flex items-center gap-1.5 mt-2">
                    {sp.colorPalette.slice(0, 6).map((c) => (
                      <span
                        key={c.id}
                        className="w-5 h-5 rounded-full border border-black/10"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <div className="text-[11px] text-[var(--studio-plum-muted)] mt-2 truncate">
                    {sp.fontCombination.titleFont} + {sp.fontCombination.subtitleFont}
                  </div>
                </button>
              );
            })}

            {seriesProfiles.length <= 4 && (
              <div
                aria-hidden="true"
                className="pointer-events-none hidden xl:flex flex-col items-center justify-center gap-1.5 pt-5 opacity-85 select-none"
              >
                <div className="flex items-center gap-6 -mb-2">
                  <MiniButterflyAccent className="studio-butterfly-float-alt w-7 h-6 opacity-85" />
                  <SwallowtailButterflyAccent className="studio-butterfly-float w-9 h-8 opacity-85" />
                </div>
                <div className="flex items-end gap-2">
                  <FlowerAccent className="w-6 h-6 mb-2 opacity-85" />
                  <FlowerBouquetAccent className="w-40 h-32" />
                  <LavenderBlossomAccent className="w-7 h-7 mb-2 opacity-85" />
                </div>
                <FloralVineAccent className="w-60 h-9 opacity-80" />
              </div>
            )}
          </div>

          {/* Right Active Series Editor */}
          {current && (
            <div className="xl:col-span-8 studio-card p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--studio-border-pink)]">
                <div className="flex-1 min-w-[200px] space-y-2">
                  <StudioInput
                    value={current.name}
                    onChange={(e) => patchSeries({ name: e.target.value })}
                    className="!font-editorial !text-2xl !font-bold"
                  />
                  <StudioInput
                    placeholder="Short series description…"
                    value={current.description}
                    onChange={(e) => patchSeries({ description: e.target.value })}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <StudioButton
                    variant="primary"
                    size="sm"
                    disabled={projects.length === 0}
                    onClick={() => {
                      setTargetProjectId(activeProject?.id ?? projects[0]?.id ?? '');
                      setApplyModalOpen(true);
                    }}
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    Preview &amp; Apply to Book
                  </StudioButton>
                  <StudioButton
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteTarget(current)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </StudioButton>
                </div>
              </div>

              {/* Color Palette */}
              <div className="space-y-3">
                <div className="text-sm font-semibold text-[var(--studio-plum)] flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[var(--studio-rose)]" />
                  Series Color Palette
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {current.colorPalette.map((sw) => (
                    <div
                      key={sw.id}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-pink)] text-xs"
                    >
                      <span
                        className="w-5 h-5 rounded-full border border-black/10"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <span className="font-medium text-[var(--studio-plum)]">{sw.name}</span>
                      <span className="font-mono text-[10px] text-[var(--studio-plum-muted)]">{sw.hex}</span>
                      <button
                        type="button"
                        onClick={() =>
                          patchSeries({
                            colorPalette: current.colorPalette.filter((c) => c.id !== sw.id),
                          })
                        }
                        className="text-[var(--status-fail-text)] hover:opacity-75 cursor-pointer ml-1"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="color"
                    value={newColorHex}
                    onChange={(e) => setNewColorHex(e.target.value)}
                    className="w-10 h-10 rounded-xl border border-[var(--studio-border-pink)] bg-white cursor-pointer"
                  />
                  <StudioInput
                    placeholder="Swatch name (e.g., Dusty Rose)…"
                    value={newColorName}
                    onChange={(e) => setNewColorName(e.target.value)}
                    className="!w-52"
                  />
                  <StudioButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      patchSeries({
                        colorPalette: [
                          ...current.colorPalette,
                          {
                            id: crypto.randomUUID(),
                            name: newColorName.trim() || newColorHex,
                            hex: newColorHex,
                          },
                        ],
                      });
                      setNewColorName('');
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Swatch
                  </StudioButton>
                </div>
              </div>

              {/* Font Combination & Background Style */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-lavender)]">
                {(
                  [
                    ['Title Font', 'titleFont'],
                    ['Subtitle Font', 'subtitleFont'],
                    ['Author Font', 'authorFont'],
                    ['Interior Body Font', 'bodyFont'],
                  ] as const
                ).map(([label, key]) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                      {label}
                    </label>
                    <StudioSelect
                      value={current.fontCombination[key]}
                      onChange={(e) =>
                        patchSeries({
                          fontCombination: { ...current.fontCombination, [key]: e.target.value },
                        })
                      }
                    >
                      {allFonts.map((f) => (
                        <option key={f.id} value={f.family}>
                          {f.displayName}
                        </option>
                      ))}
                    </StudioSelect>
                  </div>
                ))}

                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Series Background Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={current.backgroundStyle.primaryColor}
                      onChange={(e) =>
                        patchSeries({
                          backgroundStyle: { ...current.backgroundStyle, primaryColor: e.target.value },
                        })
                      }
                      className="w-10 h-10 rounded-xl border border-[var(--studio-border-pink)] bg-white cursor-pointer"
                    />
                    <StudioInput
                      value={current.backgroundStyle.note}
                      placeholder="Background texture / wash note…"
                      onChange={(e) =>
                        patchSeries({
                          backgroundStyle: { ...current.backgroundStyle, note: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Linked Typography Preset
                  </label>
                  <StudioSelect
                    value={current.typographyPresetIds[0] ?? ''}
                    onChange={(e) =>
                      patchSeries({
                        typographyPresetIds: e.target.value ? [e.target.value] : [],
                      })
                    }
                  >
                    <option value="">Custom font combination above</option>
                    {typographyPresets.map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {tp.name}
                      </option>
                    ))}
                  </StudioSelect>
                </div>
              </div>

              {/* Cover Template Capture & Decorative Elements */}
              <div className="relative overflow-hidden p-4 rounded-2xl bg-[var(--studio-blush)]/45 border border-[var(--studio-border-pink)] flex flex-wrap items-center justify-between gap-3">
                <LavenderBlossomAccent className="pointer-events-none absolute -bottom-2 right-2 w-10 h-10 opacity-45" />
                <FloralSprigAccent className="pointer-events-none absolute -top-2 right-20 w-24 h-16 opacity-35 hidden sm:block" />
                <MiniButterflyAccent className="studio-butterfly-float-alt pointer-events-none absolute top-1 left-2 w-5 h-4 opacity-55" />
                <div className="relative space-y-0.5">
                  <div className="text-sm font-semibold text-[var(--studio-plum)] flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[var(--studio-rose)]" />
                    Series Cover Template ({current.coverTemplateLayers.length} saved layers)
                  </div>
                  <p className="text-xs text-[var(--studio-plum-secondary)]">
                    Capture your active book's Cover Studio layout so future volumes share exact badge, border, and title placement.
                  </p>
                </div>
                <StudioButton variant="secondary" size="sm" onClick={captureActiveCoverIntoSeries}>
                  <BookMarked className="w-3.5 h-3.5" />
                  Capture Active Book Cover
                </StudioButton>
              </div>

              {/* Character Reference Images */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--studio-plum)] flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[var(--studio-rose)]" />
                    Character &amp; Style Reference Images ({current.characterReferenceAssetIds.length})
                  </span>
                  <StudioButton variant="lavender" size="sm" onClick={() => setRefPickerOpen(true)}>
                    Manage References
                  </StudioButton>
                </div>

                {current.characterReferenceAssetIds.length === 0 ? (
                  <p className="text-xs text-[var(--studio-plum-muted)]">
                    Attach character sheets or style reference illustrations from your Artwork Library to keep external image generations consistent.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {current.characterReferenceAssetIds.map((aid) => {
                      const a = assets.find((x) => x.id === aid);
                      if (!a) return null;
                      return (
                        <CharacterRefThumb
                          key={aid}
                          asset={a}
                          selected
                          onToggle={() =>
                            patchSeries({
                              characterReferenceAssetIds: current.characterReferenceAssetIds.filter(
                                (id) => id !== aid
                              ),
                            })
                          }
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Illustration Style Notes, Design Rules & General Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Illustration Style Notes
                  </label>
                  <StudioTextarea
                    rows={3}
                    value={current.illustrationStyleNotes}
                    onChange={(e) => patchSeries({ illustrationStyleNotes: e.target.value })}
                    placeholder="Brush texture, line weight, watercolor softness, lighting rules..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--studio-plum)] mb-1">
                    Series Notes
                  </label>
                  <StudioTextarea
                    rows={3}
                    value={current.notes}
                    onChange={(e) => patchSeries({ notes: e.target.value })}
                    placeholder="Planned volumes, seasonal release calendar, Amazon series description..."
                  />
                </div>
              </div>

              {/* Series Design Rules */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[var(--studio-plum)]">
                  Series Visual Consistency Rules
                </div>
                <div className="flex gap-2">
                  <StudioInput
                    placeholder="Add a design rule (e.g., Always center floral divider under subtitle)…"
                    value={newRule}
                    onChange={(e) => setNewRule(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newRule.trim()) {
                        e.preventDefault();
                        patchSeries({ designRules: [...current.designRules, newRule.trim()] });
                        setNewRule('');
                      }
                    }}
                  />
                  <StudioButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      if (!newRule.trim()) return;
                      patchSeries({ designRules: [...current.designRules, newRule.trim()] });
                      setNewRule('');
                    }}
                  >
                    Add Rule
                  </StudioButton>
                </div>
                <ul className="space-y-1.5">
                  {current.designRules.map((rule, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--studio-cream)] border border-[var(--studio-border-pink)] text-xs"
                    >
                      <span>{rule}</span>
                      <button
                        type="button"
                        onClick={() =>
                          patchSeries({
                            designRules: current.designRules.filter((_, idx) => idx !== i),
                          })
                        }
                        className="text-[var(--status-fail-text)] cursor-pointer"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Character Reference Picker Modal */}
      <StudioModal
        open={refPickerOpen}
        onClose={() => setRefPickerOpen(false)}
        title="Select Character & Style Reference Artwork"
        subtitle="Click images from your Artwork Library to attach or remove them from this series."
        maxWidth="max-w-3xl"
      >
        {assets.length === 0 ? (
          <p className="text-xs text-[var(--studio-plum-muted)] py-6 text-center">
            Import character or style reference images in Artwork Library first.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {assets.map((a) => {
              const selected = Boolean(current?.characterReferenceAssetIds.includes(a.id));
              return (
                <CharacterRefThumb
                  key={a.id}
                  asset={a}
                  selected={selected}
                  onToggle={() => {
                    if (!current) return;
                    const next = selected
                      ? current.characterReferenceAssetIds.filter((id) => id !== a.id)
                      : [...current.characterReferenceAssetIds, a.id];
                    patchSeries({ characterReferenceAssetIds: next });
                  }}
                />
              );
            })}
          </div>
        )}
      </StudioModal>

      {/* PREVIEW BEFORE APPLY MODAL (Never overwrite existing work without confirmation!) */}
      <StudioModal
        open={applyModalOpen && Boolean(current)}
        onClose={() => setApplyModalOpen(false)}
        title={`Preview & Apply "${current?.name}"`}
        subtitle="Review exactly which elements will update. An automatic backup snapshot is always saved first so existing work is never lost."
        maxWidth="max-w-xl"
        footer={
          <>
            <StudioButton variant="outline" onClick={() => setApplyModalOpen(false)}>
              Cancel
            </StudioButton>
            <StudioButton
              variant="primary"
              disabled={!targetProject}
              onClick={handleConfirmApplyToProject}
            >
              <Wand2 className="w-4 h-4" />
              Confirm &amp; Apply Series Style
            </StudioButton>
          </>
        }
      >
        {current && (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-[var(--studio-plum)] mb-1">
                Target Book Project
              </label>
              <StudioSelect
                value={targetProject?.id ?? ''}
                onChange={(e) => setTargetProjectId(e.target.value)}
              >
                {projects
                  .filter((p) => !p.archived)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.bookType})
                    </option>
                  ))}
              </StudioSelect>
            </div>

            {/* Live Visual Preview Swatch + Typography Card */}
            <div
              className="rounded-2xl border border-[var(--studio-border-pink)] p-5 text-center space-y-1.5"
              style={{ backgroundColor: current.backgroundStyle.primaryColor }}
            >
              <div
                className="text-2xl font-bold text-[var(--studio-plum)]"
                style={{ fontFamily: `"${current.fontCombination.titleFont}", serif` }}
              >
                {targetProject?.title || 'Book Title Preview'}
              </div>
              <div
                className="text-lg text-[var(--studio-rose)]"
                style={{ fontFamily: `"${current.fontCombination.subtitleFont}", cursive` }}
              >
                {targetProject?.subtitle || 'Consistent Series Subtitle'}
              </div>
              <div
                className="text-[11px] uppercase tracking-widest text-[var(--studio-plum-secondary)]"
                style={{ fontFamily: `"${current.fontCombination.authorFont}", sans-serif` }}
              >
                {targetProject?.authorName || 'AUTHOR NAME'}
              </div>
            </div>

            <div className="space-y-2 p-3.5 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-lavender)]">
              <label className="flex items-center gap-2 text-[var(--studio-plum)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyFonts}
                  onChange={(e) => setApplyFonts(e.target.checked)}
                />
                Apply series typography pairing ({current.fontCombination.titleFont} /{' '}
                {current.fontCombination.subtitleFont} / {current.fontCombination.bodyFont}) without altering text content
              </label>
              <label className="flex items-center gap-2 text-[var(--studio-plum)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyBackground}
                  onChange={(e) => setApplyBackground(e.target.checked)}
                />
                Update cover base background color to {current.backgroundStyle.primaryColor}
              </label>
              <label className="flex items-center gap-2 text-[var(--studio-plum)] cursor-pointer">
                <input
                  type="checkbox"
                  disabled={current.coverTemplateLayers.length === 0}
                  checked={applyCoverTemplate}
                  onChange={(e) => setApplyCoverTemplate(e.target.checked)}
                />
                Replace cover layers with Series Cover Template ({current.coverTemplateLayers.length} layers saved)
              </label>
            </div>
          </div>
        )}
      </StudioModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Series Profile?"
        message={`Delete "${deleteTarget?.name}"? Existing books linked to this series will keep all of their designs intact.`}
        confirmLabel="Delete Series"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await deleteSeriesProfile(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
