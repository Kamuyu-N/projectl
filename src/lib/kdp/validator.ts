import type {
  ArtworkAsset,
  BookProject,
  CanvasLayer,
  ComplianceReportRecord,
  CustomFontRecord,
  ImageLayer,
  TextLayer,
  ValidationIssue,
} from '../../types/studio';
import {
  calculateInteriorPageDimensions,
  calculateKdpCoverGeometry,
  getKdpPageCountLimits,
  getMinimumGutterMarginIn,
  getMinimumOutsideMarginIn,
  resolveTrimDimensions,
  type CoverGeometrySpec,
} from './specs';
import { getAllAvailableFonts } from '../fonts/catalog';
import { computeContrastRatio } from '../image/analysis';

function rectsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
  pad = 0
): boolean {
  return (
    a.x < b.x + b.width + pad &&
    a.x + a.width > b.x - pad &&
    a.y < b.y + b.height + pad &&
    a.y + a.height > b.y - pad
  );
}

function isRectInside(
  inner: { x: number; y: number; width: number; height: number },
  outer: { x: number; y: number; width: number; height: number },
  tolerance = 0.015
): boolean {
  return (
    inner.x >= outer.x - tolerance &&
    inner.y >= outer.y - tolerance &&
    inner.x + inner.width <= outer.x + outer.width + tolerance &&
    inner.y + inner.height <= outer.y + outer.height + tolerance
  );
}

function makeIssue(partial: Omit<ValidationIssue, 'id'>): ValidationIssue {
  return { id: crypto.randomUUID(), ...partial };
}

function buildReport(
  project: BookProject,
  geom: CoverGeometrySpec,
  target: ComplianceReportRecord['target'],
  targetLabel: string,
  issues: ValidationIssue[]
): ComplianceReportRecord {
  const failCount = issues.filter((i) => i.status === 'FAIL').length;
  const warningCount = issues.filter((i) => i.status === 'WARNING').length;
  const passCount = issues.filter((i) => i.status === 'PASS').length;
  const unableToVerifyCount = issues.filter((i) => i.status === 'UNABLE_TO_VERIFY').length;

  const overallStatus: ComplianceReportRecord['overallStatus'] =
    failCount > 0 ? 'FAIL' : warningCount > 0 ? 'WARNING' : 'PASS';

  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    target,
    targetLabel,
    overallStatus,
    // STRICT: Never mark a file KDP-compliant if ANY mandatory FAIL exists
    isKdpCompliant: failCount === 0,
    failCount,
    warningCount,
    passCount,
    unableToVerifyCount,
    issues,
    specSnapshot: {
      bindingType: project.bindingType,
      coverType: project.coverDesign.coverType,
      trimWidthIn: geom.trimWidthIn,
      trimHeightIn: geom.trimHeightIn,
      pageCount: project.pageCount,
      paperType: project.paperType,
      inkType: project.inkType,
      bleed: project.bleed,
      expectedWidthIn: geom.totalWidthIn,
      expectedHeightIn: geom.totalHeightIn,
      spineWidthIn: geom.spineWidthIn,
    },
  };
}

function validateBaseBookSpecs(project: BookProject): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const trim = resolveTrimDimensions(project);
  const limits = getKdpPageCountLimits(project.bindingType, project.inkType);

  // Page count bounds
  if (project.pageCount < limits.min || project.pageCount > limits.max) {
    issues.push(
      makeIssue({
        code: 'SPEC_PAGE_COUNT_OUT_OF_RANGE',
        title: 'Page count outside KDP binding limits',
        status: 'FAIL',
        severity: 'error',
        category: 'dimensions',
        message: `${project.bindingType} with ${project.inkType} ink requires between ${limits.min} and ${limits.max} pages, but this project is set to ${project.pageCount} pages.`,
        whyItMatters:
          'Amazon KDP rejects print submissions whose page count falls below binding minimums or exceeds press thickness capacity.',
        expected: `${limits.min}–${limits.max} pages`,
        actual: `${project.pageCount} pages`,
        suggestedFix: `Adjust your project Page Count in Book Projects to a value between ${limits.min} and ${limits.max}.`,
      })
    );
  } else {
    issues.push(
      makeIssue({
        code: 'SPEC_PAGE_COUNT_OK',
        title: 'Page count within KDP binding range',
        status: 'PASS',
        severity: 'info',
        category: 'dimensions',
        message: `${project.pageCount} pages is valid for ${project.bindingType} (${limits.min}–${limits.max} pp).`,
        whyItMatters: 'Ensures physical binding feasibility and accurate spine calculation.',
        expected: `${limits.min}–${limits.max} pages`,
        actual: `${project.pageCount} pages`,
        suggestedFix: 'No action needed.',
      })
    );
  }

  // Hardcover trim size support
  if (project.bindingType === 'hardcover' && !trim.spec.supportsHardcover) {
    issues.push(
      makeIssue({
        code: 'SPEC_HARDCOVER_UNSUPPORTED_TRIM',
        title: 'Trim size not supported for KDP Hardcover',
        status: 'FAIL',
        severity: 'error',
        category: 'dimensions',
        message: `Selected trim size ${trim.widthIn}" × ${trim.heightIn}" is not in KDP's official case-laminate hardcover list.`,
        whyItMatters:
          'KDP hardcovers only manufacture in five fixed trim sizes: 5.5×8.5, 6×9, 6.14×9.21, 7×10, and 8.25×11 inches.',
        expected: '5.5×8.5", 6×9", 6.14×9.21", 7×10", or 8.25×11"',
        actual: `${trim.widthIn}" × ${trim.heightIn}"`,
        suggestedFix: 'Switch trim size to an official KDP hardcover size or change binding type to Paperback.',
      })
    );
  }

  // Custom trim limits
  if (project.trimSizeId === 'custom' && project.bindingType === 'paperback') {
    if (trim.widthIn < 4 || trim.widthIn > 8.5 || trim.heightIn < 6 || trim.heightIn > 11.69) {
      issues.push(
        makeIssue({
          code: 'SPEC_CUSTOM_TRIM_LIMITS',
          title: 'Custom trim size outside KDP paperback range',
          status: 'FAIL',
          severity: 'error',
          category: 'dimensions',
          message: `Custom trim ${trim.widthIn}" × ${trim.heightIn}" exceeds KDP custom paperback bounds.`,
          whyItMatters: 'KDP paperback presses only trim books between 4"–8.5" wide and 6"–11.69" tall.',
          expected: 'Width 4.0"–8.5", Height 6.0"–11.69"',
          actual: `${trim.widthIn}" × ${trim.heightIn}"`,
          suggestedFix: 'Update custom trim dimensions in Book Projects.',
        })
      );
    }
  }

  // Cream paper + color ink conflict
  if (project.bindingType !== 'ebook' && project.paperType === 'cream' && project.inkType !== 'bw') {
    issues.push(
      makeIssue({
        code: 'SPEC_CREAM_COLOR_INVALID',
        title: 'Cream paper cannot be combined with color ink on KDP',
        status: 'FAIL',
        severity: 'error',
        category: 'format',
        message: `You selected Cream paper with ${project.inkType} ink, which KDP does not offer.`,
        whyItMatters:
          'Amazon KDP only prints Standard Color and Premium Color interiors on White paper, which also alters spine thickness.',
        expected: 'White paper for Color ink, or Black & White ink for Cream paper',
        actual: `Cream paper + ${project.inkType}`,
        suggestedFix: 'Change Interior Paper Type to White Paper or Ink Type to Black & White.',
      })
    );
  }

  return issues;
}

/**
 * STRICT VALIDATOR A: Validates an externally uploaded cover file (source cover image or PDF)
 * against the active project's official KDP cover specifications.
 */
