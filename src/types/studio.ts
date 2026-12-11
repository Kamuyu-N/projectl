export type StudioModuleId =
  | 'dashboard'
  | 'projects'
  | 'artwork'
  | 'designer'
  | 'cover'
  | 'interior'
  | 'typography'
  | 'series'
  | 'compliance'
  | 'export'
  | 'settings';

export type ProjectStatus =
  | 'Idea'
  | 'In Progress'
  | 'Design Review'
  | 'Compliance Check'
  | 'Ready for Export'
  | 'Published';

export type BookType =
  | 'Journal'
  | 'Planner'
  | 'Coloring Book'
  | 'Activity Book'
  | 'Illustrated Book'
  | 'Notebook'
  | 'Custom';

export type BindingType = 'paperback' | 'hardcover' | 'ebook';
export type PaperType = 'white' | 'cream';
export type InkType = 'bw' | 'standard-color' | 'premium-color';
export type CoverType =
  | 'ebook-front'
  | 'paperback-front'
  | 'paperback-full-wrap'
  | 'hardcover-full-wrap';

export type ArtworkCategory =
  | 'Cover artwork'
  | 'Interior illustrations'
  | 'Backgrounds'
  | 'Decorative elements'
  | 'Characters'
  | 'Patterns'
  | 'Textures'
  | 'Reference images'
  | 'Other';

export type AssetRightsStatus =
  | 'Not reviewed'
  | 'Reviewing terms'
  | 'Commercial-use terms reviewed'
  | 'Restricted use'
  | 'Permission required';

export type FontCategory =
  | 'Elegant Serif'
  | 'Modern Serif'
  | 'Sans-Serif'
  | 'Handwritten'
  | 'Script'
  | 'Calligraphy'
  | 'Decorative'
  | 'Playful Feminine'
  | 'Minimalist'
  | 'Display'
  | 'Bold'
  | 'Italic';

export interface TextRun {
  id: string;
  text: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  color?: string;
  letterSpacing?: number;
}

export interface BaseLayer {
  id: string;
  name: string;
  type: 'image' | 'text' | 'shape' | 'background' | 'decorative';
  /** Physical position & dimensions in inches */
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked: boolean;
  visible: boolean;
  groupId?: string;
}

export interface ImageLayer extends BaseLayer {
  type: 'image';
  assetId: string;
  fit: 'cover' | 'contain' | 'fill';
  filter: 'none' | 'grayscale' | 'bw-coloring' | 'soft-warm';
  brightness: number; // 100 default
  contrast: number; // 100 default
  borderRadius: number; // inches
}

export interface TextLayer extends BaseLayer {
  type: 'text';
  text: string;
  /** Optional rich multi-font runs inside the same text box */
  runs?: TextRun[];
  fontFamily: string;
  fontSize: number; // pt
  fontWeight: number;
  fontStyle: 'normal' | 'italic';
  color: string;
  textAlign: 'left' | 'center' | 'right' | 'justify';
  verticalAlign: 'top' | 'middle' | 'bottom';
  letterSpacing: number; // em
  lineHeight: number;
  outlineColor?: string;
  outlineWidth?: number; // pt
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  role?: 'title' | 'subtitle' | 'author' | 'spine' | 'heading' | 'body' | 'prompt' | 'custom';
}

export interface ShapeLayer extends BaseLayer {
  type: 'shape';
  shapeKind: 'rectangle' | 'rounded-rect' | 'ellipse' | 'line' | 'arch' | 'frame';
  fill: string;
  stroke: string;
  strokeWidth: number; // pt
  borderRadius: number; // inches
}

export interface BackgroundLayer extends BaseLayer {
  type: 'background';
  fillType: 'solid' | 'gradient' | 'image';
  color: string;
  gradientEnd?: string;
  gradientAngle?: number;
  assetId?: string;
}

export type DecorativeKind =
  | 'divider-floral'
  | 'corner-flourish'
  | 'star-cluster'
  | 'ribbon-banner'
  | 'botanical-frame'
  | 'writing-lines'
  | 'dot-grid'
  | 'checkbox-list'
  | 'reflection-box'
  | 'header-banner';

