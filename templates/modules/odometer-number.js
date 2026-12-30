/**
 * odometer-number.js - Mechanical vertically clipped rolling-digit counter.
 * Uses tabular-nums and instant swap under prefers-reduced-motion.
 * MIT License.
 */

export function createOdometerNumber(el, initialText = '') {
  if (!el) return { set() {}, destroy() {} };
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  el.style.fontVariantNumeric = 'tabular-nums';
  el.style.display = 'inline-flex';
  el.style.alignItems = 'baseline';

  let current = String(initialText || el.textContent || '');

  function renderInstant(str) {
    el.setAttribute('aria-label', str);
    el.textContent = str;
    current = str;
  }

  function set(nextRaw) {
    const next = String(nextRaw);
    if (next === current) return;
    if (mqReduced.matches) {
      renderInstant(next);
      return;
    }

    el.setAttribute('aria-label', next);
    el.innerHTML = '';
    const maxLen = Math.max(current.length, next.length);

    for (let i = 0; i < maxLen; i++) {
      const ch = next[i] || '';
      const prevCh = current[i] || '';
      const slot = document.createElement('span');
      slot.setAttribute('aria-hidden', 'true');
      slot.style.display = 'inline-block';
      slot.style.overflow = 'clip';
      slot.style.height = '1.15em';
      slot.style.lineHeight = '1.15em';

      if (/\d/.test(ch) && ch !== prevCh) {
        const inner = document.createElement('span');
        inner.style.display = 'flex';
        inner.style.flexDirection = 'column';
        inner.style.transform = 'translateY(0)';
        inner.style.transition = `transform ${260 + i * 28}ms cubic-bezier(0.22, 1, 0.36, 1)`;

        const oldNode = document.createElement('span');
        oldNode.textContent = prevCh || ' ';
        const newNode = document.createElement('span');
        newNode.textContent = ch;
        inner.append(oldNode, newNode);
        slot.append(inner);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            // antislop-ignore-next-line hover-lift -- vertically clipped odometer digit roll, not card hover
            inner.style.transform = 'translateY(-1.15em)';
          });
        });
      } else {
        slot.textContent = ch === ' ' ? '\u00a0' : ch;
      }
      el.append(slot);
    }

    current = next;
  }

  renderInstant(current);

  return {
    set,
    destroy() {
      el.textContent = current;
      el.removeAttribute('aria-label');
    },
  };
}