export function validateUploadedCoverFile(params: {
  project: BookProject;
  fileMeta: {
    filename: string;
    mimeType: string;
    fileSizeBytes: number;
    widthPx?: number;
    heightPx?: number;
    sharpnessScore?: number;
    isPdf?: boolean;
    pdfWidthIn?: number;
    pdfHeightIn?: number;
  };
  validationMode?: 'source-cover-image' | 'cover-pdf';
}): ComplianceReportRecord {
  const { project, fileMeta } = params;
  const trim = resolveTrimDimensions(project);
  const geom = calculateKdpCoverGeometry({
    coverType: project.coverDesign.coverType,
    bindingType: project.bindingType,
    trimWidthIn: trim.widthIn,
    trimHeightIn: trim.heightIn,
    pageCount: project.pageCount,
    paperType: project.paperType,
    inkType: project.inkType,
  });

  const issues: ValidationIssue[] = [...validateBaseBookSpecs(project)];
  const lowerName = fileMeta.filename.toLowerCase();
  const isPdf = fileMeta.isPdf || fileMeta.mimeType === 'application/pdf' || lowerName.endsWith('.pdf');
  const target: ComplianceReportRecord['target'] =
    params.validationMode ?? (isPdf ? 'cover-pdf' : 'source-cover-image');

  // File size check (KDP eBook < 50MB; print cover PDF < 650MB)
  const maxBytes = geom.coverType === 'ebook-front' ? 50 * 1024 * 1024 : 650 * 1024 * 1024;
  if (fileMeta.fileSizeBytes > maxBytes) {
    issues.push(
      makeIssue({
        code: 'COVER_FILE_TOO_LARGE',
        title: 'Cover file exceeds KDP maximum size',
        status: 'FAIL',
        severity: 'error',
        category: 'format',
        message: `File size ${(fileMeta.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB exceeds KDP's limit.`,
        whyItMatters: 'KDP upload pipelines reject files larger than the format maximum.',
        expected: geom.coverType === 'ebook-front' ? 'Under 50 MB' : 'Under 650 MB',
        actual: `${(fileMeta.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB`,
        suggestedFix: 'Re-export from Export Center with optimized high-resolution compression.',
      })
    );
  }

  // KINDLE EBOOK COVER RULES
  if (geom.coverType === 'ebook-front') {
    const isJpegOrTiff =
      fileMeta.mimeType === 'image/jpeg' ||
      fileMeta.mimeType === 'image/tiff' ||
      lowerName.endsWith('.jpg') ||
      lowerName.endsWith('.jpeg') ||
      lowerName.endsWith('.tif') ||
      lowerName.endsWith('.tiff');

    if (!isJpegOrTiff) {
      issues.push(
        makeIssue({
          code: 'EBOOK_INVALID_FORMAT',
          title: 'Incorrect image format for final Kindle eBook cover',
          status: 'FAIL',
          severity: 'error',
          category: 'format',
          message: `Uploaded file "${fileMeta.filename}" (${fileMeta.mimeType || 'unknown'}) is not a JPEG or TIFF file.`,
          whyItMatters:
            'Amazon KDP only accepts JPEG (.jpg/.jpeg) or TIFF (.tif/.tiff) files for final Kindle eBook cover uploads.',
          expected: 'JPEG or TIFF (RGB)',
          actual: fileMeta.mimeType || lowerName.split('.').pop() || 'Unknown',
          suggestedFix: 'Import this artwork into Cover Studio and export a 1600×2560 JPEG in Export Center.',
        })
      );
    } else {
      issues.push(
        makeIssue({
          code: 'EBOOK_FORMAT_OK',
          title: 'Valid Kindle eBook file format',
          status: 'PASS',
          severity: 'info',
          category: 'format',
          message: 'File is in an accepted KDP eBook format (JPEG/TIFF).',
          whyItMatters: 'Meets Amazon KDP upload container standards.',
          expected: 'JPEG or TIFF',
          actual: fileMeta.mimeType || 'JPEG',
          suggestedFix: 'No action needed.',
        })
      );
    }

    const w = fileMeta.widthPx ?? 0;
    const h = fileMeta.heightPx ?? 0;
    if (w < 625 || h < 1000 || Math.min(w, h) < 500) {
      issues.push(
        makeIssue({
          code: 'EBOOK_RESOLUTION_TOO_LOW',
          title: 'Image resolution below mandatory Kindle eBook minimum',
          status: 'FAIL',
          severity: 'error',
          category: 'resolution',
          message: `Uploaded cover is ${w} × ${h} px, which is below KDP's mandatory minimum of 625 × 1000 px.`,
          whyItMatters: 'Covers under minimum pixel dimensions are rejected or fail to display on Amazon product pages.',
          expected: 'Ideal: 1600 × 2560 px (Minimum: 625 × 1000 px)',
          actual: `${w} × ${h} px`,
          suggestedFix: 'Generate or upload a higher-resolution cover image (1600 × 2560 px recommended).',
        })
      );
    } else if (w > 10000 || h > 10000) {
      issues.push(
        makeIssue({
          code: 'EBOOK_DIMENSIONS_TOO_LARGE',
          title: 'Image dimensions exceed KDP maximum (10,000 px)',
          status: 'FAIL',
          severity: 'error',
          category: 'dimensions',
          message: `Uploaded cover is ${w} × ${h} px, exceeding KDP's 10,000 px side limit.`,
          whyItMatters: 'KDP rejects eBook cover files exceeding 10,000 px on either side.',
          expected: '1600 × 2560 px (Max 10,000 × 10,000 px)',
          actual: `${w} × ${h} px`,
          suggestedFix: 'Resize in Cover Studio and export at 1600 × 2560 px.',
        })
      );
    } else if (w < 1600 || h < 2560) {
      issues.push(
        makeIssue({
          code: 'EBOOK_BELOW_IDEAL',
          title: 'eBook cover below ideal HD resolution (1600 × 2560 px)',
          status: 'WARNING',
          severity: 'warning',
          category: 'resolution',
          message: `Cover (${w} × ${h} px) passes KDP minimum but is smaller than Amazon's recommended 1600 × 2560 px.`,
          whyItMatters: 'Higher resolution keeps title typography crisp on iPad Retina and Kindle HD screens.',
          expected: '1600 × 2560 px (Ideal)',
          actual: `${w} × ${h} px`,
          suggestedFix: 'Use a 1600 × 2560 px source image or design your typography live in Cover Studio.',
        })
      );
    } else {
      issues.push(
        makeIssue({
          code: 'EBOOK_RESOLUTION_OK',
          title: 'eBook cover resolution meets HD standard',
          status: 'PASS',
          severity: 'info',
          category: 'resolution',
          message: `${w} × ${h} px meets or exceeds Amazon's ideal 1600 × 2560 px target.`,
          whyItMatters: 'Provides sharp display quality across Kindle devices and storefronts.',
          expected: '≥ 1600 × 2560 px',
          actual: `${w} × ${h} px`,
          suggestedFix: 'No action needed.',
        })
      );
    }

    // Aspect ratio (Ideal 1.6:1 Height:Width)
    if (w > 0 && h > 0) {
      const ratio = h / w;
      if (ratio < 1.2 || ratio > 2.0) {
        issues.push(
          makeIssue({
            code: 'EBOOK_ASPECT_RATIO_FAIL',
            title: 'Incorrect aspect ratio for Kindle eBook cover',
            status: 'FAIL',
            severity: 'error',
            category: 'dimensions',
            message: `Height-to-width aspect ratio is ${ratio.toFixed(2)}:1. KDP requires a portrait cover near 1.6:1.`,
            whyItMatters:
              'Landscape, square, or heavily distorted covers are rejected or cropped awkwardly in Amazon search results.',
            expected: '1.60:1 portrait (acceptable band ~1.35:1 to 1.85:1)',
            actual: `${ratio.toFixed(2)}:1 (${w}×${h} px)`,
            suggestedFix: 'Reframe the artwork onto the 1600×2560 Cover Studio canvas before exporting.',
          })
        );
      } else if (Math.abs(ratio - 1.6) > 0.12) {
        issues.push(
          makeIssue({
            code: 'EBOOK_ASPECT_RATIO_WARN',
            title: 'Aspect ratio slightly differs from KDP ideal 1.6:1',
            status: 'WARNING',
            severity: 'warning',
            category: 'dimensions',
            message: `Ratio is ${ratio.toFixed(2)}:1 vs ideal 1.60:1.`,
            whyItMatters: 'Amazon displays thumbnails in a 1.6:1 frame.',
            expected: '1.60:1',
            actual: `${ratio.toFixed(2)}:1`,
            suggestedFix: 'Consider exporting at exact 1600 × 2560 px from Cover Studio.',
          })
        );
      } else {
        issues.push(
          makeIssue({
            code: 'EBOOK_ASPECT_RATIO_OK',
            title: 'eBook portrait aspect ratio verified',
            status: 'PASS',
            severity: 'info',
            category: 'dimensions',
            message: `Aspect ratio ${ratio.toFixed(2)}:1 aligns with KDP's ideal 1.6:1 standard.`,
            whyItMatters: 'Prevents thumbnail distortion in the Kindle store.',
            expected: '1.60:1',
            actual: `${ratio.toFixed(2)}:1`,
            suggestedFix: 'No action needed.',
          })
        );
      }
    }
  } else {
    // PRINT COVER (PAPERBACK FRONT / PAPERBACK FULL-WRAP / HARDCOVER FULL-WRAP)
    const allowedFormats = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/tiff'];
    if (!isPdf && !allowedFormats.includes(fileMeta.mimeType) && !/\.(png|jpe?g|webp|tiff?|pdf)$/.test(lowerName)) {
      issues.push(
        makeIssue({
          code: 'PRINT_INVALID_FORMAT',
          title: 'Unsupported cover file format',
          status: 'FAIL',
          severity: 'error',
          category: 'format',
          message: `"${fileMeta.filename}" is not a supported print PDF or high-resolution raster cover image.`,
          whyItMatters: 'KDP print covers require a single print-ready PDF (or 300 DPI PNG/JPEG placed into Cover Studio).',
          expected: 'Print-ready PDF (or 300 DPI PNG/JPEG source)',
          actual: fileMeta.mimeType || 'Unsupported format',
          suggestedFix: 'Export a print-ready PDF from Cover Studio / Export Center.',
        })
      );
    } else if (!isPdf) {
      issues.push(
        makeIssue({
          code: 'PRINT_SOURCE_IMAGE_NOT_PDF',
          title: 'Source image uploaded (Final KDP print upload requires PDF)',
          status: 'WARNING',
          severity: 'warning',
          category: 'format',
          message: `You validated a source raster image (${fileMeta.mimeType || 'image'}). Amazon KDP print requires a single print-ready PDF file for final submission.`,
          whyItMatters:
            'Validating a source cover image verifies pixel size and DPI, but you must export the final print-ready PDF from Export Center for KDP print upload.',
          expected: 'Single flattened/embedded PDF for KDP Print submission',
          actual: `Source image (${fileMeta.filename})`,
          suggestedFix: 'Place this verified image in Cover Studio and export a print-ready PDF in Export Center.',
        })
      );
    }

    // Measure actual dimensions (either PDF inches or raster pixels @ 300 DPI)
    const actualWidthIn = isPdf && fileMeta.pdfWidthIn ? fileMeta.pdfWidthIn : (fileMeta.widthPx ?? 0) / 300;
    const actualHeightIn = isPdf && fileMeta.pdfHeightIn ? fileMeta.pdfHeightIn : (fileMeta.heightPx ?? 0) / 300;
    const expectedW = geom.totalWidthIn;
    const expectedH = geom.totalHeightIn;

    const widthDiffIn = Math.abs(actualWidthIn - expectedW);
    const heightDiffIn = Math.abs(actualHeightIn - expectedH);

    // Check missing bleed specifically (matches trim without 0.25" total bleed or 1.182" wrap)
    const noBleedWidth =
      geom.coverType === 'paperback-full-wrap'
        ? geom.trimWidthIn * 2 + geom.spineWidthIn
        : geom.coverType === 'paperback-front'
          ? geom.trimWidthIn
          : geom.totalWidthIn - geom.outerBleedOrWrapIn * 2;
    const noBleedHeight =
      geom.coverType === 'hardcover-full-wrap'
        ? geom.totalHeightIn - geom.outerBleedOrWrapIn * 2
        : geom.trimHeightIn;

    const looksLikeMissingBleed =
      Math.abs(actualWidthIn - noBleedWidth) < 0.08 && Math.abs(actualHeightIn - noBleedHeight) < 0.08;

    // Check if full-wrap expected but user uploaded a single front cover!
    const looksLikeSingleFrontInsteadOfWrap =
      (geom.coverType === 'paperback-full-wrap' || geom.coverType === 'hardcover-full-wrap') &&
      actualHeightIn > 0 &&
      actualWidthIn / actualHeightIn < 1.05;

    // Check if width only differs slightly around spine thickness (wrong spine width)
    const looksLikeWrongSpine =
      (geom.coverType === 'paperback-full-wrap' || geom.coverType === 'hardcover-full-wrap') &&
      heightDiffIn <= 0.08 &&
      widthDiffIn > 0.05 &&
      widthDiffIn < 1.2 &&
      !looksLikeMissingBleed;

    if (looksLikeSingleFrontInsteadOfWrap) {
      issues.push(
        makeIssue({
          code: 'COVER_WRONG_LAYOUT_FRONT_NOT_WRAP',
          title: 'Incorrect cover layout (Front cover uploaded for full-wrap book)',
          status: 'FAIL',
          severity: 'error',
          category: 'dimensions',
          message: `This book is configured for a ${geom.coverType}, which requires Back Cover + Spine + Front Cover in one wide spread.`,
          whyItMatters:
            'KDP print requires a full wraparound cover spread; uploading only a single front cover will fail KDP print review.',
          expected: `${expectedW.toFixed(3)}" × ${expectedH.toFixed(3)}" (${geom.targetWidthPx} × ${geom.targetHeightPx} px @ 300 DPI)`,
          actual: `${actualWidthIn.toFixed(3)}" × ${actualHeightIn.toFixed(3)}" (${fileMeta.widthPx ?? '?'} × ${fileMeta.heightPx ?? '?'} px)`,
          suggestedFix:
            'Use Cover Studio to place this artwork on the Front Cover panel and design your matching Spine and Back Cover, then export the full-wrap PDF.',
        })
      );
    } else if (looksLikeMissingBleed) {
      issues.push(
        makeIssue({
          code: 'COVER_MISSING_BLEED',
          title: geom.coverType === 'hardcover-full-wrap' ? 'Missing mandatory hardcover wrap margin' : 'Missing mandatory bleed area',
          status: 'FAIL',
          severity: 'error',
          category: 'bleed',
          message: `Cover matches trim size without the mandatory ${geom.outerBleedOrWrapIn}" outer ${geom.coverType === 'hardcover-full-wrap' ? 'wrap' : 'bleed'} on all four sides.`,
          whyItMatters:
            'Without outer bleed/wrap, slight mechanical trimming shifts leave visible white edges along the printed cover.',
          expected: `${expectedW.toFixed(3)}" × ${expectedH.toFixed(3)}" (includes ${geom.outerBleedOrWrapIn}" outer bleed/wrap)`,
          actual: `${actualWidthIn.toFixed(3)}" × ${actualHeightIn.toFixed(3)}"`,
          suggestedFix: `Extend background artwork by ${geom.outerBleedOrWrapIn}" on all 4 sides in Cover Studio and re-export.`,
        })
      );
    } else if (looksLikeWrongSpine) {
      issues.push(
        makeIssue({
          code: 'COVER_INCORRECT_SPINE_WIDTH',
          title: 'Incorrect spine width / full-wrap width mismatch',
          status: 'FAIL',
          severity: 'error',
          category: 'spine',
          message: `Cover height matches (${actualHeightIn.toFixed(3)}"), but total width (${actualWidthIn.toFixed(3)}") is off by ${widthDiffIn.toFixed(3)}", indicating an incorrect spine calculation for ${project.pageCount} ${project.paperType} pages.`,
          whyItMatters:
            'KDP validates full-wrap width to three decimal places based on exact page count and paper thickness. Wrong spine widths cause cover misalignment and automated rejection.',
          expected: `Total width ${expectedW.toFixed(3)}" (Spine: ${geom.spineWidthIn.toFixed(3)}")`,
          actual: `Total width ${actualWidthIn.toFixed(3)}"`,
          suggestedFix: `Rebuild or resize on Cover Studio's auto-calculated ${expectedW.toFixed(3)}" × ${expectedH.toFixed(3)}" full-wrap canvas.`,
        })
      );
    } else if (widthDiffIn > 0.06 || heightDiffIn > 0.06) {
      issues.push(
        makeIssue({
          code: 'COVER_INCORRECT_DIMENSIONS',
          title: 'Incorrect cover dimensions for selected KDP specifications',
          status: 'FAIL',
          severity: 'error',
          category: 'dimensions',
          message: `Detected dimensions (${actualWidthIn.toFixed(3)}" × ${actualHeightIn.toFixed(3)}" @ 300 DPI) do not match the required KDP cover size.`,
          whyItMatters:
            'Amazon KDP automatically rejects print covers whose total width or height does not match the exact calculated trim + spine + bleed/wrap.',
          expected: `${expectedW.toFixed(3)}" × ${expectedH.toFixed(3)}" (${geom.targetWidthPx} × ${geom.targetHeightPx} px @ 300 DPI)`,
          actual: `${actualWidthIn.toFixed(3)}" × ${actualHeightIn.toFixed(3)}" (${fileMeta.widthPx ?? '?'} × ${fileMeta.heightPx ?? '?'} px)`,
          suggestedFix:
            'Place the artwork inside Cover Studio where exact KDP dimensions are enforced, adjust scaling, and export a print-ready PDF.',
        })
      );
    } else {
      issues.push(
        makeIssue({
          code: 'COVER_DIMENSIONS_OK',
          title: 'Exact KDP cover dimensions verified',
          status: 'PASS',
          severity: 'info',
          category: 'dimensions',
          message: `Dimensions (${actualWidthIn.toFixed(3)}" × ${actualHeightIn.toFixed(3)}") match official KDP requirements within tolerance.`,
          whyItMatters: 'Ensures accurate printing, folding, and trimming.',
          expected: `${expectedW.toFixed(3)}" × ${expectedH.toFixed(3)}"`,
          actual: `${actualWidthIn.toFixed(3)}" × ${actualHeightIn.toFixed(3)}"`,
          suggestedFix: 'No action needed.',
        })
      );
    }

    // Aspect ratio & DPI check for raster images
    if (!isPdf && fileMeta.widthPx && fileMeta.heightPx) {
      const expectedRatio = expectedW / expectedH;
      const actualRatio = fileMeta.widthPx / fileMeta.heightPx;
      if (Math.abs(actualRatio - expectedRatio) / expectedRatio > 0.03) {
        issues.push(
          makeIssue({
            code: 'COVER_ASPECT_RATIO_MISMATCH',
            title: 'Incorrect cover aspect ratio',
            status: 'FAIL',
            severity: 'error',
            category: 'dimensions',
            message: `Uploaded image aspect ratio (${actualRatio.toFixed(3)}) does not match the required cover aspect ratio (${expectedRatio.toFixed(3)}).`,
            whyItMatters: 'Stretching or cropping mismatched aspect ratios distorts typography or clips important artwork.',
            expected: `${expectedRatio.toFixed(3)}:1`,
            actual: `${actualRatio.toFixed(3)}:1`,
            suggestedFix: 'Crop or recompose the cover cleanly inside Cover Studio.',
          })
        );
      }

      const effectiveDpi = Math.min(fileMeta.widthPx / expectedW, fileMeta.heightPx / expectedH);
      if (effectiveDpi < 295) {
        issues.push(
          makeIssue({
            code: 'COVER_LOW_RESOLUTION',
            title: 'Image resolution below mandatory 300 DPI print threshold',
            status: 'FAIL',
            severity: 'error',
            category: 'resolution',
            message: `At ${expectedW.toFixed(2)}" × ${expectedH.toFixed(2)}", this image provides only ${Math.round(effectiveDpi)} DPI.`,
            whyItMatters:
              'Amazon KDP requires 300 DPI minimum for print covers; lower resolutions print pixelated or soft and trigger quality rejection.',
            expected: `≥ 300 DPI (${geom.targetWidthPx} × ${geom.targetHeightPx} px)`,
            actual: `~${Math.round(effectiveDpi)} DPI (${fileMeta.widthPx} × ${fileMeta.heightPx} px)`,
            suggestedFix:
              'Regenerate or upscale your artwork externally to at least 300 DPI at full cover dimensions before uploading.',
          })
        );
      } else {
        issues.push(
          makeIssue({
            code: 'COVER_DPI_OK',
            title: 'Print resolution meets 300 DPI standard',
            status: 'PASS',
            severity: 'info',
            category: 'resolution',
            message: `Effective print resolution is ${Math.round(effectiveDpi)} DPI.`,
            whyItMatters: 'Ensures crisp print detail on glossy or matte KDP covers.',
            expected: '≥ 300 DPI',
            actual: `${Math.round(effectiveDpi)} DPI`,
            suggestedFix: 'No action needed.',
          })
        );
      }
    }

    // Honest UNABLE TO VERIFY checks for flattened uploads
    issues.push(
      makeIssue({
        code: 'FLAT_SAFE_ZONE_UNVERIFIABLE',
        title: 'Baked-in text safe-zone clearance (Flattened Upload)',
        status: 'UNABLE_TO_VERIFY',
        severity: 'unable_to_verify',
        category: 'safe-zone',
        message:
          'Automated software cannot reliably detect text baked inside a flattened image or external PDF.',
        whyItMatters:
          'Text placed within 0.25" of trim lines or inside spine/hinge folds may be cut off during printing.',
        expected: 'All essential text ≥ 0.25" inside trim edges (and ≥ 0.0625" from spine folds)',
        actual: 'Flattened file — manual visual inspection required',
        suggestedFix:
          'Inspect this cover overlaid with Cover Studio safe-zone guides, or build editable text layers inside Cover Studio for automatic math verification.',
      })
    );

    if (geom.barcodeRect) {
      issues.push(
        makeIssue({
          code: 'FLAT_BARCODE_UNVERIFIABLE',
          title: 'Back cover barcode-area clearance (Flattened Upload)',
          status: 'UNABLE_TO_VERIFY',
          severity: 'unable_to_verify',
          category: 'barcode',
          message:
            'Cannot automatically confirm whether baked-in text or logos sit inside the 2.0" × 1.2" back-cover barcode zone.',
          whyItMatters:
            'KDP overlays a white ISBN barcode box in the lower-right back cover, covering any text placed there.',
          expected: 'Lower-right back cover 2.0" × 1.2" clear of text/logos',
          actual: 'Flattened file — manual visual confirmation required',
          suggestedFix: 'Enable the KDP Barcode Zone guide in Cover Studio to visually confirm clearance.',
        })
      );
    }
  }

  // Blur check (where detectable)
  if (fileMeta.sharpnessScore !== undefined && fileMeta.sharpnessScore < 28) {
    issues.push(
      makeIssue({
        code: 'COVER_BLUR_WARNING',
        title: 'Possible softness or blurriness detected',
        status: 'WARNING',
        severity: 'warning',
        category: 'quality',
        message: `Laplacian sharpness score is ${fileMeta.sharpnessScore} (below crisp threshold 28). This may indicate soft upscaling or motion blur.`,
        whyItMatters: 'Blurry cover artwork can fail KDP content quality review even when pixel dimensions are nominally 300 DPI.',
        expected: 'Sharp, unblurred artwork (score ≥ 28 unless intentionally soft watercolor)',
        actual: `Sharpness score ${fileMeta.sharpnessScore}`,
        suggestedFix: 'Zoom to 100% in Cover Studio to confirm crisp edges; regenerate at higher native resolution if pixelated.',
      })
    );
  }

  // Honest CMYK / legal review notices
  issues.push(
    makeIssue({
      code: 'CMYK_INK_UNVERIFIABLE',
      title: 'Press CMYK color profile & total ink density',
      status: 'UNABLE_TO_VERIFY',
      severity: 'unable_to_verify',
      category: 'quality',
      message: 'Web browsers inspect and render files in sRGB; CMYK ink coverage cannot be conclusively measured in-browser.',
      whyItMatters: 'KDP converts sRGB prints to its press CMYK profile; ultra-neon colors may shift slightly softer in print.',
      expected: 'Balanced colors; order a KDP physical proof copy before wide launch',
      actual: 'sRGB browser inspection',
      suggestedFix: 'Review in KDP Print Previewer and order a proof copy before publishing.',
    })
  );

  return buildReport(
    project,
    geom,
    target,
    target === 'cover-pdf'
      ? `Uploaded Cover PDF: ${fileMeta.filename}`
      : `Uploaded Source Cover Image: ${fileMeta.filename}`,
    issues
  );
}

