import type { CanvasLayer, InteriorMargins, InteriorPage } from '../../types/studio';
import { roundIn } from './geometry';

export interface BuiltInInteriorTemplate {
  id: InteriorPage['templateKind'];
  name: string;
  category: 'General' | 'Journal & Planner' | 'Coloring Book' | 'Illustrated Book';
  description: string;
  backgroundColor: string;
  showPageNumberDefault: boolean;
  buildLayers: (params: {
    pageWidthIn: number;
    pageHeightIn: number;
    margins: InteriorMargins;
    bleed: boolean;
    isRightPage: boolean;
  }) => CanvasLayer[];
}

function computeSafeContentBox(params: {
  pageWidthIn: number;
  pageHeightIn: number;
  margins: InteriorMargins;
  bleed: boolean;
  isRightPage: boolean;
}) {
  const b = params.bleed ? 0.125 : 0;
  const left = params.isRightPage ? params.margins.inside : params.margins.outside + b;
  const right = params.isRightPage ? params.margins.outside + b : params.margins.inside;
  const top = params.margins.top + b;
  const bottom = params.margins.bottom + b;

  return {
    x: roundIn(left),
    y: roundIn(top),
    width: roundIn(Math.max(1.5, params.pageWidthIn - left - right)),
    height: roundIn(Math.max(2.0, params.pageHeightIn - top - bottom)),
  };
}

