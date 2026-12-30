// MIT License - anti-slop-ui
// Native-first damped scroll bridge with velocity callback and reduced-motion bypass.

/**
 * Attaches a lightweight scroll bridge that tracks normalized scroll progress
 * and damped scroll velocity without calling getBoundingClientRect() on scroll.
 * Touch devices stay native 1:1. Respects prefers-reduced-motion dynamically.
 *
 * @param {object} [options]
 * @param {(state: { scrollY: number, progress: number, velocity: number, reduced: boolean }) => void} [options.onScroll]
 * @param {number} [options.damping=0.14] Interpolation factor (0.05 - 0.35)
 * @param {boolean} [options.enableWheelSmoothing=false] Optional desktop wheel damping
 * @returns {{ getState: () => object, refresh: () => void, destroy: () => void }}
 */
export function createSmoothScrollBridge(options = {}) {
  const {
    onScroll = () => {},
    damping = 0.14,
    enableWheelSmoothing = false,
  } = options;

  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  let maxScroll = 1;
  let targetY = window.scrollY || 0;
  let currentY = targetY;
  let lastY = targetY;
  let velocity = 0;
  let rafId = 0;
  let destroyed = false;

  function measure() {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetY = Math.max(0, Math.min(maxScroll, window.scrollY || 0));
    if (mqReduced.matches || isTouch || !enableWheelSmoothing) {
      currentY = targetY;
    }
  }

  function emit() {
    const progress = Math.max(0, Math.min(1, currentY / maxScroll));
    onScroll({ scrollY: currentY, progress, velocity, reduced: mqReduced.matches });
  }

  function tick() {
    if (destroyed) return;
    if (mqReduced.matches || isTouch || !enableWheelSmoothing) {
      currentY = window.scrollY || 0;
      const rawDelta = currentY - lastY;
      lastY = currentY;
      velocity += (rawDelta - velocity) * 0.25;
      if (Math.abs(velocity) < 0.05) velocity = 0;
      emit();
      if (Math.abs(velocity) > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
      return;
    }

    const diff = targetY - currentY;
    currentY += diff * damping;
    const rawDelta = currentY - lastY;
    lastY = currentY;
    velocity += (rawDelta - velocity) * 0.25;

    if (Math.abs(diff) < 0.2 && Math.abs(velocity) < 0.05) {
      currentY = targetY;
      velocity = 0;
      window.scrollTo({ top: currentY, behavior: 'instant' });
      emit();
      rafId = 0;
      return;
    }

    window.scrollTo({ top: currentY, behavior: 'instant' });
    emit();
    rafId = requestAnimationFrame(tick);
  }

  function schedule() {
    if (!rafId && !destroyed) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function onNativeScroll() {
    if (enableWheelSmoothing && !mqReduced.matches && !isTouch) {
      if (!rafId) {
        currentY = window.scrollY || 0;
        targetY = currentY;
      }
      return;
    }
    targetY = window.scrollY || 0;
    schedule();
  }

  function onWheel(e) {
    if (!enableWheelSmoothing || mqReduced.matches || isTouch) return;
    if (e.target && e.target.closest('[data-lenis-prevent], [data-scroll-native]')) return;
    e.preventDefault();
    targetY = Math.max(0, Math.min(maxScroll, targetY + e.deltaY));
    schedule();
  }

  function onMotionChange() {
    measure();
    emit();
  }

  const ro = new ResizeObserver(measure);
  ro.observe(document.documentElement);

  window.addEventListener('scroll', onNativeScroll, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  if (enableWheelSmoothing) {
    window.addEventListener('wheel', onWheel, { passive: false });
  }
  mqReduced.addEventListener('change', onMotionChange);

  measure();
  emit();

  return {
    getState() {
      return {
        scrollY: currentY,
        progress: Math.max(0, Math.min(1, currentY / maxScroll)),
        velocity,
        reduced: mqReduced.matches,
      };
    },
    refresh: measure,
    destroy() {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('scroll', onNativeScroll);
      window.removeEventListener('resize', measure);
      if (enableWheelSmoothing) window.removeEventListener('wheel', onWheel);
      mqReduced.removeEventListener('change', onMotionChange);
    },
  };
}
