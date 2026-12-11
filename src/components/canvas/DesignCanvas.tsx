import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw, Lock } from 'lucide-react';
import type {
  ArtworkAsset,
  CanvasLayer,
  ImageLayer,
  TextLayer,
} from '../../types/studio';
import type { CoverGeometrySpec } from '../../lib/kdp/specs';
import { useAssetBlobUrl } from '../../state/StudioContext';
import {
  GuideTarget,
  resolveGroupedSelection,
  roundIn,
  snapLayerPosition,
} from '../../lib/canvas/geometry';
import { DecorativeElementSvg, ShapeElementSvg } from '../../lib/canvas/decorativeSvg';

const BASE_PX_PER_INCH = 96;

export interface CanvasMarginsOverlay {
  inside: number;
  outside: number;
  top: number;
  bottom: number;
  bleed: boolean;
  pageNumber?: number;
  isRightPage?: boolean;
}

interface DesignCanvasProps {
  widthIn: number;
  heightIn: number;
  backgroundColor: string;
  layers: CanvasLayer[];
  assets: ArtworkAsset[];
  selectedIds: Set<string>;
  onSelectIds: (ids: Set<string>) => void;
  onChangeLayers: (nextLayers: CanvasLayer[], recordUndo?: boolean) => void;
  zoom: number;
  previewMode: boolean;
  snapToGuides: boolean;
  showGuides: boolean;
  showSafeZones: boolean;
  showBleed: boolean;
  showBarcodeZone?: boolean;
  coverGeometry?: CoverGeometrySpec;
  interiorMargins?: CanvasMarginsOverlay;
  showGuideLabels?: boolean;
  onAutoFitZoom?: (idealZoom: number) => void;
}

function ImageLayerView({
  layer,
  asset,
  pxPerIn,
}: {
  layer: ImageLayer;
  asset?: ArtworkAsset;
  pxPerIn: number;
}) {
  const url = useAssetBlobUrl(asset?.originalBlob);

  const filterCss = useMemo(() => {
    const parts: string[] = [];
    if (layer.filter === 'grayscale') parts.push('grayscale(100%)');
    if (layer.filter === 'bw-coloring') parts.push('grayscale(100%) contrast(185%) brightness(112%)');
    if (layer.filter === 'soft-warm') parts.push('sepia(18%) saturate(92%) brightness(103%)');
    if (layer.brightness !== 100) parts.push(`brightness(${layer.brightness}%)`);
    if (layer.contrast !== 100) parts.push(`contrast(${layer.contrast}%)`);
    return parts.join(' ') || 'none';
  }, [layer.brightness, layer.contrast, layer.filter]);

  if (!url) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[var(--status-fail-bg)] border border-dashed border-[var(--status-fail-border)] text-[var(--status-fail-text)] text-xs p-2 text-center">
        Missing artwork asset
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={layer.name}
      draggable={false}
      style={{
        width: '100%',
        height: '100%',
        objectFit: layer.fit,
        filter: filterCss,
        borderRadius: `${layer.borderRadius * pxPerIn}px`,
        pointerEvents: 'none',
      }}
    />
  );
}

function BackgroundImageView({ assetId, assets }: { assetId?: string; assets: ArtworkAsset[] }) {
  const asset = assets.find((a) => a.id === assetId);
  const url = useAssetBlobUrl(asset?.originalBlob);
  if (!url) return null;
  return (
    <img
      src={url}
      alt="Background"
      draggable={false}
      className="w-full h-full object-cover pointer-events-none"
    />
  );
}

