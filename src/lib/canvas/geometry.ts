import type { CanvasLayer } from '../../types/studio';

export interface GuideTarget {
  axis: 'x' | 'y';
  valueIn: number;
  label?: string;
}

export interface SnapResult {
  x: number;
  y: number;
  snappedX?: number;
  snappedY?: number;
}

export function roundIn(val: number): number {
  return Number(val.toFixed(3));
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Computes smart snap-to-guides coordinates for a dragged layer against canvas guides & sibling layers.
 */
export function snapLayerPosition(params: {
  x: number;
  y: number;
  width: number;
  height: number;
  guides: GuideTarget[];
  siblings: CanvasLayer[];
  thresholdIn?: number;
}): SnapResult {
  const threshold = params.thresholdIn ?? 0.08;
  const xTargets: number[] = [];
  const yTargets: number[] = [];

  for (const g of params.guides) {
    if (g.axis === 'x') xTargets.push(g.valueIn);
    else yTargets.push(g.valueIn);
  }
  for (const s of params.siblings) {
    if (!s.visible || s.type === 'background') continue;
    xTargets.push(s.x, s.x + s.width / 2, s.x + s.width);
    yTargets.push(s.y, s.y + s.height / 2, s.y + s.height);
  }

  let bestX = params.x;
  let snappedX: number | undefined;
  let bestXDist = threshold;

  const myXPoints = [
    { offset: 0, pos: params.x },
    { offset: params.width / 2, pos: params.x + params.width / 2 },
    { offset: params.width, pos: params.x + params.width },
  ];

  for (const t of xTargets) {
    for (const pt of myXPoints) {
      const dist = Math.abs(pt.pos - t);
      if (dist < bestXDist) {
        bestXDist = dist;
        bestX = t - pt.offset;
        snappedX = t;
      }
    }
  }

  let bestY = params.y;
  let snappedY: number | undefined;
  let bestYDist = threshold;

  const myYPoints = [
    { offset: 0, pos: params.y },
    { offset: params.height / 2, pos: params.y + params.height / 2 },
    { offset: params.height, pos: params.y + params.height },
  ];

  for (const t of yTargets) {
    for (const pt of myYPoints) {
      const dist = Math.abs(pt.pos - t);
      if (dist < bestYDist) {
        bestYDist = dist;
        bestY = t - pt.offset;
        snappedY = t;
      }
    }
  }

  return {
    x: roundIn(bestX),
    y: roundIn(bestY),
    snappedX,
    snappedY,
  };
}

export type AlignCommand = 'left' | 'center-h' | 'right' | 'top' | 'middle-v' | 'bottom';

/**
 * Aligns selected layers cleanly within a reference rectangle (e.g. full page or front cover safe rect).
 */
export function alignLayersInRect(
  layers: CanvasLayer[],
  selectedIds: Set<string>,
  command: AlignCommand,
  rect: { x: number; y: number; width: number; height: number }
): CanvasLayer[] {
  return layers.map((layer) => {
    if (!selectedIds.has(layer.id) || layer.locked) return layer;
    switch (command) {
      case 'left':
        return { ...layer, x: roundIn(rect.x) };
      case 'center-h':
        return { ...layer, x: roundIn(rect.x + (rect.width - layer.width) / 2) };
      case 'right':
        return { ...layer, x: roundIn(rect.x + rect.width - layer.width) };
      case 'top':
        return { ...layer, y: roundIn(rect.y) };
      case 'middle-v':
        return { ...layer, y: roundIn(rect.y + (rect.height - layer.height) / 2) };
      case 'bottom':
        return { ...layer, y: roundIn(rect.y + rect.height - layer.height) };
      default:
        return layer;
    }
  });
}

export function reorderLayer(
  layers: CanvasLayer[],
  layerId: string,
  direction: 'front' | 'forward' | 'backward' | 'back'
): CanvasLayer[] {
  const idx = layers.findIndex((l) => l.id === layerId);
  if (idx === -1) return layers;
  const copy = [...layers];
  const [item] = copy.splice(idx, 1);

  if (direction === 'front') {
    copy.push(item);
  } else if (direction === 'back') {
    copy.unshift(item);
  } else if (direction === 'forward') {
    copy.splice(Math.min(copy.length, idx + 1), 0, item);
  } else {
    copy.splice(Math.max(0, idx - 1), 0, item);
  }
  return copy;
}

export function groupSelectedLayers(layers: CanvasLayer[], selectedIds: Set<string>): CanvasLayer[] {
  if (selectedIds.size < 2) return layers;
  const groupId = `grp-${crypto.randomUUID().slice(0, 8)}`;
  return layers.map((l) => (selectedIds.has(l.id) ? { ...l, groupId } : l));
}

export function ungroupSelectedLayers(layers: CanvasLayer[], selectedIds: Set<string>): CanvasLayer[] {
  const affectedGroups = new Set(
    layers.filter((l) => selectedIds.has(l.id) && l.groupId).map((l) => l.groupId!)
  );
  if (affectedGroups.size === 0) return layers;
  return layers.map((l) => (l.groupId && affectedGroups.has(l.groupId) ? { ...l, groupId: undefined } : l));
}

export function duplicateSelectedLayers(
  layers: CanvasLayer[],
  selectedIds: Set<string>
): { layers: CanvasLayer[]; newIds: string[] } {
  const newLayers: CanvasLayer[] = [];
  const newIds: string[] = [];
  const groupMap = new Map<string, string>();

  for (const layer of layers) {
    if (!selectedIds.has(layer.id)) continue;
    let nextGroupId = layer.groupId;
    if (nextGroupId) {
      if (!groupMap.has(nextGroupId)) {
        groupMap.set(nextGroupId, `grp-${crypto.randomUUID().slice(0, 8)}`);
      }
      nextGroupId = groupMap.get(nextGroupId);
    }
    const clone: CanvasLayer = {
      ...structuredClone(layer),
      id: crypto.randomUUID(),
      name: `${layer.name} Copy`,
      x: roundIn(layer.x + 0.2),
      y: roundIn(layer.y + 0.2),
      locked: false,
      groupId: nextGroupId,
    };
    newLayers.push(clone);
    newIds.push(clone.id);
  }

  return {
    layers: [...layers, ...newLayers],
    newIds,
  };
}

/**
 * Expands selection to include group mates when selecting a grouped layer.
 */
export function resolveGroupedSelection(layers: CanvasLayer[], clickedId: string, additive: boolean, current: Set<string>): Set<string> {
  const target = layers.find((l) => l.id === clickedId);
  if (!target) return current;
  const members = target.groupId
    ? layers.filter((l) => l.groupId === target.groupId).map((l) => l.id)
    : [clickedId];

  if (!additive) {
    return new Set(members);
  }
  const next = new Set(current);
  const alreadySelected = members.every((id) => next.has(id));
  if (alreadySelected) {
    for (const id of members) next.delete(id);
  } else {
    for (const id of members) next.add(id);
  }
  return next;
}
