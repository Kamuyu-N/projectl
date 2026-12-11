import type {
  BindingType,
  BookProject,
  BookType,
  CoverType,
  InkType,
  InteriorMargins,
  PaperType,
  ProjectStatus,
} from '../../types/studio';

export interface TrimSizeSpec {
  id: string;
  label: string;
  widthIn: number;
  heightIn: number;
  category: 'Journal / Trade' | 'Workbook / Coloring' | 'Square / Children' | 'Pocket / Digest' | 'International';
  supportsPaperback: boolean;
  supportsHardcover: boolean;
  recommendedFor: BookType[];
}

/**
 * Official Amazon KDP standard print trim sizes (in inches).
 * Hardcover supported sizes follow KDP Case Laminate rules:
 * 5.5x8.5, 6x9, 6.14x9.21, 7x10, 8.25x11 (75-550 pages).
 */
export const KDP_TRIM_SIZES: TrimSizeSpec[] = [
  {
    id: '5x8',
    label: '5" × 8" (Compact Journal)',
    widthIn: 5,
    heightIn: 8,
    category: 'Pocket / Digest',
    supportsPaperback: true,
    supportsHardcover: false,
    recommendedFor: ['Journal', 'Notebook'],
  },
  {
    id: '5.5x8.5',
    label: '5.5" × 8.5" (Digest / Half Letter)',
    widthIn: 5.5,
    heightIn: 8.5,
    category: 'Pocket / Digest',
    supportsPaperback: true,
    supportsHardcover: true,
    recommendedFor: ['Journal', 'Planner', 'Notebook'],
  },
  {
    id: '6x9',
    label: '6" × 9" (US Trade — Most Popular)',
    widthIn: 6,
    heightIn: 9,
    category: 'Journal / Trade',
    supportsPaperback: true,
    supportsHardcover: true,
    recommendedFor: ['Journal', 'Planner', 'Notebook', 'Activity Book'],
  },
  {
    id: '6.14x9.21',
    label: '6.14" × 9.21" (Royal)',
    widthIn: 6.14,
    heightIn: 9.21,
    category: 'Journal / Trade',
    supportsPaperback: true,
    supportsHardcover: true,
    recommendedFor: ['Journal', 'Illustrated Book'],
  },
  {
    id: '7x10',
    label: '7" × 10" (Executive Planner)',
    widthIn: 7,
    heightIn: 10,
    category: 'Workbook / Coloring',
    supportsPaperback: true,
    supportsHardcover: true,
    recommendedFor: ['Planner', 'Activity Book', 'Journal'],
  },
  {
    id: '7.5x9.25',
    label: '7.5" × 9.25" (Composition / Study)',
    widthIn: 7.5,
    heightIn: 9.25,
    category: 'Workbook / Coloring',
    supportsPaperback: true,
    supportsHardcover: false,
    recommendedFor: ['Notebook', 'Planner', 'Journal'],
  },
  {
    id: '8x10',
    label: '8" × 10" (Illustrated & Activity)',
    widthIn: 8,
    heightIn: 10,
    category: 'Workbook / Coloring',
    supportsPaperback: true,
    supportsHardcover: false,
    recommendedFor: ['Illustrated Book', 'Activity Book', 'Coloring Book'],
  },
  {
    id: '8.25x11',
    label: '8.25" × 11" (Hardcover Workbook)',
    widthIn: 8.25,
    heightIn: 11,
    category: 'Workbook / Coloring',
    supportsPaperback: true,
    supportsHardcover: true,
    recommendedFor: ['Planner', 'Activity Book', 'Illustrated Book'],
  },
  {
    id: '8.5x8.5',
    label: '8.5" × 8.5" (Square Coloring / Story)',
    widthIn: 8.5,
    heightIn: 8.5,
    category: 'Square / Children',
    supportsPaperback: true,
    supportsHardcover: false,
    recommendedFor: ['Coloring Book', 'Illustrated Book'],
  },
  {
    id: '8.5x11',
    label: '8.5" × 11" (US Letter — Coloring & Planner)',
    widthIn: 8.5,
    heightIn: 11,
    category: 'Workbook / Coloring',
    supportsPaperback: true,
    supportsHardcover: false,
    recommendedFor: ['Coloring Book', 'Planner', 'Activity Book', 'Notebook'],
  },
  {
    id: '8.27x11.69',
    label: '8.27" × 11.69" (A4 International)',
    widthIn: 8.27,
    heightIn: 11.69,
    category: 'International',
    supportsPaperback: true,
    supportsHardcover: false,
    recommendedFor: ['Planner', 'Coloring Book', 'Notebook'],
  },
  {
    id: 'custom',
    label: 'Custom Trim Size (4"–8.5" × 6"–11.69")',
    widthIn: 6,
    heightIn: 9,
    category: 'Journal / Trade',
    supportsPaperback: true,
    supportsHardcover: false,
    recommendedFor: ['Custom'],
  },
];

