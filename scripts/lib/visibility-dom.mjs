/**
 * scripts/lib/visibility-dom.mjs - Shared effective-visibility DOM helpers.
 * Injectable into Playwright page.evaluate() across audit-slop, profile-motion, and extract-dna.
 */

export const VISIBILITY_HELPERS_FN = `
function __parentAcrossShadow(node) {
  if (!node) return null;
  if (node.parentElement) return node.parentElement;
  const root = node.getRootNode && node.getRootNode();
  return root && root.host ? root.host : null;
}

function __isSrOnlyGeom(el, r, cs) {
  if (!el || !r || !cs) return false;
  if (r.width <= 1 && r.height <= 1 && (cs.overflow === 'hidden' || cs.overflow === 'clip' || cs.overflowX === 'hidden' || cs.overflowY === 'hidden')) return true;
  const clip = cs.clip || '';
  if (/^rect\\(\\s*0(?:px)?[,\\s]+0(?:px)?[,\\s]+0(?:px)?[,\\s]+0(?:px)?\\s*\\)$/i.test(clip)) return true;
  const cp = cs.clipPath || '';
  if (/inset\\(\\s*(?:50%|100%)/i.test(cp) || /circle\\(\\s*0(?:px|%)?\\s*(?:at|\\))/i.test(cp) || /polygon\\(\\s*0(?:px|%)?\\s+0(?:px|%)?\\s*\\)/i.test(cp)) return true;
  if (r.right < -50 || r.left > window.innerWidth + 1000) return true;
  if (r.bottom < -50) return true;
  return false;
}

function __getEffectiveOpacity(el) {
  let op = 1;
  let cur = el;
  while (cur && cur.nodeType === 1) {
    const cs = getComputedStyle(cur);
    const val = parseFloat(cs.opacity);
    if (Number.isFinite(val)) op *= val;
    if (op <= 0.001) return 0;
    cur = __parentAcrossShadow(cur);
  }
  return op;
}

function __isHiddenByAncestorState(el, opts) {
  const excludeAriaHidden = Boolean(opts && opts.excludeAriaHidden);
  let cur = el;
  let prev = null;
  while (cur && cur.nodeType === 1) {
    if (cur.hasAttribute && cur.hasAttribute('hidden')) return true;
    if (excludeAriaHidden && cur.getAttribute && cur.getAttribute('aria-hidden') === 'true') return true;
    if (cur.tagName === 'DIALOG' && !cur.hasAttribute('open')) return true;
    if (cur.tagName === 'DETAILS' && !cur.hasAttribute('open') && prev && prev.tagName !== 'SUMMARY') return true;
    if (cur.hasAttribute && cur.hasAttribute('popover')) {
      try { if (!cur.matches(':popover-open')) return true; } catch {}
    }
    const cs = getComputedStyle(cur);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return true;
    if (cs.contentVisibility === 'hidden') return true;
    if (prev && cur !== el) {
      const cr = cur.getBoundingClientRect();
      if (__isSrOnlyGeom(cur, cr, cs)) return true;
    }
    prev = cur;
    cur = __parentAcrossShadow(cur);
  }
  return false;
}

function __isEffectivelyVisible(el, opts) {
  if (!el || el.nodeType !== 1) return false;
  if (__isHiddenByAncestorState(el, opts)) return false;
  if (__getEffectiveOpacity(el) <= 0.05) return false;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return false;
  const cs = getComputedStyle(el);
  if (opts && opts.checkSrOnly !== false && __isSrOnlyGeom(el, r, cs)) return false;
  return true;
}

function __getEffectivelyVisibleText(root, opts) {
  const parts = [];
  const walk = (node) => {
    if (!node) return;
    if (node.nodeType === 3) {
      const v = (node.textContent || '').trim();
      if (!v) return;
      const p = node.parentElement;
      if (p && __isEffectivelyVisible(p, opts)) parts.push(v);
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG' || tag === 'TEMPLATE') return;
    if (__isHiddenByAncestorState(node, opts)) return;
    if (__getEffectiveOpacity(node) <= 0.05) return;
    const nr = node.getBoundingClientRect();
    const ncs = getComputedStyle(node);
    if (__isSrOnlyGeom(node, nr, ncs)) return;
    if (node.shadowRoot) walk(node.shadowRoot);
    for (const ch of node.childNodes) walk(ch);
  };
  walk(root || document.body || document.documentElement);
  return parts.join(' ').replace(/\\s+/g, ' ').trim();
}
`;

export function hasValidClaimSourceUrl(raw) {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}