export const BUILTIN_INTERIOR_TEMPLATES: BuiltInInteriorTemplate[] = [
  {
    id: 'blank',
    name: 'Blank Page',
    category: 'General',
    description: 'Clean white page with zero automatic content — ideal for custom layouts or coloring book backing pages.',
    backgroundColor: '#FFFFFF',
    showPageNumberDefault: false,
    buildLayers: () => [],
  },
  {
    id: 'lined-journal',
    name: 'Lined Journal Page',
    category: 'Journal & Planner',
    description: 'Editorial date heading, floral accent divider, and evenly spaced soft plum-gray writing lines.',
    backgroundColor: '#FFFFFF',
    showPageNumberDefault: true,
    buildLayers: (p) => {
      const box = computeSafeContentBox(p);
      return [
        {
          id: crypto.randomUUID(),
          name: 'Date Heading',
          type: 'text',
          role: 'heading',
          x: box.x,
          y: box.y,
          width: box.width,
          height: 0.42,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          text: 'Date: ______________________________',
          fontFamily: 'Cormorant Garamond',
          fontSize: 13,
          fontWeight: 600,
          fontStyle: 'italic',
          color: '#5C445B',
          textAlign: 'left',
          verticalAlign: 'middle',
          letterSpacing: 0.02,
          lineHeight: 1.2,
        },
        {
          id: crypto.randomUUID(),
          name: 'Floral Accent Divider',
          type: 'decorative',
          decorativeKind: 'divider-floral',
          x: roundIn(box.x + box.width * 0.15),
          y: roundIn(box.y + 0.44),
          width: roundIn(box.width * 0.7),
          height: 0.28,
          rotation: 0,
          opacity: 0.9,
          locked: false,
          visible: true,
          color: '#C85F85',
          secondaryColor: '#DDD1F0',
          strokeWidth: 1.1,
        },
        {
          id: crypto.randomUUID(),
          name: 'Journal Writing Lines',
          type: 'decorative',
          decorativeKind: 'writing-lines',
          x: box.x,
          y: roundIn(box.y + 0.78),
          width: box.width,
          height: roundIn(Math.max(1.5, box.height - 1.0)),
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          color: '#B8A7B8',
          strokeWidth: 0.8,
          spacingIn: 0.31,
        },
      ];
    },
  },
  {
    id: 'dot-grid',
    name: 'Bullet Dot Grid',
    category: 'Journal & Planner',
    description: 'Precision 5mm (0.20") dotted grid aligned strictly inside KDP print-safe margins.',
    backgroundColor: '#FFFFFF',
    showPageNumberDefault: true,
    buildLayers: (p) => {
      const box = computeSafeContentBox(p);
      return [
        {
          id: crypto.randomUUID(),
          name: '5mm Dot Grid',
          type: 'decorative',
          decorativeKind: 'dot-grid',
          x: box.x,
          y: box.y,
          width: box.width,
          height: roundIn(Math.max(1.5, box.height - 0.25)),
          rotation: 0,
          opacity: 0.85,
          locked: false,
          visible: true,
          color: '#9C889C',
          strokeWidth: 0.9,
          spacingIn: 0.2,
        },
      ];
    },
  },
  {
    id: 'daily-planner',
    name: 'Daily Feminine Planner',
    category: 'Journal & Planner',
    description: 'Soft pill header, Top Priorities checkboxes, Daily Notes writing lines, and an Evening Reflection box.',
    backgroundColor: '#FFFFFF',
    showPageNumberDefault: true,
    buildLayers: (p) => {
      const box = computeSafeContentBox(p);
      const colGap = 0.22;
      const halfW = roundIn((box.width - colGap) / 2);
      const midH = roundIn(box.height * 0.56);
      return [
        {
          id: crypto.randomUUID(),
          name: 'Daily Header Pill',
          type: 'decorative',
          decorativeKind: 'header-banner',
          labelText: 'DAILY PLANNER  ·  DATE: __________',
          x: box.x,
          y: box.y,
          width: box.width,
          height: 0.45,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          color: '#6C556B',
          secondaryColor: '#F7EBF1',
          strokeWidth: 1.1,
        },
        {
          id: crypto.randomUUID(),
          name: 'Priorities Heading',
          type: 'text',
          role: 'heading',
          x: box.x,
          y: roundIn(box.y + 0.6),
          width: halfW,
          height: 0.34,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          text: 'Top Priorities',
          fontFamily: 'Playfair Display',
          fontSize: 12,
          fontWeight: 700,
          fontStyle: 'normal',
          color: '#3E2A3D',
          textAlign: 'left',
          verticalAlign: 'middle',
          letterSpacing: 0.02,
          lineHeight: 1.2,
        },
        {
          id: crypto.randomUUID(),
          name: 'Priority Checkboxes',
          type: 'decorative',
          decorativeKind: 'checkbox-list',
          x: box.x,
          y: roundIn(box.y + 0.98),
          width: halfW,
          height: roundIn(midH - 0.5),
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          color: '#7E657E',
          secondaryColor: '#FCEBF1',
          strokeWidth: 1.0,
          spacingIn: 0.36,
        },
        {
          id: crypto.randomUUID(),
          name: 'Schedule Heading',
          type: 'text',
          role: 'heading',
          x: roundIn(box.x + halfW + colGap),
          y: roundIn(box.y + 0.6),
          width: halfW,
          height: 0.34,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          text: 'Notes & Schedule',
          fontFamily: 'Playfair Display',
          fontSize: 12,
          fontWeight: 700,
          fontStyle: 'normal',
          color: '#3E2A3D',
          textAlign: 'left',
          verticalAlign: 'middle',
          letterSpacing: 0.02,
          lineHeight: 1.2,
        },
        {
          id: crypto.randomUUID(),
          name: 'Schedule Lines',
          type: 'decorative',
          decorativeKind: 'writing-lines',
          x: roundIn(box.x + halfW + colGap),
          y: roundIn(box.y + 0.98),
          width: halfW,
          height: roundIn(midH - 0.5),
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          color: '#B8A7B8',
          strokeWidth: 0.8,
          spacingIn: 0.34,
        },
        {
          id: crypto.randomUUID(),
          name: 'Gratitude & Reflection Box',
          type: 'decorative',
          decorativeKind: 'reflection-box',
          labelText: 'Evening Gratitude & Wins',
          x: box.x,
          y: roundIn(box.y + midH + 0.65),
          width: box.width,
          height: roundIn(Math.max(1.1, box.height - midH - 0.9)),
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          color: '#8D6E96',
          secondaryColor: '#F3EEFB',
          strokeWidth: 1.1,
        },
      ];
    },
  },
  {
    id: 'reflection-prompt',
    name: 'Guided Reflection Prompt',
    category: 'Journal & Planner',
    description: 'Editable inspirational prompt text, soft reflection frame, and ruled writing space.',
    backgroundColor: '#FFFFFF',
    showPageNumberDefault: true,
    buildLayers: (p) => {
      const box = computeSafeContentBox(p);
      return [
        {
          id: crypto.randomUUID(),
          name: 'Section Heading',
          type: 'text',
          role: 'heading',
          x: box.x,
          y: box.y,
          width: box.width,
          height: 0.45,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          text: 'Mindful Reflection',
          fontFamily: 'Dancing Script',
          fontSize: 22,
          fontWeight: 700,
          fontStyle: 'normal',
          color: '#8D5878',
          textAlign: 'center',
          verticalAlign: 'middle',
          letterSpacing: 0.01,
          lineHeight: 1.2,
        },
        {
          id: crypto.randomUUID(),
          name: 'Prompt Card',
          type: 'shape',
          shapeKind: 'rounded-rect',
          x: box.x,
          y: roundIn(box.y + 0.52),
          width: box.width,
          height: 1.05,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          fill: '#FDF6F9',
          stroke: '#E4C2D2',
          strokeWidth: 1,
          borderRadius: 0.16,
        },
        {
          id: crypto.randomUUID(),
          name: 'Prompt Text',
          type: 'text',
          role: 'prompt',
          x: roundIn(box.x + 0.2),
          y: roundIn(box.y + 0.62),
          width: roundIn(box.width - 0.4),
          height: 0.85,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          text: 'What gentle moment brought you peace today, and how can you carry that energy into tomorrow?',
          fontFamily: 'Lora',
          fontSize: 11.5,
          fontWeight: 400,
          fontStyle: 'italic',
          color: '#3E2A3D',
          textAlign: 'center',
          verticalAlign: 'middle',
          letterSpacing: 0.01,
          lineHeight: 1.5,
        },
        {
          id: crypto.randomUUID(),
          name: 'Reflection Writing Lines',
          type: 'decorative',
          decorativeKind: 'writing-lines',
          x: box.x,
          y: roundIn(box.y + 1.75),
          width: box.width,
          height: roundIn(Math.max(1.5, box.height - 2.0)),
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          color: '#B8A7B8',
          strokeWidth: 0.8,
          spacingIn: 0.32,
        },
      ];
    },
  },
  {
    id: 'coloring-page',
    name: 'Coloring Book Illustration Page',
    category: 'Coloring Book',
    description: 'Pure white background with crisp black print-safe frame ready for your B&W coloring artwork.',
    backgroundColor: '#FFFFFF',
    showPageNumberDefault: false,
    buildLayers: (p) => {
      const box = computeSafeContentBox(p);
      return [
        {
          id: crypto.randomUUID(),
          name: 'Coloring Print-Safe Frame',
          type: 'shape',
          shapeKind: 'frame',
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          fill: 'transparent',
          stroke: '#1F1F1F',
          strokeWidth: 1.5,
          borderRadius: 0.1,
        },
      ];
    },
  },
  {
    id: 'illustrated-story',
    name: 'Illustrated Book Page (Art + Story)',
    category: 'Illustrated Book',
    description: 'Upper illustration frame paired with a consistently placed editorial story caption block below.',
    backgroundColor: '#FFFFFF',
    showPageNumberDefault: true,
    buildLayers: (p) => {
      const box = computeSafeContentBox(p);
      const artH = roundIn(box.height * 0.62);
      return [
        {
          id: crypto.randomUUID(),
          name: 'Illustration Placeholder Frame',
          type: 'shape',
          shapeKind: 'rounded-rect',
          x: box.x,
          y: box.y,
          width: box.width,
          height: artH,
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          fill: '#FDF8FA',
          stroke: '#E5DCF4',
          strokeWidth: 1.2,
          borderRadius: 0.16,
        },
        {
          id: crypto.randomUUID(),
          name: 'Story Narrative Text',
          type: 'text',
          role: 'body',
          x: roundIn(box.x + 0.15),
          y: roundIn(box.y + artH + 0.28),
          width: roundIn(box.width - 0.3),
          height: roundIn(Math.max(1.0, box.height - artH - 0.55)),
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          text: 'Write your illustrated page narrative here. Every font, size, and position remains cleanly editable.',
          fontFamily: 'Lora',
          fontSize: 13,
          fontWeight: 400,
          fontStyle: 'normal',
          color: '#3E2A3D',
          textAlign: 'center',
          verticalAlign: 'top',
          letterSpacing: 0.01,
          lineHeight: 1.6,
        },
      ];
    },
  },
];

export function createPageFromTemplate(params: {
  templateId: InteriorPage['templateKind'];
  title: string;
  pageWidthIn: number;
  pageHeightIn: number;
  margins: InteriorMargins;
  bleed: boolean;
  isRightPage: boolean;
}): InteriorPage {
  const tpl =
    BUILTIN_INTERIOR_TEMPLATES.find((t) => t.id === params.templateId) ??
    BUILTIN_INTERIOR_TEMPLATES[0];

  return {
    id: crypto.randomUUID(),
    title: params.title,
    templateKind: tpl.id,
    backgroundColor: tpl.backgroundColor,
    layers: tpl.buildLayers({
      pageWidthIn: params.pageWidthIn,
      pageHeightIn: params.pageHeightIn,
      margins: params.margins,
      bleed: params.bleed,
      isRightPage: params.isRightPage,
    }),
    showPageNumber: tpl.showPageNumberDefault,
  };
}