export const PROJECT_STATUSES: ProjectStatus[] = [
  'Idea',
  'In Progress',
  'Design Review',
  'Compliance Check',
  'Ready for Export',
  'Published',
];

export const BOOK_TYPES: BookType[] = [
  'Journal',
  'Planner',
  'Coloring Book',
  'Activity Book',
  'Illustrated Book',
  'Notebook',
  'Custom',
];

/**
 * Official Amazon KDP paper thickness per page (in inches).
 */
export function getPaperThicknessPerPage(paperType: PaperType, inkType: InkType): number {
  if (inkType === 'premium-color') {
    return 0.002347;
  }
  if (inkType === 'standard-color') {
    return 0.002252;
  }
  return paperType === 'cream' ? 0.0025 : 0.002252;
}

/**
 * Official KDP page count limits by binding and ink type.
 */
export function getKdpPageCountLimits(
  bindingType: BindingType,
  inkType: InkType
): { min: number; max: number } {
  if (bindingType === 'ebook') {
    return { min: 1, max: 5000 };
  }
  if (bindingType === 'hardcover') {
    return { min: 75, max: 550 };
  }
  if (inkType === 'standard-color') {
    return { min: 72, max: 600 };
  }
  return { min: 24, max: 828 };
}

/**
 * Official KDP minimum gutter (inside) margin in inches based on page count.
 */
export function getMinimumGutterMarginIn(pageCount: number): number {
  if (pageCount <= 150) return 0.375;
  if (pageCount <= 300) return 0.5;
  if (pageCount <= 500) return 0.625;
  if (pageCount <= 700) return 0.75;
  return 0.875;
}

/**
 * Official KDP minimum outside/top/bottom margin in inches.
 */
export function getMinimumOutsideMarginIn(bleed: boolean): number {
  return bleed ? 0.375 : 0.25;
}

export function getRecommendedInteriorMargins(pageCount: number, bleed: boolean): InteriorMargins {
  const minGutter = getMinimumGutterMarginIn(pageCount);
  const minOuter = getMinimumOutsideMarginIn(bleed);
  return {
    inside: Number(Math.max(minGutter + 0.125, 0.5).toFixed(3)),
    outside: Number(Math.max(minOuter + 0.125, 0.5).toFixed(3)),
    top: Number(Math.max(minOuter + 0.125, 0.5).toFixed(3)),
    bottom: Number(Math.max(minOuter + 0.125, 0.5).toFixed(3)),
  };
}

export function resolveTrimDimensions(project: Pick<BookProject, 'trimSizeId' | 'customTrimWidthIn' | 'customTrimHeightIn'>): {
  widthIn: number;
  heightIn: number;
  spec: TrimSizeSpec;
} {
  const found = KDP_TRIM_SIZES.find((t) => t.id === project.trimSizeId) ?? KDP_TRIM_SIZES[2];
  if (found.id === 'custom') {
    return {
      widthIn: project.customTrimWidthIn ?? 6,
      heightIn: project.customTrimHeightIn ?? 9,
      spec: found,
    };
  }
  return {
    widthIn: found.widthIn,
    heightIn: found.heightIn,
    spec: found,
  };
}

