/**
 * odometer-number.js - Mechanical vertically clipped rolling-digit counter.
 * Uses tabular-nums, instant swap under prefers-reduced-motion, and cancels all pending
 * rAF callbacks on rapid set() calls and destroy().
 * MIT License.
 */

export function createOdometerNumber(el, initialText = '') {
  if (!el) return { set() {}, destroy() {} };
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prevAriaLabel = el.getAttribute('aria-label');
  const prevDisplay = el.style.display;
  const prevAlign = el.style.alignItems;
  const prevNumeric = el.style.fontVariantNumeric;

  el.style.fontVariantNumeric = 'tabular-nums';
  el.style.display = 'inline-flex';
  el.style.alignItems = 'baseline';

  let current = String(initialText || el.textContent || '');
  let rafIds = new Set();
  let destroyed = false;

  function cancelPending() {
    for (const id of rafIds) {
      try { cancelAnimationFrame(id); } catch {}
    }
    rafIds.clear();
  }

  function renderInstant(str) {
    cancelPending();
    el.setAttribute('aria-label', str);
    el.textContent = str;
    current = str;
  }

  function set(nextRaw) {
    if (destroyed) return;
    const next = String(nextRaw);
    if (next === current) return;
    cancelPending();

    if (mqReduced.matches) {
      renderInstant(next);
      return;
    }

    el.setAttribute('aria-label', next);
    el.textContent = '';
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

        const id1 = requestAnimationFrame(() => {
          rafIds.delete(id1);
          if (destroyed) return;
          const id2 = requestAnimationFrame(() => {
            rafIds.delete(id2);
            if (destroyed) return;
            // antislop-ignore-next-line hover-lift -- vertically clipped odometer digit roll, not card hover
            inner.style.transform = 'translateY(-1.15em)';
          });
          rafIds.add(id2);
        });
        rafIds.add(id1);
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
    get pendingCount() { return rafIds.size; },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelPending();
      el.textContent = current;
      el.style.display = prevDisplay;
      el.style.alignItems = prevAlign;
      el.style.fontVariantNumeric = prevNumeric;
      if (prevAriaLabel === null) el.removeAttribute('aria-label');
      else el.setAttribute('aria-label', prevAriaLabel);
    },
  };
}
