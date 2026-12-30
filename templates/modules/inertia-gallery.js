// MIT License - anti-slop-ui
// Pointer + touch horizontal drag gallery with release momentum, rubber-band bounds, and keyboard support.

/**
 * Adds momentum-based drag physics and ArrowLeft/ArrowRight navigation to a horizontal track.
 *
 * @param {object} options
 * @param {HTMLElement} options.container Viewport frame (overflow: clip)
 * @param {HTMLElement} options.track Flex/grid inner track translated on X
 * @param {number} [options.friction=0.92] Per-frame velocity decay
 * @returns {{ scrollToIndex: (i: number) => void, refresh: () => void, destroy: () => void }}
 */
export function createInertiaGallery({ container, track, friction = 0.92 }) {
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let x = 0;
  let vx = 0;
  let minX = 0;
  let dragging = false;
  let startX = 0;
  let lastX = 0;
  let lastTime = 0;
  let rafId = 0;
  let destroyed = false;

  container.style.overflow = 'clip';
  container.style.touchAction = 'pan-y';
  container.style.cursor = 'grab';
  if (!container.hasAttribute('tabindex')) container.setAttribute('tabindex', '0');

  function measure() {
    minX = Math.min(0, container.clientWidth - track.scrollWidth);
    x = Math.max(minX, Math.min(0, x));
    apply();
  }

  function apply() {
    track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
  }

  function step() {
    if (destroyed || dragging) {
      rafId = 0;
      return;
    }
    x += vx;
    vx *= friction;

    // Gentle rubber-band spring back into bounds
    if (x > 0) {
      x *= 0.8;
      vx *= 0.5;
    } else if (x < minX) {
      x += (minX - x) * 0.2;
      vx *= 0.5;
    }

    if (Math.abs(vx) < 0.1 && x <= 0.1 && x >= minX - 0.1) {
      x = Math.max(minX, Math.min(0, x));
      vx = 0;
      apply();
      rafId = 0;
      return;
    }

    apply();
    rafId = requestAnimationFrame(step);
  }

  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true;
    startX = e.clientX;
    lastX = e.clientX;
    lastTime = performance.now();
    vx = 0;
    container.style.cursor = 'grabbing';
    container.setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const now = performance.now();
    const dx = e.clientX - lastX;
    const dt = Math.max(1, now - lastTime);
    lastX = e.clientX;
    lastTime = now;

    // Dampen drag when pulling past edges
    const edgeFactor = x > 0 || x < minX ? 0.35 : 1;
    x += dx * edgeFactor;
    vx = (dx / dt) * 16;
    apply();
  }

  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    container.style.cursor = 'grab';
    container.releasePointerCapture?.(e.pointerId);
    if (mqReduced.matches) {
      x = Math.max(minX, Math.min(0, x));
      vx = 0;
      apply();
      return;
    }
    if (!rafId && Math.abs(e.clientX - startX) > 2) {
      rafId = requestAnimationFrame(step);
    }
  }

  function scrollToIndex(i) {
    const item = track.children[i];
    if (!item) return;
    const target = Math.max(minX, Math.min(0, -item.offsetLeft));
    if (mqReduced.matches) {
      x = target;
      vx = 0;
      apply();
      return;
    }
    vx = (target - x) * 0.16;
    if (!rafId) rafId = requestAnimationFrame(step);
  }

  function onKeyDown(e) {
    const stepSize = Math.max(180, container.clientWidth * 0.55);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (mqReduced.matches) {
        x = Math.max(minX, Math.min(0, x - stepSize));
        vx = 0;
        apply();
        return;
      }
      vx = -stepSize * 0.14;
      if (!rafId) rafId = requestAnimationFrame(step);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (mqReduced.matches) {
        x = Math.max(minX, Math.min(0, x + stepSize));
        vx = 0;
        apply();
        return;
      }
      vx = stepSize * 0.14;
      if (!rafId) rafId = requestAnimationFrame(step);
    }
  }

  const ro = new ResizeObserver(measure);
  ro.observe(container);
  ro.observe(track);

  container.addEventListener('pointerdown', onPointerDown);
  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerup', onPointerUp);
  container.addEventListener('pointercancel', onPointerUp);
  container.addEventListener('keydown', onKeyDown);

  measure();

  return {
    scrollToIndex,
    refresh: measure,
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('keydown', onKeyDown);
      track.style.transform = '';
    },
  };
}
