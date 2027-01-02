// MIT License - anti-slop-ui
// Screen-reader-safe SplitText utility with 0.12em descender guard, ResizeObserver,
// and exact child-node markup snapshot/restore on revert() and reduced motion.

/**
 * Splits an element's text into masked words or chars while preserving the original
 * accessible string via aria-label and restoring original child nodes on revert().
 *
 * @param {HTMLElement} element Target heading or display element
 * @param {object} [options]
 * @param {'words'|'chars'} [options.type='words'] Split granularity
 * @param {string} [options.className='split-unit'] Class applied to each inner span
 * @returns {{ elements: HTMLElement[], revert: () => void, destroy: () => void }}
 */
export function splitText(element, options = {}) {
  const { type = 'words', className = 'split-unit' } = options;
  const originalNodes = Array.from(element.childNodes).map((n) => n.cloneNode(true));
  const originalText = (element.textContent || '').replace(/\s+/g, ' ').trim();
  const originalAriaLabel = element.getAttribute('aria-label');
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  let elements = [];
  let lastWidth = element.clientWidth;

  function restoreOriginal() {
    element.textContent = '';
    for (const node of originalNodes) {
      element.appendChild(node.cloneNode(true));
    }
    if (originalAriaLabel === null) element.removeAttribute('aria-label');
    else element.setAttribute('aria-label', originalAriaLabel);
    elements = [];
  }

  function build() {
    if (mqReduced.matches) {
      restoreOriginal();
      return;
    }

    element.setAttribute('aria-label', originalText);
    element.textContent = '';
    elements = [];

    const words = originalText ? originalText.split(' ') : [];
    words.forEach((word, wi) => {
      const mask = document.createElement('span');
      mask.setAttribute('aria-hidden', 'true');
      mask.style.display = 'inline-block';
      mask.style.overflow = 'clip';
      mask.style.paddingBottom = '0.12em';
      mask.style.marginBottom = '-0.12em';
      mask.style.verticalAlign = 'top';

      if (type === 'chars') {
        for (const ch of word) {
          const inner = document.createElement('span');
          inner.className = className;
          inner.textContent = ch;
          inner.style.display = 'inline-block';
          mask.appendChild(inner);
          elements.push(inner);
        }
      } else {
        const inner = document.createElement('span');
        inner.className = className;
        inner.textContent = word;
        inner.style.display = 'inline-block';
        mask.appendChild(inner);
        elements.push(inner);
      }

      element.appendChild(mask);
      if (wi < words.length - 1) {
        element.appendChild(document.createTextNode(' '));
      }
    });
  }

  let resizeTimer = 0;
  const ro = new ResizeObserver(() => {
    const nextWidth = element.clientWidth;
    if (Math.abs(nextWidth - lastWidth) < 2) return;
    lastWidth = nextWidth;
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(build, 120);
  });

  build();
  ro.observe(element);
  mqReduced.addEventListener?.('change', build);

  function revert() {
    clearTimeout(resizeTimer);
    ro.disconnect();
    mqReduced.removeEventListener?.('change', build);
    restoreOriginal();
  }

  return {
    get elements() {
      return elements;
    },
    revert,
    destroy: revert,
  };
}
