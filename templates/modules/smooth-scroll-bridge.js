// MIT License - anti-slop-ui
// Native-first damped scroll bridge with velocity callback, ctrl/meta zoom bypass,
// deltaMode normalization, nested scrollable ancestor detection, and dynamic media listeners.

export function createSmoothScrollBridge(options = {}) {
  const {
    onScroll = () => {},
    damping = 0.14,
    enableWheelSmoothing = false,
  } = options;

  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqCoarse = window.matchMedia('(pointer: coarse)');
  let isTouch = mqCoarse.matches;

  let maxScroll = 1;
  let targetY = window.scrollY || 0;
  let currentY = targetY;
  let lastY = targetY;
  let velocity = 0;
  let rafId = 0;
  let destroyed = false;

  function hasScrollableAncestor(startEl, deltaY) {
    let cur = startEl;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (cur.nodeType === 1) {
        if (cur.hasAttribute('data-lenis-prevent') || cur.hasAttribute('data-scroll-native')) return true;
        const tag = cur.tagName;
        if (tag === 'TEXTAREA' || tag === 'SELECT' || cur.isContentEditable) return true;
        const cs = getComputedStyle(cur);
        const oy = cs.overflowY;
        if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 1) {
          const atTop = cur.scrollTop <= 0 && deltaY < 0;
          const atBottom = cur.scrollTop + cur.clientHeight >= cur.scrollHeight - 1 && deltaY > 0;
          if (!atTop && !atBottom) return true;
        }
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function normalizeDeltaY(e) {
    if (e.deltaMode === 1) return e.deltaY * 16; // lines
    if (e.deltaMode === 2) return e.deltaY * window.innerHeight; // pages
    return e.deltaY;
  }

  function measure() {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetY = Math.max(0, Math.min(maxScroll, targetY));
    if (mqReduced.matches || isTouch || !enableWheelSmoothing) {
      targetY = Math.max(0, Math.min(maxScroll, window.scrollY || 0));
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
      if (Math.abs(velocity) > 0) rafId = requestAnimationFrame(tick);
      else rafId = 0;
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
    if (!rafId && !destroyed) rafId = requestAnimationFrame(tick);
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
    // Never intercept browser pinch-zoom or modifier wheel shortcuts
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const deltaPx = normalizeDeltaY(e);
    if (e.target && hasScrollableAncestor(e.target, deltaPx)) return;
    e.preventDefault();
    targetY = Math.max(0, Math.min(maxScroll, targetY + deltaPx));
    schedule();
  }

  function onMediaChange() {
    isTouch = mqCoarse.matches;
    measure();
    emit();
  }

  const ro = new ResizeObserver(measure);
  ro.observe(document.documentElement);

  window.addEventListener('scroll', onNativeScroll, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  if (enableWheelSmoothing) window.addEventListener('wheel', onWheel, { passive: false });
  mqReduced.addEventListener?.('change', onMediaChange);
  mqCoarse.addEventListener?.('change', onMediaChange);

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
      mqReduced.removeEventListener?.('change', onMediaChange);
      mqCoarse.removeEventListener?.('change', onMediaChange);
    },
  };
}