/**
 * STRICT VALIDATOR B: Mathematically inspects every editable layer in Cover Studio
 * against official Amazon KDP safe zones, bleed/wrap, spine rules, hinge zones,
 * barcode reservation box, 300 DPI image resolution, font embedding, contrast, and licensing.
 */
export function validateCoverDesign(params: {
  project: BookProject;
  assets: ArtworkAsset[];
  customFonts: CustomFontRecord[];
}): ComplianceReportRecord {
  const { project, assets, customFonts } = params;
  const trim = resolveTrimDimensions(project);
  const geom = calculateKdpCoverGeometry({
    coverType: project.coverDesign.coverType,
    bindingType: project.bindingType,
    trimWidthIn: trim.widthIn,
    trimHeightIn: trim.heightIn,
    pageCount: project.pageCount,
    paperType: project.paperType,
    inkType: project.inkType,
  });

  const allFonts = getAllAvailableFonts(customFonts);
  const issues: ValidationIssue[] = [...validateBaseBookSpecs(project)];
  const visibleLayers = project.coverDesign.layers.filter((l) => l.visible);

  // Dimension confirmation pass
  issues.push(
    makeIssue({
      code: 'CANVAS_SPEC_MATCH',
      title: 'Cover canvas calculated to official KDP dimensions',
      status: 'PASS',
      severity: 'info',
      category: 'dimensions',
      message: `Canvas is configured at ${geom.totalWidthIn.toFixed(3)}" × ${geom.totalHeightIn.toFixed(3)}" (${geom.targetWidthPx}×${geom.targetHeightPx} px @ ${geom.targetDpi} DPI).`,
      whyItMatters: 'Matches KDP trim, spine, and bleed/wrap mathematics accurately.',
      expected: `${geom.totalWidthIn.toFixed(3)}" × ${geom.totalHeightIn.toFixed(3)}"`,
      actual: `${geom.totalWidthIn.toFixed(3)}" × ${geom.totalHeightIn.toFixed(3)}"`,
      suggestedFix: 'No action needed.',
    })
  );

  if (visibleLayers.length === 0) {
    issues.push(
      makeIssue({
        code: 'COVER_EMPTY',
        title: 'Cover canvas has no visible design layers',
        status: 'WARNING',
        severity: 'warning',
        category: 'quality',
        message: 'Add cover artwork, book title text, or apply a cover template before exporting.',
        whyItMatters: 'Blank covers without a book title violate KDP cover content guidelines.',
        expected: 'Visible cover artwork and/or title typography',
        actual: '0 visible layers',
        suggestedFix: 'Apply a Cover Template or add Title Text and Artwork layers in Cover Studio.',
      })
    );
  }

  // Check every layer mathematically!
  let anySafeZoneViolation = false;
  let anyBarcodeViolation = false;
  let anyLowDpi = false;
  let anyMissingAsset = false;
  let anyFontError = false;

  for (const layer of visibleLayers) {
    const box = { x: layer.x, y: layer.y, width: layer.width, height: layer.height };

    // 1. Text Layer Checks (Safe zones, spine rules, hinge zones, barcode conflicts, fonts, readability)
    if (layer.type === 'text') {
      const tl = layer as TextLayer;
      const centerX = tl.x + tl.width / 2;

      // Hardcover hinge prohibition
      if (
        (geom.leftHingeRect && rectsOverlap(box, geom.leftHingeRect, -0.01)) ||
        (geom.rightHingeRect && rectsOverlap(box, geom.rightHingeRect, -0.01))
      ) {
        anySafeZoneViolation = true;
        issues.push(
          makeIssue({
            code: 'TEXT_IN_HARDCOVER_HINGE',
            title: `Text "${tl.name}" enters prohibited hardcover hinge area`,
            status: 'FAIL',
            severity: 'error',
            category: 'safe-zone',
            layerId: tl.id,
            message: `Text layer "${tl.name}" overlaps the 0.394" hardcover hinge joint next to the spine.`,
            whyItMatters:
              'KDP hardcover hinges flex when the book opens; text placed here bends, distorts, or triggers KDP rejection.',
            expected: 'Keep all text strictly inside Front, Back, or Spine safe rectangles',
            actual: `Layer X=${tl.x.toFixed(2)}", W=${tl.width.toFixed(2)}"`,
            suggestedFix: 'Move this text layer inward inside the green safe-zone guide.',
          })
        );
      }

      // Spine text check
      const isOnSpine =
        tl.role === 'spine' ||
        (geom.spineRect !== undefined &&
          centerX >= geom.spineRect.x &&
          centerX <= geom.spineRect.x + geom.spineRect.width);

      if (isOnSpine && geom.spineRect) {
        if (!geom.spineAllowedText) {
          anySafeZoneViolation = true;
          issues.push(
            makeIssue({
              code: 'SPINE_TEXT_UNDER_MIN_PAGES',
              title: `Spine text not allowed on ${project.pageCount}-page books`,
              status: 'FAIL',
              severity: 'error',
              category: 'spine',
              layerId: tl.id,
              message: `Text layer "${tl.name}" sits on the spine, but KDP requires at least 80 pages (>79 pages) for spine text.`,
              whyItMatters:
                'Thin spines cannot safely hold printed lettering without drifting onto the front or back cover.',
              expected: '≥ 80 pages for spine text (or remove spine text)',
              actual: `${project.pageCount} pages (spine ${geom.spineWidthIn.toFixed(3)}")`,
              suggestedFix: 'Remove or hide the spine text layer, or increase your book page count to 80+ pages.',
            })
          );
        } else if (geom.spineSafeRect && !isRectInside(box, geom.spineSafeRect, 0.02)) {
          anySafeZoneViolation = true;
          issues.push(
            makeIssue({
              code: 'SPINE_TEXT_OUTSIDE_SAFE',
              title: `Spine text "${tl.name}" exceeds 0.0625" spine fold safety margin`,
              status: 'FAIL',
              severity: 'error',
              category: 'spine',
              layerId: tl.id,
              message: `Spine text box extends closer than 0.0625" to the spine fold lines or outer top/bottom safe zones.`,
              whyItMatters: 'Printing variance up to 0.0625" can push spine text onto the cover face.',
              expected: `Inside spine safe width (${geom.spineSafeRect.width.toFixed(3)}")`,
              actual: `Box width ${tl.width.toFixed(3)}" at X=${tl.x.toFixed(3)}"`,
              suggestedFix: 'Reduce spine font size or center and narrow the spine text box.',
            })
          );
        }
      } else {
        // Front or Back cover safe zone check
        const onBackPanel =
          geom.backCoverRect !== undefined && centerX < geom.backCoverRect.x + geom.backCoverRect.width;
        const targetSafe = onBackPanel && geom.backSafeRect ? geom.backSafeRect : geom.frontSafeRect;

        if (!isRectInside(box, targetSafe)) {
          anySafeZoneViolation = true;
          issues.push(
            makeIssue({
              code: 'TEXT_OUTSIDE_SAFE_ZONE',
              title: `Text "${tl.name}" extends outside KDP safe zone`,
              status: 'FAIL',
              severity: 'error',
              category: 'safe-zone',
              layerId: tl.id,
              message: `Text layer "${tl.name}" crosses past the ${geom.safeMarginFromTrimIn}" print-safe margin on the ${onBackPanel ? 'back' : 'front'} cover.`,
              whyItMatters:
                'Amazon KDP rejects print covers with text or critical elements outside the safe live area because trimming variance can slice letters off.',
              expected: `Inside X: ${targetSafe.x.toFixed(2)}"–${(targetSafe.x + targetSafe.width).toFixed(2)}", Y: ${targetSafe.y.toFixed(2)}"–${(targetSafe.y + targetSafe.height).toFixed(2)}"`,
              actual: `X: ${tl.x.toFixed(2)}"–${(tl.x + tl.width).toFixed(2)}", Y: ${tl.y.toFixed(2)}"–${(tl.y + tl.height).toFixed(2)}"`,
              suggestedFix: 'Drag or resize this text layer fully inside the green dashed safe-zone border.',
            })
          );
        }
      }

      // Barcode conflict check
      if (project.coverDesign.kdpAutoBarcode && geom.barcodeRect && rectsOverlap(box, geom.barcodeRect)) {
        anyBarcodeViolation = true;
        issues.push(
          makeIssue({
            code: 'BARCODE_AREA_CONFLICT',
            title: `Text "${tl.name}" overlaps KDP barcode area`,
            status: 'FAIL',
            severity: 'error',
            category: 'barcode',
            layerId: tl.id,
            message: `Text layer "${tl.name}" intersects the 2.0" × 1.2" reserved ISBN barcode box on the lower-right back cover.`,
            whyItMatters: 'KDP stamps a white barcode block over this space, covering your text and failing review.',
            expected: 'Keep back-cover lower-right 2.0" × 1.2" zone completely clear of text',
            actual: `Overlaps barcode box at X=${geom.barcodeRect.x.toFixed(2)}", Y=${geom.barcodeRect.y.toFixed(2)}"`,
            suggestedFix: 'Move this text layer above or to the left of the red dashed KDP Barcode Zone.',
          })
        );
      }

      // Font availability & embeddability check (including multi-font runs!)
      const usedFamilies = new Set<string>([tl.fontFamily]);
      if (tl.runs) {
        for (const r of tl.runs) {
          if (r.fontFamily) usedFamilies.add(r.fontFamily);
        }
      }
      for (const fam of usedFamilies) {
        const match = allFonts.find((f) => f.family.toLowerCase() === fam.toLowerCase());
        if (!match) {
          anyFontError = true;
          issues.push(
            makeIssue({
              code: 'FONT_UNAVAILABLE',
              title: `Unavailable font "${fam}" in layer "${tl.name}"`,
              status: 'FAIL',
              severity: 'error',
              category: 'typography',
              layerId: tl.id,
              message: `Font "${fam}" is not available in the bundled or imported font library.`,
              whyItMatters:
                'My KDP Studio will never silently substitute fonts on export; missing fonts cause unexpected KDP print typography failures.',
              expected: 'Bundled OFL font or imported embeddable TTF/OTF/WOFF font',
              actual: `Missing font "${fam}"`,
              suggestedFix: 'Import the font in Typography Studio or switch this layer to an available embedded font.',
            })
          );
        } else if (!match.embeddable) {
          anyFontError = true;
          issues.push(
            makeIssue({
              code: 'FONT_NOT_EMBEDDABLE',
              title: `Font "${fam}" is marked non-embeddable`,
              status: 'FAIL',
              severity: 'error',
              category: 'typography',
              layerId: tl.id,
              message: `Imported font "${fam}" is flagged as restricted from PDF embedding.`,
              whyItMatters: 'KDP requires all print PDF fonts to be legally and technically embedded.',
              expected: 'Commercial-safe embeddable font',
              actual: 'Embedding disabled by license setting',
              suggestedFix: 'Select an embeddable bundled OFL font or confirm commercial embedding rights in Typography Studio.',
            })
          );
        }
      }

      // Readability warnings (small text & low contrast)
      if (tl.fontSize < 7) {
        issues.push(
          makeIssue({
            code: 'TEXT_TOO_SMALL_WARN',
            title: `Text "${tl.name}" may be too small (${tl.fontSize} pt)`,
            status: 'WARNING',
            severity: 'warning',
            category: 'typography',
            layerId: tl.id,
            message: `Font size ${tl.fontSize} pt is below recommended 7 pt print legibility floor.`,
            whyItMatters: 'Very fine print below 7 pt can blur or fill in on matte/cream KDP covers.',
            expected: '≥ 7 pt (≥ 10 pt recommended for back-cover blurbs)',
            actual: `${tl.fontSize} pt`,
            suggestedFix: 'Increase font size in Properties Panel.',
          })
        );
      }

      const contrast = computeContrastRatio(tl.color, project.coverDesign.backgroundColor);
      const minContrast = tl.fontSize >= 18 ? 3.0 : 4.5;
      if (contrast < minContrast) {
        issues.push(
          makeIssue({
            code: 'TEXT_LOW_CONTRAST_WARN',
            title: `Potential low contrast on "${tl.name}" (${contrast}:1)`,
            status: 'WARNING',
            severity: 'warning',
            category: 'typography',
            layerId: tl.id,
            message: `Text color ${tl.color} against base cover color ${project.coverDesign.backgroundColor} has a ${contrast}:1 contrast ratio.`,
            whyItMatters:
              'Low-contrast titles are harder to read as small Amazon thumbnails (unless sitting over a contrasting shape or illustration).',
            expected: `≥ ${minContrast}:1 contrast ratio`,
            actual: `${contrast}:1`,
            suggestedFix: 'Use a darker plum/charcoal text color, add a soft card backdrop behind text, or add a subtle text outline.',
          })
        );
      }
    }

    // 2. Image Layer Checks (Missing asset, 300 DPI print resolution, blur, licensing)
    if (layer.type === 'image') {
      const il = layer as ImageLayer;
      const asset = assets.find((a) => a.id === il.assetId);
      if (!asset) {
        anyMissingAsset = true;
        issues.push(
          makeIssue({
            code: 'MISSING_ARTWORK_ASSET',
            title: `Missing artwork file for layer "${il.name}"`,
            status: 'FAIL',
            severity: 'error',
            category: 'quality',
            layerId: il.id,
            message: `Artwork asset ID "${il.assetId}" was removed or missing from your local Artwork Library.`,
            whyItMatters: 'Exporting with missing artwork causes blank holes in your printed book cover.',
            expected: 'Valid image in Artwork Library',
            actual: 'Asset missing',
            suggestedFix: 'Re-import the original image or swap to an existing asset in Properties Panel.',
          })
        );
      } else {
        const dpiX = asset.widthPx / Math.max(0.1, il.width);
        const dpiY = asset.heightPx / Math.max(0.1, il.height);
        const effectiveDpi = Math.min(dpiX, dpiY);
        const minRequiredDpi = geom.coverType === 'ebook-front' ? 150 : 295;

        if (effectiveDpi < minRequiredDpi) {
          anyLowDpi = true;
          issues.push(
            makeIssue({
              code: 'PLACED_IMAGE_LOW_DPI',
              title: `Artwork "${il.name}" resolution too low (${Math.round(effectiveDpi)} DPI)`,
              status: 'FAIL',
              severity: 'error',
              category: 'resolution',
              layerId: il.id,
              message: `Placed at ${il.width.toFixed(2)}" × ${il.height.toFixed(2)}", "${asset.customName}" (${asset.widthPx}×${asset.heightPx} px) prints at ${Math.round(effectiveDpi)} DPI.`,
              whyItMatters: 'Amazon KDP print covers require 300 DPI artwork to prevent pixelated printing and rejection.',
              expected: geom.coverType === 'ebook-front' ? '≥ 150 DPI (300 DPI ideal)' : '≥ 300 DPI',
              actual: `${Math.round(effectiveDpi)} DPI`,
              suggestedFix: `Reduce the placed size to ≤ ${(asset.widthPx / 300).toFixed(2)}" × ${(asset.heightPx / 300).toFixed(2)}", or upload a higher-resolution version.`,
            })
          );
        }

        if (asset.sharpnessScore !== undefined && asset.sharpnessScore < 28) {
          issues.push(
            makeIssue({
              code: 'PLACED_IMAGE_BLUR_WARN',
              title: `Artwork "${asset.customName}" may appear blurry`,
              status: 'WARNING',
              severity: 'warning',
              category: 'quality',
              layerId: il.id,
              message: `Sharpness analysis scored ${asset.sharpnessScore} (< 28 threshold).`,
              whyItMatters: 'Soft or over-upscaled images can trigger KDP quality concerns.',
              expected: 'Sharp print-grade illustration',
              actual: `Laplacian score ${asset.sharpnessScore}`,
              suggestedFix: 'Inspect at 100% zoom; replace with a crisper source image if soft.',
            })
          );
        }

        if (asset.rightsStatus === 'Restricted use' || asset.rightsStatus === 'Permission required') {
          issues.push(
            makeIssue({
              code: 'ASSET_RIGHTS_RESTRICTED',
              title: `Artwork "${asset.customName}" marked "${asset.rightsStatus}"`,
              status: 'FAIL',
              severity: 'error',
              category: 'licensing',
              layerId: il.id,
              message: `You recorded this artwork's rights status as "${asset.rightsStatus}".`,
              whyItMatters: 'Publishing restricted or unlicensed artwork violates Amazon KDP intellectual property policies.',
              expected: 'Commercial-use terms reviewed',
              actual: asset.rightsStatus,
              suggestedFix: 'Replace with commercially cleared artwork or update your verified license notes in Artwork Library.',
            })
          );
        } else if (asset.rightsStatus === 'Not reviewed' || asset.rightsStatus === 'Reviewing terms') {
          issues.push(
            makeIssue({
              code: 'ASSET_RIGHTS_UNREVIEWED',
              title: `Review commercial license for "${asset.customName}"`,
              status: 'WARNING',
              severity: 'warning',
              category: 'licensing',
              layerId: il.id,
              message: `Artwork rights status is currently "${asset.rightsStatus}".`,
              whyItMatters: 'Confirming commercial publishing rights before export protects your KDP account.',
              expected: 'Commercial-use terms reviewed',
              actual: asset.rightsStatus,
              suggestedFix: 'Open Artwork Library, review source generator terms, and update its rights status.',
            })
          );
        }
      }
    }
  }

  // Positive PASS entries for clear audit visibility
  if (!anySafeZoneViolation) {
    issues.push(
      makeIssue({
        code: 'SAFE_ZONES_PASS',
        title: 'All text layers sit inside KDP safe zones',
        status: 'PASS',
        severity: 'info',
        category: 'safe-zone',
        message: 'Every editable text layer respects trim, spine, and hinge safe margins.',
        whyItMatters: 'Prevents accidental text trimming during manufacturing.',
        expected: 'All text within live safe margins',
        actual: 'Verified mathematically',
        suggestedFix: 'No action needed.',
      })
    );
  }
  if (!anyBarcodeViolation && geom.barcodeRect) {
    issues.push(
      makeIssue({
        code: 'BARCODE_ZONE_PASS',
        title: 'Back cover barcode zone is clear of text',
        status: 'PASS',
        severity: 'info',
        category: 'barcode',
        message: 'No text layers conflict with the 2.0" × 1.2" KDP barcode box.',
        whyItMatters: 'Keeps your back cover text legible around the ISBN barcode.',
        expected: 'Clear 2.0" × 1.2" zone',
        actual: 'Clear',
        suggestedFix: 'No action needed.',
      })
    );
  }
  if (!anyLowDpi && !anyMissingAsset && visibleLayers.some((l) => l.type === 'image')) {
    issues.push(
      makeIssue({
        code: 'IMAGES_DPI_PASS',
        title: 'All placed cover images meet resolution standards',
        status: 'PASS',
        severity: 'info',
        category: 'resolution',
        message: 'Every placed illustration is present and meets print DPI requirements.',
        whyItMatters: 'Guarantees sharp reproduction on printed covers.',
        expected: '≥ 300 DPI',
        actual: 'Verified',
        suggestedFix: 'No action needed.',
      })
    );
  }
  if (!anyFontError && visibleLayers.some((l) => l.type === 'text')) {
    issues.push(
      makeIssue({
        code: 'FONTS_EMBED_PASS',
        title: 'All fonts verified as available & PDF-embeddable',
        status: 'PASS',
        severity: 'info',
        category: 'typography',
        message: 'Every font family (including multi-font word runs) can embed cleanly with zero silent substitution.',
        whyItMatters: 'Amazon KDP requires fully embedded fonts in print PDFs.',
        expected: '100% embedded fonts',
        actual: 'All verified',
        suggestedFix: 'No action needed.',
      })
    );
  }

  // Honest UNABLE TO VERIFY reminders
  if (geom.coverType === 'hardcover-full-wrap') {
    issues.push(
      makeIssue({
        code: 'HARDCOVER_CALC_CONFIRM',
        title: 'Hardcover board tolerance cross-check',
        status: 'UNABLE_TO_VERIFY',
        severity: 'unable_to_verify',
        category: 'dimensions',
        message:
          'KDP case-laminate hardcovers occasionally apply slight board-joint rounding per exact page count.',
        whyItMatters: 'Cross-checking exact final inches against the official KDP Print Cover Calculator prevents millimeter rejections.',
        expected: 'Exact match with KDP Print Cover Calculator',
        actual: `${geom.totalWidthIn.toFixed(3)}" × ${geom.totalHeightIn.toFixed(3)}" modeled`,
        suggestedFix: 'Compare total inches in KDP Print Previewer before clicking Publish.',
      })
    );
  }

  issues.push(
    makeIssue({
      code: 'LEGAL_POLICY_HUMAN_REVIEW',
      title: 'Copyright, Trademark & KDP AI-Disclosure Human Check',
      status: 'UNABLE_TO_VERIFY',
      severity: 'unable_to_verify',
      category: 'policy',
      message:
        project.aiContentDisclosure === 'ai-generated'
          ? 'Project is marked as containing AI-generated content — remember to disclose this accurately during KDP submission.'
          : 'Automated tools cannot make legal determinations regarding copyright, trademark, or KDP policy eligibility.',
      whyItMatters: 'Human review is required for legal ownership, trademarks, and KDP content guidelines.',
      expected: 'Human verification before publishing',
      actual: 'Requires user confirmation',
      suggestedFix: 'Confirm original rights, non-infringing titles/artwork, and accurate AI disclosure on KDP.',
    })
  );

  return buildReport(project, geom, 'cover-design', `Cover Studio Design (${geom.coverType})`, issues);
}

