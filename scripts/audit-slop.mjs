#!/usr/bin/env node
/**
 * audit-slop.mjs (v1.1.5) - Playwright DOM/CSS, axe-core 4.10.3, Keyboard/Modal,
 * Composited Contrast, Reflow, Reduced-Motion, Canvas & Honesty Hard Gates.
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
  HONESTY_PATTERNS,
  MOBILE_USER_AGENT,
} from '../config/thresholds.mjs';
import { parseCliArgs, handleCliError } from './lib/cli-args.mjs';
import { analyzeCanvasPixels, sampleRectContrast, contrastRatioRgb, diffPngBuffers } from './lib/png-utils.mjs';
import { VISIBILITY_HELPERS_FN } from './lib/visibility-dom.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AXE_PATH = path.resolve(__dirname, '../vendor/axe.min.js');

const USAGE =
  'Usage: node scripts/audit-slop.mjs <url-or-file> [--json] [--strict] [--fail-under <n>] [--wait-for <sel>] [--settle-ms <ms>] [--viewport <WxH>] [--reduced-motion] [--no-third-party-errors] [--no-axe] [--screenshot <p>] [--fold <p>] [--mobile-shot <p>] [--version] [--help]';

export function parseArgs(argv) {
  const { flags, positionals } = parseCliArgs(argv, {
    booleans: ['json', 'strict', 'reduced-motion', 'no-third-party-errors', 'no-axe'],
    values: ['fail-under', 'wait-for', 'settle-ms', 'screenshot', 'fold', 'mobile-shot'],
    repeatable: ['viewport'],
    maxPositionals: 1,
  });
  return {
    target: positionals[0] || null,
    json: Boolean(flags.json),
    strict: Boolean(flags.strict),
    failUnder: flags['fail-under'] === null ? null : Number(flags['fail-under']),
    waitFor: flags['wait-for'],
    settleMs: flags['settle-ms'] === null ? 0 : (Number(flags['settle-ms']) || 0),
    viewports: flags.viewport || [],
    reducedMotion: Boolean(flags['reduced-motion']),
    noThirdPartyErrors: Boolean(flags['no-third-party-errors']),
    noAxe: Boolean(flags['no-axe']),
    screenshot: flags.screenshot,
    fold: flags.fold,
    mobileShot: flags['mobile-shot'],
    help: Boolean(flags.help),
    version: Boolean(flags.version),
  };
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
  const start = Date.now();
  let lastLen = -1;
  let stableRounds = 0;
  while (Date.now() - start < 3400) {
    const info = await page.evaluate((helpers) => {
      const fn = new Function(`${helpers}; return __getEffectivelyVisibleText(document.body || document.documentElement, { excludeAriaHidden: false });`);
      const txt = fn();
      const isLoading = txt.length < 120 && /\bloading\b|\binitializing\b/i.test(txt);
      return { len: txt.length, isLoading };
    }, VISIBILITY_HELPERS_FN);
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
    if (typeof document.getAnimations === 'function') {
      const running = document.getAnimations().filter((a) => typeof CSSTransition !== 'undefined' && a instanceof CSSTransition && a.playState === 'running');
      if (running.length > 0) {
        await Promise.race([
          Promise.all(running.map((a) => a.finished.catch(() => {}))),
          new Promise((r) => setTimeout(r, 650)),
        ]);
      }
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function collectCoreAudit(page, viewportLabel, hypeWords, wcagCfg, honestySourceStrings) {
  return await page.evaluate(({ vp, hypeWords, wcagCfg, helpers, honestySourceStrings }) => {
    // Inject shared effective-visibility helpers
    const visApi = new Function(`${helpers}; return { parent: __parentAcrossShadow, isSrOnly: __isSrOnlyGeom, effOpacity: __getEffectiveOpacity, isVis: __isEffectivelyVisible, getText: __getEffectivelyVisibleText };`)();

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

    const isVisible = (el, opts) => visApi.isVis(el, opts || { checkSrOnly: true, excludeAriaHidden: false });
    const isSrOnly = (el) => visApi.isSrOnly(el, el.getBoundingClientRect(), getComputedStyle(el));
    const isValidHttpUrl = (raw) => {
      if (!raw || typeof raw !== 'string') return false;
      const trimmed = raw.trim();
      if (!trimmed) return false;
      try {
        const u = new URL(trimmed);
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch {
        return false;
      }
    };

    // Universal CSS color resolver using 1x1 canvas sRGB conversion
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
    const extractGradientColors = (bgImgStr) => {
      if (!bgImgStr || !/gradient\(/i.test(bgImgStr)) return [];
      const colors = [];
      const re = /rgba?\([^)]+\)|oklch\([^)]+\)|oklab\([^)]+\)|lab\([^)]+\)|lch\([^)]+\)|hsl\([^)]+\)|#[0-9a-f]{3,8}/gi;
      const matches = bgImgStr.match(re) || [];
      for (const m of matches) {
        const parsed = parseColor(m);
        if (parsed && parsed.a > 0.05) colors.push(parsed);
      }
      return colors;
    };
    const getEffectiveBg = (el) => {
      const layers = [];
      let hasImageOrGradientBg = false;
      let hasImageBg = false;
      let hasGradientBg = false;
      const gradientStops = [];
      let hasOpaqueBg = false;
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const cs = getComputedStyle(cur);
        if (cs.backgroundImage && cs.backgroundImage !== 'none') {
          hasImageOrGradientBg = true;
          if (/gradient\(/i.test(cs.backgroundImage)) {
            hasGradientBg = true;
            gradientStops.push(...extractGradientColors(cs.backgroundImage));
          } else {
            hasImageBg = true;
          }
        }
        if (cur !== el && cur.querySelector && cur.querySelector(':scope > canvas, :scope > img, :scope > video')) {
          // Only treat as backdrop if the element actually overlaps this text node
          const elR = el.getBoundingClientRect();
          const mediaHit = [...cur.querySelectorAll(':scope > canvas, :scope > img, :scope > video')].some((m) => {
            const mcs = getComputedStyle(m);
            if (mcs.position !== 'absolute' && mcs.position !== 'fixed') return false;
            const mr = m.getBoundingClientRect();
            return mr.right > elR.left && mr.left < elR.right && mr.bottom > elR.top && mr.top < elR.bottom;
          });
          if (mediaHit) {
            hasImageOrGradientBg = true;
            hasImageBg = true;
          }
        }
        const c = parseColor(cs.backgroundColor);
        if (c && c.a > 0.01) {
          layers.push(c);
          if (c.a >= 0.98) {
            hasOpaqueBg = true;
            // Opaque solid color occludes any ancestor background/gradient/image below this layer!
            break;
          }
        }
        cur = visApi.parent(cur);
      }
      let out = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) out = compositeOver(layers[i], out);
      return { color: out, hasImageOrGradientBg, hasImageBg, hasGradientBg, gradientStops, hasOpaqueBg };
    };

    // Effectively visible text across light + open shadow DOM
    const visibleText = visApi.getText(document.body || document.documentElement, { checkSrOnly: true, excludeAriaHidden: false });
    const disclosureRe = /fictional\s+demo|illustrative\s+(?:copy|metrics|data|example|binaries)|sample\s+(?:demo|inspect|preview|data|report|pdf)|demo\s+(?:preview|dataset|mode)/i;

    const hasVisibleDisclosureIn = (scopeRoot) => {
      const txt = visApi.getText(scopeRoot, { checkSrOnly: true, excludeAriaHidden: true });
      return disclosureRe.test(txt);
    };

    const closestAcrossShadow = (el, selector) => {
      let cur = el;
      while (cur && cur.nodeType === 1) {
        if (cur.matches && cur.matches(selector)) return cur;
        cur = visApi.parent(cur);
      }
      return null;
    };

    const isElementScopedSourced = (el) => {
      const srcEl = closestAcrossShadow(el, '[data-claim-source]');
      if (!srcEl) return { ok: false, reason: 'missing-source' };
      const urlVal = srcEl.getAttribute('data-claim-source') || '';
      if (!isValidHttpUrl(urlVal)) return { ok: false, reason: 'invalid-source-url' };
      if (!isVisible(srcEl, { checkSrOnly: true, excludeAriaHidden: true })) return { ok: false, reason: 'hidden-source' };
      return { ok: true, url: urlVal };
    };

    const isElementScopedFictionalDisclosed = (el) => {
      const ficEl = closestAcrossShadow(el, '[data-fictional="true"]');
      if (!ficEl) return false;
      return hasVisibleDisclosureIn(ficEl);
    };

    // 1. Overflow & inner clipping
    const overflowPx = Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth));
    const innerClips = [];
    for (const el of allElements) {
      if (!isVisible(el)) continue;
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

    // 2. Scoped Honesty / Proof gate check (NO global exemption)
    const honestyIssues = [];
    const seenHonesty = new Set();
    const addHonesty = (key, msg) => {
      if (seenHonesty.has(key)) return;
      seenHonesty.add(key);
      honestyIssues.push(msg);
    };

    const claimDefs = honestySourceStrings.map(([kind, source, flags]) => ({ kind, re: new RegExp(source, flags) }));

    // Check visible leaf/block elements that contain claim text
    const claimCandidateEls = allElements.filter((el) => {
      if (!isVisible(el, { checkSrOnly: true, excludeAriaHidden: false })) return false;
      const tag = el.tagName;
      if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'HTML', 'HEAD'].includes(tag)) return false;
      const hasDirect = [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent || '').trim().length > 0);
      const isBlock = ['P', 'LI', 'TD', 'TH', 'DIV', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'H1', 'H2', 'H3', 'H4', 'SPAN', 'STRONG', 'EM', 'BLOCKQUOTE', 'FIGCAPTION'].includes(tag);
      return hasDirect || (isBlock && el.children.length <= 6);
    });

    for (const def of claimDefs) {
      for (const el of claimCandidateEls) {
        const txt = visApi.getText(el, { checkSrOnly: true, excludeAriaHidden: false });
        if (!txt || txt.length > 1200) continue;
        if (!def.re.test(txt)) continue;
        // Skip large wrapper if a deeper child already matches this claim
        const deeperMatches = [...el.children].some((ch) => {
          if (!isVisible(ch, { checkSrOnly: true, excludeAriaHidden: false })) return false;
          const ct = visApi.getText(ch, { checkSrOnly: true, excludeAriaHidden: false });
          return ct && def.re.test(ct);
        });
        if (deeperMatches) continue;

        const srcCheck = isElementScopedSourced(el);
        if (srcCheck.ok) continue;
        if (isElementScopedFictionalDisclosed(el)) continue;

        const snippet = txt.slice(0, 60);
        const reason = srcCheck.reason !== 'missing-source' ? srcCheck.reason : (closestAcrossShadow(el, '[data-fictional="true"]') ? 'fictional-hidden-disclosure' : 'unsourced');
        addHonesty(`${vp}:${def.kind}:${sel(el)}:${snippet}`, `${def.kind} [${vp}] (${reason}): "${snippet}"`);
      }
    }

    // Named testimonial blocks without scoped data-fictional disclosure or valid data-claim-source
    const testimonialEls = allElements.filter((el) => {
      const c = typeof el.className === 'string' ? el.className : '';
      return /testimonial|quote-card|note-card|review-card/i.test(c) || el.tagName === 'BLOCKQUOTE';
    });
    for (const el of testimonialEls) {
      if (!isVisible(el, { checkSrOnly: true, excludeAriaHidden: false })) continue;
      if (isElementScopedSourced(el).ok) continue;
      if (isElementScopedFictionalDisclosed(el)) continue;
      addHonesty(`${vp}:testimonial:${sel(el)}`, `unlabeled-testimonial [${vp}]: ${sel(el)}`);
    }

    // Detect any data-fictional="true" container lacking a genuinely visible disclosure
    const ficContainers = allElements.filter((el) => el.getAttribute && el.getAttribute('data-fictional') === 'true');
    const isFictionalDoc = ficContainers.length > 0;
    const hasDemoDisclosure = ficContainers.some((fc) => hasVisibleDisclosureIn(fc));
    for (const fc of ficContainers) {
      if (!hasVisibleDisclosureIn(fc)) {
        const fcText = visApi.getText(fc, { checkSrOnly: true, excludeAriaHidden: false });
        if (fcText.length >= 20) {
          addHonesty(`${vp}:fictional-no-vis-disc:${sel(fc)}`, `fictional-without-visible-disclosure [${vp}]: ${sel(fc)}`);
        }
      }
    }

    // 3. Contrast across ALL effectively visible text elements
    const contrastFails = [];
    const contrastUnknown = [];
    const contrastPixelCandidates = [];
    const seenContrast = new Set();
    let contrastSampled = 0;

    const pushContrastFail = (entry) => {
      const key = `${vp}:${entry.selector}:${entry.sample}:${entry.method || 'dom'}`;
      if (seenContrast.has(key)) return;
      seenContrast.add(key);
      contrastFails.push(entry);
    };

    for (const el of allElements) {
      if (!isVisible(el, { checkSrOnly: true, excludeAriaHidden: false })) continue;
      if (el.closest && el.closest('[aria-hidden="true"]')) continue;
      if (['SCRIPT', 'STYLE', 'SVG', 'NOSCRIPT', 'TEMPLATE'].includes(el.tagName) || (el.closest && el.closest('svg'))) continue;
      const directText = [...el.childNodes].filter((n) => n.nodeType === 3 && (n.textContent || '').trim().length > 0).map((n) => n.textContent.trim()).join(' ');
      if (!directText) continue;

      const cs = getComputedStyle(el);
      const effOp = visApi.effOpacity(el);
      const fsPx = parseFloat(cs.fontSize) || 16;
      const wt = parseInt(cs.fontWeight, 10) || 400;
      const isLarge = fsPx >= wcagCfg.largeTextPx || (fsPx >= wcagCfg.largeTextBoldPx && wt >= wcagCfg.boldWeight);
      const minRatio = isLarge ? wcagCfg.largeTextRatio : wcagCfg.normalTextRatio;
      const isGradText = /text/i.test(cs.webkitBackgroundClip || '') || /text/i.test(cs.backgroundClip || '');
      const fgRaw = parseColor(cs.color);
      const bgInfo = getEffectiveBg(el);
      const rect = el.getBoundingClientRect();

      if (isGradText) {
        contrastSampled += 1;
        contrastPixelCandidates.push({
          selector: sel(el),
          kind: 'gradient-text',
          rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
          minRatio,
          fontSize: fsPx,
          rawColor: cs.color,
          sample: directText.slice(0, 28),
        });
        continue;
      }

      if (!fgRaw) {
        contrastUnknown.push(`${sel(el)} (unparsed color: ${cs.color})`);
        continue;
      }

      // Apply effective ancestor opacity to foreground alpha
      const fg = { r: fgRaw.r, g: fgRaw.g, b: fgRaw.b, a: fgRaw.a * effOp };

      // Check low/zero alpha foreground text directly (NEVER skip silently!)
      if (fg.a < 0.05) {
        contrastSampled += 1;
        pushContrastFail({
          selector: sel(el),
          ratio: 1,
          required: minRatio,
          fontSize: fsPx,
          rawColor: cs.color,
          sample: directText.slice(0, 28),
          method: 'alpha-transparent',
        });
        continue;
      }

      // If any gradient stop exists behind text (even if background-color is also opaque!), check ALL stops!
      if (bgInfo.hasGradientBg && bgInfo.gradientStops.length > 0) {
        contrastSampled += 1;
        let worstRatio = Infinity;
        let worstBg = null;
        for (const stop of bgInfo.gradientStops) {
          const compBg = compositeOver(stop, bgInfo.color);
          const paintedFg = compositeOver(fg, compBg);
          const r = contrastRatio(paintedFg, compBg);
          if (r < worstRatio) {
            worstRatio = r;
            worstBg = compBg;
          }
        }
        if (worstRatio < minRatio) {
          pushContrastFail({
            selector: sel(el),
            ratio: Number(worstRatio.toFixed(2)),
            required: minRatio,
            fontSize: fsPx,
            rawColor: cs.color,
            bgSample: worstBg ? `rgb(${Math.round(worstBg.r)},${Math.round(worstBg.g)},${Math.round(worstBg.b)})` : null,
            sample: directText.slice(0, 28),
            method: 'gradient-stop-worst-case',
          });
        }
        continue;
      }

      // Image/canvas/video backdrop behind text: queue for composited PNG pixel sampling
      if (bgInfo.hasImageBg) {
        contrastSampled += 1;
        contrastPixelCandidates.push({
          selector: sel(el),
          kind: 'image-backdrop',
          rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
          minRatio,
          fontSize: fsPx,
          rawColor: cs.color,
          sample: directText.slice(0, 28),
        });
        continue;
      }

      const paintedFg = compositeOver(fg, bgInfo.color);
      const ratio = contrastRatio(paintedFg, bgInfo.color);
      contrastSampled += 1;
      if (ratio < minRatio) {
        pushContrastFail({
          selector: sel(el),
          ratio: Number(ratio.toFixed(2)),
          required: minRatio,
          fontSize: fsPx,
          rawColor: cs.color,
          bgSample: `rgb(${Math.round(bgInfo.color.r)},${Math.round(bgInfo.color.g)},${Math.round(bgInfo.color.b)})`,
          sample: directText.slice(0, 28),
          method: 'composited-srgb',
        });
      }
    }

    // 4. WCAG 2.5.8 target size
    const rawTargets = [];
    for (const el of allElements) {
      if (!['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName) && el.getAttribute('role') !== 'button') continue;
      if (el.tagName === 'INPUT' && el.type === 'hidden') continue;
      if (el.disabled || el.getAttribute('aria-hidden') === 'true') continue;
      if (!isVisible(el)) continue;
      if (el.tagName === 'A' && el.closest && el.closest('p, li, small, figcaption') && getComputedStyle(el).display === 'inline') continue;
      const r = el.getBoundingClientRect();
      rawTargets.push({ el, r, cx: r.left + r.width / 2, cy: r.top + r.height / 2 });
    }
    const targetFails24 = [];
    const targetAdvisory44 = [];
    for (let i = 0; i < rawTargets.length; i++) {
      const t = rawTargets[i];
      if (t.r.width < wcagCfg.targetSizeMinPx || t.r.height < wcagCfg.targetSizeMinPx) {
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

    // 5. transition: all
    const transitionAll = [];
    for (const el of allElements) {
      if (!isVisible(el)) continue;
      const cs = getComputedStyle(el);
      if (cs.transitionProperty.split(',').some((p) => p.trim() === 'all') && cs.transitionDuration !== '0s') {
        transitionAll.push(sel(el));
      }
    }

    // 6. Structural slop scan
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

    // 7. Copy slop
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
      if (!isVisible(el)) continue;
      if (el.getAttribute('aria-hidden') === 'true' || (el.closest && el.closest('[aria-hidden="true"]'))) continue;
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

    // 10b. Competitor-grade AI-slop DOM advisories
    const firstH1 = allElements.find((el) => el.tagName === 'H1' && isVisible(el));
    const firstH1Rect = firstH1 ? firstH1.getBoundingClientRect() : null;
    let heroEyebrowPills = 0;
    let pillSpamCount = 0;
    const coloredGlowShadows = [];

    for (const el of allElements) {
      if (!isVisible(el)) continue;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const rad = parseFloat(cs.borderTopLeftRadius) || 0;
      const bg = parseColor(cs.backgroundColor);
      const hasBg = Boolean(bg && bg.a > 0.06);
      const hasBorder = parseFloat(cs.borderTopWidth) > 0;
      const isInteractive = /^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(el.tagName) || /^(button|tab|switch|link)$/.test(el.getAttribute('role') || '');
      const txtLen = (el.textContent || '').trim().length;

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

      const isPillShape = r.height >= 16 && r.height <= 38 && r.width <= 260 && rad >= Math.min(16, r.height / 2) && (hasBg || hasBorder) && txtLen >= 1 && txtLen <= 48;
      if (isPillShape && !isInteractive && !(el.closest && el.closest('header, nav')) && el.children.length <= 2) {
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
      contrastPixelCandidates,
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
  }, {
    vp: viewportLabel,
    hypeWords,
    wcagCfg,
    helpers: VISIBILITY_HELPERS_FN,
    honestySourceStrings: [
      ['unverified-certification', HONESTY_PATTERNS.certifications.source, HONESTY_PATTERNS.certifications.flags],
      ['urgency-scarcity', HONESTY_PATTERNS.urgency.source, HONESTY_PATTERNS.urgency.flags],
      ['deceptive-consent', HONESTY_PATTERNS.consentDarkPattern.source, HONESTY_PATTERNS.consentDarkPattern.flags],
      ['unverified-social-proof', HONESTY_PATTERNS.trustedBy.source, HONESTY_PATTERNS.trustedBy.flags],
      ['unverified-metric-or-rating', HONESTY_PATTERNS.fakeStats.source, HONESTY_PATTERNS.fakeStats.flags],
      ['placeholder-identity', HONESTY_PATTERNS.placeholders.source, HONESTY_PATTERNS.placeholders.flags],
    ],
  });
}

async function resolvePixelContrastCandidates(page, auditData, dpr = 2) {
  const candidates = auditData.contrastPixelCandidates || [];
  if (candidates.length === 0) return;

  const vp = page.viewportSize() || { width: 1440, height: 900 };
  let shotBuf = null;
  try {
    shotBuf = await page.screenshot({ fullPage: false, animations: 'disabled' });
  } catch {
    for (const c of candidates) {
      auditData.contrastUnknown.push(`${c.selector} (${c.kind}: screenshot failed)`);
    }
    return;
  }

  for (const c of candidates) {
    // Only sample elements meaningfully inside the captured viewport frame
    if (c.rect.bottom <= 2 || c.rect.top >= vp.height - 2 || c.rect.right <= 2 || c.rect.left >= vp.width - 2) {
      continue;
    }
    const clampedRect = {
      left: Math.max(0, c.rect.left),
      top: Math.max(0, c.rect.top),
      right: Math.min(vp.width, c.rect.right),
      bottom: Math.min(vp.height, c.rect.bottom),
    };
    if (clampedRect.right - clampedRect.left < 4 || clampedRect.bottom - clampedRect.top < 4) {
      continue;
    }
    const sampled = sampleRectContrast(shotBuf, clampedRect, dpr);
    if (!sampled) {
      auditData.contrastUnknown.push(`${c.selector} (${c.kind}: empty sample)`);
      continue;
    }
    if (c.kind === 'gradient-text') {
      // Gradient text pixels must exhibit real spread between darkest glyph and background
      if (sampled.p10p90Ratio < c.minRatio) {
        auditData.contrastFails.push({
          selector: c.selector,
          ratio: sampled.p10p90Ratio,
          required: c.minRatio,
          fontSize: c.fontSize,
          rawColor: c.rawColor,
          sample: c.sample,
          method: 'pixel-gradient-text',
        });
      }
    } else if (c.kind === 'image-backdrop') {
      if (sampled.spreadRatio < c.minRatio) {
        auditData.contrastFails.push({
          selector: c.selector,
          ratio: sampled.spreadRatio,
          required: c.minRatio,
          fontSize: c.fontSize,
          rawColor: c.rawColor,
          sample: c.sample,
          method: 'pixel-image-backdrop',
        });
      }
    }
  }
}

async function runKeyboardAndModalProbe(page) {
  const kb = await page.evaluate((helpers) => {
    const visApi = new Function(`${helpers}; return { isVis: __isEffectivelyVisible };`)();

    const collectAll = (root, out = []) => {
      if (!root) return out;
      for (const el of root.children || []) {
        out.push(el);
        if (el.shadowRoot) collectAll(el.shadowRoot, out);
        collectAll(el, out);
      }
      return out;
    };
    const all = collectAll(document.documentElement);

    const fakeModals = all.filter((el) => {
      if (!visApi.isVis(el, { checkSrOnly: true, excludeAriaHidden: false })) return false;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const isCenteredOverlay = (cs.position === 'fixed' || cs.position === 'absolute') && r.width > 220 && r.height > 120 && Number(cs.zIndex) >= 10;
      const hasLabel = el.hasAttribute('aria-labelledby') || /modal|dialog/i.test(typeof el.className === 'string' ? el.className : '');
      return isCenteredOverlay && hasLabel && el.getAttribute('role') !== 'dialog' && el.getAttribute('role') !== 'alertdialog';
    }).length;

    const focusables = all.filter((el) => {
      const tag = el.tagName;
      const isNat = tag === 'A' && el.hasAttribute('href')
        || tag === 'BUTTON'
        || tag === 'INPUT' && el.type !== 'hidden'
        || tag === 'SELECT'
        || tag === 'TEXTAREA'
        || (el.hasAttribute('tabindex') && el.tabIndex >= 0);
      if (!isNat || el.disabled || el.tabIndex < 0) return false;
      return visApi.isVis(el, { checkSrOnly: false, excludeAriaHidden: true });
    });

    const stops = [];
    let obscuredCount = 0;
    const obscuredSelectors = [];
    const maxCheck = Math.min(focusables.length, 60);
    for (let i = 0; i < maxCheck; i++) {
      const el = focusables[i];
      try { el.focus({ preventScroll: true }); } catch {}
      const ae = el.getRootNode && el.getRootNode().activeElement ? el.getRootNode().activeElement : document.activeElement;
      if (ae === el) {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        if (cx >= 0 && cy >= 0 && cx <= window.innerWidth && cy <= window.innerHeight) {
          const hit = document.elementFromPoint(cx, cy);
          if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) {
            obscuredCount += 1;
            obscuredSelectors.push(el.id ? `#${el.id}` : el.tagName.toLowerCase());
          }
        }
        stops.push(el.id || `${el.tagName.toLowerCase()}:${i}`);
      }
    }

    const openDialogs = all.filter((el) => {
      if (el.tagName === 'DIALOG' && el.hasAttribute('open')) return true;
      const role = el.getAttribute('role');
      if ((role === 'dialog' || role === 'alertdialog') && visApi.isVis(el, { checkSrOnly: true, excludeAriaHidden: false })) return true;
      if (el.getAttribute('aria-modal') === 'true' && visApi.isVis(el, { checkSrOnly: true, excludeAriaHidden: false })) return true;
      return false;
    }).length;

    const liveRegions = all.filter((el) => el.hasAttribute('aria-live') || el.getAttribute('role') === 'status' || el.getAttribute('role') === 'alert').length;
    return {
      totalFocusables: focusables.length,
      stopsCount: stops.length,
      obscuredCount,
      obscuredSelectors: obscuredSelectors.slice(0, 6),
      fakeModals,
      openDialogs,
      liveRegions,
    };
  }, VISIBILITY_HELPERS_FN);

  // Full Tab / Shift+Tab trap detection (catches cycles of ANY size: 1, 2, 4, 12, ...)
  let tabCycleTrap = false;
  let trapDetail = null;
  if (kb.totalFocusables >= 2) {
    await page.evaluate(() => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });

    const getFocusedKey = () => page.evaluate(() => {
      let ae = document.activeElement;
      while (ae && ae.shadowRoot && ae.shadowRoot.activeElement) {
        ae = ae.shadowRoot.activeElement;
      }
      if (!ae || ae === document.body || ae === document.documentElement) return 'BODY';
      if (!window.__asFocusIds) {
        window.__asFocusIds = new WeakMap();
        window.__asFocusSeq = 1;
      }
      let uid = window.__asFocusIds.get(ae);
      if (!uid) {
        uid = window.__asFocusSeq++;
        window.__asFocusIds.set(ae, uid);
      }
      return `EL#${uid}:${ae.tagName}`;
    });

    const maxSteps = Math.min(Math.max(kb.totalFocusables * 2 + 4, 16), 80);
    const seenAt = new Map();
    const visited = [];
    for (let i = 0; i < maxSteps; i++) {
      await page.keyboard.press('Tab');
      const key = await getFocusedKey();
      if (key === 'BODY') {
        seenAt.clear();
        visited.length = 0;
        continue;
      }
      if (seenAt.has(key)) {
        const startIdx = seenAt.get(key);
        const cycleSlice = visited.slice(startIdx);
        const uniqueInCycle = new Set(cycleSlice).size;
        // Only flag as a keyboard trap if a small subset (<= 6 stops, or < 70% of reachable stops)
        // repeats without letting Tab exit to the rest of the page.
        if (uniqueInCycle > 0 && uniqueInCycle <= 12 && uniqueInCycle < kb.totalFocusables) {
          tabCycleTrap = true;
          trapDetail = `cycle of ${uniqueInCycle}/${kb.totalFocusables} stops (Tab)`;
        }
        break;
      }
      seenAt.set(key, visited.length);
      visited.push(key);
    }

    if (!tabCycleTrap && kb.totalFocusables >= 3) {
      await page.evaluate(() => {
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      });
      const rSeen = new Map();
      const rVisited = [];
      for (let i = 0; i < Math.min(maxSteps, 40); i++) {
        await page.keyboard.press('Shift+Tab');
        const key = await getFocusedKey();
        if (key === 'BODY') {
          rSeen.clear();
          rVisited.length = 0;
          continue;
        }
        if (rSeen.has(key)) {
          const uniqueInCycle = new Set(rVisited.slice(rSeen.get(key))).size;
          if (uniqueInCycle > 0 && uniqueInCycle <= 12 && uniqueInCycle < kb.totalFocusables) {
            tabCycleTrap = true;
            trapDetail = `cycle of ${uniqueInCycle}/${kb.totalFocusables} stops (Shift+Tab)`;
          }
          break;
        }
        rSeen.set(key, rVisited.length);
        rVisited.push(key);
      }
    }
  }

  // Real Modal Escape / focus-return probe (only when an open dialog exists)
  let modalProbe = { status: 'not-applicable', openDialogs: kb.openDialogs };
  if (kb.openDialogs > 0) {
    const openerKey = await page.evaluate(() => {
      const ae = document.activeElement;
      return ae && ae !== document.body ? (ae.id || ae.tagName) : null;
    });
    const beforeCount = kb.openDialogs;
    await page.keyboard.press('Escape');
    await page.waitForTimeout(180);
    const after = await page.evaluate((helpers) => {
      const visApi = new Function(`${helpers}; return { isVis: __isEffectivelyVisible };`)();
      const all = [...document.querySelectorAll('dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"]')];
      const stillOpen = all.filter((el) => {
        if (el.tagName === 'DIALOG') return el.hasAttribute('open');
        return visApi.isVis(el, { checkSrOnly: true, excludeAriaHidden: false });
      }).length;
      const ae = document.activeElement;
      return {
        stillOpen,
        focusedTag: ae ? ae.tagName : null,
        focusedId: ae ? (ae.id || null) : null,
      };
    }, VISIBILITY_HELPERS_FN);
    const closed = after.stillOpen < beforeCount;
    const focusOk = after.focusedTag && after.focusedTag !== 'BODY';
    modalProbe = {
      status: closed ? 'passed' : 'failed',
      openDialogsBefore: beforeCount,
      openDialogsAfterEscape: after.stillOpen,
      closedOnEscape: closed,
      focusReturned: Boolean(focusOk || openerKey === null),
    };
  }

  await page.evaluate(() => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  return {
    ...kb,
    tabCycleTrap,
    trapDetail,
    modalProbe,
  };
}

async function runReducedMotionProbe(browser, url, opts = {}) {
  const ctx = await browser.newContext({
    viewport: opts.viewport || { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    isMobile: Boolean(opts.isMobile),
    hasTouch: Boolean(opts.hasTouch),
    ...(opts.userAgent ? { userAgent: opts.userAgent } : {}),
  });
  const page = await ctx.newPage();
  try {
    await page.addInitScript(() => {
      const stats = { rafCalls: 0, intervalCalls: 0, timeoutCalls: 0 };
      window.__rmMon = stats;
      const origRaf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => {
        return origRaf((ts) => {
          stats.rafCalls += 1;
          return cb(ts);
        });
      };
      const origSetInterval = window.setInterval.bind(window);
      window.setInterval = (fn, delay, ...rest) => {
        return origSetInterval((...a) => {
          stats.intervalCalls += 1;
          return typeof fn === 'function' ? fn(...a) : undefined;
        }, delay, ...rest);
      };
    });
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
    await page.evaluate(() => document.fonts?.ready).catch(() => {});
    await page.waitForTimeout(250);

    // Reset counters after initial static render settle
    await page.evaluate(() => {
      if (window.__rmMon) {
        window.__rmMon.rafCalls = 0;
        window.__rmMon.intervalCalls = 0;
      }
    });
    const shotA = await page.screenshot({ fullPage: false }).catch(() => null);
    await page.waitForTimeout(600);
    const shotB = await page.screenshot({ fullPage: false }).catch(() => null);

    const domCheck = await page.evaluate(() => {
      const anims = typeof document.getAnimations === 'function' ? document.getAnimations() : [];
      const runningAnims = anims.filter((a) => {
        if (a.playState !== 'running') return false;
        const t = a.effect?.getComputedTiming?.();
        if (!t) return false;
        const dur = Number(t.duration) || 0;
        if (t.iterations === Infinity && dur > 50) return true;
        // Finite looping or long-running animations active under reduce
        if (t.iterations >= 2 && dur * t.iterations > 400) return true;
        if (dur >= 800) return true;
        return false;
      });
      return {
        stillRunningInfinite: runningAnims.filter((a) => a.effect?.getComputedTiming?.().iterations === Infinity).length,
        stillRunningLong: runningAnims.length,
        totalAnims: anims.length,
        rafCalls: window.__rmMon?.rafCalls || 0,
        intervalCalls: window.__rmMon?.intervalCalls || 0,
      };
    });

    const pixelDiff = shotA && shotB ? diffPngBuffers(shotA, shotB, 10) : { changedRatio: 0, maxDelta: 0 };
    const ignoredByLoop = domCheck.rafCalls > 10;
    const ignoredByTimer = domCheck.intervalCalls >= 2 && pixelDiff.changedRatio > 0.001;
    const ignoredByPixels = pixelDiff.changedRatio > 0.005;
    const ignoredByAnims = domCheck.stillRunningLong > 0;
    const failed = ignoredByLoop || ignoredByTimer || ignoredByPixels || ignoredByAnims;

    return {
      ...domCheck,
      pixelChangedRatio: pixelDiff.changedRatio,
      pixelMaxDelta: pixelDiff.maxDelta,
      ignored: failed,
      reasons: [
        ...(ignoredByAnims ? [`runningAnims=${domCheck.stillRunningLong}`] : []),
        ...(ignoredByLoop ? [`rafLoop=${domCheck.rafCalls}/600ms`] : []),
        ...(ignoredByTimer ? [`intervalMotion=${domCheck.intervalCalls}`] : []),
        ...(ignoredByPixels ? [`pixelDiff=${(pixelDiff.changedRatio * 100).toFixed(2)}%`] : []),
      ],
    };
  } finally {
    await ctx.close();
  }
}

async function runReflowAndSpacingStress(page) {
  return await page.evaluate(async (helpers) => {
    const visApi = new Function(`${helpers}; return { isVis: __isEffectivelyVisible };`)();
    const st = document.createElement('style');
    st.id = '__antislop_spacing_test';
    st.textContent = '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';
    document.head.appendChild(st);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const spacingOverflow = Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth));

    const spacingClips = [];
    for (const el of document.querySelectorAll('td, th, p, h1, h2, h3, h4, span, div, button, a, li')) {
      if (!visApi.isVis(el, { checkSrOnly: true, excludeAriaHidden: false })) continue;
      if (el.children.length > 0 && !['TD', 'TH'].includes(el.tagName)) continue;
      const txt = (el.textContent || '').trim();
      if (txt.length < 10) continue;
      const cs = getComputedStyle(el);
      const clipsX = cs.overflowX === 'hidden' || cs.overflowX === 'clip';
      const clipsY = cs.overflowY === 'hidden' || cs.overflowY === 'clip';
      if ((clipsX && el.clientWidth > 20 && el.scrollWidth > el.clientWidth + 4) ||
          (clipsY && el.clientHeight > 16 && el.scrollHeight > el.clientHeight + 4)) {
        spacingClips.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}`);
      }
    }
    st.remove();
    return { spacingOverflow, spacingClips: [...new Set(spacingClips)].slice(0, 8) };
  }, VISIBILITY_HELPERS_FN);
}

async function checkCanvasesComposited(page) {
  const handles = await page.locator('canvas').all();
  let blankCount = 0;
  const details = [];
  for (let i = 0; i < handles.length; i++) {
    const h = handles[i];
    await h.scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(80);
    const meta = await h.evaluate((c) => {
      const r = c.getBoundingClientRect();
      let bgRgb = { r: 255, g: 255, b: 255 };
      let cur = c;
      while (cur && cur.nodeType === 1) {
        const bg = getComputedStyle(cur).backgroundColor;
        const m = bg && bg.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/i);
        if (m && (m[4] === undefined || +m[4] > 0.9)) {
          bgRgb = { r: +m[1], g: +m[2], b: +m[3] };
          break;
        }
        cur = cur.parentElement;
      }
      return {
        id: c.id || `canvas-${0}`,
        cssW: Math.round(r.width),
        cssH: Math.round(r.height),
        bufW: c.width,
        bufH: c.height,
        bgRgb,
      };
    }).catch(() => null);

    if (!meta || meta.cssW < 2 || meta.cssH < 2 || meta.bufW < 1 || meta.bufH < 1) {
      blankCount += 1;
      details.push({ index: i, isBlank: true, reason: 'zero-size' });
      continue;
    }

    try {
      const pngBuf = await h.screenshot({ type: 'png', animations: 'allow', timeout: 8000 });
      const analysis = analyzeCanvasPixels(pngBuf, meta.bgRgb);
      if (analysis.isBlank) blankCount += 1;
      details.push({
        index: i,
        cssSize: `${meta.cssW}x${meta.cssH}`,
        bufferSize: `${meta.bufW}x${meta.bufH}`,
        ...analysis,
      });
    } catch (err) {
      blankCount += 1;
      details.push({ index: i, isBlank: true, reason: err.message });
    }
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })).catch(() => {});
  return { count: handles.length, blankCount, details };
}

async function runAxeOnPage(page, noAxe) {
  if (noAxe) {
    return { ran: false, incomplete: true, reason: 'skipped-via-no-axe', counts: {}, criticalOrSerious: [], moderateOrMinorCount: 0 };
  }
  if (!fs.existsSync(AXE_PATH)) {
    return { ran: false, incomplete: true, reason: 'axe-bundle-missing', counts: {}, criticalOrSerious: [], moderateOrMinorCount: 0 };
  }
  try {
    await page.addScriptTag({ path: AXE_PATH });
    const rawAxe = await page.evaluate(async () => {
      return await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
    });
    const critSer = rawAxe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
    const modMin = rawAxe.violations.filter((v) => v.impact === 'moderate' || v.impact === 'minor');
    return {
      ran: true,
      incomplete: false,
      counts: { total: rawAxe.violations.length, criticalOrSerious: critSer.length, moderateOrMinor: modMin.length },
      criticalOrSerious: critSer.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
      moderateOrMinorCount: modMin.length,
    };
  } catch (e) {
    return { ran: false, incomplete: true, error: e.message, counts: {}, criticalOrSerious: [], moderateOrMinorCount: 0 };
  }
}

export function buildReport({ target, httpStatus, desktop, mobiles, axe, mobileAxes, keyboard, spacing, mobileSpacings, canvases, firstPartyErrors, thirdPartyErrors, firstPartyFailedImgs, timings }) {
  // Union honesty issues across desktop AND every mobile viewport!
  const honestyFails = [...new Set([...desktop.honestyIssues, ...mobiles.flatMap((m) => m.honestyIssues)])];

  const a11yFails = [];
  if (!axe.ran || axe.incomplete) a11yFails.push(`axe-incomplete=${axe.reason || axe.error || 'not-run'}`);
  if (axe.criticalOrSerious.length > 0) a11yFails.push(`axe=${axe.criticalOrSerious.length} (${axe.criticalOrSerious.map((v) => v.id).slice(0, 5).join(', ')})`);
  for (const ma of mobileAxes || []) {
    if (!ma.axe.ran || ma.axe.incomplete) a11yFails.push(`axe-incomplete[${ma.viewport}]`);
    else if (ma.axe.criticalOrSerious.length > 0) a11yFails.push(`axe[${ma.viewport}]=${ma.axe.criticalOrSerious.length}`);
  }
  if (keyboard.tabCycleTrap) a11yFails.push(`keyboard-trap (${keyboard.trapDetail || 'cycle'})`);
  if (keyboard.fakeModals > 0) a11yFails.push(`fake-modal-no-role=${keyboard.fakeModals}`);
  if (keyboard.modalProbe?.status === 'failed') a11yFails.push('modal-escape-failed');
  if (keyboard.obscuredCount > 0) a11yFails.push(`focus-obscured=${keyboard.obscuredCount}/${keyboard.stopsCount}`);
  if (keyboard.reducedMotion?.ignored) a11yFails.push(`reduced-motion-ignored (${keyboard.reducedMotion.reasons.join(', ')})`);

  // Deduplicate contrast failures across desktop + mobile
  const rawContrastFails = [...desktop.contrastFails, ...mobiles.flatMap((m) => m.contrastFails)];
  const seenCF = new Set();
  const contrastFails = [];
  for (const cf of rawContrastFails) {
    const k = `${cf.selector}|${cf.sample}|${cf.method || 'dom'}`;
    if (!seenCF.has(k)) {
      seenCF.add(k);
      contrastFails.push(cf);
    }
  }
  const allContrastUnknown = [...new Set([...desktop.contrastUnknown, ...mobiles.flatMap((m) => m.contrastUnknown)])];
  const totalContrastSampled = desktop.contrastSampled + mobiles.reduce((s, m) => s + m.contrastSampled, 0);

  const allInnerClips = [...desktop.innerClips, ...mobiles.flatMap((m) => m.innerClips)];
  const allSpacingClips = [...(spacing.spacingClips || []), ...(mobileSpacings || []).flatMap((ms) => ms.spacingClips || [])];
  const allTargetFails24 = [...desktop.targetFails24, ...mobiles.flatMap((m) => m.targetFails24)];
  const reflowFails = [];
  if (desktop.overflowPx > 0) reflowFails.push(`desktop+${desktop.overflowPx}px`);
  for (const m of mobiles) {
    if (m.overflowPx > 0) reflowFails.push(`${m.viewport}+${m.overflowPx}px`);
  }
  if (allInnerClips.length > 0) reflowFails.push(`inner-clip=${allInnerClips.length}`);
  if (allTargetFails24.length > 0) reflowFails.push(`targets<24px=${allTargetFails24.length}`);
  if (spacing.spacingOverflow > 2) reflowFails.push(`text-spacing+${spacing.spacingOverflow}px`);
  if (allSpacingClips.length > 0) reflowFails.push(`text-spacing-clip=${allSpacingClips.length}`);

  const runtimeFails = [];
  if (firstPartyErrors.length > 0) runtimeFails.push(`console/page=${firstPartyErrors.length}`);
  if (firstPartyFailedImgs.length > 0) runtimeFails.push(`brokenImgs=${firstPartyFailedImgs.length}`);

  // Content gate evaluated per viewport with effective visibility
  const contentFails = [];
  if (desktop.textLength < MOTION.minContentChars) contentFails.push(`thinContent[desktop]=${desktop.textLength}ch`);
  for (const m of mobiles) {
    if (m.textLength < MOTION.minContentChars) contentFails.push(`thinContent[${m.viewport}]=${m.textLength}ch`);
  }

  const contrastPassed = contrastFails.length === 0 && allContrastUnknown.length === 0;
  const contrastIssuesOut = [
    ...contrastFails.slice(0, 8),
    ...allContrastUnknown.slice(0, 4).map((u) => ({ selector: u, ratio: null, required: null, method: 'unknown' })),
  ];

  const gates = {
    honesty: { passed: honestyFails.length === 0, issues: honestyFails },
    accessibility: { passed: a11yFails.length === 0, issues: a11yFails, axeCounts: axe.counts, modalProbe: keyboard.modalProbe },
    contrast: {
      passed: contrastPassed,
      issues: contrastIssuesOut,
      total: contrastFails.length + allContrastUnknown.length,
      sampled: totalContrastSampled,
      unknown: allContrastUnknown.length,
    },
    reflow: {
      passed: reflowFails.length === 0,
      issues: reflowFails,
      innerClips: allInnerClips.slice(0, 6),
      spacingClips: allSpacingClips.slice(0, 6),
      targets24: allTargetFails24.slice(0, 6),
      targets44Advisory: mobiles.flatMap((m) => m.targetAdvisory44).length,
    },
    runtime: {
      passed: runtimeFails.length === 0,
      issues: runtimeFails,
      firstPartyErrors: firstPartyErrors.slice(0, 6),
      thirdPartyErrors: thirdPartyErrors.length,
      brokenImages: firstPartyFailedImgs.slice(0, 6),
    },
    content: {
      passed: contentFails.length === 0,
      issues: contentFails,
      textLength: desktop.textLength,
      perViewport: {
        desktop: desktop.textLength,
        ...Object.fromEntries(mobiles.map((m) => [m.viewport, m.textLength])),
      },
    },
  };

  const anyGateFailed = Object.values(gates).some((g) => !g.passed);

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
    axe: { ran: axe.ran, incomplete: Boolean(axe.incomplete), reason: axe.reason || null, counts: axe.counts, criticalOrSerious: axe.criticalOrSerious.slice(0, 10), moderateOrMinorCount: axe.moderateOrMinorCount },
    keyboard,
    canvases,
    desktop: { overflowPx: desktop.overflowPx, h1Ratio: desktop.h1Ratio, textLength: desktop.textLength },
    mobile: { overflowPx: Math.max(0, ...mobiles.map((m) => m.overflowPx)), viewports: mobiles.map((m) => ({ name: m.viewport, overflowPx: m.overflowPx, textLength: m.textLength })) },
    limits: 'Automated checks cover ~30-50% of WCAG issues. Manual keyboard, screen-reader, visual, and factual claim reviews remain required.',
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(USAGE);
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

    const desktop = await collectCoreAudit(page, 'desktop', HYPE_WORDS, WCAG, []);
    await resolvePixelContrastCandidates(page, desktop, 2);

    const canvases = await checkCanvasesComposited(page);
    const keyboard = await runKeyboardAndModalProbe(page);
    const reducedMotion = await runReducedMotionProbe(browser, url, { viewport: { width: 1440, height: 900 } });
    keyboard.reducedMotion = reducedMotion;
    const spacing = await runReflowAndSpacingStress(page);
    const axeResult = await runAxeOnPage(page, args.noAxe);

    // Mobile / Reflow viewports with real mobile emulation, console/network capture, lazy decode & axe
    const mobSpecs = args.viewports.length
      ? args.viewports.map((v) => {
          const [w, h] = v.split('x').map(Number);
          return { name: `custom-${w}x${h}`, width: w || 390, height: h || 844, mobile: (w || 390) < 768 };
        })
      : REFLOW_VIEWPORTS.filter((v) => v.mobile);

    const mobiles = [];
    const mobileAxes = [];
    const mobileSpacings = [];
    for (const vp of mobSpecs) {
      const mCtx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 2,
        isMobile: vp.mobile,
        hasTouch: vp.mobile,
        userAgent: vp.mobile ? MOBILE_USER_AGENT : undefined,
      });
      const mp = await mCtx.newPage();
      mp.on('pageerror', (err) => firstPartyErrors.push(`[${vp.name}] pageerror: ${err.message}`));
      mp.on('console', (msg) => {
        if (msg.type() !== 'error') return;
        const loc = msg.location()?.url || '';
        if (isSameOrigin(loc, origin)) firstPartyErrors.push(`[${vp.name}] ${msg.text().slice(0, 120)}`);
        else if (!args.noThirdPartyErrors) thirdPartyErrors.push(`[${vp.name}] ${msg.text().slice(0, 120)}`);
      });
      mp.on('response', (res) => {
        if (res.status() >= 400 && res.request().resourceType() === 'image') {
          if (isSameOrigin(res.url(), origin)) failedImgUrls.add(res.url());
        }
      });

      await mp.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await mp.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
      await waitForStableContent(mp, { waitFor: args.waitFor, settleMs: 0 });
      await scrollToDecodeLazy(mp);
      if (args.mobileShot && vp.width === 390) {
        await mp.screenshot({ path: path.resolve(args.mobileShot), fullPage: false });
      }
      const mAudit = await collectCoreAudit(mp, vp.name, HYPE_WORDS, WCAG, []);
      await resolvePixelContrastCandidates(mp, mAudit, 2);
      mobiles.push(mAudit);
      mobileSpacings.push(await runReflowAndSpacingStress(mp));
      if (vp.width === 390 || args.viewports.length > 0) {
        mobileAxes.push({ viewport: vp.name, axe: await runAxeOnPage(mp, args.noAxe) });
      }
      await mCtx.close();
    }

    const firstPartyBroken = [...new Set([
      ...failedImgUrls,
      ...desktop.brokenImages.filter((s) => isSameOrigin(s, origin) && !s.startsWith('data:')),
      ...mobiles.flatMap((m) => m.brokenImages.filter((s) => isSameOrigin(s, origin) && !s.startsWith('data:'))),
    ])];

    const report = buildReport({
      target: args.target,
      httpStatus,
      desktop,
      mobiles,
      axe: axeResult,
      mobileAxes,
      keyboard,
      spacing,
      mobileSpacings,
      canvases,
      firstPartyErrors,
      thirdPartyErrors,
      firstPartyFailedImgs: firstPartyBroken,
      timings: { totalMs: Date.now() - t0 },
    });

    if (args.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log(`\n=== ANTI-SLOP UI v1.1.5 AUDIT SCORECARD ===`);
      console.log(`Target: ${args.target} (HTTP ${httpStatus}, ${report.timings.totalMs}ms)`);
      console.log(`Score:  ${report.score}/100 (soft=${report.softScore}/100) | Verdict: ${report.passed ? 'PASS' : 'FAIL'}`);
      console.log('--- HARD GATES ---');
      for (const [k, g] of Object.entries(report.gates)) {
        const fmt = g.issues.map((i) => typeof i === 'string' ? i : `${i.selector} ${i.ratio ?? 'UNKNOWN'}:1<${i.required ?? '?'}:1`).join('; ');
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

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main().catch((err) => handleCliError(err, USAGE, 'audit-slop'));
}
