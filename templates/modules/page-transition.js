// MIT License - anti-slop-ui
// Zero-flash View Transitions API helper with curtain-wipe fallback,
// tracked timers, cancellation token on destroy(), and serialized concurrent runs.

/**
 * @param {object} [options]
 * @param {number} [options.duration=340] Fallback curtain duration in ms
 * @param {string} [options.curtainColor='#111618'] Fallback curtain fill
 * @returns {{ run: (update: () => void | Promise<void>) => Promise<void>, destroy: () => void }}
 */
export function createPageTransition(options = {}) {
  const { duration = 340, curtainColor = '#111618' } = options;
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let curtain = null;
  let destroyed = false;
  let runSeq = 0;
  let activeQueue = Promise.resolve();
  const timers = new Set();

  function ensureCurtain() {
    if (curtain) return curtain;
    curtain = document.createElement('div');
    curtain.setAttribute('aria-hidden', 'true');
    curtain.style.cssText = [
      'position:fixed',
      'inset:0',
      `background:${curtainColor}`,
      'z-index:var(--z-overlay, 90)',
      'pointer-events:none',
      'transform:scaleY(0)',
      'transform-origin:bottom center',
      `transition:transform ${duration * 0.5}ms cubic-bezier(0.22,1,0.36,1)`,
    ].join(';');
    document.body.appendChild(curtain);
    return curtain;
  }

  function wait(ms) {
    return new Promise((resolve) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        resolve();
      }, ms);
      timers.add(id);
    });
  }

  async function runSingle(update, token) {
    if (destroyed || token !== runSeq) return;
    if (mqReduced.matches) {
      await update();
      return;
    }
    if (typeof document.startViewTransition === 'function') {
      const tx = document.startViewTransition(async () => {
        if (destroyed || token !== runSeq) return;
        await update();
      });
      await tx.finished.catch(() => {});
      return;
    }
    const el = ensureCurtain();
    el.style.transformOrigin = 'bottom center';
    el.style.transform = 'scaleY(1)';
    await wait(duration * 0.5);
    if (destroyed || token !== runSeq) return;
    await update();
    if (destroyed || token !== runSeq) return;
    el.style.transformOrigin = 'top center';
    el.style.transform = 'scaleY(0)';
    await wait(duration * 0.5);
  }

  return {
    run(update) {
      if (destroyed) return Promise.resolve();
      const token = ++runSeq;
      const next = activeQueue.then(() => runSingle(update, token));
      activeQueue = next.catch(() => {});
      return next;
    },
    destroy() {
      destroyed = true;
      runSeq += 1;
      for (const id of timers) {
        clearTimeout(id);
      }
      timers.clear();
      if (curtain) {
        curtain.remove();
        curtain = null;
      }
    },
  };
}