/**
 * VALIDATOR C: Interior & Full Project Quality Assurance Validator
 */
export function validateInteriorAndProjectQA(params: {
  project: BookProject;
  assets: ArtworkAsset[];
  customFonts: CustomFontRecord[];
}): ComplianceReportRecord {
  const { project, assets, customFonts } = params;
  const trim = resolveTrimDimensions(project);
  const geom = calculateKdpCoverGeometry({
    coverType: project.coverDesign.coverType,
    bindingType: project.bindingType,
    trimWidthIn: trim.widthIn,
    trimHeightIn: trim.heightIn,
    pageCount: project.pageCount,
    paperType: project.paperType,
    inkType: project.inkType,
  });
  const interiorDims = calculateInteriorPageDimensions(
    trim.widthIn,
    trim.heightIn,
    project.interiorDesign.bleed
  );
  const allFonts = getAllAvailableFonts(customFonts);
  const issues: ValidationIssue[] = [...validateBaseBookSpecs(project)];

  const minGutter = getMinimumGutterMarginIn(project.pageCount);
  const minOuter = getMinimumOutsideMarginIn(project.interiorDesign.bleed);
  const m = project.interiorDesign.margins;

  if (m.inside < minGutter) {
    issues.push(
      makeIssue({
        code: 'INTERIOR_GUTTER_TOO_SMALL',
        title: 'Interior inside (gutter) margin below KDP minimum',
        status: 'FAIL',
        severity: 'error',
        category: 'margins',
        message: `Inside margin is ${m.inside}", but a ${project.pageCount}-page book requires at least ${minGutter}".`,
        whyItMatters: 'Tight inside margins cause text and lines to disappear into the bound spine.',
        expected: `≥ ${minGutter}"`,
        actual: `${m.inside}"`,
        suggestedFix: `Increase Inside (Gutter) Margin in Interior Studio to at least ${minGutter}".`,
      })
    );
  } else {
    issues.push(
      makeIssue({
        code: 'INTERIOR_GUTTER_OK',
        title: 'Interior gutter margin meets KDP binding standard',
        status: 'PASS',
        severity: 'info',
        category: 'margins',
        message: `Inside margin ${m.inside}" satisfies KDP's ${minGutter}" minimum for ${project.pageCount} pages.`,
        whyItMatters: 'Keeps content comfortably readable away from the spine.',
        expected: `≥ ${minGutter}"`,
        actual: `${m.inside}"`,
        suggestedFix: 'No action needed.',
      })
    );
  }

  if (m.outside < minOuter || m.top < minOuter || m.bottom < minOuter) {
    issues.push(
      makeIssue({
        code: 'INTERIOR_OUTSIDE_MARGIN_TOO_SMALL',
        title: 'Interior outside/top/bottom margin below KDP minimum',
        status: 'FAIL',
        severity: 'error',
        category: 'margins',
        message: `One or more outer margins (${m.outside}" / ${m.top}" / ${m.bottom}") are below the ${minOuter}" minimum (${project.interiorDesign.bleed ? 'with bleed' : 'without bleed'}).`,
        whyItMatters: 'KDP rejects manuscripts with live text or margins too close to the trim edge.',
        expected: `≥ ${minOuter}" on outside, top, and bottom`,
        actual: `Outside ${m.outside}", Top ${m.top}", Bottom ${m.bottom}"`,
        suggestedFix: `Raise outside, top, and bottom margins in Interior Studio to at least ${minOuter}".`,
      })
    );
  } else {
    issues.push(
      makeIssue({
        code: 'INTERIOR_OUTER_MARGINS_OK',
        title: 'Interior outer, top & bottom margins verified',
        status: 'PASS',
        severity: 'info',
        category: 'margins',
        message: `Margins (${m.outside}" / ${m.top}" / ${m.bottom}") meet KDP requirements.`,
        whyItMatters: 'Protects interior pages during trimming.',
        expected: `≥ ${minOuter}"`,
        actual: `${m.outside}" / ${m.top}" / ${m.bottom}"`,
        suggestedFix: 'No action needed.',
      })
    );
  }

  if (project.interiorDesign.pages.length === 0) {
    issues.push(
      makeIssue({
        code: 'INTERIOR_NO_PAGES',
        title: 'No interior pages created yet',
        status: 'FAIL',
        severity: 'error',
        category: 'dimensions',
        message: 'Interior Studio currently contains 0 designed pages.',
        whyItMatters: 'A book manuscript requires designed pages before exporting an interior PDF.',
        expected: 'At least 1 interior page (24+ total pages for KDP paperback print)',
        actual: '0 pages',
        suggestedFix: 'Open Interior Studio and add pages or apply a journal/planner/coloring template.',
      })
    );
  } else if (
    project.bindingType !== 'ebook' &&
    project.interiorDesign.pages.length < project.pageCount
  ) {
    issues.push(
      makeIssue({
        code: 'INTERIOR_DESIGNED_LESS_THAN_TARGET',
        title: `Designed pages (${project.interiorDesign.pages.length}) fewer than target book page count (${project.pageCount})`,
        status: 'WARNING',
        severity: 'warning',
        category: 'dimensions',
        message: `You have designed ${project.interiorDesign.pages.length} page(s), while Book Settings specifies ${project.pageCount} total pages for spine calculation.`,
        whyItMatters:
          'Your final uploaded KDP interior PDF page count must match the exact page count used to calculate your paperback/hardcover spine width.',
        expected: `${project.pageCount} pages`,
        actual: `${project.interiorDesign.pages.length} designed pages`,
        suggestedFix:
          'Use "Repeat Page / Batch Duplicate" in Interior Studio to reach your exact target page count, or update Book Page Count to match.',
      })
    );
  }

  // Inspect each interior page
  let interiorSafeViolations = 0;
  let interiorLowDpiCount = 0;
  let interiorFontErrorCount = 0;

  project.interiorDesign.pages.forEach((page, pIdx) => {
    const isRight = pIdx % 2 === 0;
    const leftM = isRight ? m.inside : m.outside + interiorDims.bleedOutsideIn;
    const rightM = isRight ? m.outside + interiorDims.bleedOutsideIn : m.inside;
    const safeRect = {
      x: leftM,
      y: m.top + interiorDims.bleedTopIn,
      width: Math.max(0.5, interiorDims.pageWidthIn - leftM - rightM),
      height: Math.max(0.5, interiorDims.pageHeightIn - m.top - m.bottom - interiorDims.bleedTopIn - interiorDims.bleedBottomIn),
    };

    for (const layer of page.layers) {
      if (!layer.visible) continue;
      if (layer.type === 'text') {
        if (!isRectInside({ x: layer.x, y: layer.y, width: layer.width, height: layer.height }, safeRect)) {
          interiorSafeViolations++;
          if (interiorSafeViolations <= 5) {
            issues.push(
              makeIssue({
                code: 'INTERIOR_TEXT_OUTSIDE_MARGINS',
                title: `Page ${pIdx + 1}: Text "${layer.name}" extends outside print-safe margins`,
                status: 'FAIL',
                severity: 'error',
                category: 'safe-zone',
                layerId: layer.id,
                pageIndex: pIdx,
                message: `Text on "${page.title}" crosses past your safe margin boundary.`,
                whyItMatters: 'KDP rejects interior manuscripts when live text enters margin or bleed zones.',
                expected: `Inside page safe zone`,
                actual: `X=${layer.x.toFixed(2)}", Y=${layer.y.toFixed(2)}"`,
                suggestedFix: `Open Page ${pIdx + 1} in Interior Studio and move "${layer.name}" inside the green safe border.`,
              })
            );
          }
        }

        const fams = new Set<string>([layer.fontFamily, ...(layer.runs?.map((r) => r.fontFamily).filter(Boolean) as string[] ?? [])]);
        for (const fam of fams) {
          const match = allFonts.find((f) => f.family.toLowerCase() === fam.toLowerCase());
          if (!match || !match.embeddable) {
            interiorFontErrorCount++;
            issues.push(
              makeIssue({
                code: 'INTERIOR_FONT_ERROR',
                title: `Page ${pIdx + 1}: Font "${fam}" unavailable or non-embeddable`,
                status: 'FAIL',
                severity: 'error',
                category: 'typography',
                layerId: layer.id,
                pageIndex: pIdx,
                message: `Font "${fam}" cannot be embedded into the exported KDP interior PDF.`,
                whyItMatters: 'KDP requires all interior fonts to be embedded cleanly.',
                expected: 'Embeddable studio font',
                actual: fam,
                suggestedFix: 'Change font to an embeddable bundled font or import it in Typography Studio.',
              })
            );
          }
        }
      }

      if (layer.type === 'image') {
        const asset = assets.find((a) => a.id === layer.assetId);
        if (!asset) {
          issues.push(
            makeIssue({
              code: 'INTERIOR_MISSING_ASSET',
              title: `Page ${pIdx + 1}: Missing artwork "${layer.name}"`,
              status: 'FAIL',
              severity: 'error',
              category: 'quality',
              layerId: layer.id,
              pageIndex: pIdx,
              message: 'Referenced artwork asset no longer exists in the Artwork Library.',
              whyItMatters: 'Will export as a blank area in the book interior.',
              expected: 'Valid artwork asset',
              actual: 'Missing',
              suggestedFix: 'Re-import or swap artwork on this page.',
            })
          );
        } else {
          const dpi = Math.min(asset.widthPx / Math.max(0.1, layer.width), asset.heightPx / Math.max(0.1, layer.height));
          if (dpi < 295 && project.bindingType !== 'ebook') {
            interiorLowDpiCount++;
            if (interiorLowDpiCount <= 5) {
              issues.push(
                makeIssue({
                  code: 'INTERIOR_LOW_DPI',
                  title: `Page ${pIdx + 1}: Illustration "${asset.customName}" is ${Math.round(dpi)} DPI`,
                  status: 'FAIL',
                  severity: 'error',
                  category: 'resolution',
                  layerId: layer.id,
                  pageIndex: pIdx,
                  message: `Placed illustration resolution is below KDP's 300 DPI print standard.`,
                  whyItMatters: 'Coloring pages and illustrations below 300 DPI print jagged or blurry.',
                  expected: '≥ 300 DPI',
                  actual: `${Math.round(dpi)} DPI`,
                  suggestedFix: 'Scale the illustration slightly smaller or upload a higher-resolution source file.',
                })
              );
            }
          }
          // Check bleed missing if artwork touches edge while bleed=false
          const touchesEdge =
            layer.x <= 0.05 ||
            layer.y <= 0.05 ||
            layer.x + layer.width >= interiorDims.pageWidthIn - 0.05 ||
            layer.y + layer.height >= interiorDims.pageHeightIn - 0.05;
          if (touchesEdge && !project.interiorDesign.bleed) {
            issues.push(
              makeIssue({
                code: 'INTERIOR_MISSING_BLEED_FOR_EDGE_ART',
                title: `Page ${pIdx + 1}: Edge-to-edge artwork without interior bleed enabled`,
                status: 'FAIL',
                severity: 'error',
                category: 'bleed',
                layerId: layer.id,
                pageIndex: pIdx,
                message: `Image "${layer.name}" touches the trim edge, but Interior Bleed is currently turned off.`,
                whyItMatters: 'KDP requires selecting "Bleed" (+0.125" top/bottom/outside) whenever images reach the page edge.',
                expected: 'Enable Bleed (+0.125") OR keep artwork inside margins',
                actual: 'Bleed disabled with edge-touching artwork',
                suggestedFix: 'Enable Interior Bleed in Interior Studio, or inset the illustration inside print-safe margins.',
              })
            );
          }
        }
      }
    }
  });

  if (interiorSafeViolations === 0 && project.interiorDesign.pages.length > 0) {
    issues.push(
      makeIssue({
        code: 'INTERIOR_SAFE_PASS',
        title: 'All interior text layers respect print-safe margins',
        status: 'PASS',
        severity: 'info',
        category: 'safe-zone',
        message: `Checked ${project.interiorDesign.pages.length} designed interior page(s).`,
        whyItMatters: 'Prevents KDP manuscript rejection.',
        expected: 'All text inside safe margins',
        actual: 'Verified',
        suggestedFix: 'No action needed.',
      })
    );
  }

  if (interiorLowDpiCount === 0 && interiorFontErrorCount === 0 && project.interiorDesign.pages.length > 0) {
    issues.push(
      makeIssue({
        code: 'INTERIOR_QUALITY_PASS',
        title: 'Interior image resolution & font embedding checks passed',
        status: 'PASS',
        severity: 'info',
        category: 'quality',
        message: 'All placed interior images and fonts meet technical requirements.',
        whyItMatters: 'Ensures crisp printing across every page.',
        expected: '300 DPI images & embedded fonts',
        actual: 'Verified',
        suggestedFix: 'No action needed.',
      })
    );
  }

  return buildReport(
    project,
    geom,
    'interior',
    `Interior Manuscript QA (${project.interiorDesign.pages.length} page${project.interiorDesign.pages.length === 1 ? '' : 's'})`,
    issues
  );
}
