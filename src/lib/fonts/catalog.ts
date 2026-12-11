import type { CustomFontRecord, FontCategory } from '../../types/studio';

export interface BundledFontVariant {
  weight: number;
  style: 'normal' | 'italic';
  ttfPath: string;
}

export interface StudioFontInfo {
  id: string;
  family: string;
  displayName: string;
  categories: FontCategory[];
  origin: 'bundled' | 'imported' | 'local';
  license: string;
  commercialSafe: boolean;
  embeddable: boolean;
  sampleLine: string;
  variants: BundledFontVariant[];
  customRecord?: CustomFontRecord;
}

export const ALL_FONT_CATEGORIES: FontCategory[] = [
  'Elegant Serif',
  'Modern Serif',
  'Sans-Serif',
  'Handwritten',
  'Script',
  'Calligraphy',
  'Decorative',
  'Playful Feminine',
  'Minimalist',
  'Display',
  'Bold',
  'Italic',
];

export const BUNDLED_STUDIO_FONTS: StudioFontInfo[] = [
  {
    id: 'font-playfair-display',
    family: 'Playfair Display',
    displayName: 'Playfair Display',
    categories: ['Elegant Serif', 'Display', 'Bold', 'Italic'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'Bloom & Botanical Daily Journal',
    variants: [
      { weight: 400, style: 'normal', ttfPath: '/fonts/playfair-display-400.ttf' },
      { weight: 400, style: 'italic', ttfPath: '/fonts/playfair-display-400-italic.ttf' },
      { weight: 700, style: 'normal', ttfPath: '/fonts/playfair-display-700.ttf' },
    ],
  },
  {
    id: 'font-cormorant-garamond',
    family: 'Cormorant Garamond',
    displayName: 'Cormorant Garamond',
    categories: ['Elegant Serif', 'Italic', 'Display'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'Velvet Petals & Quiet Mornings',
    variants: [
      { weight: 400, style: 'normal', ttfPath: '/fonts/cormorant-garamond-400.ttf' },
      { weight: 400, style: 'italic', ttfPath: '/fonts/cormorant-garamond-400-italic.ttf' },
      { weight: 600, style: 'normal', ttfPath: '/fonts/cormorant-garamond-600.ttf' },
      { weight: 700, style: 'normal', ttfPath: '/fonts/cormorant-garamond-700.ttf' },
    ],
  },
  {
    id: 'font-lora',
    family: 'Lora',
    displayName: 'Lora',
    categories: ['Modern Serif', 'Italic', 'Bold'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'Mindful Reflections & Gratitude Notes',
    variants: [
      { weight: 400, style: 'normal', ttfPath: '/fonts/lora-400.ttf' },
      { weight: 400, style: 'italic', ttfPath: '/fonts/lora-400-italic.ttf' },
      { weight: 700, style: 'normal', ttfPath: '/fonts/lora-700.ttf' },
    ],
  },
  {
    id: 'font-libre-baskerville',
    family: 'Libre Baskerville',
    displayName: 'Libre Baskerville',
    categories: ['Modern Serif', 'Elegant Serif', 'Italic', 'Bold'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'A Classic Treasury of Prompts',
    variants: [
      { weight: 400, style: 'normal', ttfPath: '/fonts/libre-baskerville-400.ttf' },
      { weight: 400, style: 'italic', ttfPath: '/fonts/libre-baskerville-400-italic.ttf' },
      { weight: 700, style: 'normal', ttfPath: '/fonts/libre-baskerville-700.ttf' },
    ],
  },
  {
    id: 'font-plus-jakarta-sans',
    family: 'Plus Jakarta Sans',
    displayName: 'Plus Jakarta Sans',
    categories: ['Sans-Serif', 'Minimalist', 'Bold'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: '2026 PERSONAL STUDIO PLANNER',
    variants: [
      { weight: 400, style: 'normal', ttfPath: '/fonts/plus-jakarta-sans-400.ttf' },
      { weight: 600, style: 'normal', ttfPath: '/fonts/plus-jakarta-sans-600.ttf' },
      { weight: 700, style: 'normal', ttfPath: '/fonts/plus-jakarta-sans-700.ttf' },
    ],
  },
  {
    id: 'font-dm-sans',
    family: 'DM Sans',
    displayName: 'DM Sans',
    categories: ['Sans-Serif', 'Minimalist', 'Italic', 'Bold'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'Clean Editorial Author Credits',
    variants: [
      { weight: 400, style: 'normal', ttfPath: '/fonts/dm-sans-400.ttf' },
      { weight: 400, style: 'italic', ttfPath: '/fonts/dm-sans-400-italic.ttf' },
      { weight: 700, style: 'normal', ttfPath: '/fonts/dm-sans-700.ttf' },
    ],
  },
  {
    id: 'font-quicksand',
    family: 'Quicksand',
    displayName: 'Quicksand',
    categories: ['Playful Feminine', 'Sans-Serif', 'Minimalist', 'Bold'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'Sweet Self-Care & Habit Tracker',
    variants: [
      { weight: 400, style: 'normal', ttfPath: '/fonts/quicksand-400.ttf' },
      { weight: 600, style: 'normal', ttfPath: '/fonts/quicksand-600.ttf' },
      { weight: 700, style: 'normal', ttfPath: '/fonts/quicksand-700.ttf' },
    ],
  },
  {
    id: 'font-caveat',
    family: 'Caveat',
    displayName: 'Caveat',
    categories: ['Handwritten', 'Playful Feminine', 'Bold'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'Today I am grateful for little joys',
    variants: [
      { weight: 400, style: 'normal', ttfPath: '/fonts/caveat-400.ttf' },
      { weight: 700, style: 'normal', ttfPath: '/fonts/caveat-700.ttf' },
    ],
  },
  {
    id: 'font-patrick-hand',
    family: 'Patrick Hand',
    displayName: 'Patrick Hand',
    categories: ['Handwritten', 'Playful Feminine'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'Creative Activity & Doodle Notes',
    variants: [{ weight: 400, style: 'normal', ttfPath: '/fonts/patrick-hand-400.ttf' }],
  },
  {
    id: 'font-dancing-script',
    family: 'Dancing Script',
    displayName: 'Dancing Script',
    categories: ['Script', 'Playful Feminine', 'Bold'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'Whimsical Rose Garden Stories',
    variants: [
      { weight: 400, style: 'normal', ttfPath: '/fonts/dancing-script-400.ttf' },
      { weight: 700, style: 'normal', ttfPath: '/fonts/dancing-script-700.ttf' },
    ],
  },
  {
    id: 'font-pacifico',
    family: 'Pacifico',
    displayName: 'Pacifico',
    categories: ['Script', 'Playful Feminine', 'Display'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'Dreamy Pastel Coloring Book',
    variants: [{ weight: 400, style: 'normal', ttfPath: '/fonts/pacifico-400.ttf' }],
  },
  {
    id: 'font-great-vibes',
    family: 'Great Vibes',
    displayName: 'Great Vibes',
    categories: ['Calligraphy', 'Script', 'Decorative'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'Lavender & Silk Keepsake Edition',
    variants: [{ weight: 400, style: 'normal', ttfPath: '/fonts/great-vibes-400.ttf' }],
  },
  {
    id: 'font-alex-brush',
    family: 'Alex Brush',
    displayName: 'Alex Brush',
    categories: ['Calligraphy', 'Script'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'Romantic Botanical Stationery',
    variants: [{ weight: 400, style: 'normal', ttfPath: '/fonts/alex-brush-400.ttf' }],
  },
  {
    id: 'font-cinzel-decorative',
    family: 'Cinzel Decorative',
    displayName: 'Cinzel Decorative',
    categories: ['Decorative', 'Display', 'Bold'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'ENCHANTED ATELIER SERIES',
    variants: [
      { weight: 400, style: 'normal', ttfPath: '/fonts/cinzel-decorative-400.ttf' },
      { weight: 700, style: 'normal', ttfPath: '/fonts/cinzel-decorative-700.ttf' },
    ],
  },
  {
    id: 'font-abril-fatface',
    family: 'Abril Fatface',
    displayName: 'Abril Fatface',
    categories: ['Display', 'Bold', 'Decorative'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'The Floral Coloring Treasury',
    variants: [{ weight: 400, style: 'normal', ttfPath: '/fonts/abril-fatface-400.ttf' }],
  },
  {
    id: 'font-montserrat',
    family: 'Montserrat',
    displayName: 'Montserrat',
    categories: ['Minimalist', 'Sans-Serif', 'Bold', 'Italic'],
    origin: 'bundled',
    license: 'SIL Open Font License 1.1 (Commercial & Print Embedding Permitted)',
    commercialSafe: true,
    embeddable: true,
    sampleLine: 'MODERN STUDIO EDITION',
    variants: [
      { weight: 400, style: 'normal', ttfPath: '/fonts/montserrat-400.ttf' },
      { weight: 400, style: 'italic', ttfPath: '/fonts/montserrat-400-italic.ttf' },
      { weight: 700, style: 'normal', ttfPath: '/fonts/montserrat-700.ttf' },
    ],
  },
];

const registeredCustomFonts = new Set<string>();

/**
 * Registers an imported font binary (TTF/OTF/WOFF) into document.fonts so
 * canvas rendering and live typography previews immediately display it.
 */
export async function registerCustomFontFace(font: CustomFontRecord): Promise<boolean> {
  if (typeof window === 'undefined' || typeof FontFace === 'undefined') return false;
  if (registeredCustomFonts.has(font.id)) return true;

  try {
    const buffer = await font.blob.arrayBuffer();
    const face = new FontFace(font.family, buffer);
    const loaded = await face.load();
    document.fonts.add(loaded);
    registeredCustomFonts.add(font.id);
    return true;
  } catch {
    return false;
  }
}

export function getAllAvailableFonts(customFonts: CustomFontRecord[]): StudioFontInfo[] {
  const imported: StudioFontInfo[] = customFonts.map((cf) => ({
    id: cf.id,
    family: cf.family,
    displayName: cf.displayName,
    categories: cf.categories.length > 0 ? cf.categories : ['Decorative'],
    origin: 'imported',
    license: cf.licenseNote || 'User-imported font — verify commercial embedding license before KDP publication.',
    commercialSafe: false,
    embeddable: cf.embeddable,
    sampleLine: 'Custom Studio Typography Sample',
    variants: [],
    customRecord: cf,
  }));
  return [...BUNDLED_STUDIO_FONTS, ...imported];
}

/**
 * Resolves exact TTF/OTF bytes for PDF embedding. Returns null if the font is
 * unavailable or marked non-embeddable so PDF export NEVER silently substitutes.
 */
export async function loadEmbeddableFontBytes(
  fontFamily: string,
  weight: number,
  style: 'normal' | 'italic',
  customFonts: CustomFontRecord[]
): Promise<{ bytes: Uint8Array; source: 'bundled' | 'imported'; resolvedLabel: string } | null> {
  const custom = customFonts.find((f) => f.family.toLowerCase() === fontFamily.toLowerCase());
  if (custom) {
    if (!custom.embeddable) {
      return null;
    }
    const raw = new Uint8Array(await custom.blob.arrayBuffer());
    // Convert WOFF 1.0 to uncompressed SFNT if user uploaded a .woff file
    if (raw.length >= 44 && raw[0] === 0x77 && raw[1] === 0x4f && raw[2] === 0x46 && raw[3] === 0x46) {
      const sfnt = await browserWoffToSfnt(raw);
      return sfnt ? { bytes: sfnt, source: 'imported', resolvedLabel: custom.displayName } : null;
    }
    return { bytes: raw, source: 'imported', resolvedLabel: custom.displayName };
  }

  const bundled = BUNDLED_STUDIO_FONTS.find((f) => f.family.toLowerCase() === fontFamily.toLowerCase());
  if (!bundled) {
    return null;
  }

  // Pick closest matching variant inside the exact same font family (never switch families!)
  const exact = bundled.variants.find((v) => v.weight === weight && v.style === style);
  const sameStyle = bundled.variants.find((v) => v.style === style);
  const sameWeight = bundled.variants.find((v) => v.weight === weight);
  const chosen = exact ?? sameStyle ?? sameWeight ?? bundled.variants[0];

  const response = await fetch(chosen.ttfPath);
  if (!response.ok) {
    return null;
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  return {
    bytes,
    source: 'bundled',
    resolvedLabel: `${bundled.displayName} (${chosen.weight} ${chosen.style})`,
  };
}

/**
 * Browser-native WOFF 1.0 -> SFNT (TTF/OTF) decompression for imported .woff fonts
 */
async function browserWoffToSfnt(woffBytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const view = new DataView(woffBytes.buffer, woffBytes.byteOffset, woffBytes.byteLength);
    const flavor = view.getUint32(4, false);
    const numTables = view.getUint16(12, false);

    const tables: { tag: Uint8Array; origLength: number; origChecksum: number; data: Uint8Array }[] = [];
    let dirOffset = 44;

    for (let i = 0; i < numTables; i++) {
      const tag = woffBytes.slice(dirOffset, dirOffset + 4);
      const offset = view.getUint32(dirOffset + 4, false);
      const compLength = view.getUint32(dirOffset + 8, false);
      const origLength = view.getUint32(dirOffset + 12, false);
      const origChecksum = view.getUint32(dirOffset + 16, false);
      dirOffset += 20;

      const slice = woffBytes.slice(offset, offset + compLength);
      let data: Uint8Array;
      if (compLength < origLength) {
        const ds = new DecompressionStream('deflate');
        const writer = ds.writable.getWriter();
        writer.write(slice);
        writer.close();
        const inflated = await new Response(ds.readable).arrayBuffer();
        data = new Uint8Array(inflated);
      } else {
        data = slice;
      }
      tables.push({ tag, origLength, origChecksum, data });
    }

    let maxPower2 = 1;
    let entrySelector = 0;
    while (maxPower2 * 2 <= numTables) {
      maxPower2 *= 2;
      entrySelector += 1;
    }
    const searchRange = maxPower2 * 16;
    const rangeShift = numTables * 16 - searchRange;

    const headerSize = 12 + numTables * 16;
    let totalSize = headerSize;
    for (const t of tables) {
      totalSize += (t.data.length + 3) & ~3;
    }

    const out = new Uint8Array(totalSize);
    const outView = new DataView(out.buffer);
    outView.setUint32(0, flavor, false);
    outView.setUint16(4, numTables, false);
    outView.setUint16(6, searchRange, false);
    outView.setUint16(8, entrySelector, false);
    outView.setUint16(10, rangeShift, false);

    let dataOffset = headerSize;
    let tableDirOffset = 12;
    for (const t of tables) {
      out.set(t.tag, tableDirOffset);
      outView.setUint32(tableDirOffset + 4, t.origChecksum, false);
      outView.setUint32(tableDirOffset + 8, dataOffset, false);
      outView.setUint32(tableDirOffset + 12, t.origLength, false);
      tableDirOffset += 16;

      out.set(t.data, dataOffset);
      dataOffset += (t.data.length + 3) & ~3;
    }
    return out;
  } catch {
    return null;
  }
}