export interface CoverGeometrySpec {
  coverType: CoverType;
  bindingType: BindingType;
  trimWidthIn: number;
  trimHeightIn: number;
  totalWidthIn: number;
  totalHeightIn: number;
  /** Bleed (paperback 0.125") or Wrap (hardcover 0.591") on each outer edge */
  outerBleedOrWrapIn: number;
  /** Safe margin inside trim/board edge (0.25" paperback, 0.25" hardcover inside board) */
  safeMarginFromTrimIn: number;
  /** Hardcover hinge width on each side of spine (0.394" for hardcover, 0 for paperback) */
  hingeWidthIn: number;
  /** Hardcover board overhang beyond trim page (0.197" W / 0.125" H approx) */
  boardOverhangWIn: number;
  boardOverhangHIn: number;
  spineWidthIn: number;
  spineAllowedText: boolean;
  spineSafeMarginIn: number;
  /** Exact rectangle zones in inches relative to full cover top-left (0, 0) */
  backCoverRect?: { x: number; y: number; width: number; height: number };
  spineRect?: { x: number; y: number; width: number; height: number };
  leftHingeRect?: { x: number; y: number; width: number; height: number };
  rightHingeRect?: { x: number; y: number; width: number; height: number };
  frontCoverRect: { x: number; y: number; width: number; height: number };
  frontSafeRect: { x: number; y: number; width: number; height: number };
  backSafeRect?: { x: number; y: number; width: number; height: number };
  spineSafeRect?: { x: number; y: number; width: number; height: number };
  /** Official 2.0" x 1.2" barcode reservation area on back cover bottom-right */
  barcodeRect?: { x: number; y: number; width: number; height: number };
  /** Target pixel dimensions at 300 DPI (or 1600x2560 for Kindle eBook) */
  targetWidthPx: number;
  targetHeightPx: number;
  targetDpi: number;
}

/**
 * Calculates exact official Amazon KDP cover dimensions and safety geometry.
 */