function TextLayerView({
  layer,
  pxPerIn,
  editing,
  onCommitText,
  onCancelEdit,
}: {
  layer: TextLayer;
  pxPerIn: number;
  editing: boolean;
  onCommitText: (newText: string) => void;
  onCancelEdit: () => void;
}) {
  const ptToPx = pxPerIn / 72;
  const alignItems =
    layer.verticalAlign === 'middle'
      ? 'center'
      : layer.verticalAlign === 'bottom'
        ? 'flex-end'
        : 'flex-start';

  const textShadow =
    layer.shadowColor && (layer.shadowBlur || layer.shadowOffsetX || layer.shadowOffsetY)
      ? `${(layer.shadowOffsetX ?? 0) * (pxPerIn / 96)}px ${(layer.shadowOffsetY ?? 0) * (pxPerIn / 96)}px ${(layer.shadowBlur ?? 0) * (pxPerIn / 96)}px ${layer.shadowColor}`
      : undefined;

  const webkitTextStroke =
    layer.outlineWidth && layer.outlineWidth > 0 && layer.outlineColor
      ? `${layer.outlineWidth * ptToPx}px ${layer.outlineColor}`
      : undefined;

  if (editing) {
    return (
      <textarea
        autoFocus
        defaultValue={layer.text}
        onBlur={(e) => onCommitText(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') {
            onCancelEdit();
          }
        }}
        style={{
          width: '100%',
          height: '100%',
          resize: 'none',
          background: 'rgba(255,255,255,0.85)',
          fontFamily: `"${layer.fontFamily}", serif`,
          fontSize: `${layer.fontSize * ptToPx}px`,
          fontWeight: layer.fontWeight,
          fontStyle: layer.fontStyle,
          color: layer.color,
          textAlign: layer.textAlign,
          letterSpacing: `${layer.letterSpacing}em`,
          lineHeight: layer.lineHeight,
          padding: '2px',
          outline: '2px solid #D03A87',
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          width: '100%',
          fontFamily: `"${layer.fontFamily}", serif`,
          fontSize: `${layer.fontSize * ptToPx}px`,
          fontWeight: layer.fontWeight,
          fontStyle: layer.fontStyle,
          color: layer.color,
          textAlign: layer.textAlign,
          letterSpacing: `${layer.letterSpacing}em`,
          lineHeight: layer.lineHeight,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          textShadow,
          WebkitTextStroke: webkitTextStroke,
        }}
      >
        {layer.runs && layer.runs.length > 0
          ? layer.runs.map((run) => (
              <span
                key={run.id}
                style={{
                  fontFamily: run.fontFamily ? `"${run.fontFamily}", serif` : undefined,
                  fontSize: run.fontSize ? `${run.fontSize * ptToPx}px` : undefined,
                  fontWeight: run.fontWeight ?? undefined,
                  fontStyle: run.fontStyle ?? undefined,
                  color: run.color ?? undefined,
                  letterSpacing: run.letterSpacing !== undefined ? `${run.letterSpacing}em` : undefined,
                }}
              >
                {run.text}
              </span>
            ))
          : layer.text}
      </div>
    </div>
  );
}

type InteractionState =
  | {
      kind: 'drag';
      pointerId: number;
      startClientX: number;
      startClientY: number;
      initialPositions: Map<string, { x: number; y: number }>;
      primaryId: string;
    }
  | {
      kind: 'resize';
      pointerId: number;
      layerId: string;
      handle: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
      startClientX: number;
      startClientY: number;
      initial: { x: number; y: number; width: number; height: number };
    }
  | {
      kind: 'rotate';
      pointerId: number;
      layerId: string;
      centerX: number;
      centerY: number;
      startAngle: number;
      initialRotation: number;
    };

