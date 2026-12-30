/**
 * cursor-light-stage.js - Cursor-tracked directional light stage (Canvas2D safe fallback).
 * Adaptive DPR (2 mobile / 1.5 desktop), continuous periodic trig idle drift,
 * IntersectionObserver + visibilitychange pause, reduced-motion static frame.
 * MIT License.
 */

export function createCursorLightStage({
  canvas,
  bg = '#0C0E12',
  emitterColor = '#D96B27',
  rimColor = 'rgba(243, 244, 246, 0.14)',
  objects = [
    { x: 0.34, y: 0.54, r: 0.085 },
    { x: 0.66, y: 0.46, r: 0.065 },
  ],
} = {}) {
  if (!canvas) return { destroy() {} };
  const ctx = canvas.getContext('2d');
  if (!ctx) return { destroy() {} };

  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let rafId = 0;
  let running = true;
  let visible = true;
  let width = 1;
  let height = 1;
  let target = { x: 0.5, y: 0.5 };
  let light = { x: 0.5, y: 0.5 };
  let hasPointer = false;
  const t0 = performance.now();

  function measure() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(120, Math.round(rect.width));
    height = Math.max(80, Math.round(rect.height));
    const dpr = Math.min(window.innerWidth <= 640 ? 2 : 1.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(now, isStatic = false) {
    const sec = isStatic ? 0 : (now - t0) * 0.001;
    if (!hasPointer && !isStatic) {
      const ang = (sec / 10) * Math.PI * 2;
      target.x = 0.5 + Math.cos(ang) * 0.18;
      target.y = 0.5 + Math.sin(ang * 2) * 0.1;
    }
    if (isStatic) {
      light.x = 0.5;
      light.y = 0.44;
    } else {
      light.x += (target.x - light.x) * 0.08;
      light.y += (target.y - light.y) * 0.08;
    }

    const lx = light.x * width;
    const ly = light.y * height;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Primary soft radial falloff using caller-supplied emitterColor
    const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, Math.max(width, height) * 0.65);
    grad.addColorStop(0, emitterColor);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.globalAlpha = 0.22;
    const midGrad = ctx.createRadialGradient(lx, ly, 0, lx, ly, Math.max(width, height) * 0.42);
    midGrad.addColorStop(0, emitterColor);
    midGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = midGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    // Crisp cast shadow wedges behind geometric solids
    const minDim = Math.min(width, height);
    for (const o of objects) {
      const ox = o.x * width;
      const oy = o.y * height;
      const r = o.r * minDim;
      const dx = ox - lx;
      const dy = oy - ly;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      const px = -uy;
      const py = ux;
      const far = Math.max(width, height) * 1.4;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
      ctx.beginPath();
      ctx.moveTo(ox + px * r, oy + py * r);
      ctx.lineTo(ox + ux * far + px * r * 1.8, oy + uy * far + py * r * 1.8);
      ctx.lineTo(ox + ux * far - px * r * 1.8, oy + uy * far - py * r * 1.8);
      ctx.lineTo(ox - px * r, oy - py * r);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = bg;
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  let lastDraw = 0;
  function loop(now) {
    if (!running || !visible || mqReduced.matches) { rafId = 0; return; }
    if (now - lastDraw >= 32) {
      lastDraw = now;
      draw(now, false);
    }
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (mqReduced.matches) { draw(0, true); return; }
    if (!rafId && visible && running) rafId = requestAnimationFrame(loop);
  }

  const onMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    target.x = (e.clientX - rect.left) / Math.max(1, rect.width);
    target.y = (e.clientY - rect.top) / Math.max(1, rect.height);
    hasPointer = true;
  };
  const onLeave = () => { hasPointer = false; };
  const onVis = () => {
    if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    else start();
  };
  const onReduced = () => {
    if (mqReduced.matches && rafId) { cancelAnimationFrame(rafId); rafId = 0; draw(0, true); }
    else start();
  };

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', onVis);
  mqReduced.addEventListener?.('change', onReduced);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { measure(); draw(performance.now(), mqReduced.matches || !visible); }) : null;
  ro?.observe(canvas);
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
    if (visible) start();
    else if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }) : null;
  io?.observe(canvas);

  measure();
  draw(performance.now(), mqReduced.matches);
  start();

  return {
    destroy() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
      mqReduced.removeEventListener?.('change', onReduced);
      ro?.disconnect();
      io?.disconnect();
    },
  };
}
