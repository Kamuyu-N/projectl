import React from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Group,
  Ungroup,
  Type,
  Image as ImageIcon,
  Shapes,
  Sparkles,
  PaintBucket,
} from 'lucide-react';
import type { CanvasLayer } from '../../types/studio';
import { StudioButton } from '../ui/Primitives';

function LayerTypeIcon({ type }: { type: CanvasLayer['type'] }) {
  switch (type) {
    case 'text':
      return <Type className="w-3.5 h-3.5 text-[var(--studio-rose)]" />;
    case 'image':
      return <ImageIcon className="w-3.5 h-3.5 text-[var(--studio-lilac-deep)]" />;
    case 'shape':
      return <Shapes className="w-3.5 h-3.5 text-[var(--studio-rose)]" />;
    case 'decorative':
      return <Sparkles className="w-3.5 h-3.5 text-[var(--studio-lilac-deep)]" />;
    case 'background':
      return <PaintBucket className="w-3.5 h-3.5 text-[var(--studio-plum-muted)]" />;
  }
}

export function LayerPanel({
  layers,
  selectedIds,
  onSelect,
  onToggleLock,
  onToggleVisible,
  onMove,
  onDuplicate,
  onDelete,
  onGroup,
  onUngroup,
}: {
  layers: CanvasLayer[];
  selectedIds: Set<string>;
  onSelect: (id: string, additive: boolean) => void;
  onToggleLock: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onMove: (id: string, direction: 'front' | 'forward' | 'backward' | 'back') => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onGroup: () => void;
  onUngroup: () => void;
}) {
  // Show top-most rendered layer first
  const reversed = [...layers].reverse();
  const hasGroupInSelection = layers.some((l) => selectedIds.has(l.id) && Boolean(l.groupId));

  return (
    <div className="flex flex-col h-full">
      <div className="px-3.5 py-3 border-b border-[var(--studio-border-pink)] flex items-center justify-between gap-2 bg-[var(--studio-cream)]">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--studio-plum)]">
          Layers ({layers.length})
        </span>
        <div className="flex items-center gap-1">
          <StudioButton
            variant="ghost"
            size="sm"
            disabled={selectedIds.size < 2}
            onClick={onGroup}
            title="Group selected layers (Shift+click to multi-select)"
            className="!px-2 !min-h-[30px]"
          >
            <Group className="w-3.5 h-3.5" />
          </StudioButton>
          <StudioButton
            variant="ghost"
            size="sm"
            disabled={!hasGroupInSelection}
            onClick={onUngroup}
            title="Ungroup selected layers"
            className="!px-2 !min-h-[30px]"
          >
            <Ungroup className="w-3.5 h-3.5" />
          </StudioButton>
          <StudioButton
            variant="ghost"
            size="sm"
            disabled={selectedIds.size === 0}
            onClick={onDuplicate}
            title="Duplicate selected"
            className="!px-2 !min-h-[30px]"
          >
            <Copy className="w-3.5 h-3.5" />
          </StudioButton>
          <StudioButton
            variant="ghost"
            size="sm"
            disabled={selectedIds.size === 0}
            onClick={onDelete}
            title="Delete selected"
            className="!px-2 !min-h-[30px] text-[var(--status-fail-text)]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </StudioButton>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {reversed.length === 0 ? (
          <div className="text-center py-8 px-3 text-xs text-[var(--studio-plum-muted)]">
            No layers yet. Add artwork, text, shapes, or decorative elements from the toolbar.
          </div>
        ) : (
          reversed.map((layer, revIdx) => {
            const isSelected = selectedIds.has(layer.id);
            const isTop = revIdx === 0;
            const isBottom = revIdx === reversed.length - 1;

            return (
              <div
                key={layer.id}
                onClick={(e) => onSelect(layer.id, e.shiftKey)}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--studio-blush)] border-[var(--studio-pink-strong)] text-[var(--studio-plum)] font-medium'
                    : 'bg-white border-[var(--studio-border-pink)] hover:bg-[var(--studio-bg-soft)] text-[var(--studio-plum-secondary)]'
                } ${!layer.visible ? 'opacity-55' : ''}`}
              >
                <LayerTypeIcon type={layer.type} />
                <div className="flex-1 min-w-0">
                  <div className="truncate">{layer.name}</div>
                  {layer.groupId && (
                    <span className="text-[10px] text-[var(--studio-lilac-deep)]">
                      Group {layer.groupId.slice(-4)}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    disabled={isTop}
                    onClick={() => onMove(layer.id, 'forward')}
                    aria-label="Bring layer forward"
                    title="Bring forward"
                    className="p-1 rounded-lg hover:bg-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBottom}
                    onClick={() => onMove(layer.id, 'backward')}
                    aria-label="Send layer backward"
                    title="Send backward"
                    className="p-1 rounded-lg hover:bg-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLock(layer.id)}
                    aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
                    title={layer.locked ? 'Unlock layer' : 'Lock layer'}
                    className={`p-1 rounded-lg hover:bg-white cursor-pointer ${
                      layer.locked ? 'text-[var(--studio-rose)]' : ''
                    }`}
                  >
                    {layer.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleVisible(layer.id)}
                    aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
                    title={layer.visible ? 'Hide layer' : 'Show layer'}
                    className="p-1 rounded-lg hover:bg-white cursor-pointer"
                  >
                    {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="px-3 py-2 border-t border-[var(--studio-border-pink)] text-[10px] text-[var(--studio-plum-muted)] bg-[var(--studio-bg-soft)]">
        Tip: Hold Shift + tap layers to multi-select &amp; group. Every layer stays independently editable.
      </div>
    </div>
  );
}