export interface DecorativeLayer extends BaseLayer {
  type: 'decorative';
  decorativeKind: DecorativeKind;
  color: string;
  secondaryColor?: string;
  strokeWidth: number; // pt
  spacingIn?: number; // inches between lines / dots / checkboxes
  rowCount?: number;
  labelText?: string;
}

export type CanvasLayer =
  | ImageLayer
  | TextLayer
  | ShapeLayer
  | BackgroundLayer
  | DecorativeLayer;

export interface CoverDocument {
  coverType: CoverType;
  backgroundColor: string;
  layers: CanvasLayer[];
  showGuides: boolean;
  showSafeZones: boolean;
  showBleed: boolean;
  showBarcodeZone: boolean;
  snapToGuides: boolean;
  kdpAutoBarcode: boolean;
  uploadedCoverAssetId?: string;
  uploadedCoverValidated?: boolean;
  updatedAt: string;
}

export interface InteriorPage {
  id: string;
  title: string;
  templateKind:
    | 'blank'
    | 'lined-journal'
    | 'dot-grid'
    | 'daily-planner'
    | 'weekly-planner'
    | 'reflection-prompt'
    | 'coloring-page'
    | 'illustrated-story'
    | 'custom';
  backgroundColor: string;
  layers: CanvasLayer[];
  showPageNumber: boolean;
  notes?: string;
}

export interface InteriorMargins {
  inside: number; // gutter in inches
  outside: number;
  top: number;
  bottom: number;
}

export interface InteriorDocument {
  pages: InteriorPage[];
  margins: InteriorMargins;
  bleed: boolean;
  pageNumbering: {
    enabled: boolean;
    startPage: number;
    position: 'bottom-center' | 'bottom-outer' | 'top-outer';
    fontFamily: string;
    fontSize: number;
    color: string;
  };
  updatedAt: string;
}

export type ValidationStatus = 'PASS' | 'WARNING' | 'FAIL' | 'UNABLE_TO_VERIFY';
export type ValidationSeverity = 'error' | 'warning' | 'info' | 'unable_to_verify';

export interface ValidationIssue {
  id: string;
  code: string;
  title: string;
  status: ValidationStatus;
  severity: ValidationSeverity;
  category:
    | 'dimensions'
    | 'resolution'
    | 'bleed'
    | 'safe-zone'
    | 'spine'
    | 'barcode'
    | 'format'
    | 'typography'
    | 'margins'
    | 'quality'
    | 'licensing'
    | 'policy';
  message: string;
  whyItMatters: string;
  expected?: string;
  actual?: string;
  suggestedFix: string;
  manualConfirmed?: boolean;
  layerId?: string;
  pageIndex?: number;
}

export interface ComplianceReportRecord {
  id: string;
  createdAt: string;
  target: 'source-cover-image' | 'cover-design' | 'cover-pdf' | 'interior' | 'project-qa';
  targetLabel: string;
  overallStatus: 'PASS' | 'WARNING' | 'FAIL';
  isKdpCompliant: boolean;
  failCount: number;
  warningCount: number;
  passCount: number;
  unableToVerifyCount: number;
  issues: ValidationIssue[];
  specSnapshot: {
    bindingType: BindingType;
    coverType: CoverType;
    trimWidthIn: number;
    trimHeightIn: number;
    pageCount: number;
    paperType: PaperType;
    inkType: InkType;
    bleed: boolean;
    expectedWidthIn: number;
    expectedHeightIn: number;
    spineWidthIn: number;
  };
}

export interface ExportHistoryRecord {
  id: string;
  exportedAt: string;
  format: 'PDF' | 'PNG' | 'JPEG' | 'WebP' | 'ZIP' | 'PACKAGE';
  scope:
    | 'cover-front'
    | 'cover-full-wrap'
    | 'interior-complete'
    | 'interior-page'
    | 'interior-range'
    | 'batch-all'
    | 'project-package';
  filename: string;
  dpi: number;
  fileSizeBytes: number;
  wasCompliantAtExport: boolean;
  labeledAsDraft: boolean;
  notes?: string;
}

