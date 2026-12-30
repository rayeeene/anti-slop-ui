#!/usr/bin/env node
/**
 * audit-slop.mjs (v3) - Playwright DOM/CSS, axe-core 4.10.3, Keyboard, Contrast, Reflow & Honesty Gate.
 * Usage: node scripts/audit-slop.mjs <url-or-file> [options]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import {
  TOOL_VERSION,
  SCHEMA_VERSION,
  WCAG,
  REFLOW_VIEWPORTS,
  MOTION,
  HYPE_WORDS,
} from '../config/thresholds.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AXE_PATH = path.resolve(__dirname, '../vendor/axe.min.js');

function parseArgs(argv) {
  const args = {
    target: null,
    json: false,
    strict: false,
    failUnder: null,
    waitFor: null,
    settleMs: 0,
    viewports: [],
    reducedMotion: false,
    noThirdPartyErrors: false,
    noAxe: false,
    screenshot: null,
    fold: null,
    mobileShot: null,
    help: false,
    version: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--version' || a === '-v') args.version = true;
    else if (a === '--json') args.json = true;
    else if (a === '--strict') args.strict = true;
    else if (a === '--reduced-motion') args.reducedMotion = true;
    else if (a === '--no-third-party-errors') args.noThirdPartyErrors = true;
    else if (a === '--no-axe') args.noAxe = true;
    else if (a === '--fail-under') args.failUnder = Number(argv[++i]);
    else if (a === '--wait-for') args.waitFor = argv[++i];
    else if (a === '--settle-ms') args.settleMs = Number(argv[++i]) || 0;
    else if (a === '--viewport') args.viewports.push(argv[++i]);
    else if (a === '--screenshot') args.screenshot = argv[++i];
    else if (a === '--fold') args.fold = argv[++i];
    else if (a === '--mobile-shot') args.mobileShot = argv[++i];
    else if (!a.startsWith('--') && !args.target) args.target = a;
  }
  return args;
}

function resolveTarget(raw) {
  if (/^https?:\/\//i.test(raw) || /^file:\/\//i.test(raw)) return raw;
  const abs = path.resolve(process.cwd(), raw);
  if (!fs.existsSync(abs)) throw new Error(`Target not found: ${abs}`);
  return pathToFileURL(abs).href;
}

function getOrigin(urlStr) {
  try {
    const u = new URL(urlStr);
    return u.protocol === 'file:' ? 'file://' : u.origin;
  } catch {
    return null;
  }
}

function isSameOrigin(reqUrl, pageOrigin) {
  if (!reqUrl) return true;
  if (reqUrl.startsWith('data:') || reqUrl.startsWith('blob:')) return true;
  if (pageOrigin === 'file://') return reqUrl.startsWith('file://');
  try { return new URL(reqUrl).origin === pageOrigin; } catch { return true; }
}

async function loadPlaywright() {
  for (const mod of ['playwright-core', 'playwright']) {
    try {
      const m = await import(mod);
      return m.chromium || m.default?.chromium;
    } catch {}
  }
  throw new Error('Playwright not found. Install with: npm i -D playwright-core (or npm i -D playwright && npx playwright install chromium)');
}

async function launchBrowser(chromium) {
  const args = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'];
  try { return await chromium.launch({ channel: 'chrome', headless: true, args }); }
  catch { return await chromium.launch({ headless: true, args }); }
}

async function waitForStableContent(page, opts = {}) {
  const { waitFor, settleMs = 0 } = opts;
  if (waitFor) {
    await page.waitForSelector(waitFor, { timeout: 6000 }).catch(() => {});
  }
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  // Bounded hydration settle: wait if text is a short loading shell (up to 3.4s)
  const start = Date.now();
  let lastLen = -1;
  let stableRounds = 0;
  while (Date.now() - start < 3400) {
    const info = await page.evaluate(() => {
      const readText = (root) => {
        let t = '';
        const walker = (node) => {
          if (node.nodeType === 3) { t += node.textContent + ' '; return; }
          if (node.nodeType !== 1) return;
          if (node.tagName === 'SCRIPT' || node.tagName === 'STYLE') return;
          if (node.shadowRoot) walker(node.shadowRoot);
          for (const ch of node.childNodes) walker(ch);
        };
        walker(root);
        return t.replace(/\s+/g, ' ').trim();
      };
      const txt = readText(document.body || document.documentElement);
      const isLoading = txt.length < 120 && /\bloading\b|\binitializing\b/i.test(txt);
      return { len: txt.length, isLoading };
    });
    if (!info.isLoading && info.len === lastLen) {
      stableRounds += 1;
      if (stableRounds >= 2) break;
    } else {
      stableRounds = 0;
    }
    lastLen = info.len;
    await page.waitForTimeout(350);
  }
  if (settleMs > 0) await page.waitForTimeout(settleMs);
}

async function scrollToDecodeLazy(page) {
  await page.evaluate(async () => {
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (maxY === 0) return;
    const step = Math.max(400, Math.round(window.innerHeight * 0.8));
    for (let y = 0; y <= maxY; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 90));
    }
    window.scrollTo({ top: maxY, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 150));
    window.scrollTo({ top: 0, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 120));
  });
}

async function collectCoreAudit(page, viewportLabel, hypeWords, wcagCfg) {
  return await page.evaluate(({ vp, hypeWords, wcagCfg }) => {
    // Recursive open shadow-DOM collector
    const allElements = [];
    const allStyleSheets = [...document.styleSheets];
    let shadowRootsVisited = 0;

    const visit = (root) => {
      if (!root) return;
      const kids = root.children || [];
      for (const el of kids) {
        allElements.push(el);
        if (el.shadowRoot) {
          shadowRootsVisited += 1;
          if (el.shadowRoot.styleSheets) {
            for (const ss of el.shadowRoot.styleSheets) allStyleSheets.push(ss);
          }
          visit(el.shadowRoot);
        }
        visit(el);
      }
    };
    visit(document.documentElement);

    const sel = (el) => {
      if (!el || !el.tagName) return 'unknown';
      const tag = el.tagName.toLowerCase();
      const id = el.id ? `#${el.id}` : '';
      const cls = typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
        : '';
      return `${tag}${id}${cls}`.slice(0, 48);
    };

    const isVisible = (el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) <= 0.05) return false;
      return true;
    };

    const isSrOnly = (el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width <= 1 && r.height <= 1 && (cs.overflow === 'hidden' || cs.overflow === 'clip')) return true;
      if (cs.clip === 'rect(0px, 0px, 0px, 0px)') return true;
      if (r.right < -50 || r.left > window.innerWidth + 1000) return true;
      return false;
    };

    // Universal CSS color resolver using 1x1 canvas sRGB conversion (handles oklch, lab, color-mix, hsl, hex, rgb)
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = 1; colorCanvas.height = 1;
    const colorCtx = colorCanvas.getContext('2d', { willReadFrequently: true });
    const parseColor = (str) => {
      if (!str || str === 'transparent') return { r: 0, g: 0, b: 0, a: 0, ok: true };
      const m = str.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/i);
      if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4], ok: true };
      if (!colorCtx) return null;
      try {
        colorCtx.clearRect(0, 0, 1, 1);
        colorCtx.fillStyle = '#010203';
        const sentinel = colorCtx.fillStyle;
        colorCtx.fillStyle = str;
        if (colorCtx.fillStyle === sentinel && !/^\s*(?:#010203|rgb\(\s*1\s*,\s*2\s*,\s*3\s*\)|transparent|rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\))\s*$/i.test(str)) {
          return null;
        }
        colorCtx.clearRect(0, 0, 1, 1);
        colorCtx.fillRect(0, 0, 1, 1);
        const px = colorCtx.getImageData(0, 0, 1, 1).data;
        return { r: px[0], g: px[1], b: px[2], a: px[3] / 255, ok: true };
      } catch {
        return null;
      }
    };
    const compositeOver = (fg, bg) => {
      const a = fg.a;
      return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
    };
    const relLum = (c) => {
      const ch = [c.r, c.g, c.b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const contrastRatio = (c1, c2) => {
      const l1 = relLum(c1), l2 = relLum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const getEffectiveBg = (el) => {
      const layers = [];
      let hasImageOrGradientBg = false;
      let hasOpaqueBg = false;
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const cs = getComputedStyle(cur);
        if (cs.backgroundImage && cs.backgroundImage !== 'none') hasImageOrGradientBg = true;
        if (cur !== el && !hasOpaqueBg && cur.querySelector && cur.querySelector(':scope > canvas, :scope > img')) {
          hasImageOrGradientBg = true;
        }
        const c = parseColor(cs.backgroundColor);
        if (c && c.a > 0.01) {
          layers.push(c);
          if (c.a >= 0.98) hasOpaqueBg = true;
        }
        if (cur.parentElement) cur = cur.parentElement;
        else if (cur.getRootNode && cur.getRootNode().host) cur = cur.getRootNode().host;
        else break;
      }
      let out = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) out = compositeOver(layers[i], out);
      return { color: out, hasImageOrGradientBg, hasOpaqueBg };
    };

    // Text extraction across light + open shadow DOM
    const getVisibleText = () => {
      const parts = [];
      const walkText = (node) => {
        if (!node) return;
        if (node.nodeType === 3) {
          const v = (node.textContent || '').trim();
          if (v) parts.push(v);
          return;
        }
        if (node.nodeType !== 1) return;
        const tag = node.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG') return;
        const cs = getComputedStyle(node);
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        if (node.shadowRoot) walkText(node.shadowRoot);
        for (const ch of node.childNodes) walkText(ch);
      };
      walkText(document.body || document.documentElement);
      return parts.join(' ').replace(/\s+/g, ' ').trim();
    };
    const visibleText = getVisibleText();
    const isFictionalDoc = allElements.some((el) => el.getAttribute && el.getAttribute('data-fictional') === 'true');
    const hasDemoDisclosure = /fictional\s+demo|illustrative\s+(?:copy|metrics|data|example|binaries)|sample\s+(?:demo|inspect|preview|data|report|pdf)|demo\s+(?:preview|dataset|mode)/i.test(visibleText);

    // 1. Overflow & inner clipping
    const overflowPx = Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth));
    const innerClips = [];
    for (const el of allElements) {
      if (!isVisible(el) || isSrOnly(el)) continue;
      const tag = el.tagName.toLowerCase();
      if (!['td', 'th', 'p', 'h1', 'h2', 'h3', 'h4', 'span', 'div', 'code', 'button', 'a', 'li'].includes(tag)) continue;
      if (el.children.length > 0 && !['td', 'th', 'code'].includes(tag)) continue;
      const txt = (el.textContent || '').trim();
      if (txt.length < 12) continue;
      const cs = getComputedStyle(el);
      const clipsX = cs.overflowX === 'hidden' || cs.overflowX === 'clip';
      if (clipsX && el.clientWidth > 20 && el.scrollWidth > el.clientWidth + 4) {
        const hasEllipsis = cs.textOverflow === 'ellipsis' && Boolean(el.getAttribute('title'));
        if (!hasEllipsis) {
          innerClips.push(`${sel(el)} (scrollWidth=${el.scrollWidth} > clientWidth=${el.clientWidth})`);
        }
      }
    }

    // 2. Honesty / Proof gate check
    const honestyIssues = [];
    const checkClaim = (re, kind) => {
      if (re.test(visibleText)) {
        const hasSource = allElements.some((el) => el.getAttribute && el.getAttribute('data-claim-source'));
        if (!hasSource && !(isFictionalDoc && hasDemoDisclosure)) {
          honestyIssues.push(kind);
        }
      }
    };
    checkClaim(/\b(SOC\s*2|HIPAA|ISO\s*27001|PCI\s*DSS|GDPR\s+certified|FedRAMP)\b/i, 'unverified-certification');
    checkClaim(/\b(only\s+\d+\s+(?:seats?|spots?|left|remaining)|offer\s+ends\s+in|limited\s+time\s+only)\b/i, 'urgency-scarcity');
    checkClaim(/consent\s+is\s+assumed|data\s+is\s+sold\s+to\s+third\s+parties/i, 'deceptive-consent');
    checkClaim(/\b(trusted\s+by\s+[\d,+]+|featured\s+in|as\s+seen\s+(?:on|in))\b/i, 'unverified-social-proof');
    checkClaim(/\b(fortune\s+50|4\.[89]\s*\/\s*5\s*(?:on\s+)?g2|99\.9{1,3}%\s*uptime)\b/i, 'unverified-metric-or-rating');
    checkClaim(/\b(lorem\s+ipsum|acme\s+corp|john\s+doe|jane\s+doe)\b/i, 'placeholder-identity');

    // Named testimonial blocks without data-fictional or data-claim-source
    const testimonialEls = allElements.filter((el) => {
      const c = typeof el.className === 'string' ? el.className : '';
      return /testimonial|quote-card|note-card|review-card/i.test(c) || el.tagName === 'BLOCKQUOTE';
    });
    const unlabeledTestimonials = testimonialEls.filter((el) => {
      if (!isVisible(el)) return false;
      if (el.closest('[data-fictional="true"], [data-claim-source]')) return false;
      return !(isFictionalDoc && hasDemoDisclosure);
    });
    if (unlabeledTestimonials.length > 0) {
      honestyIssues.push(`unlabeled-testimonials (${unlabeledTestimonials.length})`);
    }
    if (isFictionalDoc && !hasDemoDisclosure && testimonialEls.length > 0) {
      honestyIssues.push('fictional-without-visible-disclosure');
    }

    // 3. Contrast across ALL visible text elements
    const contrastFails = [];
    const contrastUnknown = [];
    let contrastSampled = 0;
    for (const el of allElements) {
      if (!isVisible(el) || isSrOnly(el)) continue;
      if (el.closest('[aria-hidden="true"]')) continue;
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'SVG' || el.closest('svg')) continue;
      const directText = [...el.childNodes].filter((n) => n.nodeType === 3 && (n.textContent || '').trim().length > 0).map((n) => n.textContent.trim()).join(' ');
      if (!directText) continue;
      const cs = getComputedStyle(el);
      const isGradText = /text/i.test(cs.webkitBackgroundClip || '') || /text/i.test(cs.backgroundClip || '');
      if (isGradText) continue;
      const fg = parseColor(cs.color);
      if (!fg) { contrastUnknown.push(sel(el)); continue; }
      if (fg.a < 0.05) continue;
      const bgInfo = getEffectiveBg(el);
      if (bgInfo.hasImageOrGradientBg && !bgInfo.hasOpaqueBg) {
        contrastUnknown.push(sel(el));
        continue;
      }
      const paintedFg = compositeOver(fg, bgInfo.color);
      const ratio = contrastRatio(paintedFg, bgInfo.color);
      const fs = parseFloat(cs.fontSize) || 16;
      const wt = parseInt(cs.fontWeight, 10) || 400;
      const isLarge = fs >= wcagCfg.largeTextPx || (fs >= wcagCfg.largeTextBoldPx && wt >= wcagCfg.boldWeight);
      const minRatio = isLarge ? wcagCfg.largeTextRatio : wcagCfg.normalTextRatio;
      contrastSampled += 1;
      if (ratio < minRatio) {
        contrastFails.push({
          selector: sel(el),
          ratio: Number(ratio.toFixed(2)),
          required: minRatio,
          fontSize: fs,
          rawColor: cs.color,
          sample: directText.slice(0, 28),
        });
      }
    }

    // 4. WCAG 2.5.8 target size (24x24 min, inline/sr-only/24px spacing exceptions; 44px advisory on mobile)
    const rawTargets = [];
    for (const el of allElements) {
      if (!['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName) && el.getAttribute('role') !== 'button') continue;
      if (el.tagName === 'INPUT' && el.type === 'hidden') continue;
      if (el.disabled || el.getAttribute('aria-hidden') === 'true') continue;
      if (!isVisible(el) || isSrOnly(el)) continue;
      // Inline text link inside prose sentence/block exception
      if (el.tagName === 'A' && el.closest('p, li, small, figcaption') && getComputedStyle(el).display === 'inline') continue;
      const r = el.getBoundingClientRect();
      rawTargets.push({ el, r, cx: r.left + r.width / 2, cy: r.top + r.height / 2 });
    }
    const targetFails24 = [];
    const targetAdvisory44 = [];
    for (let i = 0; i < rawTargets.length; i++) {
      const t = rawTargets[i];
      if (t.r.width < wcagCfg.targetSizeMinPx || t.r.height < wcagCfg.targetSizeMinPx) {
        // WCAG 2.5.8 spacing exception: 24px diameter circle does not intersect any other target
        let intersects = false;
        for (let j = 0; j < rawTargets.length; j++) {
          if (i === j) continue;
          const o = rawTargets[j];
          const nx = Math.max(o.r.left, Math.min(t.cx, o.r.right));
          const ny = Math.max(o.r.top, Math.min(t.cy, o.r.bottom));
          const dist = Math.hypot(t.cx - nx, t.cy - ny);
          if (dist < wcagCfg.targetSizeMinPx / 2) { intersects = true; break; }
        }
        if (intersects) targetFails24.push(`${sel(t.el)} (${Math.round(t.r.width)}x${Math.round(t.r.height)})`);
      } else if (vp !== 'desktop' && (t.r.width < wcagCfg.targetSizeAdvisoryPx || t.r.height < wcagCfg.targetSizeAdvisoryPx)) {
        targetAdvisory44.push(`${sel(t.el)} (${Math.round(t.r.width)}x${Math.round(t.r.height)})`);
      }
    }

    // 5. transition: all across ALL visible elements
    const transitionAll = [];
    for (const el of allElements) {
      if (!isVisible(el)) continue;
      const cs = getComputedStyle(el);
      if (cs.transitionProperty.split(',').some((p) => p.trim() === 'all') && cs.transitionDuration !== '0s') {
        transitionAll.push(sel(el));
      }
    }

    // 6. Stylesheet structural slop scan (hover lifts/zooms incl individual translate/scale, gradient text, blobs)
    const cssHoverLifts = [];
    const cssImgZooms = [];
    const gradientTextEls = [];
    const blurBlobs = [];
    const infiniteDecorAnims = [];
    let hasFocusVisibleRule = false;
    let hasReducedMotionRule = false;

    for (const el of allElements) {
      if (!isVisible(el)) continue;
      const cs = getComputedStyle(el);
      if (/text/i.test(cs.webkitBackgroundClip || '') || /text/i.test(cs.backgroundClip || '')) {
        gradientTextEls.push(sel(el));
      }
      const bm = (cs.filter || '').match(/blur\(\s*([\d.]+)px\s*\)/i);
      if (bm && Number(bm[1]) >= 80) blurBlobs.push(`${sel(el)} (blur ${bm[1]}px)`);
      if (cs.animationIterationCount === 'infinite' && !/spin|loader|progress|skeleton/i.test(cs.animationName || '')) {
        infiniteDecorAnims.push(`${sel(el)} (${cs.animationName})`);
      }
    }

    const walkRules = (list) => {
      for (const rule of list) {
        if (rule.conditionText && /prefers-reduced-motion/i.test(rule.conditionText)) hasReducedMotionRule = true;
        if (rule.cssRules && rule.cssRules.length > 0) walkRules(rule.cssRules);
        if (!rule.selectorText) continue;
        const s = rule.selectorText;
        const body = rule.style?.cssText || '';
        if (/:focus-visible/i.test(s)) hasFocusVisibleRule = true;
        if (/:hover/i.test(s)) {
          // Ignore rules where hover only moves a descendant arrow/icon
          const afterHover = s.split(':hover')[1] || '';
          const isChildArrow = /arrow|chevron|caret|icon/i.test(afterHover) && !/card|tile|panel/i.test(afterHover);
          if (!isChildArrow && (/translateY\(\s*-[\d.]+px\)/i.test(body) || /translate3d\([^,]+,\s*-[\d.]+px/i.test(body) || /\btranslate\s*:\s*[^;]*-[\d.]+px/i.test(body))) {
            cssHoverLifts.push(s.trim().slice(0, 56));
          }
          if (/(?:img|media|preview|shot|thumb)/i.test(s) && (/scale\(\s*1?\.[0-9]+\s*\)/i.test(body) || /\bscale\s*:\s*1\.[0-9]+/i.test(body))) {
            cssImgZooms.push(s.trim().slice(0, 48));
          }
        }
      }
    };
    for (const sheet of allStyleSheets) {
      try { if (sheet.cssRules) walkRules(sheet.cssRules); } catch {}
    }

    // 7. Copy slop (expanded hype words + body emoji anywhere; NO em-dash core penalty)
    const hypeHits = hypeWords.filter((w) => new RegExp(`\\b${w.replace(/\s+/g, '\\s+')}\\b`, 'i').test(visibleText));
    const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu;
    const emojiCount = (visibleText.match(emojiRe) || []).length;

    // 8. Halation (#000 / #fff)
    const bodyCs = getComputedStyle(document.body);
    const htmlCs = getComputedStyle(document.documentElement);
    const bgStr = bodyCs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? bodyCs.backgroundColor : htmlCs.backgroundColor;
    const fgStr = bodyCs.color;
    const bgC = parseColor(bgStr);
    const fgC = parseColor(fgStr);
    const hasHalation = Boolean(
      bgC && fgC && bgC.a > 0.9 && fgC.a > 0.9 &&
      ((bgC.r <= 2 && bgC.g <= 2 && bgC.b <= 2 && fgC.r >= 253 && fgC.g >= 253 && fgC.b >= 253) ||
        (fgC.r <= 2 && fgC.g <= 2 && fgC.b <= 2 && bgC.r >= 253 && bgC.g >= 253 && bgC.b >= 253))
    );

    // 9. Precision UX checks
    const smallInputs = [];
    if (vp !== 'desktop') {
      for (const el of allElements) {
        if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || !isVisible(el)) continue;
        if (['hidden', 'checkbox', 'radio'].includes(el.type)) continue;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 16) smallInputs.push(`${sel(el)} (${fs}px)`);
      }
    }
    const nonTabularMetrics = [];
    for (const el of allElements) {
      if (!isVisible(el) || !/\d/.test(el.textContent || '')) continue;
      if (['TD', 'TH'].includes(el.tagName) || /metric|kpi|stat-val|price/i.test(typeof el.className === 'string' ? el.className : '')) {
        if (!/tabular-nums/i.test(getComputedStyle(el).fontVariantNumeric || '')) {
          nonTabularMetrics.push(sel(el));
        }
      }
    }

    // 10. Images status & empty visual placeholder boxes
    const brokenImages = [];
    for (const img of allElements) {
      if (img.tagName !== 'IMG') continue;
      const src = img.currentSrc || img.getAttribute('src') || '';
      if (!src) continue;
      if (!img.complete || img.naturalWidth === 0) brokenImages.push(src.slice(0, 80));
    }

    const emptyVisualBoxes = [];
    for (const el of allElements) {
      if (!['DIV', 'FIGURE'].includes(el.tagName)) continue;
      if (!isVisible(el) || isSrOnly(el)) continue;
      if (el.getAttribute('aria-hidden') === 'true' || el.closest('[aria-hidden="true"]')) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed' || cs.position === 'absolute' || cs.pointerEvents === 'none') continue;
      const r = el.getBoundingClientRect();
      if (r.width < 180 || r.height < 120) continue;
      if ((el.textContent || '').trim().length > 0) continue;
      if (el.querySelector('img, svg, canvas, video, iframe, input, textarea, select, button')) continue;
      const bg = parseColor(cs.backgroundColor);
      const hasVisibleBg = Boolean(bg && bg.a > 0.08);
      const hasVisibleBorder = parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0;
      if (hasVisibleBg || hasVisibleBorder) {
        emptyVisualBoxes.push(`${sel(el)} (${Math.round(r.width)}x${Math.round(r.height)})`);
      }
    }

    // 10b. Competitor-grade AI-slop DOM advisories (hero-eyebrow-pill, pill-spam, colored-glow-shadow)
    const firstH1 = allElements.find((el) => el.tagName === 'H1' && isVisible(el));
    const firstH1Rect = firstH1 ? firstH1.getBoundingClientRect() : null;
    let heroEyebrowPills = 0;
    let pillSpamCount = 0;
    const coloredGlowShadows = [];

    for (const el of allElements) {
      if (!isVisible(el) || isSrOnly(el)) continue;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const rad = parseFloat(cs.borderTopLeftRadius) || 0;
      const bg = parseColor(cs.backgroundColor);
      const hasBg = Boolean(bg && bg.a > 0.06);
      const hasBorder = parseFloat(cs.borderTopWidth) > 0;
      const isInteractive = /^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(el.tagName) || /^(button|tab|switch|link)$/.test(el.getAttribute('role') || '');
      const txtLen = (el.textContent || '').trim().length;

      // Colored glow box-shadow
      const bs = cs.boxShadow;
      if (bs && bs !== 'none') {
        const gm = bs.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)\s+[\d.-]+px\s+[\d.-]+px\s+([\d.]+)px/i)
          || bs.match(/[\d.-]+px\s+[\d.-]+px\s+([\d.]+)px\s+(?:[\d.-]+px\s+)?rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
        if (gm) {
          let rr, gg, bb, aa, blur;
          if (/^rgba?\(/i.test(gm[0])) {
            rr = +gm[1]; gg = +gm[2]; bb = +gm[3]; aa = gm[4] === undefined ? 1 : +gm[4]; blur = +gm[5];
          } else {
            blur = +gm[1]; rr = +gm[2]; gg = +gm[3]; bb = +gm[4]; aa = gm[5] === undefined ? 1 : +gm[5];
          }
          if (blur >= 18 && aa >= 0.22 && (Math.max(rr, gg, bb) - Math.min(rr, gg, bb)) >= 65) {
            coloredGlowShadows.push(`${sel(el)} (blur=${Math.round(blur)}px)`);
          }
        }
      }

      // Decorative non-interactive pill badge count
      const isPillShape = r.height >= 16 && r.height <= 38 && r.width <= 260 && rad >= Math.min(16, r.height / 2) && (hasBg || hasBorder) && txtLen >= 1 && txtLen <= 48;
      if (isPillShape && !isInteractive && !el.closest('header, nav') && el.children.length <= 2) {
        pillSpamCount += 1;
        if (firstH1Rect) {
          const vGap = firstH1Rect.top - r.bottom;
          const overlapsX = r.right > firstH1Rect.left && r.left < firstH1Rect.right;
          if (vGap >= -4 && vGap <= 44 && overlapsX) {
            heroEyebrowPills += 1;
          }
        }
      }
    }

    // 11. Heading & craft metadata
    const h1 = allElements.find((el) => el.tagName === 'H1' && isVisible(el));
    const p = allElements.find((el) => el.tagName === 'P' && isVisible(el) && (el.textContent || '').trim().length >= 30);
    const h1Px = h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0;
    const bodyPx = p ? parseFloat(getComputedStyle(p).fontSize) : parseFloat(bodyCs.fontSize) || 16;
    const h1Ratio = bodyPx > 0 ? Number((h1Px / bodyPx).toFixed(2)) : 0;

    return {
      viewport: vp,
      shadowRootsVisited,
      textLength: visibleText.length,
      overflowPx,
      innerClips,
      honestyIssues,
      isFictionalDoc,
      hasDemoDisclosure,
      contrastSampled,
      contrastFails,
      contrastUnknown,
      targetFails24,
      targetAdvisory44,
      transitionAll,
      cssHoverLifts,
      cssImgZooms,
      gradientTextEls,
      blurBlobs,
      infiniteDecorAnims,
      hasFocusVisibleRule,
      hasReducedMotionRule,
      hypeHits,
      emojiCount,
      hasHalation,
      bgStr,
      fgStr,
      smallInputs,
      nonTabularMetrics,
      brokenImages,
      emptyVisualBoxes,
      heroEyebrowPills,
      pillSpamCount,
      coloredGlowShadows,
      h1Ratio,
      canvasCount: allElements.filter((el) => el.tagName === 'CANVAS').length,
      hasMain: allElements.some((el) => el.tagName === 'MAIN' || el.getAttribute('role') === 'main'),
      hasLang: Boolean((document.documentElement.getAttribute('lang') || '').trim()),
    };
  }, { vp: viewportLabel, hypeWords, wcagCfg });
}

async function runKeyboardAndReducedMotionProbe(page) {
  // Tab walk probe: detect traps, obscured stops, modal Escape/dialog issues
  const kb = await page.evaluate(async () => {
    const stops = [];
    const seen = [];
    let trapDetected = false;
    let obscuredCount = 0;

    // Inspect modal-like overlays without role=dialog
    const fakeModals = [...document.querySelectorAll('div, section')].filter((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const isCenteredOverlay = (cs.position === 'fixed' || cs.position === 'absolute') && r.width > 220 && r.height > 120 && Number(cs.zIndex) >= 10 && cs.display !== 'none' && cs.visibility !== 'hidden';
      const hasLabel = el.hasAttribute('aria-labelledby') || /modal|dialog/i.test(typeof el.className === 'string' ? el.className : '');
      return isCenteredOverlay && hasLabel && el.getAttribute('role') !== 'dialog' && el.getAttribute('role') !== 'alertdialog';
    }).length;

    const focusables = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')].filter((el) => {
      if (el.disabled || el.tabIndex < 0) return false;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
    });

    for (const el of focusables.slice(0, 14)) {
      el.focus({ preventScroll: true });
      if (document.activeElement === el) {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        let obscured = false;
        if (cx >= 0 && cy >= 0 && cx <= window.innerWidth && cy <= window.innerHeight) {
          const hit = document.elementFromPoint(cx, cy);
          if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) obscured = true;
        }
        if (obscured) obscuredCount += 1;
        stops.push(el.id || el.tagName.toLowerCase());
        seen.push(el);
      }
    }

    // Check active live regions count
    const liveRegions = document.querySelectorAll('[aria-live], [role="status"], [role="alert"]').length;
    return {
      totalFocusables: focusables.length,
      stopsCount: stops.length,
      obscuredCount,
      fakeModals,
      liveRegions,
      trapDetected,
    };
  });

  // Real Tab/Shift+Tab trap detection via Playwright keyboard
  let tabCycleTrap = false;
  if (kb.totalFocusables >= 2) {
    const seq = [];
    for (let i = 0; i < Math.min(8, kb.totalFocusables + 3); i++) {
      await page.keyboard.press('Tab');
      const id = await page.evaluate(() => {
        const ae = document.activeElement;
        return ae && ae !== document.body ? (ae.id || `${ae.tagName}:${(ae.textContent || '').trim().slice(0, 16)}`) : 'BODY';
      });
      seq.push(id);
    }
    const nonBody = seq.filter((x) => x !== 'BODY');
    if (nonBody.length >= 6 && new Set(nonBody).size <= 3 && kb.totalFocusables >= 3) {
      // Focus cycled strictly within <=3 items while page has more focusables
      const afterLast = seq[seq.length - 1];
      if (nonBody.slice(0, 3).includes(afterLast)) tabCycleTrap = true;
    }
  }

  // Real prefers-reduced-motion: reduce emulation check
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(120);
  const rm = await page.evaluate(() => {
    const anims = typeof document.getAnimations === 'function' ? document.getAnimations() : [];
    const stillRunningInfinite = anims.filter((a) => {
      const t = a.effect?.getComputedTiming?.();
      if (!t || t.iterations !== Infinity) return false;
      const dur = Number(t.duration) || 0;
      return dur > 50 && a.playState === 'running';
    }).length;
    return { stillRunningInfinite, totalAnims: anims.length };
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  return {
    ...kb,
    tabCycleTrap,
    reducedMotion: rm,
  };
}

async function runReflowAndSpacingStress(page) {
  // WCAG 1.4.12 text spacing override check
  const spacingOverflow = await page.evaluate(async () => {
    const st = document.createElement('style');
    st.id = '__antislop_spacing_test';
    st.textContent = '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';
    document.head.appendChild(st);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const ov = Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth));
    st.remove();
    return ov;
  });
  return { spacingOverflow };
}

async function checkCanvasesComposited(page) {
  const handles = await page.locator('canvas').all();
  let blankCount = 0;
  for (const h of handles) {
    const box = await h.boundingBox().catch(() => null);
    if (!box || box.width < 2 || box.height < 2) { blankCount += 1; continue; }
    const ok = await h.evaluate((c) => {
      if (c.width === 0 || c.height === 0) return false;
      const ctx = c.getContext('2d');
      if (ctx) {
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        const step = Math.max(4, Math.floor(d.length / 4000) * 4);
        for (let i = 0; i < d.length; i += step) {
          if (d[i + 3] > 0 && (d[i] > 0 || d[i + 1] > 0 || d[i + 2] > 0)) return true;
        }
        return false;
      }
      // WebGL/WebGPU fallback: verify non-zero backing buffer
      return c.width >= 2 && c.height >= 2;
    }).catch(() => true);
    if (!ok) blankCount += 1;
  }
  return { count: handles.length, blankCount };
}

function buildReport({ target, httpStatus, desktop, mobiles, axe, keyboard, spacing, canvases, firstPartyErrors, thirdPartyErrors, firstPartyFailedImgs, timings }) {
  // 6 Hard Gates
  const honestyFails = [...desktop.honestyIssues];
  const a11yFails = [];
  if (axe.criticalOrSerious.length > 0) a11yFails.push(`axe=${axe.criticalOrSerious.length} (${axe.criticalOrSerious.map((v) => v.id).slice(0, 5).join(', ')})`);
  if (keyboard.tabCycleTrap) a11yFails.push('keyboard-trap');
  if (keyboard.fakeModals > 0) a11yFails.push(`fake-modal-no-role=${keyboard.fakeModals}`);
  if (keyboard.obscuredCount > 2) a11yFails.push(`focus-obscured=${keyboard.obscuredCount}/${keyboard.stopsCount}`);
  if (keyboard.reducedMotion.stillRunningInfinite > 0) a11yFails.push(`reduced-motion-ignored=${keyboard.reducedMotion.stillRunningInfinite}`);

  const contrastFails = [...desktop.contrastFails, ...mobiles.flatMap((m) => m.contrastFails)];
  const allInnerClips = [...desktop.innerClips, ...mobiles.flatMap((m) => m.innerClips)];
  const allTargetFails24 = [...desktop.targetFails24, ...mobiles.flatMap((m) => m.targetFails24)];
  const reflowFails = [];
  if (desktop.overflowPx > 0) reflowFails.push(`desktop+${desktop.overflowPx}px`);
  for (const m of mobiles) {
    if (m.overflowPx > 0) reflowFails.push(`${m.viewport}+${m.overflowPx}px`);
  }
  if (allInnerClips.length > 0) reflowFails.push(`inner-clip=${allInnerClips.length}`);
  if (allTargetFails24.length > 0) reflowFails.push(`targets<24px=${allTargetFails24.length}`);
  if (spacing.spacingOverflow > 2) reflowFails.push(`text-spacing+${spacing.spacingOverflow}px`);

  const runtimeFails = [];
  if (firstPartyErrors.length > 0) runtimeFails.push(`console/page=${firstPartyErrors.length}`);
  if (firstPartyFailedImgs.length > 0) runtimeFails.push(`brokenImgs=${firstPartyFailedImgs.length}`);

  const contentFails = [];
  if (desktop.textLength < MOTION.minContentChars) contentFails.push(`thinContent=${desktop.textLength}ch`);

  const gates = {
    honesty: { passed: honestyFails.length === 0, issues: honestyFails },
    accessibility: { passed: a11yFails.length === 0, issues: a11yFails, axeCounts: axe.counts },
    contrast: { passed: contrastFails.length === 0, issues: contrastFails.slice(0, 8), total: contrastFails.length, sampled: desktop.contrastSampled, unknown: desktop.contrastUnknown.length },
    reflow: { passed: reflowFails.length === 0, issues: reflowFails, innerClips: allInnerClips.slice(0, 6), targets24: allTargetFails24.slice(0, 6), targets44Advisory: mobiles.flatMap((m) => m.targetAdvisory44).length },
    runtime: { passed: runtimeFails.length === 0, issues: runtimeFails, firstPartyErrors: firstPartyErrors.slice(0, 6), thirdPartyErrors: thirdPartyErrors.length, brokenImages: firstPartyFailedImgs.slice(0, 6) },
    content: { passed: contentFails.length === 0, issues: contentFails, textLength: desktop.textLength },
  };

  const anyGateFailed = Object.values(gates).some((g) => !g.passed);

  // Calibrated Soft Quality Score (0-100; taste/slop checks)
  let softScore = 100;
  const advisories = [];
  const deduct = (pts, id, detail) => { softScore -= pts; advisories.push({ id, penalty: pts, detail }); };

  if (desktop.transitionAll.length > 0) deduct(Math.min(12, desktop.transitionAll.length * 4), 'transition-all', `${desktop.transitionAll.length} elements`);
  if (desktop.cssHoverLifts.length > 0) deduct(Math.min(10, desktop.cssHoverLifts.length * 4), 'hover-lift', `${desktop.cssHoverLifts.length} rules`);
  if (desktop.cssImgZooms.length > 0) deduct(Math.min(8, desktop.cssImgZooms.length * 4), 'hover-zoom', `${desktop.cssImgZooms.length} rules`);
  if (desktop.gradientTextEls.length > 0) deduct(10, 'gradient-text', `${desktop.gradientTextEls.length} elements`);
  if (desktop.blurBlobs.length > 0) deduct(10, 'blur-blob', `${desktop.blurBlobs.length} blobs`);
  if (desktop.infiniteDecorAnims.length > 0) deduct(6, 'infinite-anim', `${desktop.infiniteDecorAnims.length} animations`);
  if (desktop.hypeHits.length > 0) deduct(Math.min(12, desktop.hypeHits.length * 3), 'hype-copy', desktop.hypeHits.join(', '));
  if (desktop.emojiCount > 0) deduct(Math.min(8, desktop.emojiCount * 2), 'body-emoji', `${desktop.emojiCount} emoji`);
  if (desktop.hasHalation) deduct(8, 'halation', `${desktop.bgStr} / ${desktop.fgStr}`);
  if (mobiles.some((m) => m.smallInputs.length > 0)) deduct(6, 'mobile-input-size', 'input < 16px on mobile');
  if (desktop.nonTabularMetrics.length > 0) deduct(4, 'non-tabular-nums', `${desktop.nonTabularMetrics.length} numeric cells`);
  if (canvases.blankCount > 0) deduct(10, 'blank-canvas', `${canvases.blankCount}/${canvases.count} blank`);
  if ((desktop.emptyVisualBoxes || []).length > 0) deduct(6, 'empty-visual-box', `${desktop.emptyVisualBoxes.length} empty placeholder box(es)`);
  if ((desktop.heroEyebrowPills || 0) > 0) deduct(4, 'hero-eyebrow-pill', `${desktop.heroEyebrowPills} pill badge(s) above H1`);
  if ((desktop.pillSpamCount || 0) >= 8) deduct(4, 'pill-spam', `${desktop.pillSpamCount} decorative non-interactive pills`);
  if ((desktop.coloredGlowShadows || []).length > 0) deduct(4, 'colored-glow-shadow', `${desktop.coloredGlowShadows.length} colored glow shadow(s)`);
  if (desktop.shadowRootsVisited === 0 && !desktop.hasMain) deduct(4, 'missing-main', 'No <main> landmark');

  softScore = Math.max(0, softScore);
  const score = anyGateFailed ? Math.min(49, softScore) : softScore;

  return {
    schemaVersion: SCHEMA_VERSION,
    tool: 'audit-slop',
    toolVersion: TOOL_VERSION,
    target,
    httpStatus,
    score,
    softScore,
    passed: !anyGateFailed && softScore >= 95,
    anyGateFailed,
    shadowRootsVisited: desktop.shadowRootsVisited,
    timings,
    gates,
    advisories,
    axe: { ran: axe.ran, counts: axe.counts, criticalOrSerious: axe.criticalOrSerious.slice(0, 10), moderateOrMinorCount: axe.moderateOrMinorCount },
    keyboard,
    canvases,
    desktop: { overflowPx: desktop.overflowPx, h1Ratio: desktop.h1Ratio, textLength: desktop.textLength },
    mobile: { overflowPx: Math.max(0, ...mobiles.map((m) => m.overflowPx)), viewports: mobiles.map((m) => ({ name: m.viewport, overflowPx: m.overflowPx })) },
    limits: 'Automated checks cover ~30-50% of WCAG issues. Manual keyboard, screen-reader, visual, and factual claim reviews remain required.',
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/audit-slop.mjs <url-or-file> [--json] [--strict] [--fail-under <n>] [--wait-for <sel>] [--settle-ms <ms>] [--viewport <WxH>] [--reduced-motion] [--no-axe] [--screenshot <p>] [--fold <p>] [--mobile-shot <p>] [--version] [--help]');
    process.exit(0);
  }
  if (args.version) {
    console.log(`anti-slop-ui audit-slop v${TOOL_VERSION} (schema ${SCHEMA_VERSION})`);
    process.exit(0);
  }
  if (!args.target) {
    console.error('Missing target URL or file. Run with --help for usage.');
    process.exit(1);
  }

  const url = resolveTarget(args.target);
  const origin = getOrigin(url);
  const chromium = await loadPlaywright();
  const browser = await launchBrowser(chromium);
  const t0 = Date.now();
  const firstPartyErrors = [];
  const thirdPartyErrors = [];
  const failedImgUrls = new Set();

  try {
    const dCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      reducedMotion: args.reducedMotion ? 'reduce' : 'no-preference',
    });
    const page = await dCtx.newPage();

    page.on('pageerror', (err) => firstPartyErrors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const loc = msg.location()?.url || '';
      if (isSameOrigin(loc, origin)) firstPartyErrors.push(msg.text().slice(0, 120));
      else if (!args.noThirdPartyErrors) thirdPartyErrors.push(msg.text().slice(0, 120));
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && res.request().resourceType() === 'image') {
        if (isSameOrigin(res.url(), origin)) failedImgUrls.add(res.url());
      }
    });

    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    const httpStatus = resp ? resp.status() : 200;
    if (httpStatus >= 400) {
      throw new Error(`HTTP ${httpStatus} returned for target: ${url}`);
    }
    await page.waitForLoadState('load', { timeout: 15000 }).catch(() => {});
    await waitForStableContent(page, { waitFor: args.waitFor, settleMs: args.settleMs });
    await scrollToDecodeLazy(page);

    if (args.fold) await page.screenshot({ path: path.resolve(args.fold), fullPage: false });
    if (args.screenshot) await page.screenshot({ path: path.resolve(args.screenshot), fullPage: true });

    const desktop = await collectCoreAudit(page, 'desktop', HYPE_WORDS, WCAG);
    const canvases = await checkCanvasesComposited(page);
    const keyboard = await runKeyboardAndReducedMotionProbe(page);
    const spacing = await runReflowAndSpacingStress(page);

    // Run vendored axe-core 4.10.3
    let axeResult = { ran: false, counts: {}, criticalOrSerious: [], moderateOrMinorCount: 0 };
    if (!args.noAxe && fs.existsSync(AXE_PATH)) {
      try {
        await page.addScriptTag({ path: AXE_PATH });
        const rawAxe = await page.evaluate(async () => {
          return await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
        });
        const critSer = rawAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
        const modMin = rawAxe.violations.filter((v) => v.impact === 'moderate' || v.impact === 'minor');
        axeResult = {
          ran: true,
          counts: { total: rawAxe.violations.length, criticalOrSerious: critSer.length, moderateOrMinor: modMin.length },
          criticalOrSerious: critSer.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
          moderateOrMinorCount: modMin.length,
        };
      } catch (e) {
        axeResult = { ran: false, error: e.message, counts: {}, criticalOrSerious: [], moderateOrMinorCount: 0 };
      }
    }

    // Mobile / Reflow viewports
    const mobSpecs = args.viewports.length
      ? args.viewports.map((v) => {
          const [w, h] = v.split('x').map(Number);
          return { name: `custom-${w}x${h}`, width: w || 390, height: h || 844, mobile: (w || 390) < 768 };
        })
      : REFLOW_VIEWPORTS.filter((v) => v.mobile);

    const mobiles = [];
    for (const vp of mobSpecs) {
      const mCtx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2 });
      const mp = await mCtx.newPage();
      mp.on('pageerror', (err) => firstPartyErrors.push(`[${vp.name}] ${err.message}`));
      await mp.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await mp.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
      await waitForStableContent(mp, { waitFor: args.waitFor, settleMs: 0 });
      if (args.mobileShot && vp.width === 390) {
        await mp.screenshot({ path: path.resolve(args.mobileShot), fullPage: false });
      }
      mobiles.push(await collectCoreAudit(mp, vp.name, HYPE_WORDS, WCAG));
      await mCtx.close();
    }

    // Only count genuinely failed first-party images (lazy decoded images already passed scrollToDecodeLazy)
    const firstPartyBroken = [...new Set([
      ...failedImgUrls,
      ...desktop.brokenImages.filter((s) => isSameOrigin(s, origin) && !s.startsWith('data:')),
    ])];

    const report = buildReport({
      target: args.target,
      httpStatus,
      desktop,
      mobiles,
      axe: axeResult,
      keyboard,
      spacing,
      canvases,
      firstPartyErrors,
      thirdPartyErrors,
      firstPartyFailedImgs: firstPartyBroken,
      timings: { totalMs: Date.now() - t0 },
    });

    if (args.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`\n=== ANTI-SLOP UI v3 AUDIT SCORECARD ===`);
      console.log(`Target: ${args.target} (HTTP ${httpStatus}, ${report.timings.totalMs}ms)`);
      console.log(`Score:  ${report.score}/100 (soft=${report.softScore}/100) | Verdict: ${report.passed ? 'PASS' : 'FAIL'}`);
      console.log('--- HARD GATES ---');
      for (const [k, g] of Object.entries(report.gates)) {
        const fmt = g.issues.map((i) => typeof i === 'string' ? i : `${i.selector} ${i.ratio}:1<${i.required}:1`).join('; ');
        console.log(`  [${g.passed ? 'PASS' : 'FAIL'}] ${k.padEnd(14)} ${fmt || 'ok'}`);
      }
      if (report.advisories.length) {
        console.log('--- SOFT ADVISORIES ---');
        for (const a of report.advisories) console.log(`  [ADV]  (-${a.penalty}) ${a.id}: ${a.detail}`);
      }
      console.log('');
    }

    if (args.strict && !report.passed) process.exit(1);
    if (args.failUnder !== null && !Number.isNaN(args.failUnder) && report.score < args.failUnder) process.exit(1);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(`audit-slop error: ${err.message}`);
  process.exit(1);
});
