import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Eye,
  EyeOff,
  Type,
  Image as ImageIcon,
  Shapes,
  Sparkles,
  PaintBucket,
  Layers,
  SlidersHorizontal,
  Magnet,
  Grid,
  Plus,
  BookOpen,
} from 'lucide-react';
import { useStudio, useAssetBlobUrl } from '../../state/StudioContext';
import type { ArtworkAsset, CanvasLayer } from '../../types/studio';
import {
  calculateInteriorPageDimensions,
  calculateKdpCoverGeometry,
  resolveTrimDimensions,
} from '../../lib/kdp/specs';
import {
  AlignCommand,
  alignLayersInRect,
  duplicateSelectedLayers,
  groupSelectedLayers,
  reorderLayer,
  resolveGroupedSelection,
  roundIn,
  ungroupSelectedLayers,
} from '../../lib/canvas/geometry';
import { DesignCanvas } from '../../components/canvas/DesignCanvas';
import { LayerPanel } from '../../components/canvas/LayerPanel';
import { PropertiesPanel } from '../../components/canvas/PropertiesPanel';
import { EmptyState, StudioBadge, StudioButton, StudioModal, StudioSelect } from '../../components/ui/Primitives';

function ArtworkPickerItem({ asset, onPick }: { asset: ArtworkAsset; onPick: () => void }) {
  const url = useAssetBlobUrl(asset.thumbnailBlob);
  return (
    <button
      type="button"
      onClick={onPick}
      className="studio-card overflow-hidden text-left hover:border-[var(--studio-rose)] transition-all cursor-pointer"
    >
      <div className="aspect-square bg-[var(--studio-bg-soft)] overflow-hidden">
        {url && <img src={url} alt={asset.customName} className="w-full h-full object-cover" />}
      </div>
      <div className="p-2">
        <div className="text-xs font-semibold text-[var(--studio-plum)] truncate">{asset.customName}</div>
        <div className="text-[10px] text-[var(--studio-plum-muted)]">
          {asset.widthPx}×{asset.heightPx} px
        </div>
      </div>
    </button>
  );
}