export interface BookProject {
  id: string;
  title: string;
  subtitle: string;
  authorName: string;
  bookType: BookType;
  customBookTypeLabel?: string;
  creativeBrief: string;
  description: string;
  trimSizeId: string;
  customTrimWidthIn?: number;
  customTrimHeightIn?: number;
  bindingType: BindingType;
  pageCount: number;
  paperType: PaperType;
  inkType: InkType;
  bleed: boolean;
  aiContentDisclosure: 'none' | 'ai-assisted' | 'ai-generated';
  coverDesign: CoverDocument;
  interiorDesign: InteriorDocument;
  artworkIds: string[];
  typographyPresetIds: string[];
  seriesId?: string;
  notes: string;
  complianceHistory: ComplianceReportRecord[];
  exportHistory: ExportHistoryRecord[];
  status: ProjectStatus;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  lastEditedTarget?: 'cover' | 'interior' | 'designer';
}

export interface ArtworkAsset {
  id: string;
  originalFilename: string;
  customName: string;
  mimeType: string;
  fileSize: number;
  /** Original uploaded image — NEVER overwritten */
  originalBlob: Blob;
  thumbnailBlob: Blob;
  widthPx: number;
  heightPx: number;
  /** Default print resolution calculation basis (300 DPI) */
  assumedDpi: number;
  /** Quantitative Laplacian variance sharpness score (lower = potentially blurry) */
  sharpnessScore?: number;
  tags: string[];
  category: ArtworkCategory;
  collections: string[];
  projectIds: string[];
  seriesIds: string[];
  importDate: string;
  sourceApp: string;
  rightsStatus: AssetRightsStatus;
  licenseNotes: string;
  assetNotes: string;
}

export interface FontStyleSpec {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  fontStyle: 'normal' | 'italic';
  letterSpacing: number;
  lineHeight: number;
  color: string;
}

export interface TypographyPreset {
  id: string;
  name: string;
  description: string;
  mood: string;
  titleStyle: FontStyleSpec;
  subtitleStyle: FontStyleSpec;
  authorStyle: FontStyleSpec;
  bodyStyle: FontStyleSpec;
  accentStyle: FontStyleSpec;
  isBuiltIn: boolean;
  createdAt: string;
}

export interface CustomFontRecord {
  id: string;
  family: string;
  displayName: string;
  fileName: string;
  mimeType: string;
  blob: Blob;
  categories: FontCategory[];
  origin: 'imported';
  licenseNote: string;
  embeddable: boolean;
  importedAt: string;
}

export interface SeriesProfile {
  id: string;
  name: string;
  description: string;
  colorPalette: { id: string; name: string; hex: string }[];
  fontCombination: {
    titleFont: string;
    subtitleFont: string;
    authorFont: string;
    bodyFont: string;
  };
  typographyPresetIds: string[];
  illustrationStyleNotes: string;
  characterReferenceAssetIds: string[];
  coverTemplateLayers: CanvasLayer[];
  coverBackgroundColor: string;
  decorativeStyles: DecorativeKind[];
  backgroundStyle: {
    primaryColor: string;
    secondaryColor: string;
    note: string;
  };
  designRules: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedTemplate {
  id: string;
  name: string;
  kind: 'cover' | 'interior';
  category: string;
  description: string;
  backgroundColor: string;
  layers: CanvasLayer[];
  createdAt: string;
}

export interface ProjectSnapshot {
  id: string;
  projectId: string;
  scope: 'cover' | 'interior' | 'project';
  label: string;
  createdAt: string;
  coverDesign?: CoverDocument;
  interiorDesign?: InteriorDocument;
  pageCount?: number;
}

export interface StudioSettings {
  id: 'default';
  defaultBookType: BookType;
  defaultTrimSizeId: string;
  defaultExportFormat: 'PDF' | 'PNG' | 'JPEG' | 'WebP';
  defaultResolutionDpi: number;
  themeVariant: 'blush-atelier' | 'lavender-mist' | 'warm-petal';
  defaultArtworkCategory: ArtworkCategory;
  autoTagFromFilename: boolean;
  remindRightsBeforeExport: boolean;
  strictComplianceBlock: boolean;
  showGuideLabels: boolean;
  snapToGuidesDefault: boolean;
  autoSaveEnabled: boolean;
}
