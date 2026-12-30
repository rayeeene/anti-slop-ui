// MIT License - anti-slop-ui
// Zero-lag deterministic 96x96 monochrome noise PNG tile written once into --surface-grain.

/**
 * Generates one deterministic 96x96 monochrome grain tile on load and writes it to
 * a CSS custom property (default: --surface-grain). Never adds a fullscreen overlay.
 *
 * @param {object} [options]
 * @param {HTMLElement} [options.target=document.documentElement] Element receiving the CSS var
 * @param {string} [options.varName='--surface-grain'] CSS custom property name
 * @param {number} [options.size=96] Tile width/height in px
 * @param {number} [options.opacity=0.045] Alpha ceiling (0.01 - 0.12)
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

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 'none';

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;
  const alphaMax = Math.round(Math.max(0, Math.min(1, opacity)) * 255);

  // Deterministic LCG PRNG so tile stays identical across sessions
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