export function DesignCanvas({
  widthIn,
  heightIn,
  backgroundColor,
  layers,
  assets,
  selectedIds,
  onSelectIds,
  onChangeLayers,
  zoom,
  previewMode,
  snapToGuides,
  showGuides,
  showSafeZones,
  showBleed,
  showBarcodeZone = false,
  coverGeometry,
  interiorMargins,
  showGuideLabels = true,
  onAutoFitZoom,
}: DesignCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [interaction, setInteraction] = useState<InteractionState | null>(null);
  const [activeSnap, setActiveSnap] = useState<{ x?: number; y?: number }>({});
  const [editingTextId, setEditingTextId] = useState<string | null>(null);

  const pxPerIn = BASE_PX_PER_INCH * zoom;
  const widthPx = widthIn * pxPerIn;
  const heightPx = heightIn * pxPerIn;

  // Report ideal fit-to-canvas zoom when parent requests it
  useEffect(() => {
    if (!onAutoFitZoom || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width < 100 || rect.height < 100) return;
    const availW = Math.max(240, rect.width - 56);
    const availH = Math.max(240, rect.height - 56);
    const ideal = Math.min(availW / (widthIn * BASE_PX_PER_INCH), availH / (heightIn * BASE_PX_PER_INCH), 1.35);
    onAutoFitZoom(Number(Math.max(0.25, ideal).toFixed(2)));
  }, [widthIn, heightIn]); // intentionally only when document dimensions change

  // Build smart snap guide lines from cover geometry or interior margins
  const snapGuides = useMemo<GuideTarget[]>(() => {
    const g: GuideTarget[] = [
      { axis: 'x', valueIn: widthIn / 2, label: 'Center' },
      { axis: 'y', valueIn: heightIn / 2, label: 'Middle' },
    ];
    if (coverGeometry) {
      const f = coverGeometry.frontCoverRect;
      g.push({ axis: 'x', valueIn: f.x + f.width / 2 });
      g.push({ axis: 'x', valueIn: coverGeometry.frontSafeRect.x });
      g.push({ axis: 'x', valueIn: coverGeometry.frontSafeRect.x + coverGeometry.frontSafeRect.width });
      g.push({ axis: 'y', valueIn: coverGeometry.frontSafeRect.y });
      g.push({ axis: 'y', valueIn: coverGeometry.frontSafeRect.y + coverGeometry.frontSafeRect.height });
      if (coverGeometry.backCoverRect && coverGeometry.backSafeRect) {
        g.push({ axis: 'x', valueIn: coverGeometry.backCoverRect.x + coverGeometry.backCoverRect.width / 2 });
        g.push({ axis: 'x', valueIn: coverGeometry.backSafeRect.x });
        g.push({ axis: 'x', valueIn: coverGeometry.backSafeRect.x + coverGeometry.backSafeRect.width });
      }
      if (coverGeometry.spineRect) {
        g.push({ axis: 'x', valueIn: coverGeometry.spineRect.x + coverGeometry.spineRect.width / 2 });
      }
    } else if (interiorMargins) {
      const leftMargin = interiorMargins.isRightPage === false ? interiorMargins.outside : interiorMargins.inside;
      const rightMargin = interiorMargins.isRightPage === false ? interiorMargins.inside : interiorMargins.outside;
      g.push({ axis: 'x', valueIn: leftMargin });
      g.push({ axis: 'x', valueIn: widthIn - rightMargin });
      g.push({ axis: 'y', valueIn: interiorMargins.top });
      g.push({ axis: 'y', valueIn: heightIn - interiorMargins.bottom });
    }
    return g;
  }, [coverGeometry, heightIn, interiorMargins, widthIn]);

  // Global pointer move & pointer up handlers for smooth drag/resize/rotate (mouse, touch, Apple Pencil)
  useEffect(() => {
    if (!interaction) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerId !== interaction.pointerId) return;
      e.preventDefault();

      if (interaction.kind === 'drag') {
        const dxIn = (e.clientX - interaction.startClientX) / pxPerIn;
        const dyIn = (e.clientY - interaction.startClientY) / pxPerIn;
        const primaryInit = interaction.initialPositions.get(interaction.primaryId);
        const primaryLayer = layers.find((l) => l.id === interaction.primaryId);
        if (!primaryInit || !primaryLayer) return;

        let adjustedDx = dxIn;
        let adjustedDy = dyIn;

        if (snapToGuides && interaction.initialPositions.size === 1) {
          const siblings = layers.filter((l) => !interaction.initialPositions.has(l.id));
          const snapped = snapLayerPosition({
            x: primaryInit.x + dxIn,
            y: primaryInit.y + dyIn,
            width: primaryLayer.width,
            height: primaryLayer.height,
            guides: snapGuides,
            siblings,
          });
          adjustedDx = snapped.x - primaryInit.x;
          adjustedDy = snapped.y - primaryInit.y;
          setActiveSnap({ x: snapped.snappedX, y: snapped.snappedY });
        } else {
          setActiveSnap({});
        }

        const next = layers.map((layer) => {
          const init = interaction.initialPositions.get(layer.id);
          if (!init || layer.locked) return layer;
          return {
            ...layer,
            x: roundIn(init.x + adjustedDx),
            y: roundIn(init.y + adjustedDy),
          };
        });
        onChangeLayers(next, false);
      } else if (interaction.kind === 'resize') {
        const dxIn = (e.clientX - interaction.startClientX) / pxPerIn;
        const dyIn = (e.clientY - interaction.startClientY) / pxPerIn;
        const { x, y, width, height } = interaction.initial;
        const minSize = 0.25;

        let nx = x;
        let ny = y;
        let nw = width;
        let nh = height;

        if (interaction.handle.includes('e')) nw = Math.max(minSize, width + dxIn);
        if (interaction.handle.includes('s')) nh = Math.max(minSize, height + dyIn);
        if (interaction.handle.includes('w')) {
          const proposedW = Math.max(minSize, width - dxIn);
          nx = x + (width - proposedW);
          nw = proposedW;
        }
        if (interaction.handle.includes('n')) {
          const proposedH = Math.max(minSize, height - dyIn);
          ny = y + (height - proposedH);
          nh = proposedH;
        }

        const next = layers.map((l) =>
          l.id === interaction.layerId
            ? { ...l, x: roundIn(nx), y: roundIn(ny), width: roundIn(nw), height: roundIn(nh) }
            : l
        );
        onChangeLayers(next, false);
      } else if (interaction.kind === 'rotate') {
        const angleRad = Math.atan2(e.clientY - interaction.centerY, e.clientX - interaction.centerX);
        const degDelta = ((angleRad - interaction.startAngle) * 180) / Math.PI;
        let deg = Math.round(interaction.initialRotation + degDelta);
        if (e.shiftKey) {
          deg = Math.round(deg / 15) * 15;
        }
        const normalized = ((deg % 360) + 360) % 360;
        const next = layers.map((l) =>
          l.id === interaction.layerId ? { ...l, rotation: normalized } : l
        );
        onChangeLayers(next, false);
      }
    };

    const handleUp = (e: PointerEvent) => {
      if (e.pointerId !== interaction.pointerId) return;
      onChangeLayers(layers, true);
      setInteraction(null);
      setActiveSnap({});
    };

    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [interaction, layers, onChangeLayers, pxPerIn, snapGuides, snapToGuides]);

  const startDrag = (e: React.PointerEvent, layer: CanvasLayer) => {
    if (previewMode || editingTextId === layer.id) return;
    e.stopPropagation();

    const nextSelection = resolveGroupedSelection(layers, layer.id, e.shiftKey, selectedIds);
    onSelectIds(nextSelection);

    if (layer.locked) return;

    const initialPositions = new Map<string, { x: number; y: number }>();
    for (const l of layers) {
      if (nextSelection.has(l.id) && !l.locked) {
        initialPositions.set(l.id, { x: l.x, y: l.y });
      }
    }
    if (initialPositions.size === 0) return;

    setInteraction({
      kind: 'drag',
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialPositions,
      primaryId: layer.id,
    });
  };

  const startResize = (
    e: React.PointerEvent,
    layer: CanvasLayer,
    handle: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'
  ) => {
    if (previewMode || layer.locked) return;
    e.stopPropagation();
    setInteraction({
      kind: 'resize',
      pointerId: e.pointerId,
      layerId: layer.id,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initial: { x: layer.x, y: layer.y, width: layer.width, height: layer.height },
    });
  };

  const startRotate = (e: React.PointerEvent, layer: CanvasLayer) => {
    if (previewMode || layer.locked || !canvasRef.current) return;
    e.stopPropagation();
    const canvasRect = canvasRef.current.getBoundingClientRect();
    const centerX = canvasRect.left + (layer.x + layer.width / 2) * pxPerIn;
    const centerY = canvasRect.top + (layer.y + layer.height / 2) * pxPerIn;
    const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX);

    setInteraction({
      kind: 'rotate',
      pointerId: e.pointerId,
      layerId: layer.id,
      centerX,
      centerY,
      startAngle,
      initialRotation: layer.rotation,
    });
  };

  const singleSelected =
    !previewMode && selectedIds.size === 1
      ? layers.find((l) => selectedIds.has(l.id) && l.visible) ?? null
      : null;

  return (
    <div
      ref={containerRef}
      onPointerDown={() => {
        if (!previewMode) {
          onSelectIds(new Set());
          setEditingTextId(null);
        }
      }}
      className="relative flex-1 overflow-auto studio-dot-backdrop rounded-3xl border border-[var(--studio-border-lavender)] p-6 sm:p-10 flex items-center justify-center min-h-[460px]"
    >
      {/* Physical Document Artboard */}
      <div
        ref={canvasRef}
        className="relative shrink-0 canvas-touch-surface transition-shadow"
        style={{
          width: `${widthPx}px`,
          height: `${heightPx}px`,
          backgroundColor,
          boxShadow: previewMode
            ? '0 24px 60px -18px rgba(62, 42, 61, 0.28)'
            : '0 14px 40px -12px rgba(140, 88, 122, 0.22)',
          outline: previewMode ? 'none' : '1px solid #E4C7D8',
        }}
      >
        {/* Render Every Layer Non-Destructively */}
        {layers.map((layer) => {
          if (!layer.visible) return null;
          const isSelected = !previewMode && selectedIds.has(layer.id);

          return (
            <div
              key={layer.id}
              onPointerDown={(e) => startDrag(e, layer)}
              onDoubleClick={(e) => {
                if (!previewMode && layer.type === 'text' && !layer.locked) {
                  e.stopPropagation();
                  setEditingTextId(layer.id);
                }
              }}
              style={{
                position: 'absolute',
                left: `${layer.x * pxPerIn}px`,
                top: `${layer.y * pxPerIn}px`,
                width: `${layer.width * pxPerIn}px`,
                height: `${layer.height * pxPerIn}px`,
                transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
                opacity: layer.opacity,
                cursor: previewMode ? 'default' : layer.locked ? 'not-allowed' : 'move',
                outline: isSelected
                  ? layer.locked
                    ? '1.5px dashed #967BBF'
                    : '2px solid #D03A87'
                  : undefined,
                outlineOffset: '1px',
              }}
            >
              {layer.type === 'background' && (
                <div
                  className="w-full h-full overflow-hidden"
                  style={{
                    background:
                      layer.fillType === 'gradient'
                        ? `linear-gradient(${layer.gradientAngle ?? 135}deg, ${layer.color}, ${layer.gradientEnd ?? '#F3EEFB'})`
                        : layer.color,
                  }}
                >
                  {layer.fillType === 'image' && (
                    <BackgroundImageView assetId={layer.assetId} assets={assets} />
                  )}
                </div>
              )}

              {layer.type === 'image' && (
                <ImageLayerView
                  layer={layer}
                  asset={assets.find((a) => a.id === layer.assetId)}
                  pxPerIn={pxPerIn}
                />
              )}

              {layer.type === 'text' && (
                <TextLayerView
                  layer={layer}
                  pxPerIn={pxPerIn}
                  editing={editingTextId === layer.id}
                  onCancelEdit={() => setEditingTextId(null)}
                  onCommitText={(newText) => {
                    setEditingTextId(null);
                    onChangeLayers(
                      layers.map((l) =>
                        l.id === layer.id && l.type === 'text' ? { ...l, text: newText } : l
                      ),
                      true
                    );
                  }}
                />
              )}

              {layer.type === 'shape' && <ShapeElementSvg layer={layer} />}
              {layer.type === 'decorative' && <DecorativeElementSvg layer={layer} />}

              {isSelected && layer.locked && (
                <div className="absolute -top-6 left-0 px-2 py-0.5 rounded-full bg-[var(--studio-lavender)] text-[var(--studio-plum)] text-[10px] font-semibold flex items-center gap-1 shadow-xs">
                  <Lock className="w-2.5 h-2.5" /> Locked
                </div>
              )}

              {isSelected && layer.groupId && !layer.locked && (
                <div className="absolute -top-6 right-0 px-2 py-0.5 rounded-full bg-[var(--studio-lavender-soft)] border border-[var(--studio-border-lavender)] text-[var(--studio-lilac-deep)] text-[10px] font-semibold">
                  Grouped
                </div>
              )}
            </div>
          );
        })}

        {/* Resize & Rotation Handles (Large Touch-Friendly Targets for iPad & Mouse) */}
        {singleSelected && !singleSelected.locked && editingTextId !== singleSelected.id && (
          <div
            className="pointer-events-none absolute"
            style={{
              left: `${singleSelected.x * pxPerIn}px`,
              top: `${singleSelected.y * pxPerIn}px`,
              width: `${singleSelected.width * pxPerIn}px`,
              height: `${singleSelected.height * pxPerIn}px`,
              transform: singleSelected.rotation ? `rotate(${singleSelected.rotation}deg)` : undefined,
            }}
          >
            {(
              [
                ['nw', '-top-2.5 -left-2.5 cursor-nwse-resize'],
                ['n', '-top-2.5 left-1/2 -translate-x-1/2 cursor-ns-resize'],
                ['ne', '-top-2.5 -right-2.5 cursor-nesw-resize'],
                ['e', 'top-1/2 -right-2.5 -translate-y-1/2 cursor-ew-resize'],
                ['se', '-bottom-2.5 -right-2.5 cursor-nwse-resize'],
                ['s', '-bottom-2.5 left-1/2 -translate-x-1/2 cursor-ns-resize'],
                ['sw', '-bottom-2.5 -left-2.5 cursor-nesw-resize'],
                ['w', 'top-1/2 -left-2.5 -translate-y-1/2 cursor-ew-resize'],
              ] as const
            ).map(([handle, posClass]) => (
              <button
                key={handle}
                type="button"
                aria-label={`Resize ${handle}`}
                onPointerDown={(e) => startResize(e, singleSelected, handle)}
                className={`pointer-events-auto absolute w-5 h-5 rounded-full bg-white border-2 border-[var(--studio-rose)] shadow-sm hover:scale-110 transition-transform ${posClass}`}
              />
            ))}

            {/* Rotation Handle */}
            <button
              type="button"
              aria-label="Rotate layer"
              onPointerDown={(e) => startRotate(e, singleSelected)}
              className="pointer-events-auto absolute -top-10 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-[var(--studio-blush)] border-2 border-[var(--studio-rose)] text-[var(--studio-rose)] flex items-center justify-center shadow-sm cursor-grab active:cursor-grabbing"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Smart Snap-To-Guide Live Pink/Lilac Indicators */}
        {!previewMode && activeSnap.x !== undefined && (
          <div
            className="pointer-events-none absolute top-0 bottom-0 border-l-2 border-dashed border-[var(--studio-rose)] z-30"
            style={{ left: `${activeSnap.x * pxPerIn}px` }}
          />
        )}
        {!previewMode && activeSnap.y !== undefined && (
          <div
            className="pointer-events-none absolute left-0 right-0 border-t-2 border-dashed border-[var(--studio-rose)] z-30"
            style={{ top: `${activeSnap.y * pxPerIn}px` }}
          />
        )}

        {/* KDP Cover Guides Overlay (Bleed / Wrap, Trim, Spine, Hinges, Safe Zones, Barcode) */}
        {!previewMode && coverGeometry && (showGuides || showBleed || showSafeZones || showBarcodeZone) && (
          <div className="pointer-events-none absolute inset-0 z-20">
            {/* Outer Bleed or Hardcover Wrap Band */}
            {showBleed && coverGeometry.outerBleedOrWrapIn > 0 && (
              <div
                className="absolute inset-0"
                style={{
                  borderWidth: `${coverGeometry.outerBleedOrWrapIn * pxPerIn}px`,
                  borderStyle: 'solid',
                  borderColor: 'rgba(208, 58, 135, 0.14)',
                }}
              />
            )}

            {/* Back Cover Trim Box */}
            {showGuides && coverGeometry.backCoverRect && (
              <div
                className="absolute border border-dashed border-[#967BBF]"
                style={{
                  left: `${coverGeometry.backCoverRect.x * pxPerIn}px`,
                  top: `${coverGeometry.backCoverRect.y * pxPerIn}px`,
                  width: `${coverGeometry.backCoverRect.width * pxPerIn}px`,
                  height: `${coverGeometry.backCoverRect.height * pxPerIn}px`,
                }}
              >
                {showGuideLabels && (
                  <span className="absolute top-1 left-2 text-[9px] font-semibold uppercase tracking-wider text-[#7A5EA8] bg-white/80 px-1.5 py-0.5 rounded">
                    Back Cover Trim
                  </span>
                )}
              </div>
            )}

            {/* Front Cover Trim Box */}
            {showGuides && (
              <div
                className="absolute border border-dashed border-[#967BBF]"
                style={{
                  left: `${coverGeometry.frontCoverRect.x * pxPerIn}px`,
                  top: `${coverGeometry.frontCoverRect.y * pxPerIn}px`,
                  width: `${coverGeometry.frontCoverRect.width * pxPerIn}px`,
                  height: `${coverGeometry.frontCoverRect.height * pxPerIn}px`,
                }}
              >
                {showGuideLabels && (
                  <span className="absolute top-1 left-2 text-[9px] font-semibold uppercase tracking-wider text-[#7A5EA8] bg-white/80 px-1.5 py-0.5 rounded">
                    Front Cover Trim
                  </span>
                )}
              </div>
            )}

            {/* Spine & Hardcover Hinge Zones */}
            {showGuides && coverGeometry.leftHingeRect && (
              <div
                className="absolute bg-[#D03A87]/12 border-x border-dotted border-[#D03A87]"
                style={{
                  left: `${coverGeometry.leftHingeRect.x * pxPerIn}px`,
                  top: `${coverGeometry.leftHingeRect.y * pxPerIn}px`,
                  width: `${coverGeometry.leftHingeRect.width * pxPerIn}px`,
                  height: `${coverGeometry.leftHingeRect.height * pxPerIn}px`,
                }}
              />
            )}
            {showGuides && coverGeometry.rightHingeRect && (
              <div
                className="absolute bg-[#D03A87]/12 border-x border-dotted border-[#D03A87]"
                style={{
                  left: `${coverGeometry.rightHingeRect.x * pxPerIn}px`,
                  top: `${coverGeometry.rightHingeRect.y * pxPerIn}px`,
                  width: `${coverGeometry.rightHingeRect.width * pxPerIn}px`,
                  height: `${coverGeometry.rightHingeRect.height * pxPerIn}px`,
                }}
              />
            )}
            {showGuides && coverGeometry.spineRect && (
              <div
                className="absolute bg-[#DDD1F0]/22 border-x border-dashed border-[#7A5EA8]"
                style={{
                  left: `${coverGeometry.spineRect.x * pxPerIn}px`,
                  top: `${coverGeometry.spineRect.y * pxPerIn}px`,
                  width: `${coverGeometry.spineRect.width * pxPerIn}px`,
                  height: `${coverGeometry.spineRect.height * pxPerIn}px`,
                }}
              >
                {showGuideLabels && coverGeometry.spineRect.width * pxPerIn >= 16 && (
                  <div className="w-full h-full flex items-center justify-center">
                    <span
                      className="text-[9px] font-semibold uppercase tracking-widest text-[#654C8B] whitespace-nowrap"
                      style={{ writingMode: 'vertical-rl' }}
                    >
                      Spine ({coverGeometry.spineWidthIn.toFixed(3)}")
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Safe Zones */}
            {showSafeZones && (
              <>
                <div
                  className="absolute border border-dashed border-[#4D8B6F]"
                  style={{
                    left: `${coverGeometry.frontSafeRect.x * pxPerIn}px`,
                    top: `${coverGeometry.frontSafeRect.y * pxPerIn}px`,
                    width: `${coverGeometry.frontSafeRect.width * pxPerIn}px`,
                    height: `${coverGeometry.frontSafeRect.height * pxPerIn}px`,
                  }}
                />
                {coverGeometry.backSafeRect && (
                  <div
                    className="absolute border border-dashed border-[#4D8B6F]"
                    style={{
                      left: `${coverGeometry.backSafeRect.x * pxPerIn}px`,
                      top: `${coverGeometry.backSafeRect.y * pxPerIn}px`,
                      width: `${coverGeometry.backSafeRect.width * pxPerIn}px`,
                      height: `${coverGeometry.backSafeRect.height * pxPerIn}px`,
                    }}
                  />
                )}
              </>
            )}

            {/* Official 2.0" x 1.2" Barcode Zone on Back Cover */}
            {showBarcodeZone && coverGeometry.barcodeRect && (
              <div
                className="absolute rounded-md bg-white/85 border-2 border-dashed border-[#B3204F] flex flex-col items-center justify-center text-center p-1"
                style={{
                  left: `${coverGeometry.barcodeRect.x * pxPerIn}px`,
                  top: `${coverGeometry.barcodeRect.y * pxPerIn}px`,
                  width: `${coverGeometry.barcodeRect.width * pxPerIn}px`,
                  height: `${coverGeometry.barcodeRect.height * pxPerIn}px`,
                }}
              >
                <span className="text-[9px] font-bold uppercase tracking-wider text-[#B3204F]">
                  KDP Barcode Zone
                </span>
                <span className="text-[8px] text-[#6C556B]">Keep text clear (2.0" × 1.2")</span>
              </div>
            )}
          </div>
        )}

        {/* Interior Page Guides Overlay (Bleed + Gutter/Outside/Top/Bottom Margins) */}
        {!previewMode && interiorMargins && (showGuides || showSafeZones || showBleed) && (
          <div className="pointer-events-none absolute inset-0 z-20">
            {showBleed && interiorMargins.bleed && (
              <div
                className="absolute inset-0"
                style={{
                  borderTop: `${0.125 * pxPerIn}px solid rgba(208, 58, 135, 0.14)`,
                  borderBottom: `${0.125 * pxPerIn}px solid rgba(208, 58, 135, 0.14)`,
                  borderRight:
                    interiorMargins.isRightPage !== false
                      ? `${0.125 * pxPerIn}px solid rgba(208, 58, 135, 0.14)`
                      : 'none',
                  borderLeft:
                    interiorMargins.isRightPage === false
                      ? `${0.125 * pxPerIn}px solid rgba(208, 58, 135, 0.14)`
                      : 'none',
                }}
              />
            )}
            {showSafeZones && (
              <div
                className="absolute border border-dashed border-[#4D8B6F]"
                style={{
                  left: `${
                    (interiorMargins.isRightPage === false
                      ? interiorMargins.outside + (interiorMargins.bleed ? 0.125 : 0)
                      : interiorMargins.inside) * pxPerIn
                  }px`,
                  right: `${
                    (interiorMargins.isRightPage === false
                      ? interiorMargins.inside
                      : interiorMargins.outside + (interiorMargins.bleed ? 0.125 : 0)) * pxPerIn
                  }px`,
                  top: `${(interiorMargins.top + (interiorMargins.bleed ? 0.125 : 0)) * pxPerIn}px`,
                  bottom: `${(interiorMargins.bottom + (interiorMargins.bleed ? 0.125 : 0)) * pxPerIn}px`,
                }}
              >
                {showGuideLabels && (
                  <span className="absolute top-1 left-2 text-[9px] font-semibold text-[#2F6F51] bg-white/80 px-1.5 py-0.5 rounded">
                    Print-Safe Margins
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
