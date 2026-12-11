import React, { useMemo, useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  Sparkles,
  Plus,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import type {
  ArtworkAsset,
  CanvasLayer,
  CustomFontRecord,
  DecorativeKind,
  ShapeLayer,
  TextLayer,
  TextRun,
} from '../../types/studio';
import { getAllAvailableFonts } from '../../lib/fonts/catalog';
import type { AlignCommand } from '../../lib/canvas/geometry';
import { StudioBadge, StudioButton, StudioInput, StudioSelect, StudioTextarea } from '../ui/Primitives';

const DECORATIVE_LABELS: { value: DecorativeKind; label: string }[] = [
  { value: 'divider-floral', label: 'Floral Divider' },
  { value: 'corner-flourish', label: 'Corner Flourish' },
  { value: 'star-cluster', label: 'Whimsical Sparkle Cluster' },
  { value: 'ribbon-banner', label: 'Ribbon Banner' },
  { value: 'botanical-frame', label: 'Botanical Double Frame' },
  { value: 'writing-lines', label: 'Journal Writing Lines' },
  { value: 'dot-grid', label: 'Dot Grid Pattern' },
  { value: 'checkbox-list', label: 'Planner Checkbox List' },
  { value: 'reflection-box', label: 'Reflection Prompt Box' },
  { value: 'header-banner', label: 'Section Header Pill' },
];

export function PropertiesPanel({
  layer,
  selectedCount,
  assets,
  customFonts,
  onUpdateLayer,
  onAlign,
  canvasBackgroundColor,
  onChangeCanvasBackground,
}: {
  layer: CanvasLayer | null;
  selectedCount: number;
  assets: ArtworkAsset[];
  customFonts: CustomFontRecord[];
  onUpdateLayer: (updated: CanvasLayer) => void;
  onAlign: (cmd: AlignCommand) => void;
  canvasBackgroundColor: string;
  onChangeCanvasBackground: (hex: string) => void;
}) {
  const allFonts = useMemo(() => getAllAvailableFonts(customFonts), [customFonts]);
  const [fontPickerOpen, setFontPickerOpen] = useState(false);

  if (!layer) {
    return (
      <div className="p-4 space-y-5 overflow-y-auto h-full">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--studio-plum)] mb-2">
            Canvas Surface
          </div>
          {selectedCount > 1 && (
            <div className="mb-4 p-3 rounded-2xl bg-[var(--studio-lavender-soft)] border border-[var(--studio-border-lavender)] space-y-2">
              <div className="text-xs font-semibold text-[var(--studio-plum)]">
                {selectedCount} Layers Selected
              </div>
              <div className="grid grid-cols-6 gap-1">
                {(
                  [
                    ['left', AlignStartVertical, 'Align Left'],
                    ['center-h', AlignCenterVertical, 'Center Horizontally'],
                    ['right', AlignEndVertical, 'Align Right'],
                    ['top', AlignStartHorizontal, 'Align Top'],
                    ['middle-v', AlignCenterHorizontal, 'Center Vertically'],
                    ['bottom', AlignEndHorizontal, 'Align Bottom'],
                  ] as const
                ).map(([cmd, Icon, title]) => (
                  <button
                    key={cmd}
                    type="button"
                    title={title}
                    onClick={() => onAlign(cmd)}
                    className="p-2 rounded-xl bg-white border border-[var(--studio-border-pink)] hover:bg-[var(--studio-blush)] flex items-center justify-center cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="block text-xs font-medium text-[var(--studio-plum-secondary)] mb-1.5">
            Base Paper / Cover Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={canvasBackgroundColor}
              onChange={(e) => onChangeCanvasBackground(e.target.value)}
              className="w-11 h-11 rounded-xl border border-[var(--studio-border-pink)] cursor-pointer p-1 bg-white"
            />
            <StudioInput
              value={canvasBackgroundColor}
              onChange={(e) => onChangeCanvasBackground(e.target.value)}
              className="font-mono text-xs"
            />
          </div>

          <div className="mt-3">
            <div className="text-[11px] text-[var(--studio-plum-muted)] mb-1.5">
              Quick Pastel Stationery Swatches
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                '#FFFFFF',
                '#FDF8FA',
                '#FCEBF1',
                '#F8D7E4',
                '#F3EEFB',
                '#E4D8F6',
                '#FDF9F3',
                '#F6EAE4',
                '#3E2A3D',
              ].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChangeCanvasBackground(hex)}
                  title={hex}
                  className="w-7 h-7 rounded-full border border-[var(--studio-border-pink)] cursor-pointer hover:scale-110 transition-transform"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs text-[var(--studio-plum-muted)] leading-relaxed">
          Tap any layer on the canvas or in the Layers panel to edit its exact position, dimensions, typography,
          multi-font word styling, image filters, or shape accents.
        </p>
      </div>
    );
  }

  const update = (patch: Partial<CanvasLayer>) => {
    onUpdateLayer({ ...layer, ...patch } as CanvasLayer);
  };

  // Multi-font runs helpers for TextLayer
  const enableWordRuns = (tl: TextLayer) => {
    const words = tl.text.split(/(\s+)/).filter((part) => part.length > 0);
    const runs: TextRun[] = words.map((part) => ({
      id: crypto.randomUUID(),
      text: part,
    }));
    onUpdateLayer({ ...tl, runs });
  };

  const updateRun = (tl: TextLayer, runId: string, patch: Partial<TextRun>) => {
    const nextRuns = (tl.runs ?? []).map((r) => (r.id === runId ? { ...r, ...patch } : r));
    const joinedText = nextRuns.map((r) => r.text).join('');
    onUpdateLayer({ ...tl, runs: nextRuns, text: joinedText });
  };

  const addRun = (tl: TextLayer) => {
    const nextRuns: TextRun[] = [
      ...(tl.runs ?? [{ id: crypto.randomUUID(), text: tl.text }]),
      {
        id: crypto.randomUUID(),
        text: ' Accent',
        fontFamily: 'Dancing Script',
        color: '#C85F85',
      },
    ];
    onUpdateLayer({ ...tl, runs: nextRuns, text: nextRuns.map((r) => r.text).join('') });
  };

  const removeRun = (tl: TextLayer, runId: string) => {
    const nextRuns = (tl.runs ?? []).filter((r) => r.id !== runId);
    onUpdateLayer({
      ...tl,
      runs: nextRuns.length > 0 ? nextRuns : undefined,
      text: nextRuns.length > 0 ? nextRuns.map((r) => r.text).join('') : tl.text,
    });
  };

  const currentFontMeta =
    layer.type === 'text'
      ? allFonts.find((f) => f.family.toLowerCase() === layer.fontFamily.toLowerCase())
      : undefined;

  const placedAsset =
    layer.type === 'image' ? assets.find((a) => a.id === layer.assetId) : undefined;
  const effectiveDpi =
    layer.type === 'image' && placedAsset
      ? Math.round(Math.min(placedAsset.widthPx / Math.max(0.1, layer.width), placedAsset.heightPx / Math.max(0.1, layer.height)))
      : null;

  return (
    <div className="p-3.5 space-y-4 overflow-y-auto h-full text-xs">
      {/* Layer Name */}
      <div>
        <label className="block text-[11px] font-semibold text-[var(--studio-plum-muted)] mb-1">
          Layer Name
        </label>
        <StudioInput
          value={layer.name}
          onChange={(e) => update({ name: e.target.value })}
          className="!min-h-[36px] !py-1.5 text-xs"
        />
      </div>

      {/* Alignment Bar */}
      <div>
        <div className="text-[11px] font-semibold text-[var(--studio-plum-muted)] mb-1.5">
          Align in Panel / Page
        </div>
        <div className="grid grid-cols-6 gap-1">
          {(
            [
              ['left', AlignStartVertical, 'Align Left'],
              ['center-h', AlignCenterVertical, 'Center Horizontally'],
              ['right', AlignEndVertical, 'Align Right'],
              ['top', AlignStartHorizontal, 'Align Top'],
              ['middle-v', AlignCenterHorizontal, 'Center Vertically'],
              ['bottom', AlignEndHorizontal, 'Align Bottom'],
            ] as const
          ).map(([cmd, Icon, title]) => (
            <button
              key={cmd}
              type="button"
              title={title}
              onClick={() => onAlign(cmd)}
              className="p-2 rounded-xl bg-white border border-[var(--studio-border-pink)] hover:bg-[var(--studio-blush)] flex items-center justify-center cursor-pointer"
            >
              <Icon className="w-3.5 h-3.5 text-[var(--studio-plum)]" />
            </button>
          ))}
        </div>
      </div>

      {/* Exact Physical Inches Geometry */}
      <div className="p-3 rounded-2xl bg-[var(--studio-cream)] border border-[var(--studio-border-pink)] space-y-2.5">
        <div className="text-[11px] font-semibold text-[var(--studio-plum)]">
          Position &amp; Size (inches)
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-[var(--studio-plum-muted)]">X (in)</label>
            <StudioInput
              type="number"
              step="0.05"
              value={layer.x}
              onChange={(e) => update({ x: Number(e.target.value) || 0 })}
              className="!min-h-[34px] !py-1 text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-[var(--studio-plum-muted)]">Y (in)</label>
            <StudioInput
              type="number"
              step="0.05"
              value={layer.y}
              onChange={(e) => update({ y: Number(e.target.value) || 0 })}
              className="!min-h-[34px] !py-1 text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-[var(--studio-plum-muted)]">Width (in)</label>
            <StudioInput
              type="number"
              step="0.05"
              min="0.2"
              value={layer.width}
              onChange={(e) => update({ width: Math.max(0.2, Number(e.target.value) || 0.2) })}
              className="!min-h-[34px] !py-1 text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-[var(--studio-plum-muted)]">Height (in)</label>
            <StudioInput
              type="number"
              step="0.05"
              min="0.2"
              value={layer.height}
              onChange={(e) => update({ height: Math.max(0.2, Number(e.target.value) || 0.2) })}
              className="!min-h-[34px] !py-1 text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-[var(--studio-plum-muted)]">Rotation (°)</label>
            <StudioInput
              type="number"
              step="1"
              value={layer.rotation}
              onChange={(e) => update({ rotation: Number(e.target.value) || 0 })}
              className="!min-h-[34px] !py-1 text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-[var(--studio-plum-muted)]">
              Opacity ({Math.round(layer.opacity * 100)}%)
            </label>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={layer.opacity}
              onChange={(e) => update({ opacity: Number(e.target.value) })}
              className="w-full mt-2"
            />
          </div>
        </div>
      </div>

      {/* TEXT LAYER TYPOGRAPHY CONTROLS (ALL 16 CONTROLS + INTRA-BOX MULTI-FONT) */}
      {layer.type === 'text' && (
        <div className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--studio-plum)] mb-1">
              Text Content
            </label>
            <StudioTextarea
              rows={3}
              value={layer.text}
              onChange={(e) => {
                const newVal = e.target.value;
                // Keep runs synced if editing plain text
                onUpdateLayer({ ...layer, text: newVal, runs: undefined });
              }}
              className="text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--studio-plum)] mb-1">
              Text Role
            </label>
            <StudioSelect
              value={layer.role ?? 'custom'}
              onChange={(e) =>
                onUpdateLayer({ ...layer, role: e.target.value as TextLayer['role'] })
              }
              className="!min-h-[36px] !py-1 text-xs"
            >
              <option value="title">Book Title</option>
              <option value="subtitle">Subtitle</option>
              <option value="author">Author Name</option>
              <option value="spine">Spine Text</option>
              <option value="heading">Section Heading</option>
              <option value="prompt">Journal Prompt</option>
              <option value="body">Body Copy</option>
              <option value="custom">Custom Text</option>
            </StudioSelect>
          </div>

          {/* Visual Font Family Picker */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-[var(--studio-plum)]">
                Font Family
              </label>
              {currentFontMeta && (
                <StudioBadge tone={currentFontMeta.embeddable ? 'pass' : 'fail'}>
                  {currentFontMeta.origin === 'bundled'
                    ? 'Bundled OFL'
                    : currentFontMeta.embeddable
                      ? 'Imported'
                      : 'Non-Embeddable'}
                </StudioBadge>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFontPickerOpen(!fontPickerOpen)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--studio-border-pink)] bg-white text-left flex items-center justify-between cursor-pointer hover:bg-[var(--studio-cream)]"
              style={{ fontFamily: `"${layer.fontFamily}", serif` }}
            >
              <span className="text-base truncate">{layer.fontFamily}</span>
              <span className="text-[10px] font-sans text-[var(--studio-rose)]">
                {fontPickerOpen ? 'Close' : 'Browse Fonts'}
              </span>
            </button>

            {fontPickerOpen && (
              <div className="max-h-52 overflow-y-auto rounded-2xl border border-[var(--studio-border-lavender)] bg-white p-1.5 space-y-1 shadow-md">
                {allFonts.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onUpdateLayer({ ...layer, fontFamily: f.family });
                      setFontPickerOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 cursor-pointer ${
                      layer.fontFamily === f.family
                        ? 'bg-[var(--studio-blush)] text-[var(--studio-plum)]'
                        : 'hover:bg-[var(--studio-bg-soft)]'
                    }`}
                  >
                    <span className="text-sm truncate" style={{ fontFamily: `"${f.family}", serif` }}>
                      {f.displayName}
                    </span>
                    <span className="text-[10px] font-sans text-[var(--studio-plum-muted)] shrink-0">
                      {f.categories[0]}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {!currentFontMeta && (
              <div className="p-2 rounded-xl bg-[var(--status-fail-bg)] text-[var(--status-fail-text)] text-[11px] flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                Font "{layer.fontFamily}" is not in your embedded studio font library and cannot be embedded into PDF without import.
              </div>
            )}
          </div>

          {/* Font Size, Weight, Style, Color */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Font Size (pt)</label>
              <StudioInput
                type="number"
                min={6}
                max={200}
                value={layer.fontSize}
                onChange={(e) => onUpdateLayer({ ...layer, fontSize: Math.max(6, Number(e.target.value) || 12) })}
                className="!min-h-[34px] !py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Weight</label>
              <StudioSelect
                value={layer.fontWeight}
                onChange={(e) => onUpdateLayer({ ...layer, fontWeight: Number(e.target.value) })}
                className="!min-h-[34px] !py-1 text-xs"
              >
                <option value={400}>Regular (400)</option>
                <option value={600}>SemiBold (600)</option>
                <option value={700}>Bold (700)</option>
              </StudioSelect>
            </div>
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Style</label>
              <StudioSelect
                value={layer.fontStyle}
                onChange={(e) =>
                  onUpdateLayer({ ...layer, fontStyle: e.target.value as 'normal' | 'italic' })
                }
                className="!min-h-[34px] !py-1 text-xs"
              >
                <option value="normal">Normal</option>
                <option value="italic">Italic</option>
              </StudioSelect>
            </div>
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Text Color</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={layer.color}
                  onChange={(e) => onUpdateLayer({ ...layer, color: e.target.value })}
                  className="w-8 h-8 rounded-lg border border-[var(--studio-border-pink)] cursor-pointer bg-white"
                />
                <StudioInput
                  value={layer.color}
                  onChange={(e) => onUpdateLayer({ ...layer, color: e.target.value })}
                  className="!min-h-[34px] !py-1 font-mono text-[11px]"
                />
              </div>
            </div>
          </div>

          {/* Alignment + Vertical Alignment */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)] block mb-1">
                Horizontal Align
              </label>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ['left', AlignLeft],
                    ['center', AlignCenter],
                    ['right', AlignRight],
                    ['justify', AlignJustify],
                  ] as const
                ).map(([al, Icon]) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() => onUpdateLayer({ ...layer, textAlign: al })}
                    className={`p-1.5 rounded-lg border flex items-center justify-center cursor-pointer ${
                      layer.textAlign === al
                        ? 'bg-[var(--studio-blush)] border-[var(--studio-rose)] text-[var(--studio-rose)]'
                        : 'bg-white border-[var(--studio-border-pink)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)] block mb-1">
                Vertical Align
              </label>
              <StudioSelect
                value={layer.verticalAlign}
                onChange={(e) =>
                  onUpdateLayer({ ...layer, verticalAlign: e.target.value as TextLayer['verticalAlign'] })
                }
                className="!min-h-[34px] !py-1 text-xs"
              >
                <option value="top">Top</option>
                <option value="middle">Middle</option>
                <option value="bottom">Bottom</option>
              </StudioSelect>
            </div>
          </div>

          {/* Letter Spacing & Line Height */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">
                Letter Spacing ({layer.letterSpacing.toFixed(2)}em)
              </label>
              <input
                type="range"
                min={-0.05}
                max={0.4}
                step={0.01}
                value={layer.letterSpacing}
                onChange={(e) => onUpdateLayer({ ...layer, letterSpacing: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">
                Line Spacing ({layer.lineHeight.toFixed(2)})
              </label>
              <input
                type="range"
                min={0.9}
                max={2.4}
                step={0.05}
                value={layer.lineHeight}
                onChange={(e) => onUpdateLayer({ ...layer, lineHeight: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          </div>

          {/* Outline & Shadow */}
          <div className="p-3 rounded-2xl bg-[var(--studio-bg-soft)] border border-[var(--studio-border-lavender)] space-y-2">
            <div className="text-[11px] font-semibold text-[var(--studio-plum)]">
              Outline &amp; Drop Shadow
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-[var(--studio-plum-muted)]">Outline (pt)</label>
                <StudioInput
                  type="number"
                  step="0.25"
                  min={0}
                  max={6}
                  value={layer.outlineWidth ?? 0}
                  onChange={(e) =>
                    onUpdateLayer({
                      ...layer,
                      outlineWidth: Number(e.target.value) || 0,
                      outlineColor: layer.outlineColor || '#FFFFFF',
                    })
                  }
                  className="!min-h-[32px] !py-1 text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] text-[var(--studio-plum-muted)]">Outline Color</label>
                <input
                  type="color"
                  value={layer.outlineColor || '#FFFFFF'}
                  onChange={(e) => onUpdateLayer({ ...layer, outlineColor: e.target.value })}
                  className="w-full h-8 rounded-lg border border-[var(--studio-border-pink)] bg-white cursor-pointer"
                />
              </div>
              <div>
                <label className="text-[10px] text-[var(--studio-plum-muted)]">Shadow Blur</label>
                <StudioInput
                  type="number"
                  min={0}
                  max={30}
                  value={layer.shadowBlur ?? 0}
                  onChange={(e) =>
                    onUpdateLayer({
                      ...layer,
                      shadowBlur: Number(e.target.value) || 0,
                      shadowColor: layer.shadowColor || 'rgba(62,42,61,0.28)',
                      shadowOffsetY: layer.shadowOffsetY ?? 2,
                    })
                  }
                  className="!min-h-[32px] !py-1 text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] text-[var(--studio-plum-muted)]">Shadow Color</label>
                <input
                  type="color"
                  value={layer.shadowColor?.startsWith('#') ? layer.shadowColor : '#7A5476'}
                  onChange={(e) => onUpdateLayer({ ...layer, shadowColor: e.target.value })}
                  className="w-full h-8 rounded-lg border border-[var(--studio-border-pink)] bg-white cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* INTRA-BOX MULTI-FONT WORD / SEGMENT STYLING */}
          <div className="p-3 rounded-2xl bg-[var(--studio-lavender-soft)]/70 border border-[var(--studio-border-lavender)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold text-[11px] text-[var(--studio-plum)] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[var(--studio-rose)]" />
                Multi-Font Inside This Text Box
              </div>
              {!layer.runs ? (
                <StudioButton variant="secondary" size="sm" onClick={() => enableWordRuns(layer)} className="!py-1 !min-h-[28px]">
                  Style Words
                </StudioButton>
              ) : (
                <StudioButton variant="secondary" size="sm" onClick={() => addRun(layer)} className="!py-1 !min-h-[28px]">
                  <Plus className="w-3 h-3" /> Segment
                </StudioButton>
              )}
            </div>

            {!layer.runs ? (
              <p className="text-[11px] text-[var(--studio-plum-secondary)] leading-snug">
                Apply different fonts, italics, or colors to individual words inside this single text layer without
                flattening.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {layer.runs.map((run) => {
                  if (/^\s+$/.test(run.text)) return null;
                  return (
                    <div
                      key={run.id}
                      className="p-2 rounded-xl bg-white border border-[var(--studio-border-pink)] space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <StudioInput
                          value={run.text}
                          onChange={(e) => updateRun(layer, run.id, { text: e.target.value })}
                          className="!min-h-[30px] !py-1 text-xs flex-1"
                        />
                        <button
                          type="button"
                          onClick={() => removeRun(layer, run.id)}
                          aria-label="Remove styled segment"
                          className="p-1 text-[var(--status-fail-text)] hover:bg-[var(--status-fail-bg)] rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <StudioSelect
                          value={run.fontFamily ?? ''}
                          onChange={(e) =>
                            updateRun(layer, run.id, { fontFamily: e.target.value || undefined })
                          }
                          className="!min-h-[30px] !py-0.5 text-[11px] col-span-2"
                        >
                          <option value="">(Inherit {layer.fontFamily})</option>
                          {allFonts.map((f) => (
                            <option key={f.id} value={f.family}>
                              {f.displayName}
                            </option>
                          ))}
                        </StudioSelect>
                        <input
                          type="color"
                          value={run.color ?? layer.color}
                          onChange={(e) => updateRun(layer, run.id, { color: e.target.value })}
                          className="w-full h-[30px] rounded-lg border border-[var(--studio-border-pink)] bg-white cursor-pointer"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* IMAGE LAYER PROPERTIES */}
      {layer.type === 'image' && (
        <div className="space-y-3">
          {placedAsset && effectiveDpi !== null && (
            <div
              className={`p-3 rounded-2xl border text-xs ${
                effectiveDpi < 300
                  ? 'bg-[var(--status-fail-bg)] border-[var(--status-fail-border)] text-[var(--status-fail-text)]'
                  : 'bg-[var(--status-pass-bg)] border-[var(--status-pass-border)] text-[var(--status-pass-text)]'
              }`}
            >
              <strong>Effective Print Resolution: {effectiveDpi} DPI</strong>
              <div className="text-[11px] opacity-90 mt-0.5">
                Source: {placedAsset.widthPx}×{placedAsset.heightPx} px ({placedAsset.originalFilename}) — original file
                preserved untouched.
              </div>
            </div>
          )}

          <div>
            <label className="text-[11px] font-semibold text-[var(--studio-plum)] block mb-1">
              Swap Artwork Asset
            </label>
            <StudioSelect
              value={layer.assetId}
              onChange={(e) => onUpdateLayer({ ...layer, assetId: e.target.value })}
              className="!min-h-[36px] !py-1 text-xs"
            >
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.customName} ({a.widthPx}×{a.heightPx})
                </option>
              ))}
            </StudioSelect>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Image Fit</label>
              <StudioSelect
                value={layer.fit}
                onChange={(e) => onUpdateLayer({ ...layer, fit: e.target.value as 'cover' | 'contain' | 'fill' })}
                className="!min-h-[34px] !py-1 text-xs"
              >
                <option value="contain">Contain (Full Art)</option>
                <option value="cover">Cover (Fill Box)</option>
                <option value="fill">Stretch</option>
              </StudioSelect>
            </div>
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Non-Destructive Look</label>
              <StudioSelect
                value={layer.filter}
                onChange={(e) =>
                  onUpdateLayer({
                    ...layer,
                    filter: e.target.value as 'none' | 'grayscale' | 'bw-coloring' | 'soft-warm',
                  })
                }
                className="!min-h-[34px] !py-1 text-xs"
              >
                <option value="none">Original Color</option>
                <option value="bw-coloring">Coloring Book B&amp;W Crisp</option>
                <option value="grayscale">Soft Grayscale</option>
                <option value="soft-warm">Warm Editorial</option>
              </StudioSelect>
            </div>
          </div>

          <div>
            <label className="text-[10px] text-[var(--studio-plum-muted)]">
              Brightness ({layer.brightness}%)
            </label>
            <input
              type="range"
              min={50}
              max={150}
              value={layer.brightness}
              onChange={(e) => onUpdateLayer({ ...layer, brightness: Number(e.target.value) })}
              className="w-full"
            />
          </div>
          <div>
            <label className="text-[10px] text-[var(--studio-plum-muted)]">
              Contrast ({layer.contrast}%)
            </label>
            <input
              type="range"
              min={50}
              max={200}
              value={layer.contrast}
              onChange={(e) => onUpdateLayer({ ...layer, contrast: Number(e.target.value) })}
              className="w-full"
            />
          </div>
          <div>
            <label className="text-[10px] text-[var(--studio-plum-muted)]">
              Corner Radius ({layer.borderRadius}" )
            </label>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.05}
              value={layer.borderRadius}
              onChange={(e) => onUpdateLayer({ ...layer, borderRadius: Number(e.target.value) })}
              className="w-full"
            />
          </div>
        </div>
      )}

      {/* SHAPE LAYER PROPERTIES */}
      {layer.type === 'shape' && (
        <div className="space-y-3">
          <div>
            <label className="text-[11px] font-semibold text-[var(--studio-plum)] block mb-1">
              Shape Style
            </label>
            <StudioSelect
              value={layer.shapeKind}
              onChange={(e) =>
                onUpdateLayer({ ...layer, shapeKind: e.target.value as ShapeLayer['shapeKind'] })
              }
              className="!min-h-[36px] !py-1 text-xs"
            >
              <option value="rounded-rect">Soft Rounded Card</option>
              <option value="rectangle">Rectangle</option>
              <option value="ellipse">Oval / Circle</option>
              <option value="arch">Editorial Arch</option>
              <option value="frame">Border Frame Only</option>
              <option value="line">Accent Rule Line</option>
            </StudioSelect>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Fill Color</label>
              <input
                type="color"
                value={layer.fill.startsWith('#') ? layer.fill : '#FCEBF1'}
                onChange={(e) => onUpdateLayer({ ...layer, fill: e.target.value })}
                className="w-full h-9 rounded-xl border border-[var(--studio-border-pink)] bg-white cursor-pointer"
              />
            </div>
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Border Stroke</label>
              <input
                type="color"
                value={layer.stroke.startsWith('#') ? layer.stroke : '#C85F85'}
                onChange={(e) => onUpdateLayer({ ...layer, stroke: e.target.value })}
                className="w-full h-9 rounded-xl border border-[var(--studio-border-pink)] bg-white cursor-pointer"
              />
            </div>
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Stroke Width (pt)</label>
              <StudioInput
                type="number"
                step="0.5"
                min={0}
                max={20}
                value={layer.strokeWidth}
                onChange={(e) => onUpdateLayer({ ...layer, strokeWidth: Number(e.target.value) || 0 })}
                className="!min-h-[34px] !py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Corner Radius (in)</label>
              <StudioInput
                type="number"
                step="0.05"
                min={0}
                max={2}
                value={layer.borderRadius}
                onChange={(e) => onUpdateLayer({ ...layer, borderRadius: Number(e.target.value) || 0 })}
                className="!min-h-[34px] !py-1 text-xs"
              />
            </div>
          </div>
        </div>
      )}

      {/* DECORATIVE LAYER PROPERTIES */}
      {layer.type === 'decorative' && (
        <div className="space-y-3">
          <div>
            <label className="text-[11px] font-semibold text-[var(--studio-plum)] block mb-1">
              Decorative Element
            </label>
            <StudioSelect
              value={layer.decorativeKind}
              onChange={(e) =>
                onUpdateLayer({ ...layer, decorativeKind: e.target.value as DecorativeKind })
              }
              className="!min-h-[36px] !py-1 text-xs"
            >
              {DECORATIVE_LABELS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </StudioSelect>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Primary Color</label>
              <input
                type="color"
                value={layer.color}
                onChange={(e) => onUpdateLayer({ ...layer, color: e.target.value })}
                className="w-full h-9 rounded-xl border border-[var(--studio-border-pink)] bg-white cursor-pointer"
              />
            </div>
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Secondary Tint</label>
              <input
                type="color"
                value={layer.secondaryColor || '#DDD1F0'}
                onChange={(e) => onUpdateLayer({ ...layer, secondaryColor: e.target.value })}
                className="w-full h-9 rounded-xl border border-[var(--studio-border-pink)] bg-white cursor-pointer"
              />
            </div>
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Stroke Weight (pt)</label>
              <StudioInput
                type="number"
                step="0.25"
                min={0.5}
                max={8}
                value={layer.strokeWidth}
                onChange={(e) => onUpdateLayer({ ...layer, strokeWidth: Number(e.target.value) || 1 })}
                className="!min-h-[34px] !py-1 text-xs"
              />
            </div>
            {(layer.decorativeKind === 'writing-lines' ||
              layer.decorativeKind === 'dot-grid' ||
              layer.decorativeKind === 'checkbox-list') && (
              <div>
                <label className="text-[10px] text-[var(--studio-plum-muted)]">Spacing (in)</label>
                <StudioInput
                  type="number"
                  step="0.02"
                  min={0.14}
                  max={1}
                  value={layer.spacingIn ?? 0.3}
                  onChange={(e) => onUpdateLayer({ ...layer, spacingIn: Number(e.target.value) || 0.3 })}
                  className="!min-h-[34px] !py-1 text-xs"
                />
              </div>
            )}
          </div>
          {(layer.decorativeKind === 'ribbon-banner' ||
            layer.decorativeKind === 'reflection-box' ||
            layer.decorativeKind === 'header-banner') && (
            <div>
              <label className="text-[10px] text-[var(--studio-plum-muted)]">Label Text</label>
              <StudioInput
                value={layer.labelText ?? ''}
                onChange={(e) => onUpdateLayer({ ...layer, labelText: e.target.value })}
                className="!min-h-[34px] !py-1 text-xs"
              />
            </div>
          )}
        </div>
      )}

      {/* BACKGROUND LAYER PROPERTIES */}
      {layer.type === 'background' && (
        <div className="space-y-3">
          <StudioSelect
            value={layer.fillType}
            onChange={(e) =>
              onUpdateLayer({ ...layer, fillType: e.target.value as 'solid' | 'gradient' | 'image' })
            }
            className="!min-h-[36px] !py-1 text-xs"
          >
            <option value="solid">Solid Color</option>
            <option value="gradient">Soft Pastel Gradient</option>
            <option value="image">Background Artwork Image</option>
          </StudioSelect>

          {layer.fillType !== 'image' ? (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-[var(--studio-plum-muted)]">Start Color</label>
                <input
                  type="color"
                  value={layer.color}
                  onChange={(e) => onUpdateLayer({ ...layer, color: e.target.value })}
                  className="w-full h-9 rounded-xl border border-[var(--studio-border-pink)] bg-white cursor-pointer"
                />
              </div>
              {layer.fillType === 'gradient' && (
                <div>
                  <label className="text-[10px] text-[var(--studio-plum-muted)]">End Color</label>
                  <input
                    type="color"
                    value={layer.gradientEnd || '#F3EEFB'}
                    onChange={(e) => onUpdateLayer({ ...layer, gradientEnd: e.target.value })}
                    className="w-full h-9 rounded-xl border border-[var(--studio-border-pink)] bg-white cursor-pointer"
                  />
                </div>
              )}
            </div>
          ) : (
            <StudioSelect
              value={layer.assetId ?? ''}
              onChange={(e) => onUpdateLayer({ ...layer, assetId: e.target.value })}
              className="!min-h-[36px] !py-1 text-xs"
            >
              <option value="">Choose artwork from library…</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.customName}
                </option>
              ))}
            </StudioSelect>
          )}
        </div>
      )}
    </div>
  );
}
