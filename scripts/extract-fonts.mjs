import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Converts a WOFF 1.0 buffer into a standard uncompressed TTF/OTF (SFNT) buffer
 * so @pdf-lib/fontkit can natively embed every bundled SIL OFL font into PDFs.
 */
function woffToSfnt(woffBuf) {
  const sig = woffBuf.readUInt32BE(0);
  if (sig !== 0x774f4646) {
    throw new Error('Not a WOFF 1.0 file');
  }
  const flavor = woffBuf.readUInt32BE(4);
  const numTables = woffBuf.readUInt16BE(12);

  const tables = [];
  let dirOffset = 44;
  for (let i = 0; i < numTables; i++) {
    const tag = woffBuf.subarray(dirOffset, dirOffset + 4);
    const offset = woffBuf.readUInt32BE(dirOffset + 4);
    const compLength = woffBuf.readUInt32BE(dirOffset + 8);
    const origLength = woffBuf.readUInt32BE(dirOffset + 12);
    const origChecksum = woffBuf.readUInt32BE(dirOffset + 16);
    dirOffset += 20;

    const rawSlice = woffBuf.subarray(offset, offset + compLength);
    const data = compLength < origLength ? zlib.inflateSync(rawSlice) : Buffer.from(rawSlice);
    tables.push({ tag, origLength, origChecksum, data });
  }

  // Compute SFNT header values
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
    const padded = (t.data.length + 3) & ~3;
    totalSize += padded;
  }

  const out = Buffer.alloc(totalSize);
  out.writeUInt32BE(flavor, 0);
  out.writeUInt16BE(numTables, 4);
  out.writeUInt16BE(searchRange, 6);
  out.writeUInt16BE(entrySelector, 8);
  out.writeUInt16BE(rangeShift, 10);

  let dataOffset = headerSize;
  let tableDirOffset = 12;
  for (const t of tables) {
    t.tag.copy(out, tableDirOffset);
    out.writeUInt32BE(t.origChecksum, tableDirOffset + 4);
    out.writeUInt32BE(dataOffset, tableDirOffset + 8);
    out.writeUInt32BE(t.origLength, tableDirOffset + 12);
    tableDirOffset += 16;

    t.data.copy(out, dataOffset);
    dataOffset += (t.data.length + 3) & ~3;
  }

  return out;
}

const FONT_SOURCES = [
  ['playfair-display', 'playfair-display-latin-400-normal.woff', 'playfair-display-400.ttf'],
  ['playfair-display', 'playfair-display-latin-400-italic.woff', 'playfair-display-400-italic.ttf'],
  ['playfair-display', 'playfair-display-latin-700-normal.woff', 'playfair-display-700.ttf'],
  ['cormorant-garamond', 'cormorant-garamond-latin-400-normal.woff', 'cormorant-garamond-400.ttf'],
  ['cormorant-garamond', 'cormorant-garamond-latin-400-italic.woff', 'cormorant-garamond-400-italic.ttf'],
  ['cormorant-garamond', 'cormorant-garamond-latin-600-normal.woff', 'cormorant-garamond-600.ttf'],
  ['cormorant-garamond', 'cormorant-garamond-latin-700-normal.woff', 'cormorant-garamond-700.ttf'],
  ['lora', 'lora-latin-400-normal.woff', 'lora-400.ttf'],
  ['lora', 'lora-latin-400-italic.woff', 'lora-400-italic.ttf'],
  ['lora', 'lora-latin-700-normal.woff', 'lora-700.ttf'],
  ['libre-baskerville', 'libre-baskerville-latin-400-normal.woff', 'libre-baskerville-400.ttf'],
  ['libre-baskerville', 'libre-baskerville-latin-400-italic.woff', 'libre-baskerville-400-italic.ttf'],
  ['libre-baskerville', 'libre-baskerville-latin-700-normal.woff', 'libre-baskerville-700.ttf'],
  ['plus-jakarta-sans', 'plus-jakarta-sans-latin-400-normal.woff', 'plus-jakarta-sans-400.ttf'],
  ['plus-jakarta-sans', 'plus-jakarta-sans-latin-600-normal.woff', 'plus-jakarta-sans-600.ttf'],
  ['plus-jakarta-sans', 'plus-jakarta-sans-latin-700-normal.woff', 'plus-jakarta-sans-700.ttf'],
  ['dm-sans', 'dm-sans-latin-400-normal.woff', 'dm-sans-400.ttf'],
  ['dm-sans', 'dm-sans-latin-400-italic.woff', 'dm-sans-400-italic.ttf'],
  ['dm-sans', 'dm-sans-latin-700-normal.woff', 'dm-sans-700.ttf'],
  ['quicksand', 'quicksand-latin-400-normal.woff', 'quicksand-400.ttf'],
  ['quicksand', 'quicksand-latin-600-normal.woff', 'quicksand-600.ttf'],
  ['quicksand', 'quicksand-latin-700-normal.woff', 'quicksand-700.ttf'],
  ['caveat', 'caveat-latin-400-normal.woff', 'caveat-400.ttf'],
  ['caveat', 'caveat-latin-700-normal.woff', 'caveat-700.ttf'],
  ['patrick-hand', 'patrick-hand-latin-400-normal.woff', 'patrick-hand-400.ttf'],
  ['dancing-script', 'dancing-script-latin-400-normal.woff', 'dancing-script-400.ttf'],
  ['dancing-script', 'dancing-script-latin-700-normal.woff', 'dancing-script-700.ttf'],
  ['pacifico', 'pacifico-latin-400-normal.woff', 'pacifico-400.ttf'],
  ['great-vibes', 'great-vibes-latin-400-normal.woff', 'great-vibes-400.ttf'],
  ['alex-brush', 'alex-brush-latin-400-normal.woff', 'alex-brush-400.ttf'],
  ['cinzel-decorative', 'cinzel-decorative-latin-400-normal.woff', 'cinzel-decorative-400.ttf'],
  ['cinzel-decorative', 'cinzel-decorative-latin-700-normal.woff', 'cinzel-decorative-700.ttf'],
  ['abril-fatface', 'abril-fatface-latin-400-normal.woff', 'abril-fatface-400.ttf'],
  ['montserrat', 'montserrat-latin-400-normal.woff', 'montserrat-400.ttf'],
  ['montserrat', 'montserrat-latin-400-italic.woff', 'montserrat-400-italic.ttf'],
  ['montserrat', 'montserrat-latin-700-normal.woff', 'montserrat-700.ttf'],
];

const outDir = path.resolve('public/fonts');
fs.mkdirSync(outDir, { recursive: true });

let count = 0;
for (const [pkg, srcFile, outFile] of FONT_SOURCES) {
  const fullSrc = path.resolve('node_modules/@fontsource', pkg, 'files', srcFile);
  if (!fs.existsSync(fullSrc)) {
    console.error('Missing font source:', fullSrc);
    process.exit(1);
  }
  const woff = fs.readFileSync(fullSrc);
  const sfnt = woffToSfnt(woff);
  fs.writeFileSync(path.join(outDir, outFile), sfnt);
  count++;
}

console.log(`Extracted ${count} embeddable TTF/OTF fonts into public/fonts/`);