export function calculateKdpCoverGeometry(params: {
  coverType: CoverType;
  bindingType: BindingType;
  trimWidthIn: number;
  trimHeightIn: number;
  pageCount: number;
  paperType: PaperType;
  inkType: InkType;
}): CoverGeometrySpec {
  const { coverType, bindingType, trimWidthIn, trimHeightIn, pageCount, paperType, inkType } = params;

  // Kindle eBook front cover (1600 x 2560 ideal at 300 DPI -> 5.3333" x 8.5333")
  if (coverType === 'ebook-front' || bindingType === 'ebook') {
    const widthIn = 1600 / 300;
    const heightIn = 2560 / 300;
    const safe = 0.25;
    return {
      coverType: 'ebook-front',
      bindingType: 'ebook',
      trimWidthIn: widthIn,
      trimHeightIn: heightIn,
      totalWidthIn: widthIn,
      totalHeightIn: heightIn,
      outerBleedOrWrapIn: 0,
      safeMarginFromTrimIn: safe,
      hingeWidthIn: 0,
      boardOverhangWIn: 0,
      boardOverhangHIn: 0,
      spineWidthIn: 0,
      spineAllowedText: false,
      spineSafeMarginIn: 0,
      frontCoverRect: { x: 0, y: 0, width: widthIn, height: heightIn },
      frontSafeRect: { x: safe, y: safe, width: widthIn - safe * 2, height: heightIn - safe * 2 },
      targetWidthPx: 1600,
      targetHeightPx: 2560,
      targetDpi: 300,
    };
  }

  // Paperback front cover only (trim + 0.125" bleed on top/bottom/outer)
  if (coverType === 'paperback-front') {
    const bleed = 0.125;
    const totalWidthIn = Number((trimWidthIn + bleed * 2).toFixed(3));
    const totalHeightIn = Number((trimHeightIn + bleed * 2).toFixed(3));
    const safe = 0.25;
    return {
      coverType,
      bindingType: 'paperback',
      trimWidthIn,
      trimHeightIn,
      totalWidthIn,
      totalHeightIn,
      outerBleedOrWrapIn: bleed,
      safeMarginFromTrimIn: safe,
      hingeWidthIn: 0,
      boardOverhangWIn: 0,
      boardOverhangHIn: 0,
      spineWidthIn: 0,
      spineAllowedText: false,
      spineSafeMarginIn: 0,
      frontCoverRect: { x: bleed, y: bleed, width: trimWidthIn, height: trimHeightIn },
      frontSafeRect: {
        x: bleed + safe,
        y: bleed + safe,
        width: trimWidthIn - safe * 2,
        height: trimHeightIn - safe * 2,
      },
      targetWidthPx: Math.round(totalWidthIn * 300),
      targetHeightPx: Math.round(totalHeightIn * 300),
      targetDpi: 300,
    };
  }

  const perPage = getPaperThicknessPerPage(paperType, inkType);

  // Hardcover Case Laminate Full-Wrap Cover
  if (coverType === 'hardcover-full-wrap' || bindingType === 'hardcover') {
    const wrap = 0.591; // Official KDP 15mm wrap
    const hinge = 0.394; // Official KDP 10mm hinge per side
    const boardOverhangW = 0.197; // 5mm board overhang beyond trim width
    const boardOverhangH = 0.125; // Top/bottom board overhang per edge (~3.2mm)
    // Hardcover spine includes rigid board allowance (~0.189" base) + page block thickness
    const spineWidthIn = Number((pageCount * perPage + 0.189).toFixed(3));
    const panelBoardW = Number((trimWidthIn + boardOverhangW).toFixed(3));
    const panelBoardH = Number((trimHeightIn + boardOverhangH * 2).toFixed(3));

    const totalWidthIn = Number((wrap * 2 + panelBoardW * 2 + hinge * 2 + spineWidthIn).toFixed(3));
    const totalHeightIn = Number((wrap * 2 + panelBoardH).toFixed(3));
    const safe = 0.25;
    const spineSafeMargin = 0.0625;
    const spineAllowedText = pageCount >= 80 && spineWidthIn >= 0.35;

    const backX = wrap;
    const leftHingeX = backX + panelBoardW;
    const spineX = leftHingeX + hinge;
    const rightHingeX = spineX + spineWidthIn;
    const frontX = rightHingeX + hinge;

    // Barcode on bottom-right of back cover inside safe zone, clear of hinge
    const barcodeW = 2.0;
    const barcodeH = 1.2;
    const barcodeX = Number((leftHingeX - safe - barcodeW).toFixed(3));
    const barcodeY = Number((wrap + panelBoardH - safe - barcodeH).toFixed(3));

    return {
      coverType: 'hardcover-full-wrap',
      bindingType: 'hardcover',
      trimWidthIn,
      trimHeightIn,
      totalWidthIn,
      totalHeightIn,
      outerBleedOrWrapIn: wrap,
      safeMarginFromTrimIn: safe,
      hingeWidthIn: hinge,
      boardOverhangWIn: boardOverhangW,
      boardOverhangHIn: boardOverhangH,
      spineWidthIn,
      spineAllowedText,
      spineSafeMarginIn: spineSafeMargin,
      backCoverRect: { x: backX, y: wrap, width: panelBoardW, height: panelBoardH },
      leftHingeRect: { x: leftHingeX, y: wrap, width: hinge, height: panelBoardH },
      spineRect: { x: spineX, y: wrap, width: spineWidthIn, height: panelBoardH },
      rightHingeRect: { x: rightHingeX, y: wrap, width: hinge, height: panelBoardH },
      frontCoverRect: { x: frontX, y: wrap, width: panelBoardW, height: panelBoardH },
      backSafeRect: {
        x: backX + safe,
        y: wrap + safe,
        width: panelBoardW - safe * 2,
        height: panelBoardH - safe * 2,
      },
      frontSafeRect: {
        x: frontX + safe,
        y: wrap + safe,
        width: panelBoardW - safe * 2,
        height: panelBoardH - safe * 2,
      },
      spineSafeRect: spineAllowedText
        ? {
            x: spineX + spineSafeMargin,
            y: wrap + safe,
            width: Math.max(0.05, spineWidthIn - spineSafeMargin * 2),
            height: panelBoardH - safe * 2,
          }
        : undefined,
      barcodeRect: { x: barcodeX, y: barcodeY, width: barcodeW, height: barcodeH },
      targetWidthPx: Math.round(totalWidthIn * 300),
      targetHeightPx: Math.round(totalHeightIn * 300),
      targetDpi: 300,
    };
  }

  // Paperback Full-Wrap Cover (official KDP formula)
  const bleed = 0.125;
  const spineWidthIn = Number((pageCount * perPage).toFixed(3));
  const totalWidthIn = Number((bleed + trimWidthIn + spineWidthIn + trimWidthIn + bleed).toFixed(3));
  const totalHeightIn = Number((bleed + trimHeightIn + bleed).toFixed(3));
  const safe = 0.25;
  const spineSafeMargin = 0.0625;
  // Official KDP rule: books must have >79 pages (at least 80 pages) for spine text
  const spineAllowedText = pageCount >= 80 && spineWidthIn > spineSafeMargin * 2 + 0.05;

  const backX = bleed;
  const spineX = bleed + trimWidthIn;
  const frontX = spineX + spineWidthIn;

  // Barcode: 2.0" W x 1.2" H at lower-right of back cover, 0.25" from bottom trim and 0.25" from spine
  const barcodeW = 2.0;
  const barcodeH = 1.2;
  const barcodeX = Number((spineX - 0.25 - barcodeW).toFixed(3));
  const barcodeY = Number((bleed + trimHeightIn - 0.25 - barcodeH).toFixed(3));

  return {
    coverType: 'paperback-full-wrap',
    bindingType: 'paperback',
    trimWidthIn,
    trimHeightIn,
    totalWidthIn,
    totalHeightIn,
    outerBleedOrWrapIn: bleed,
    safeMarginFromTrimIn: safe,
    hingeWidthIn: 0,
    boardOverhangWIn: 0,
    boardOverhangHIn: 0,
    spineWidthIn,
    spineAllowedText,
    spineSafeMarginIn: spineSafeMargin,
    backCoverRect: { x: backX, y: bleed, width: trimWidthIn, height: trimHeightIn },
    spineRect: { x: spineX, y: bleed, width: spineWidthIn, height: trimHeightIn },
    frontCoverRect: { x: frontX, y: bleed, width: trimWidthIn, height: trimHeightIn },
    backSafeRect: {
      x: backX + safe,
      y: bleed + safe,
      width: trimWidthIn - safe * 2,
      height: trimHeightIn - safe * 2,
    },
    frontSafeRect: {
      x: frontX + safe,
      y: bleed + safe,
      width: trimWidthIn - safe * 2,
      height: trimHeightIn - safe * 2,
    },
    spineSafeRect: spineAllowedText
      ? {
          x: spineX + spineSafeMargin,
          y: bleed + safe,
          width: Math.max(0.05, spineWidthIn - spineSafeMargin * 2),
          height: trimHeightIn - safe * 2,
        }
      : undefined,
    barcodeRect: { x: barcodeX, y: barcodeY, width: barcodeW, height: barcodeH },
    targetWidthPx: Math.round(totalWidthIn * 300),
    targetHeightPx: Math.round(totalHeightIn * 300),
    targetDpi: 300,
  };
}

/**
 * Interior physical PDF page dimensions (adding 0.125" top/bottom/outside when bleed is true).
 */
export function calculateInteriorPageDimensions(
  trimWidthIn: number,
  trimHeightIn: number,
  bleed: boolean
): {
  pageWidthIn: number;
  pageHeightIn: number;
  bleedTopIn: number;
  bleedBottomIn: number;
  bleedOutsideIn: number;
  bleedInsideIn: number;
  targetWidthPx: number;
  targetHeightPx: number;
} {
  const b = bleed ? 0.125 : 0;
  const pageWidthIn = Number((trimWidthIn + b).toFixed(3));
  const pageHeightIn = Number((trimHeightIn + b * 2).toFixed(3));
  return {
    pageWidthIn,
    pageHeightIn,
    bleedTopIn: b,
    bleedBottomIn: b,
    bleedOutsideIn: b,
    bleedInsideIn: 0,
    targetWidthPx: Math.round(pageWidthIn * 300),
    targetHeightPx: Math.round(pageHeightIn * 300),
  };
}