export function BookDesignerModule({
  forcedSurface,
  forcedPageIndex,
  topExtraControls,
}: {
  forcedSurface?: 'cover' | 'interior';
  forcedPageIndex?: number;
  topExtraControls?: React.ReactNode;
}) {
  const {
    activeProject,
    updateProject,
    assets,
    customFonts,
    typographyPresets,
    settings,
    setActiveModule,
    importArtworkFiles,
    notify,
  } = useStudio();

  const [surface, setSurface] = useState<'cover' | 'interior'>(forcedSurface ?? 'cover');
  const [pageIdx, setPageIdx] = useState(forcedPageIndex ?? 0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState(0.75);
  const [previewMode, setPreviewMode] = useState(false);
  const [snapToGuides, setSnapToGuides] = useState(settings.snapToGuidesDefault);
  const [showGuides, setShowGuides] = useState(true);
  const [showSafeZones, setShowSafeZones] = useState(true);
  const [showBleed, setShowBleed] = useState(true);
  const [mobilePanel, setMobilePanel] = useState<'none' | 'layers' | 'properties'>('none');
  const [artworkPickerOpen, setArtworkPickerOpen] = useState(false);
  const quickUploadRef = useRef<HTMLInputElement>(null);

  // Undo / Redo history stacks (per active target)
  const [undoStack, setUndoStack] = useState<CanvasLayer[][]>([]);
  const [redoStack, setRedoStack] = useState<CanvasLayer[][]>([]);

  useEffect(() => {
    if (forcedSurface) setSurface(forcedSurface);
  }, [forcedSurface]);

  useEffect(() => {
    if (forcedPageIndex !== undefined) setPageIdx(forcedPageIndex);
  }, [forcedPageIndex]);

  useEffect(() => {
    setSelectedIds(new Set());
    setUndoStack([]);
    setRedoStack([]);
  }, [activeProject?.id, surface, pageIdx]);

  const activeSurface = forcedSurface ?? surface;

  const trim = activeProject ? resolveTrimDimensions(activeProject) : null;
  const coverGeom =
    activeProject && trim
      ? calculateKdpCoverGeometry({
          coverType: activeProject.coverDesign.coverType,
          bindingType: activeProject.bindingType,
          trimWidthIn: trim.widthIn,
          trimHeightIn: trim.heightIn,
          pageCount: activeProject.pageCount,
          paperType: activeProject.paperType,
          inkType: activeProject.inkType,
        })
      : undefined;

  const interiorDims =
    activeProject && trim
      ? calculateInteriorPageDimensions(trim.widthIn, trim.heightIn, activeProject.interiorDesign.bleed)
      : undefined;

  const safePageIndex =
    activeProject && activeProject.interiorDesign.pages.length > 0
      ? Math.min(pageIdx, activeProject.interiorDesign.pages.length - 1)
      : 0;

  const currentPage = activeProject?.interiorDesign.pages[safePageIndex];

  const layers: CanvasLayer[] = useMemo(() => {
    if (!activeProject) return [];
    if (activeSurface === 'cover') return activeProject.coverDesign.layers;
    return currentPage?.layers ?? [];
  }, [activeProject, activeSurface, currentPage]);

  const canvasW = activeSurface === 'cover' ? coverGeom?.totalWidthIn ?? 6 : interiorDims?.pageWidthIn ?? 6;
  const canvasH = activeSurface === 'cover' ? coverGeom?.totalHeightIn ?? 9 : interiorDims?.pageHeightIn ?? 9;
  const canvasBg =
    activeSurface === 'cover'
      ? activeProject?.coverDesign.backgroundColor ?? '#FDF8FA'
      : currentPage?.backgroundColor ?? '#FFFFFF';

  const commitLayers = useCallback(
    (nextLayers: CanvasLayer[], recordUndo = true) => {
      if (!activeProject) return;
      if (recordUndo) {
        setUndoStack((prev) => [...prev.slice(-39), structuredClone(layers)]);
        setRedoStack([]);
      }

      if (activeSurface === 'cover') {
        updateProject({
          ...activeProject,
          coverDesign: {
            ...activeProject.coverDesign,
            layers: nextLayers,
            updatedAt: new Date().toISOString(),
          },
          lastEditedTarget: forcedSurface === 'cover' ? 'cover' : 'designer',
        });
      } else if (currentPage) {
        const nextPages = activeProject.interiorDesign.pages.map((pg, i) =>
          i === safePageIndex ? { ...pg, layers: nextLayers } : pg
        );
        updateProject({
          ...activeProject,
          interiorDesign: {
            ...activeProject.interiorDesign,
            pages: nextPages,
            updatedAt: new Date().toISOString(),
          },
          lastEditedTarget: forcedSurface === 'interior' ? 'interior' : 'designer',
        });
      }
    },
    [activeProject, activeSurface, currentPage, forcedSurface, layers, safePageIndex, updateProject]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, structuredClone(layers)]);
    setUndoStack((u) => u.slice(0, -1));
    commitLayers(prevSnapshot, false);
  }, [commitLayers, layers, undoStack]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, structuredClone(layers)]);
    setRedoStack((r) => r.slice(0, -1));
    commitLayers(nextSnapshot, false);
  }, [commitLayers, layers, redoStack]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    const next = layers.filter((l) => !selectedIds.has(l.id) || l.locked);
    commitLayers(next, true);
    setSelectedIds(new Set());
  }, [commitLayers, layers, selectedIds]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    const { layers: next, newIds } = duplicateSelectedLayers(layers, selectedIds);
    commitLayers(next, true);
    setSelectedIds(new Set(newIds));
  }, [commitLayers, layers, selectedIds]);

  // Desktop keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        if (e.shiftKey) commitLayers(ungroupSelectedLayers(layers, selectedIds), true);
        else commitLayers(groupSelectedLayers(layers, selectedIds), true);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.size > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && selectedIds.size > 0) {
        e.preventDefault();
        const step = e.shiftKey ? 0.1 : 0.02;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        commitLayers(
          layers.map((l) =>
            selectedIds.has(l.id) && !l.locked
              ? { ...l, x: roundIn(l.x + dx), y: roundIn(l.y + dy) }
              : l
          ),
          true
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commitLayers, handleDeleteSelected, handleDuplicateSelected, handleRedo, handleUndo, layers, selectedIds]);

  if (!activeProject) {
    return (
      <EmptyState
        icon={<BookOpen className="w-6 h-6" />}
        title="Create or select a book project first"
        description="The Book Designer edits live non-destructive layers inside your active book's cover or interior pages."
        action={
          <StudioButton variant="primary" onClick={() => setActiveModule('projects')}>
            Go to Book Projects
          </StudioButton>
        }
      />
    );
  }

  // Reference panel rectangle for smart default layer placement & alignment
  const targetRect =
    activeSurface === 'cover' && coverGeom
      ? coverGeom.frontSafeRect
      : {
          x: activeProject.interiorDesign.margins.inside,
          y: activeProject.interiorDesign.margins.top,
          width: Math.max(2, canvasW - activeProject.interiorDesign.margins.inside - activeProject.interiorDesign.margins.outside),
          height: Math.max(2, canvasH - activeProject.interiorDesign.margins.top - activeProject.interiorDesign.margins.bottom),
        };

  const addTextLayer = (multiFontSample = false) => {
    const id = crypto.randomUUID();
    const w = Math.min(targetRect.width * 0.85, 4.5);
    const layer: CanvasLayer = multiFontSample
      ? {
          id,
          name: 'Multi-Font Accent Text',
          type: 'text',
          x: roundIn(targetRect.x + (targetRect.width - w) / 2),
          y: roundIn(targetRect.y + 1.2),
          width: roundIn(w),
          height: 1.1,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          text: 'Blush Botanical Journal',
          runs: [
            { id: crypto.randomUUID(), text: 'Blush ', fontFamily: 'Playfair Display', fontWeight: 700, color: '#3E2A3D' },
            { id: crypto.randomUUID(), text: 'Botanical ', fontFamily: 'Dancing Script', fontSize: 34, color: '#C85F85' },
            { id: crypto.randomUUID(), text: 'Journal', fontFamily: 'Cormorant Garamond', fontStyle: 'italic', color: '#7A5EA8' },
          ],
          fontFamily: 'Playfair Display',
          fontSize: 30,
          fontWeight: 700,
          fontStyle: 'normal',
          color: '#3E2A3D',
          textAlign: 'center',
          verticalAlign: 'middle',
          letterSpacing: 0.02,
          lineHeight: 1.2,
          role: 'title',
        }
      : {
          id,
          name: 'Editable Text',
          type: 'text',
          x: roundIn(targetRect.x + (targetRect.width - w) / 2),
          y: roundIn(targetRect.y + 0.8),
          width: roundIn(w),
          height: 0.9,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          text: activeProject.title || 'Book Title',
          fontFamily: 'Playfair Display',
          fontSize: 28,
          fontWeight: 700,
          fontStyle: 'normal',
          color: '#3E2A3D',
          textAlign: 'center',
          verticalAlign: 'middle',
          letterSpacing: 0.02,
          lineHeight: 1.2,
          role: 'title',
        };
    commitLayers([...layers, layer], true);
    setSelectedIds(new Set([id]));
  };

  const addShapeLayer = () => {
    const id = crypto.randomUUID();
    const w = Math.min(targetRect.width * 0.7, 3.6);
    const layer: CanvasLayer = {
      id,
      name: 'Soft Pastel Card',
      type: 'shape',
      shapeKind: 'rounded-rect',
      x: roundIn(targetRect.x + (targetRect.width - w) / 2),
      y: roundIn(targetRect.y + 1.8),
      width: roundIn(w),
      height: 1.8,
      rotation: 0,
      opacity: 0.92,
      locked: false,
      visible: true,
      fill: '#FCEBF1',
      stroke: '#E489A8',
      strokeWidth: 1.5,
      borderRadius: 0.2,
    };
    commitLayers([...layers, layer], true);
    setSelectedIds(new Set([id]));
  };

  const addDecorativeLayer = () => {
    const id = crypto.randomUUID();
    const w = Math.min(targetRect.width * 0.75, 3.6);
    const layer: CanvasLayer = {
      id,
      name: 'Floral Divider',
      type: 'decorative',
      decorativeKind: 'divider-floral',
      x: roundIn(targetRect.x + (targetRect.width - w) / 2),
      y: roundIn(targetRect.y + 2.2),
      width: roundIn(w),
      height: 0.45,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      color: '#C85F85',
      secondaryColor: '#DDD1F0',
      strokeWidth: 1.5,
    };
    commitLayers([...layers, layer], true);
    setSelectedIds(new Set([id]));
  };

  const addBackgroundLayer = () => {
    const id = crypto.randomUUID();
    const layer: CanvasLayer = {
      id,
      name: 'Pastel Wash Background',
      type: 'background',
      fillType: 'gradient',
      color: '#FCEBF1',
      gradientEnd: '#EFE8FB',
      gradientAngle: 140,
      x: 0,
      y: 0,
      width: canvasW,
      height: canvasH,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
    };
    commitLayers([layer, ...layers], true);
    setSelectedIds(new Set([id]));
  };

  const addImageFromAsset = (asset: ArtworkAsset) => {
    const id = crypto.randomUUID();
    const aspect = asset.widthPx / Math.max(1, asset.heightPx);
    const maxW = Math.min(targetRect.width * 0.85, 4.4);
    const h = roundIn(Math.min(targetRect.height * 0.7, maxW / aspect));
    const w = roundIn(h * aspect);
    const layer: CanvasLayer = {
      id,
      name: asset.customName,
      type: 'image',
      assetId: asset.id,
      x: roundIn(targetRect.x + (targetRect.width - w) / 2),
      y: roundIn(targetRect.y + (targetRect.height - h) / 2),
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fit: 'contain',
      filter: activeProject.bookType === 'Coloring Book' && activeSurface === 'interior' ? 'bw-coloring' : 'none',
      brightness: 100,
      contrast: 100,
      borderRadius: 0,
    };
    commitLayers([...layers, layer], true);
    setSelectedIds(new Set([id]));
    setArtworkPickerOpen(false);
  };

  const handleApplyTypographyPreset = (presetId: string) => {
    const preset = typographyPresets.find((p) => p.id === presetId);
    if (!preset) return;
    const next = layers.map((l) => {
      if (l.type !== 'text') return l;
      const style =
        l.role === 'title'
          ? preset.titleStyle
          : l.role === 'subtitle'
            ? preset.subtitleStyle
            : l.role === 'author'
              ? preset.authorStyle
              : l.role === 'body'
                ? preset.bodyStyle
                : preset.accentStyle;
      return {
        ...l,
        fontFamily: style.fontFamily,
        fontWeight: style.fontWeight,
        fontStyle: style.fontStyle,
        letterSpacing: style.letterSpacing,
        lineHeight: style.lineHeight,
      };
    });
    commitLayers(next, true);
    notify(`Applied "${preset.name}" typography preset.`, 'success');
  };

  const singleSelectedLayer =
    selectedIds.size === 1 ? layers.find((l) => selectedIds.has(l.id)) ?? null : null;

  const handleChangeCanvasBg = (hex: string) => {
    if (activeSurface === 'cover') {
      updateProject({
        ...activeProject,
        coverDesign: { ...activeProject.coverDesign, backgroundColor: hex },
      });
    } else if (currentPage) {
      const nextPages = activeProject.interiorDesign.pages.map((p, idx) =>
        idx === safePageIndex ? { ...p, backgroundColor: hex } : p
      );
      updateProject({
        ...activeProject,
        interiorDesign: { ...activeProject.interiorDesign, pages: nextPages },
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Studio Header & Add Layer Toolbar */}
      <div className="studio-card p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {!forcedSurface && (
              <div className="inline-flex rounded-xl bg-[var(--studio-bg-soft)] p-1 border border-[var(--studio-border-pink)]">
                <button
                  type="button"
                  onClick={() => setSurface('cover')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeSurface === 'cover'
                      ? 'bg-white text-[var(--studio-rose)] shadow-xs'
                      : 'text-[var(--studio-plum-secondary)]'
                  }`}
                >
                  Cover Canvas
                </button>
                <button
                  type="button"
                  onClick={() => setSurface('interior')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeSurface === 'interior'
                      ? 'bg-white text-[var(--studio-rose)] shadow-xs'
                      : 'text-[var(--studio-plum-secondary)]'
                  }`}
                >
                  Interior Page ({safePageIndex + 1}/{Math.max(1, activeProject.interiorDesign.pages.length)})
                </button>
              </div>
            )}

            <StudioBadge tone="lavender">
              {canvasW.toFixed(3)}" × {canvasH.toFixed(3)}"
            </StudioBadge>

            {topExtraControls}
          </div>

          {/* Undo/Redo, Zoom, Preview, Guides */}
          <div className="flex flex-wrap items-center gap-1.5">
            <StudioButton
              variant="outline"
              size="sm"
              disabled={undoStack.length === 0}
              onClick={handleUndo}
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </StudioButton>
            <StudioButton
              variant="outline"
              size="sm"
              disabled={redoStack.length === 0}
              onClick={handleRedo}
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </StudioButton>

            <div className="h-5 w-px bg-[var(--studio-border-pink)] mx-1" />

            <StudioButton
              variant="outline"
              size="sm"
              onClick={() => setZoom((z) => Number(Math.max(0.25, z - 0.1).toFixed(2)))}
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </StudioButton>
            <span className="text-xs font-semibold text-[var(--studio-plum)] min-w-[44px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <StudioButton
              variant="outline"
              size="sm"
              onClick={() => setZoom((z) => Number(Math.min(2.2, z + 0.1).toFixed(2)))}
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </StudioButton>
            <StudioButton
              variant="outline"
              size="sm"
              onClick={() => setZoom(activeSurface === 'cover' && canvasW > 9 ? 0.52 : 0.78)}
              title="Fit to canvas"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Fit</span>
            </StudioButton>

            <div className="h-5 w-px bg-[var(--studio-border-pink)] mx-1" />

            <StudioButton
              variant={snapToGuides ? 'lavender' : 'outline'}
              size="sm"
              onClick={() => setSnapToGuides(!snapToGuides)}
              title="Snap to guides"
            >
              <Magnet className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Snap</span>
            </StudioButton>

            <StudioButton
              variant={showGuides ? 'lavender' : 'outline'}
              size="sm"
              onClick={() => {
                const next = !showGuides;
                setShowGuides(next);
                setShowSafeZones(next);
                setShowBleed(next);
              }}
              title="Toggle KDP safe-zone and bleed guides"
            >
              <Grid className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Guides</span>
            </StudioButton>

            <StudioButton
              variant={previewMode ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setPreviewMode(!previewMode)}
            >
              {previewMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {previewMode ? 'Exit Preview' : 'Preview'}
            </StudioButton>
          </div>
        </div>

        {/* Add Elements & Quick Typography Preset Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-[var(--studio-border-pink)]">
          <div className="flex flex-wrap items-center gap-2">
            <StudioButton variant="secondary" size="sm" onClick={() => setArtworkPickerOpen(true)}>
              <ImageIcon className="w-3.5 h-3.5 text-[var(--studio-rose)]" />
              Add Artwork
            </StudioButton>
            <StudioButton variant="secondary" size="sm" onClick={() => addTextLayer(false)}>
              <Type className="w-3.5 h-3.5 text-[var(--studio-rose)]" />
              Add Text
            </StudioButton>
            <StudioButton variant="lavender" size="sm" onClick={() => addTextLayer(true)}>
              <Sparkles className="w-3.5 h-3.5 text-[var(--studio-lilac-deep)]" />
              Multi-Font Text
            </StudioButton>
            <StudioButton variant="outline" size="sm" onClick={addShapeLayer}>
              <Shapes className="w-3.5 h-3.5 text-[var(--studio-rose)]" />
              Shape
            </StudioButton>
            <StudioButton variant="outline" size="sm" onClick={addDecorativeLayer}>
              <Sparkles className="w-3.5 h-3.5 text-[var(--studio-lilac-deep)]" />
              Decorative
            </StudioButton>
            <StudioButton variant="outline" size="sm" onClick={addBackgroundLayer}>
              <PaintBucket className="w-3.5 h-3.5 text-[var(--studio-plum-muted)]" />
              Background
            </StudioButton>
          </div>

          <div className="flex items-center gap-2">
            <StudioSelect
              aria-label="Apply typography preset"
              value=""
              onChange={(e) => {
                if (e.target.value) handleApplyTypographyPreset(e.target.value);
              }}
              className="!min-h-[34px] !py-1 text-xs w-48"
            >
              <option value="">Apply Typography Preset…</option>
              {typographyPresets.map((tp) => (
                <option key={tp.id} value={tp.id}>
                  {tp.name}
                </option>
              ))}
            </StudioSelect>

            {/* iPad Drawer Toggles */}
            <div className="flex xl:hidden items-center gap-1.5">
              <StudioButton
                variant={mobilePanel === 'layers' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setMobilePanel(mobilePanel === 'layers' ? 'none' : 'layers')}
              >
                <Layers className="w-3.5 h-3.5" />
                Layers
              </StudioButton>
              <StudioButton
                variant={mobilePanel === 'properties' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setMobilePanel(mobilePanel === 'properties' ? 'none' : 'properties')}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Style
              </StudioButton>
            </div>
          </div>
        </div>
      </div>

      {/* Main 3-Pane Responsive Studio Canvas Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch min-h-[600px]">
        {/* Left Layers Panel (Desktop persistent, iPad toggled) */}
        <div
          className={`xl:col-span-3 studio-card overflow-hidden flex flex-col max-h-[680px] ${
            mobilePanel === 'layers' ? 'block' : 'hidden xl:flex'
          }`}
        >
          <LayerPanel
            layers={layers}
            selectedIds={selectedIds}
            onSelect={(id, additive) =>
              setSelectedIds(resolveGroupedSelection(layers, id, additive, selectedIds))
            }
            onToggleLock={(id) =>
              commitLayers(
                layers.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l)),
                true
              )
            }
            onToggleVisible={(id) =>
              commitLayers(
                layers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
                true
              )
            }
            onMove={(id, dir) => commitLayers(reorderLayer(layers, id, dir), true)}
            onDuplicate={handleDuplicateSelected}
            onDelete={handleDeleteSelected}
            onGroup={() => commitLayers(groupSelectedLayers(layers, selectedIds), true)}
            onUngroup={() => commitLayers(ungroupSelectedLayers(layers, selectedIds), true)}
          />
        </div>

        {/* Center Interactive Layer Canvas */}
        <div className="xl:col-span-6 flex flex-col min-w-0">
          <DesignCanvas
            widthIn={canvasW}
            heightIn={canvasH}
            backgroundColor={canvasBg}
            layers={layers}
            assets={assets}
            selectedIds={selectedIds}
            onSelectIds={setSelectedIds}
            onChangeLayers={commitLayers}
            zoom={zoom}
            previewMode={previewMode}
            snapToGuides={snapToGuides}
            showGuides={showGuides}
            showSafeZones={showSafeZones}
            showBleed={showBleed}
            showBarcodeZone={activeSurface === 'cover' && activeProject.coverDesign.showBarcodeZone}
            coverGeometry={activeSurface === 'cover' ? coverGeom : undefined}
            interiorMargins={
              activeSurface === 'interior'
                ? {
                    ...activeProject.interiorDesign.margins,
                    bleed: activeProject.interiorDesign.bleed,
                    isRightPage: safePageIndex % 2 === 0,
                  }
                : undefined
            }
            showGuideLabels={settings.showGuideLabels}
            onAutoFitZoom={(ideal) => setZoom(ideal)}
          />
        </div>

        {/* Right Properties & Multi-Font Typography Inspector */}
        <div
          className={`xl:col-span-3 studio-card overflow-hidden flex flex-col max-h-[680px] ${
            mobilePanel === 'properties' ? 'block' : 'hidden xl:flex'
          }`}
        >
          <div className="px-3.5 py-3 border-b border-[var(--studio-border-pink)] bg-[var(--studio-cream)] text-xs font-semibold uppercase tracking-wider text-[var(--studio-plum)]">
            Properties &amp; Typography
          </div>
          <div className="flex-1 overflow-y-auto">
            <PropertiesPanel
              layer={singleSelectedLayer}
              selectedCount={selectedIds.size}
              assets={assets}
              customFonts={customFonts}
              onUpdateLayer={(updated) =>
                commitLayers(
                  layers.map((l) => (l.id === updated.id ? updated : l)),
                  true
                )
              }
              onAlign={(cmd: AlignCommand) =>
                commitLayers(alignLayersInRect(layers, selectedIds, cmd, targetRect), true)
              }
              canvasBackgroundColor={canvasBg}
              onChangeCanvasBackground={handleChangeCanvasBg}
            />
          </div>
        </div>
      </div>

      {/* Artwork Library Picker Modal (with instant upload support) */}
      <StudioModal
        open={artworkPickerOpen}
        onClose={() => setArtworkPickerOpen(false)}
        title="Place Artwork on Canvas"
        subtitle="Pick an illustration from your Artwork Library or upload a new image from Files."
        maxWidth="max-w-3xl"
        footer={
          <>
            <input
              ref={quickUploadRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={async (e) => {
                if (e.target.files?.length) {
                  const imported = await importArtworkFiles(Array.from(e.target.files), {
                    projectId: activeProject.id,
                    category: activeSurface === 'cover' ? 'Cover artwork' : 'Interior illustrations',
                  });
                  if (imported[0]) addImageFromAsset(imported[0]);
                }
                e.target.value = '';
              }}
            />
            <StudioButton variant="secondary" onClick={() => quickUploadRef.current?.click()}>
              <Plus className="w-4 h-4" />
              Upload New Artwork
            </StudioButton>
            <StudioButton variant="outline" onClick={() => setArtworkPickerOpen(false)}>
              Close
            </StudioButton>
          </>
        }
      >
        {assets.length === 0 ? (
          <EmptyState
            icon={<ImageIcon className="w-6 h-6" />}
            title="No artwork imported yet"
            description="Upload PNG, JPEG, WebP, or SVG artwork from your external image generator to place onto this canvas."
            action={
              <StudioButton variant="primary" onClick={() => quickUploadRef.current?.click()}>
                <Plus className="w-4 h-4" />
                Upload Artwork Now
              </StudioButton>
            }
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {assets.map((asset) => (
              <ArtworkPickerItem
                key={asset.id}
                asset={asset}
                onPick={() => addImageFromAsset(asset)}
              />
            ))}
          </div>
        )}
      </StudioModal>
    </div>
  );
}
