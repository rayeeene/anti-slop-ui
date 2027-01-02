/**
 * dot-matrix-loader.js - Accessible LED dot-matrix or Unicode Braille thinking indicator.
 * Sets role="status" and aria-live="polite". Stops animation under prefers-reduced-motion
 * and restores original DOM content, attributes, and inline styles on destroy().
 * MIT License.
 */

const BRAILLE_FRAMES = ['\u280b', '\u2819', '\u2839', '\u2838', '\u283c', '\u2834', '\u2826', '\u2827', '\u2807', '\u280f'];
const MATRIX_FRAMES = [
  [1, 0, 0, 0, 1, 0, 0, 0, 1],
  [0, 1, 0, 0, 1, 0, 0, 1, 0],
  [0, 0, 1, 0, 1, 0, 1, 0, 0],
  [0, 0, 0, 1, 1, 1, 0, 0, 0],
];

export function createDotMatrixLoader(el, { mode = 'braille', label = 'Thinking', intervalMs = 110 } = {}) {
  if (!el) return { setLabel() {}, destroy() {} };

  const prevNodes = Array.from(el.childNodes).map((n) => n.cloneNode(true));
  const prevRole = el.getAttribute('role');
  const prevAriaLive = el.getAttribute('aria-live');
  const prevStyle = el.getAttribute('style');

  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');

  let frame = 0;
  let timer = null;
  let destroyed = false;

  const glyph = document.createElement('span');
  glyph.setAttribute('aria-hidden', 'true');
  glyph.style.fontFamily = '"IBM Plex Mono", ui-monospace, monospace';
  glyph.style.display = 'inline-grid';
  glyph.style.verticalAlign = 'middle';

  const text = document.createElement('span');
  text.textContent = label;

  el.textContent = '';
  el.style.display = 'inline-flex';
  el.style.alignItems = 'center';
  el.style.gap = '8px';
  el.append(glyph, text);

  const dots = [];
  if (mode === 'matrix') {
    glyph.style.gridTemplateColumns = 'repeat(3, 4px)';
    glyph.style.gap = '2px';
    for (let i = 0; i < 9; i++) {
      const d = document.createElement('span');
      d.style.width = '4px';
      d.style.height = '4px';
      d.style.borderRadius = '999px';
      d.style.background = 'currentColor';
      dots.push(d);
      glyph.append(d);
    }
  }

  function paint() {
    if (mode === 'matrix') {
      const pat = MATRIX_FRAMES[frame % MATRIX_FRAMES.length];
      dots.forEach((d, i) => { d.style.opacity = pat[i] ? '1' : '0.2'; });
    } else {
      glyph.textContent = BRAILLE_FRAMES[frame % BRAILLE_FRAMES.length];
    }
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function start() {
    if (destroyed) return;
    stop();
    paint();
    if (mqReduced.matches || document.hidden) return;
    timer = setInterval(() => {
      if (destroyed) return;
      frame += 1;
      paint();
    }, intervalMs);
  }

  const onReduced = () => start();
  const onVis = () => { if (document.hidden) stop(); else start(); };
  mqReduced.addEventListener?.('change', onReduced);
  document.addEventListener('visibilitychange', onVis);

  start();

  return {
    setLabel(next) { if (!destroyed) text.textContent = next; },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stop();
      mqReduced.removeEventListener?.('change', onReduced);
      document.removeEventListener('visibilitychange', onVis);

      el.textContent = '';
      for (const n of prevNodes) el.appendChild(n.cloneNode(true));
      if (prevRole === null) el.removeAttribute('role');
      else el.setAttribute('role', prevRole);
      if (prevAriaLive === null) el.removeAttribute('aria-live');
      else el.setAttribute('aria-live', prevAriaLive);
      if (prevStyle === null) el.removeAttribute('style');
      else el.setAttribute('style', prevStyle);
    },
  };
}
