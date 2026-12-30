/**
 * ascii-cursor-field.js - Zero-dependency Retina ASCII cursor-wake & wave field.
 * Modes: 'wake' | 'waves' | 'dither'
 * Respects prefers-reduced-motion, adaptive DPR (2 mobile / 1.5 desktop),
 * C-infinity continuous periodic trig loops, IntersectionObserver + visibilitychange pause.
 * MIT License.
 */

export function createAsciiCursorField({
  canvas,
  mode = 'waves',
  glyphs = ' .:-=+*#%@',
  cellSize = 14,
  ink = '#1D4ED8',
  mutedInk = 'rgba(17, 19, 24, 0.16)',
  fontFamily = '"IBM Plex Mono", ui-monospace, monospace',
} = {}) {
  if (!canvas) return { setMode() {}, destroy() {} };
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setMode() {}, destroy() {} };

  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let currentMode = mode;
  let rafId = 0;
  let running = true;
  let visible = true;
  let width = 1;
  let height = 1;
  let cols = 1;
  let rows = 1;
  let pointer = { x: -999, y: -999, active: false };
  let trail = [];
  const startTime = performance.now();

  function measure() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(120, Math.round(rect.width));
    height = Math.max(80, Math.round(rect.height));
    const dpr = Math.min(window.innerWidth <= 640 ? 2 : 1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.max(4, Math.floor(width / cellSize));
    rows = Math.max(3, Math.floor(height / cellSize));
  }

  function renderFrame(now, isStatic = false) {
    ctx.clearRect(0, 0, width, height);
    ctx.font = `500 ${Math.max(9, cellSize - 3)}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const t = isStatic ? 0 : (now - startTime) * 0.001;
    const phase = (t / 9) * Math.PI * 2; // continuous C-infinity 9s loop

    // Decay pointer wake smoothly
    if (!isStatic && trail.length > 0) {
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.025;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cellSize + cellSize * 0.5;
        const y = r * cellSize + cellSize * 0.5;
        const nx = c / cols;
        const ny = r / rows;

        let energy = 0;
        if (currentMode === 'waves') {
          energy = 0.5 + 0.5 * Math.sin(nx * Math.PI * 3 + phase) * Math.cos(ny * Math.PI * 2 - phase);
        } else if (currentMode === 'dither') {
          const bayer = ((c & 1) * 2 + (r & 1)) / 4;
          const wave = 0.5 + 0.5 * Math.sin(nx * Math.PI * 2 + phase + ny * Math.PI);
          energy = wave > bayer ? wave : 0.08;
        } else {
          energy = 0.08 + 0.06 * Math.sin(nx * Math.PI * 2 + phase) * Math.cos(ny * Math.PI * 2 + phase);
        }

        // Pointer proximity & wake impulse
        let hot = 0;
        if (!isStatic && pointer.active) {
          const d = Math.hypot(x - pointer.x, y - pointer.y);
          if (d < cellSize * 6) hot = Math.max(hot, 1 - d / (cellSize * 6));
        }
        for (let i = 0; i < trail.length; i++) {
          const p = trail[i];
          const d = Math.hypot(x - p.x, y - p.y);
          if (d < cellSize * 4.2) hot = Math.max(hot, (1 - d / (cellSize * 4.2)) * p.life);
        }

        const total = Math.max(0, Math.min(1, energy * 0.65 + hot * 0.85));
        const gi = Math.min(glyphs.length - 1, Math.floor(total * (glyphs.length - 1)));
        const ch = glyphs[gi];
        if (ch === ' ') continue;

        ctx.fillStyle = hot > 0.25 ? ink : mutedInk;
        ctx.fillText(ch, x, y);
      }
    }
  }

  let lastDraw = 0;
  function loop(now) {
    if (!running) return;
    if (!visible || mqReduced.matches) {
      rafId = 0;
      return;
    }
    if (now - lastDraw >= 32) {
      lastDraw = now;
      renderFrame(now, false);
    }
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (mqReduced.matches) {
      renderFrame(0, true);
      return;
    }
    if (!rafId && visible && running) rafId = requestAnimationFrame(loop);
  }

  const onPointerMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
    trail.push({ x: pointer.x, y: pointer.y, life: 1 });
    if (trail.length > 26) trail.shift();
  };
  const onPointerLeave = () => { pointer.active = false; };
  const onVisibility = () => {
    if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    else start();
  };
  const onReducedChange = () => {
    if (mqReduced.matches && rafId) { cancelAnimationFrame(rafId); rafId = 0; renderFrame(0, true); }
    else start();
  };

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  document.addEventListener('visibilitychange', onVisibility);
  mqReduced.addEventListener?.('change', onReducedChange);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { measure(); renderFrame(performance.now(), mqReduced.matches || !visible); }) : null;
  ro?.observe(canvas);

  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
    if (visible) start();
    else if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }) : null;
  io?.observe(canvas);

  measure();
  renderFrame(performance.now(), mqReduced.matches);
  start();

  return {
    setMode(next) {
      currentMode = next;
      if (mqReduced.matches) renderFrame(0, true);
    },
    destroy() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      mqReduced.removeEventListener?.('change', onReducedChange);
      ro?.disconnect();
      io?.disconnect();
    },
  };
}
