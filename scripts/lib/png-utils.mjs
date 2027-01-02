/**
 * scripts/lib/png-utils.mjs - Zero-dependency PNG decoder and pixel sampling helpers.
 * Uses Node.js built-in zlib. Supports non-interlaced 8-bit RGB, RGBA, Grayscale,
 * Grayscale+Alpha, and Palette PNGs with all 5 scanline filters.
 */

import zlib from 'node:zlib';

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function decodePng(buf) {
  const data = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  if (data.length < 24 || !data.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error('Invalid PNG signature.');
  }
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let palette = null;
  let trns = null;
  const idatChunks = [];

  while (pos + 8 <= data.length) {
    const len = data.readUInt32BE(pos);
    const type = data.subarray(pos + 4, pos + 8).toString('ascii');
    const chunkData = data.subarray(pos + 8, pos + 8 + len);
    pos += 12 + len;
    if (type === 'IHDR') {
      width = chunkData.readUInt32BE(0);
      height = chunkData.readUInt32BE(4);
      bitDepth = chunkData[8];
      colorType = chunkData[9];
      interlace = chunkData[12];
    } else if (type === 'PLTE') {
      palette = chunkData;
    } else if (type === 'tRNS') {
      trns = chunkData;
    } else if (type === 'IDAT') {
      idatChunks.push(chunkData);
    } else if (type === 'IEND') {
      break;
    }
  }

  if (interlace !== 0) {
    throw new Error('Interlaced PNG is not supported.');
  }
  if (bitDepth !== 8) {
    throw new Error(`Unsupported PNG bit depth: ${bitDepth} (expected 8).`);
  }
  const channelsByType = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bpp = channelsByType[colorType];
  if (!bpp) {
    throw new Error(`Unsupported PNG color type: ${colorType}.`);
  }

  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const recon = new Uint8Array(height * stride);

  let srcPos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[srcPos++];
    const rowOut = y * stride;
    const prevRow = rowOut - stride;
    for (let x = 0; x < stride; x++) {
      const byte = raw[srcPos++];
      const a = x >= bpp ? recon[rowOut + x - bpp] : 0;
      const b = y > 0 ? recon[prevRow + x] : 0;
      const c = y > 0 && x >= bpp ? recon[prevRow + x - bpp] : 0;
      let val = byte;
      if (filter === 1) val = (byte + a) & 0xff;
      else if (filter === 2) val = (byte + b) & 0xff;
      else if (filter === 3) val = (byte + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (byte + paeth(a, b, c)) & 0xff;
      recon[rowOut + x] = val;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  if (colorType === 6) {
    rgba.set(recon);
  } else if (colorType === 2) {
    for (let i = 0, j = 0; i < recon.length; i += 3, j += 4) {
      rgba[j] = recon[i];
      rgba[j + 1] = recon[i + 1];
      rgba[j + 2] = recon[i + 2];
      rgba[j + 3] = 255;
    }
  } else if (colorType === 0) {
    for (let i = 0, j = 0; i < recon.length; i += 1, j += 4) {
      const g = recon[i];
      rgba[j] = g; rgba[j + 1] = g; rgba[j + 2] = g; rgba[j + 3] = 255;
    }
  } else if (colorType === 4) {
    for (let i = 0, j = 0; i < recon.length; i += 2, j += 4) {
      const g = recon[i];
      rgba[j] = g; rgba[j + 1] = g; rgba[j + 2] = g; rgba[j + 3] = recon[i + 1];
    }
  } else if (colorType === 3) {
    for (let i = 0, j = 0; i < recon.length; i += 1, j += 4) {
      const idx = recon[i];
      rgba[j] = palette ? palette[idx * 3] : 0;
      rgba[j + 1] = palette ? palette[idx * 3 + 1] : 0;
      rgba[j + 2] = palette ? palette[idx * 3 + 2] : 0;
      rgba[j + 3] = trns && idx < trns.length ? trns[idx] : 255;
    }
  }

  return { width, height, colorType, bitDepth, rgba };
}

export function relLumRgb(r, g, b) {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatioRgb(c1, c2) {
  const l1 = relLumRgb(c1.r, c1.g, c1.b);
  const l2 = relLumRgb(c2.r, c2.g, c2.b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function analyzeCanvasPixels(pngBuffer, bgRgb = null) {
  const img = decodePng(pngBuffer);
  const { width, height, rgba } = img;
  const totalPixels = width * height;
  if (totalPixels === 0) {
    return { width, height, sampled: 0, nonTransparentRatio: 0, variance: 0, bgMatchRatio: 1, isBlank: true };
  }
  const stridePx = Math.max(1, Math.floor(totalPixels / 8000));
  let sampled = 0;
  let nonTransparent = 0;
  let bgMatch = 0;
  let sumR = 0, sumG = 0, sumB = 0;
  let sumSqR = 0, sumSqG = 0, sumSqB = 0;

  for (let p = 0; p < totalPixels; p += stridePx) {
    const i = p * 4;
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2], a = rgba[i + 3];
    sampled += 1;
    if (a > 12) nonTransparent += 1;
    sumR += r; sumG += g; sumB += b;
    sumSqR += r * r; sumSqG += g * g; sumSqB += b * b;
    if (bgRgb) {
      const dist = Math.abs(r - bgRgb.r) + Math.abs(g - bgRgb.g) + Math.abs(b - bgRgb.b);
      if (dist <= 6) bgMatch += 1;
    }
  }
  const meanR = sumR / sampled;
  const meanG = sumG / sampled;
  const meanB = sumB / sampled;
  const variance =
    Math.max(0, sumSqR / sampled - meanR * meanR) +
    Math.max(0, sumSqG / sampled - meanG * meanG) +
    Math.max(0, sumSqB / sampled - meanB * meanB);
  const nonTransparentRatio = nonTransparent / sampled;
  const bgMatchRatio = bgRgb ? bgMatch / sampled : 0;
  const isBlank = nonTransparentRatio < 0.005 || variance < 1.5 || (bgRgb !== null && bgMatchRatio > 0.995);

  return {
    width,
    height,
    sampled,
    nonTransparentRatio: Number(nonTransparentRatio.toFixed(4)),
    variance: Number(variance.toFixed(2)),
    bgMatchRatio: Number(bgMatchRatio.toFixed(4)),
    isBlank,
  };
}

/**
 * Samples pixel colors inside a DOM rect (in CSS px) from a viewport PNG screenshot.
 * Returns darkest/lightest/median RGB plus perimeter background estimate.
 */
export function sampleRectContrast(pngBuffer, rect, dpr = 1) {
  const img = decodePng(pngBuffer);
  const x0 = Math.max(0, Math.floor(rect.left * dpr));
  const y0 = Math.max(0, Math.floor(rect.top * dpr));
  const x1 = Math.min(img.width - 1, Math.ceil(rect.right * dpr));
  const y1 = Math.min(img.height - 1, Math.ceil(rect.bottom * dpr));
  if (x1 <= x0 || y1 <= y0) return null;

  const w = x1 - x0;
  const h = y1 - y0;
  const stepX = Math.max(1, Math.floor(w / 48));
  const stepY = Math.max(1, Math.floor(h / 18));

  const samples = [];
  for (let y = y0; y <= y1; y += stepY) {
    for (let x = x0; x <= x1; x += stepX) {
      const i = (y * img.width + x) * 4;
      const r = img.rgba[i], g = img.rgba[i + 1], b = img.rgba[i + 2];
      samples.push({ r, g, b, lum: relLumRgb(r, g, b) });
    }
  }
  if (samples.length < 4) return null;
  samples.sort((a, b) => a.lum - b.lum);
  const darkest = samples[0];
  const lightest = samples[samples.length - 1];
  const median = samples[Math.floor(samples.length / 2)];
  const p10 = samples[Math.floor(samples.length * 0.1)];
  const p90 = samples[Math.floor(samples.length * 0.9)];
  return {
    sampleCount: samples.length,
    darkest,
    lightest,
    p10,
    p90,
    median,
    spreadRatio: Number(contrastRatioRgb(darkest, lightest).toFixed(2)),
    p10p90Ratio: Number(contrastRatioRgb(p10, p90).toFixed(2)),
  };
}

export function diffPngBuffers(bufA, bufB, pixelThreshold = 10) {
  const a = decodePng(bufA);
  const b = decodePng(bufB);
  if (a.width !== b.width || a.height !== b.height) {
    return { changedRatio: 1, maxDelta: 255, sizeMismatch: true };
  }
  const total = a.width * a.height;
  if (total === 0) return { changedRatio: 0, maxDelta: 0, sizeMismatch: false };
  const stridePx = Math.max(1, Math.floor(total / 16000));
  let sampled = 0;
  let changed = 0;
  let maxDelta = 0;
  for (let p = 0; p < total; p += stridePx) {
    const i = p * 4;
    const dr = Math.abs(a.rgba[i] - b.rgba[i]);
    const dg = Math.abs(a.rgba[i + 1] - b.rgba[i + 1]);
    const db = Math.abs(a.rgba[i + 2] - b.rgba[i + 2]);
    const da = Math.abs(a.rgba[i + 3] - b.rgba[i + 3]);
    const d = Math.max(dr, dg, db, da);
    if (d > maxDelta) maxDelta = d;
    if (d > pixelThreshold) changed += 1;
    sampled += 1;
  }
  return {
    changedRatio: Number((changed / Math.max(1, sampled)).toFixed(4)),
    maxDelta,
    sizeMismatch: false,
  };
}

/** Read width and height from PNG IHDR without inflating pixels. */
export function getPngDimensions(pngBuffer) {
  const data = Buffer.isBuffer(pngBuffer) ? pngBuffer : Buffer.from(pngBuffer);
  if (data.length < 24 || !data.subarray(0, 8).equals(PNG_SIG)) return null;
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}
