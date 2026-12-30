// MIT License - anti-slop-ui
// Zero-flash View Transitions API helper with curtain-wipe fallback and reduced-motion bypass.

/**
 * Runs a DOM state update inside document.startViewTransition when supported,
 * falls back to a quick clip-path curtain wipe on older browsers, and swaps
 * instantly under prefers-reduced-motion: reduce.
 *
 * @param {object} [options]
 * @param {number} [options.duration=340] Fallback curtain duration in ms
 * @param {string} [options.curtainColor='#111618'] Fallback curtain fill
 * @returns {{ run: (update: () => void | Promise<void>) => Promise<void>, destroy: () => void }}
 */
export function createPageTransition(options = {}) {
  const { duration = 340, curtainColor = '#111618' } = options;
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let curtain = null;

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
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  return {
    async run(update) {
      if (mqReduced.matches) {
        await update();
        return;
      }
      if (typeof document.startViewTransition === 'function') {
        const tx = document.startViewTransition(async () => {
          await update();
        });
        await tx.finished.catch(() => {});
        return;
      }
      const el = ensureCurtain();
      el.style.transformOrigin = 'bottom center';
      el.style.transform = 'scaleY(1)';
      await wait(duration * 0.5);
      await update();
      el.style.transformOrigin = 'top center';
      el.style.transform = 'scaleY(0)';
      await wait(duration * 0.5);
    },
    destroy() {
      if (curtain) {
        curtain.remove();
        curtain = null;
      }
    },
  };
}
