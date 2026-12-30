// MIT License - anti-slop-ui
// 60fps Retina <canvas> image-sequence scrubber with progressive ring preloading.

/**
 * Scrubs numbered WebP/AVIF frames onto a DPR-aware canvas with damped interpolation.
 * Automatically pauses off-screen via IntersectionObserver and falls back to frame 1
 * under prefers-reduced-motion: reduce.
 *
 * @param {object} options
 * @param {HTMLCanvasElement} options.canvas
 * @param {number} options.frameCount Total number of frames (>= 1)
 * @param {(index1Based: number) => string} options.getSrc Returns URL for 1-based frame index
 * @param {number} [options.damping=0.14] Playhead lerp factor
 * @param {number} [options.preloadRadius=6] Frames to preload ahead/behind playhead
 * @param {string} [options.fit='cover'] 'cover' | 'contain'
 * @returns {{ setProgress: (p: number) => void, refresh: () => void, destroy: () => void }}
 */
export function createScrollSequence(options) {
  const {
    canvas,
    frameCount,
    getSrc,
    damping = 0.14,
    preloadRadius = 6,
    fit = 'cover',
  } = options;

  const ctx = canvas.getContext('2d', { alpha: false });
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cache = new Map();
  const loading = new Set();

  let targetFrame = 1;
  let currentFrame = 1;
  let lastDrawn = 0;
  let visible = true;
  let rafId = 0;
  let destroyed = false;

  function clampFrame(n) {
    return Math.max(1, Math.min(frameCount, Math.round(n)));
  }

  function resize() {
    const isMobile = window.innerWidth <= 640;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 2 : 1.5);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      lastDrawn = 0;
      drawFrame(clampFrame(currentFrame));
    }
  }

  function loadFrame(idx) {
    const n = clampFrame(idx);
    if (cache.has(n) || loading.has(n) || destroyed) return;
    loading.add(n);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      loading.delete(n);
      if (destroyed) return;
      cache.set(n, img);
      if (n === clampFrame(currentFrame) || lastDrawn === 0) {
        drawFrame(n);
      }
    };
    img.onerror = () => {
      loading.delete(n);
    };
    img.src = getSrc(n);
  }

  function preloadRing(center) {
    loadFrame(center);
    for (let offset = 1; offset <= preloadRadius; offset++) {
      if (center + offset <= frameCount) loadFrame(center + offset);
      if (center - offset >= 1) loadFrame(center - offset);
    }
  }

  function findNearestLoaded(idx) {
    if (cache.has(idx)) return idx;
    for (let offset = 1; offset < frameCount; offset++) {
      if (cache.has(idx - offset)) return idx - offset;
      if (cache.has(idx + offset)) return idx + offset;
    }
    return 0;
  }

  function drawFrame(idx) {
    if (!ctx || destroyed) return;
    const drawIdx = findNearestLoaded(idx);
    if (!drawIdx) return;
    const img = cache.get(drawIdx);
    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth || 1;
    const ih = img.naturalHeight || 1;
    const scale = fit === 'contain' ? Math.min(cw / iw, ch / ih) : Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5;
    ctx.drawImage(img, dx, dy, dw, dh);
    lastDrawn = drawIdx;
  }

  function tick() {
    if (destroyed || !visible || document.hidden) {
      rafId = 0;
      return;
    }
    if (mqReduced.matches) {
      currentFrame = 1;
      targetFrame = 1;
      drawFrame(1);
      rafId = 0;
      return;
    }
    const diff = targetFrame - currentFrame;
    currentFrame += diff * damping;
    const idx = clampFrame(currentFrame);
    preloadRing(idx);
    if (idx !== lastDrawn) drawFrame(idx);

    if (Math.abs(diff) > 0.02) {
      rafId = requestAnimationFrame(tick);
    } else {
      currentFrame = targetFrame;
      rafId = 0;
    }
  }

  function schedule() {
    if (!rafId && visible && !document.hidden && !destroyed) {
      rafId = requestAnimationFrame(tick);
    }
  }

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) schedule();
    },
    { threshold: 0.01 }
  );
  io.observe(canvas);

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  function onVisibility() {
    if (!document.hidden && visible) schedule();
  }
  document.addEventListener('visibilitychange', onVisibility);

  resize();
  preloadRing(1);

  return {
    setProgress(p) {
      const clamped = Math.max(0, Math.min(1, p));
      targetFrame = mqReduced.matches ? 1 : 1 + clamped * Math.max(0, frameCount - 1);
      preloadRing(clampFrame(targetFrame));
      schedule();
    },
    refresh: resize,
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      cache.clear();
      loading.clear();
    },
  };
}
