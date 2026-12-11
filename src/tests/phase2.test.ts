import { describe, it, expect } from 'vitest';
import {
  alignLayersInRect,
  duplicateSelectedLayers,
  groupSelectedLayers,
  reorderLayer,
  resolveGroupedSelection,
  snapLayerPosition,
  ungroupSelectedLayers,
} from '../lib/canvas/geometry';
import { ALL_FONT_CATEGORIES, BUNDLED_STUDIO_FONTS } from '../lib/fonts/catalog';
import type { CanvasLayer, TextLayer } from '../types/studio';

describe('Phase 2 — Book Designer Layer Operations & Multi-Font Typography Studio', () => {
  const sampleLayers: CanvasLayer[] = [
    {
      id: 't1',
      name: 'Title',
      type: 'text',
      x: 1,
      y: 1,
      width: 4,
      height: 1,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      text: 'Peony Journal',
      fontFamily: 'Playfair Display',
      fontSize: 36,
      fontWeight: 700,
      fontStyle: 'normal',
      color: '#3E2A3D',
      textAlign: 'center',
      verticalAlign: 'middle',
      letterSpacing: 0.02,
      lineHeight: 1.2,
      role: 'title',
    },
    {
      id: 't2',
      name: 'Subtitle',
      type: 'text',
      x: 1,
      y: 2.2,
      width: 4,
      height: 0.6,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      text: 'Mindful Mornings',
      runs: [
        { id: 'r1', text: 'Mindful ', fontFamily: 'Dancing Script', color: '#C85F85' },
        { id: 'r2', text: 'Mornings', fontFamily: 'Cormorant Garamond', fontStyle: 'italic' },
      ],
      fontFamily: 'Dancing Script',
      fontSize: 22,
      fontWeight: 400,
      fontStyle: 'normal',
      color: '#C85F85',
      textAlign: 'center',
      verticalAlign: 'middle',
      letterSpacing: 0.01,
      lineHeight: 1.3,
      role: 'subtitle',
    },
    {
      id: 's1',
      name: 'Card',
      type: 'shape',
      shapeKind: 'rounded-rect',
      x: 0.5,
      y: 0.5,
      width: 5,
      height: 3,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      fill: '#FCEBF1',
      stroke: '#E489A8',
      strokeWidth: 1,
      borderRadius: 0.2,
    },
  ];

  it('supports grouping, grouped selection, ungrouping, layer ordering, alignment, snapping, and duplication', () => {
    const grouped = groupSelectedLayers(sampleLayers, new Set(['t1', 't2']));
    const t1Group = grouped.find((l) => l.id === 't1')?.groupId;
    const t2Group = grouped.find((l) => l.id === 't2')?.groupId;
    expect(t1Group).toBeDefined();
    expect(t1Group).toBe(t2Group);

    const sel = resolveGroupedSelection(grouped, 't1', false, new Set());
    expect(sel.has('t1')).toBe(true);
    expect(sel.has('t2')).toBe(true);

    const ungrouped = ungroupSelectedLayers(grouped, sel);
    expect(ungrouped.find((l) => l.id === 't1')?.groupId).toBeUndefined();

    const reordered = reorderLayer(sampleLayers, 't1', 'front');
    expect(reordered[reordered.length - 1].id).toBe('t1');

    const aligned = alignLayersInRect(sampleLayers, new Set(['t1']), 'center-h', {
      x: 0,
      y: 0,
      width: 6,
      height: 9,
    });
    expect(aligned.find((l) => l.id === 't1')?.x).toBe(1);

    const snapped = snapLayerPosition({
      x: 0.96,
      y: 4.02,
      width: 4,
      height: 1,
      guides: [{ axis: 'x', valueIn: 3 }],
      siblings: [],
    });
    expect(snapped.x).toBe(1);
    expect(snapped.snappedX).toBe(3);

    const dup = duplicateSelectedLayers(sampleLayers, new Set(['t2']));
    expect(dup.layers.length).toBe(4);
    const copiedText = dup.layers.find((l) => l.id === dup.newIds[0]) as TextLayer;
    expect(copiedText.runs?.length).toBe(2);
    expect(copiedText.text).toBe('Mindful Mornings');
  });

  it('covers all 12 required commercial-safe font categories with embeddable TTF paths', () => {
    for (const category of ALL_FONT_CATEGORIES) {
      const matching = BUNDLED_STUDIO_FONTS.filter((f) => f.categories.includes(category));
      expect(matching.length).toBeGreaterThan(0);
    }
    for (const font of BUNDLED_STUDIO_FONTS) {
      expect(font.commercialSafe).toBe(true);
      expect(font.embeddable).toBe(true);
      expect(font.variants.length).toBeGreaterThan(0);
      for (const v of font.variants) {
        expect(v.ttfPath.endsWith('.ttf')).toBe(true);
      }
    }
  });
});
