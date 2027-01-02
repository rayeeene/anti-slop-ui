// MIT License - anti-slop-ui
// Zero-lag deterministic 96x96 monochrome noise PNG tile written once into --surface-grain.
// Enforces documented bounds (size: 8-512px, opacity: 0.01-0.12) and provides removeStaticGrain().

/**
 * Generates one deterministic monochrome grain tile and writes it to a CSS custom property.
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.target=document.documentElement] Element receiving the CSS var
 * @param {string} [options.varName='--surface-grain'] CSS custom property name
 * @param {number} [options.size=96] Tile width/height in px (clamped 8 - 512)
 * @param {number} [options.opacity=0.045] Alpha ceiling (clamped 0.01 - 0.12)
 * @param {number} [options.seed=1337] Deterministic PRNG seed
 * @returns {string} Generated data URL (or 'none' if canvas unavailable)
 */
export function applyStaticGrain(options = {}) {
  const {
    target = document.documentElement,
    varName = '--surface-grain',
    size = 96,
    opacity = 0.045,
    seed = 1337,
  } = options;

  const safeSize = Math.max(8, Math.min(512, Math.round(Number(size) || 96)));
  const safeOpacity = Math.max(0.01, Math.min(0.12, Number.isFinite(Number(opacity)) ? Number(opacity) : 0.045));

  const canvas = document.createElement('canvas');
  canvas.width = safeSize;
  canvas.height = safeSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 'none';

  const imgData = ctx.createImageData(safeSize, safeSize);
  const data = imgData.data;
  const alphaMax = Math.round(safeOpacity * 255);

  let s = seed >>> 0;
  for (let i = 0; i < data.length; i += 4) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const lum = (s >>> 24) & 0xff;
    data[i] = lum;
    data[i + 1] = lum;
    data[i + 2] = lum;
    data[i + 3] = Math.round((lum / 255) * alphaMax);
  }

  ctx.putImageData(imgData, 0, 0);
  const url = `url(${canvas.toDataURL('image/png')})`;
  target.style.setProperty(varName, url);
  return url;
}

/**
 * Removes the generated grain CSS custom property from the target element.
 */
export function removeStaticGrain({ target = document.documentElement, varName = '--surface-grain' } = {}) {
  if (target && target.style) target.style.removeProperty(varName);
}
