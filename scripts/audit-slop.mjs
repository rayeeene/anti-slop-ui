#!/usr/bin/env node
/**
 * audit-slop.mjs (v2) — Executable Playwright DOM/CSS Anti-Slop & Craft Linter
 * Usage: node scripts/audit-slop.mjs <url-or-file> [--json] [--screenshot <path>] [--fold <path>] [--mobile-shot <path>]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function parseArgs(argv) {
  const args = { target: null, json: false, screenshot: null, fold: null, mobileShot: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--screenshot' && argv[i + 1]) args.screenshot = argv[++i];
    else if (a === '--fold' && argv[i + 1]) args.fold = argv[++i];
    else if (a === '--mobile-shot' && argv[i + 1]) args.mobileShot = argv[++i];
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

async function loadPlaywright() {
  for (const mod of ['playwright-core', 'playwright']) {
    try {
      const m = await import(mod);
      return m.chromium || m.default?.chromium;
    } catch {
      // try next
    }
  }
  throw new Error('Playwright not found. Install with: npm i -D playwright-core (or npm i -D playwright && npx playwright install chromium)');
}

async function launchBrowser(chromium) {
  try {
    return await chromium.launch({ channel: 'chrome', headless: true });
  } catch {
    return await chromium.launch({ headless: true });
  }
}

function parseRgb(str) {
  if (!str) return null;
  const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
  if (!m) return null;
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
}

function isPureBlack(rgb) {
  return rgb && rgb.a > 0.9 && rgb.r <= 2 && rgb.g <= 2 && rgb.b <= 2;
}

function isPureWhite(rgb) {
  return rgb && rgb.a > 0.9 && rgb.r >= 253 && rgb.g >= 253 && rgb.b >= 253;
}

function fmtTarget(t) {
  return t.length > 56 ? t.slice(0, 53) + '...' : t;
}

async function runChecks(page, viewportLabel) {
  return await page.evaluate((vp) => {
    const isVisible = (el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05;
    };

    const sel = (el) => {
      const tag = el.tagName.toLowerCase();
      const id = el.id ? `#${el.id}` : '';
      const cls = typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
        : '';
      return `${tag}${id}${cls}`.slice(0, 48);
    };

    const parseRgba = (str) => {
      const m = (str || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
      if (!m) return null;
      return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
    };
    const compositeOver = (fg, bg) => {
      const a = fg.a;
      return {
        r: fg.r * a + bg.r * (1 - a),
        g: fg.g * a + bg.g * (1 - a),
        b: fg.b * a + bg.b * (1 - a),
        a: 1,
      };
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
    const effectiveBg = (el) => {
      const layers = [];
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const c = parseRgba(getComputedStyle(cur).backgroundColor);
        if (c && c.a > 0.01) layers.push(c);
        cur = cur.parentElement;
      }
      let out = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) {
        out = compositeOver(layers[i], out);
      }
      return out;
    };

    // 1. Horizontal overflow (clientWidth avoids Linux scrollbar-gutter false negatives)
    const overflowPx = Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth));

    // 2. transition: all
    const transitionAll = [];
    for (const el of document.querySelectorAll('a, button, input, select, textarea, article, [class*="card"], [class*="btn"], img')) {
      if (!isVisible(el)) continue;
      const cs = getComputedStyle(el);
      if (cs.transitionProperty.split(',').some((p) => p.trim() === 'all') && cs.transitionDuration !== '0s') {
        transitionAll.push(sel(el));
      }
    }

    // 3. Stylesheet scan: hover lift, img zoom, focus-visible, prefers-reduced-motion
    const cssHoverLifts = [];
    const cssImgZooms = [];
    const focusSuppressed = [];
    let hasFocusVisibleRule = false;
    let hasReducedMotionRule = false;

    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      const walk = (list) => {
        for (const rule of list) {
          if (rule.conditionText && /prefers-reduced-motion/i.test(rule.conditionText)) {
            hasReducedMotionRule = true;
          }
          if (rule.cssRules && rule.cssRules.length > 0) {
            walk(rule.cssRules);
          }
          if (!rule.selectorText) continue;
          const s = rule.selectorText;
          const body = rule.style?.cssText || '';
          if (/:focus-visible/i.test(s)) hasFocusVisibleRule = true;
          if (/:hover/i.test(s)) {
            if (/translateY\(\s*-[0-9.]+px\)/i.test(body) || /translate3d\([^,]+,\s*-[0-9.]+px/i.test(body)) {
              cssHoverLifts.push(s.trim().slice(0, 56));
            }
            if (/(?:img|media|preview|shot|thumb)/i.test(s) && /scale\(\s*1?\.[0-9]+\s*\)/i.test(body)) {
              const m = body.match(/scale\(\s*([0-9.]+)\s*\)/i);
              if (m && Number(m[1]) > 1.01) cssImgZooms.push(`${s.trim().slice(0, 44)} (scale ${m[1]})`);
            }
          }
          if (/:focus(-visible)?/i.test(s) && /outline\s*:\s*(none|0)/i.test(body) && !/box-shadow|border/i.test(body)) {
            focusSuppressed.push(s.trim().slice(0, 48));
          }
        }
      };
      walk(rules);
    }
    for (const el of document.querySelectorAll('a, button, input, select, textarea')) {
      if (!isVisible(el)) continue;
      if (/outline\s*:\s*(none|0)/i.test(el.getAttribute('style') || '')) {
        focusSuppressed.push(sel(el) + ' [inline]');
      }
    }

    // 4. Pure #000000 canvas + pure #ffffff body text (halation)
    const bodyCs = getComputedStyle(document.body);
    const htmlCs = getComputedStyle(document.documentElement);
    const bgStr = bodyCs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? bodyCs.backgroundColor : htmlCs.backgroundColor;
    const fgStr = bodyCs.color;

    // 5. Touch / icon hit targets
    const smallTargets24 = [];
    const smallTargets44 = [];
    for (const el of document.querySelectorAll('button, a, [role="button"], input[type="submit"], input[type="button"]')) {
      if (!isVisible(el)) continue;
      if (el.tagName === 'A' && el.closest('p, li, small, footer') && getComputedStyle(el).display === 'inline') continue;
      const r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 24) {
        smallTargets24.push(`${sel(el)} (${Math.round(r.width)}x${Math.round(r.height)})`);
      } else if (vp === 'mobile' && (r.width < 44 || r.height < 44)) {
        smallTargets44.push(`${sel(el)} (${Math.round(r.width)}x${Math.round(r.height)})`);
      }
    }

    // 6. AI Copy Slop scanner
    const visibleText = document.body.innerText || '';
    const hypeRegex = /\b(supercharge|unlock|seamless(?:ly)?|next-gen|elevate|revolutionize|game-changer|ai-powered|unleash)\b/gi;
    const hypeHits = [...new Set((visibleText.match(hypeRegex) || []).map((w) => w.toLowerCase()))];
    const emDashCount = (visibleText.match(/\u2014/g) || []).length;
    const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    const emojiPrefixes = [];
    for (const el of document.querySelectorAll('h1, h2, h3, h4, button, a, [class*="badge"], [class*="pill"], [class*="eyebrow"]')) {
      if (!isVisible(el)) continue;
      const txt = (el.textContent || '').trim();
      if (txt && emojiRe.test(txt)) emojiPrefixes.push(`${sel(el)}: "${txt.slice(0, 28)}"`);
    }

    // 7. Precision UX checks
    const nonTabularMetrics = [];
    for (const el of document.querySelectorAll('table, td, th, [class*="metric"], [class*="kpi"], [class*="stat-val"], [class*="price"]')) {
      if (!isVisible(el) || !/\d/.test(el.textContent || '')) continue;
      if (!/tabular-nums/i.test(getComputedStyle(el).fontVariantNumeric || '')) {
        nonTabularMetrics.push(sel(el));
      }
    }
    const smallInputs = [];
    if (vp === 'mobile') {
      for (const el of document.querySelectorAll('input, textarea, select')) {
        if (!isVisible(el) || ['hidden', 'checkbox', 'radio'].includes(el.type)) continue;
        const fsPx = parseFloat(getComputedStyle(el).fontSize);
        if (fsPx < 16) smallInputs.push(`${sel(el)} (${fsPx}px)`);
      }
    }
    const solidHeroBtns = [];
    if (vp === 'desktop') {
      for (const el of document.querySelectorAll('button, a, [role="button"]')) {
        if (!isVisible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.top > 900 || r.height < 32 || r.width < 60) continue;
        const cs = getComputedStyle(el);
        const bg = parseRgba(cs.backgroundColor);
        const hasGrad = /linear-gradient|radial-gradient/i.test(cs.backgroundImage);
        const sat = bg && bg.a >= 0.85 ? Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b) : 0;
        const isPrimaryCls = /primary|cta|btn-glow|btn-neon|btn-solid/i.test(typeof el.className === 'string' ? el.className : '');
        if ((bg && bg.a >= 0.85 && (sat > 35 || isPrimaryCls)) || (hasGrad && r.width > 80)) {
          solidHeroBtns.push(`${sel(el)}: "${(el.textContent || '').trim().slice(0, 22)}"`);
        }
      }
    }

    // 8. Broken images
    const brokenImages = [];
    for (const img of document.querySelectorAll('img')) {
      if (!img.complete || img.naturalWidth === 0) brokenImages.push(img.getAttribute('src') || '(no src)');
    }

    // 9. Computed WCAG 2.2 Contrast Audit (headings, body p, buttons)
    const contrastFailures = [];
    if (vp === 'desktop') {
      for (const el of document.querySelectorAll('h1, h2, h3, p, button, a[class*="btn"]')) {
        if (!isVisible(el)) continue;
        const txt = (el.innerText || '').trim();
        if (!txt) continue;
        const cs = getComputedStyle(el);
        // Skip clipped gradient-text headlines (checked separately via halation/slop)
        if (/transparent/i.test(cs.color) || cs.webkitBackgroundClip === 'text') continue;
        const fgRaw = parseRgba(cs.color);
        if (!fgRaw || fgRaw.a < 0.05) continue;
        const bg = effectiveBg(el);
        const fg = compositeOver(fgRaw, bg);
        const ratio = contrastRatio(fg, bg);
        const fs = parseFloat(cs.fontSize);
        const wt = parseInt(cs.fontWeight, 10) || 400;
        const isLarge = fs >= 24 || (fs >= 18.67 && wt >= 700);
        const minRatio = isLarge ? 3.0 : 4.5;
        if (ratio < minRatio) {
          contrastFailures.push(`${sel(el)} (${ratio.toFixed(2)}:1 < ${minRatio}:1)`);
        }
      }
    }

    // 10. Semantic Accessibility & Heading Hierarchy
    const fakeClickables = [];
    const unnamedControls = [];
    const headingIssues = [];
    if (vp === 'desktop') {
      for (const el of document.querySelectorAll('div, span, li')) {
        if (!isVisible(el)) continue;
        if (el.closest('button, a, label, [role="button"], [role="tab"]')) continue;
        const cs = getComputedStyle(el);
        const hasClick = el.hasAttribute('onclick');
        const hasPointer = cs.cursor === 'pointer' && (el.innerText || '').trim().length > 0;
        if ((hasClick || hasPointer) && !el.hasAttribute('role') && !el.hasAttribute('tabindex')) {
          fakeClickables.push(sel(el));
        }
      }
      for (const el of document.querySelectorAll('button, a')) {
        if (!isVisible(el)) continue;
        const name = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim();
        const hasImgAlt = [...el.querySelectorAll('img')].some((i) => (i.getAttribute('alt') || '').trim().length > 0);
        if (!name && !hasImgAlt && !el.getAttribute('aria-labelledby')) {
          unnamedControls.push(sel(el));
        }
      }
      const h1Count = document.querySelectorAll('h1').length;
      if (h1Count === 0) headingIssues.push('missing-h1');
      else if (h1Count > 1) headingIssues.push(`multiple-h1(${h1Count})`);
      const headings = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter(isVisible);
      let prev = 0;
      for (const h of headings) {
        const lvl = parseInt(h.tagName[1], 10);
        if (prev > 0 && lvl > prev + 1) headingIssues.push(`skip-h${prev}->h${lvl}`);
        prev = lvl;
      }
    }

    // 11. Retina Canvas / WebGL Buffer Audit
    const canvasIssues = [];
    const canvases = [...document.querySelectorAll('canvas')].filter(isVisible);
    const minDpr = vp === 'mobile' ? 1.8 : 1.4;
    for (const c of canvases) {
      const r = c.getBoundingClientRect();
      if (r.width < 40 || r.height < 40) continue;
      const ratioX = c.width / r.width;
      const ratioY = c.height / r.height;
      const isCover = getComputedStyle(c).objectFit === 'cover';
      if (!isCover && (ratioX < minDpr || ratioY < minDpr)) {
        canvasIssues.push(`${sel(c)} low-res(${ratioX.toFixed(1)}x/${ratioY.toFixed(1)}x)`);
      }
      if (c.width === 0 || c.height === 0) {
        canvasIssues.push(`${sel(c)} zero-buffer`);
      } else {
        try {
          const ctx = c.getContext('2d');
          if (ctx) {
            const sample = ctx.getImageData(0, 0, c.width, c.height).data;
            let nonEmpty = 0;
            const stride = Math.max(4, Math.floor(sample.length / 4096) * 4);
            for (let i = 3; i < sample.length; i += stride) {
              if (sample[i] > 5) { nonEmpty++; break; }
            }
            if (nonEmpty === 0) canvasIssues.push(`${sel(c)} blank-2d`);
          }
        } catch {
          // ignore tainted/webgl context
        }
      }
    }

    // 12. Positive Craft & Hierarchy Gate
    const textLen = visibleText.trim().length;
    const h1El = [...document.querySelectorAll('h1')].find(isVisible);
    const pEl = [...document.querySelectorAll('main p, section p, p')].find((el) => isVisible(el) && (el.innerText || '').trim().length >= 20);
    const h1Size = h1El ? parseFloat(getComputedStyle(h1El).fontSize) : 0;
    const bodySize = pEl ? parseFloat(getComputedStyle(pEl).fontSize) : parseFloat(bodyCs.fontSize) || 16;
    const h1Ratio = bodySize > 0 ? +(h1Size / bodySize).toFixed(2) : 0;
    const nonPillRadii = new Set();
    for (const el of document.querySelectorAll('button, article, [class*="card"], [class*="panel"], [class*="bezel"], [class*="frame"], input')) {
      if (!isVisible(el)) continue;
      const rad = getComputedStyle(el).borderRadius;
      if (rad && rad !== '0px' && !/999|50%|3\.355/.test(rad)) nonPillRadii.add(rad);
    }

    return {
      viewport: vp,
      overflowPx,
      transitionAll: [...new Set(transitionAll)].slice(0, 12),
      cssHoverLifts: [...new Set(cssHoverLifts)].slice(0, 8),
      cssImgZooms: [...new Set(cssImgZooms)].slice(0, 8),
      focusSuppressed: [...new Set(focusSuppressed)].slice(0, 8),
      hasFocusVisibleRule,
      hasReducedMotionRule,
      bgStr,
      fgStr,
      smallTargets24: [...new Set(smallTargets24)].slice(0, 10),
      smallTargets44: [...new Set(smallTargets44)].slice(0, 10),
      hypeHits,
      emDashCount,
      emojiPrefixes: [...new Set(emojiPrefixes)].slice(0, 10),
      nonTabularMetrics: [...new Set(nonTabularMetrics)].slice(0, 10),
      smallInputs,
      solidHeroBtns: [...new Set(solidHeroBtns)],
      brokenImages,
      contrastFailures: [...new Set(contrastFailures)].slice(0, 8),
      fakeClickables: [...new Set(fakeClickables)].slice(0, 6),
      unnamedControls: [...new Set(unnamedControls)].slice(0, 6),
      headingIssues: [...new Set(headingIssues)],
      canvasCount: canvases.length,
      canvasIssues: [...new Set(canvasIssues)].slice(0, 6),
      textLen,
      h1Ratio,
      distinctRadii: nonPillRadii.size,
    };
  }, viewportLabel);
}

async function probeLiveHover(page) {
  const lifts = [];
  const zooms = [];
  const cards = page.locator('article, [class*="card"], [class*="feature"]');
  const cardCount = Math.min(await cards.count(), 4);
  for (let i = 0; i < cardCount; i++) {
    const loc = cards.nth(i);
    if (!(await loc.isVisible().catch(() => false))) continue;
    const before = await loc.evaluate((el) => getComputedStyle(el).transform);
    await loc.hover({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(240);
    const after = await loc.evaluate((el) => getComputedStyle(el).transform);
    if (after !== before && after && after !== 'none') {
      const m = after.match(/matrix\([^,]+,[^,]+,[^,]+,[^,]+,[^,]+,\s*([-\d.]+)\)/);
      if (m && Number(m[1]) < -0.5) lifts.push(`card[${i}] translateY(${Number(m[1]).toFixed(1)}px)`);
    }
  }
  const imgs = page.locator('img, [class*="preview"] svg, [class*="media-frame"] img');
  const imgCount = Math.min(await imgs.count(), 4);
  for (let i = 0; i < imgCount; i++) {
    const loc = imgs.nth(i);
    if (!(await loc.isVisible().catch(() => false))) continue;
    const before = await loc.evaluate((el) => getComputedStyle(el).transform);
    await loc.hover({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(240);
    const after = await loc.evaluate((el) => getComputedStyle(el).transform);
    if (after !== before && after && after !== 'none') {
      const m = after.match(/matrix\(\s*([-\d.]+),/);
      if (m && Number(m[1]) > 1.01) zooms.push(`media[${i}] scale(${Number(m[1]).toFixed(2)})`);
    }
  }
  await page.mouse.move(0, 0).catch(() => {});
  return { lifts, zooms };
}

function buildScorecard(desk, mob, hover, consoleErrors, pageErrors) {
  let score = 100;
  const checks = [];
  const add = (name, status, penalty, detail) => {
    score -= penalty;
    checks.push({ name, status, penalty, detail });
  };

  // 1. Overflow
  if (desk.overflowPx > 0 || mob.overflowPx > 0) {
    const pen = (desk.overflowPx > 0 ? 20 : 0) + (mob.overflowPx > 0 ? 20 : 0);
    add('Horizontal overflow', 'FAIL', pen, `desktop=${desk.overflowPx}px mobile=${mob.overflowPx}px`);
  } else {
    add('Horizontal overflow', 'PASS', 0, 'desktop=0px mobile=0px');
  }

  // 2. transition: all
  if (desk.transitionAll.length > 0) {
    add('transition: all usage', 'FAIL', desk.transitionAll.length >= 4 ? 15 : 10, `${desk.transitionAll.length} elements (${desk.transitionAll.slice(0, 3).join(', ')})`);
  } else {
    add('transition: all usage', 'PASS', 0, '0 elements');
  }

  // 3. Card hover lift / single-image zoom
  const liftAll = [...new Set([...desk.cssHoverLifts, ...hover.lifts])];
  const zoomAll = [...new Set([...desk.cssImgZooms, ...hover.zooms])];
  if (liftAll.length || zoomAll.length) {
    add('Card lift / image zoom', 'FAIL', Math.min(15, (liftAll.length ? 10 : 0) + (zoomAll.length ? 10 : 0)), `lifts=${liftAll.length} zooms=${zoomAll.length}`);
  } else {
    add('Card lift / image zoom', 'PASS', 0, 'dY=0px, scale=1');
  }

  // 4. Pure #000 / #fff halation
  if (isPureBlack(parseRgb(desk.bgStr)) && isPureWhite(parseRgb(desk.fgStr))) {
    add('Halation (#000 / #fff)', 'FAIL', 10, `bg=${desk.bgStr} fg=${desk.fgStr}`);
  } else {
    add('Halation (#000 / #fff)', 'PASS', 0, `bg=${desk.bgStr} fg=${desk.fgStr}`);
  }

  // 5. Hit targets
  if (desk.smallTargets24.length || mob.smallTargets24.length) {
    const list = [...new Set([...desk.smallTargets24, ...mob.smallTargets24])];
    add('Hit targets (>=24px / 44px)', 'FAIL', 10, `${list.length} <24px (${list.slice(0, 2).join(', ')})`);
  } else if (mob.smallTargets44.length) {
    add('Hit targets (>=24px / 44px)', 'WARN', 4, `${mob.smallTargets44.length} mobile <44px (${mob.smallTargets44.slice(0, 2).join(', ')})`);
  } else {
    add('Hit targets (>=24px / 44px)', 'PASS', 0, 'All controls meet thresholds');
  }

  // 6. AI copy slop
  let copyPen = 0;
  const copyNotes = [];
  if (desk.hypeHits.length) { copyPen += Math.min(8, desk.hypeHits.length * 3); copyNotes.push(`hype=[${desk.hypeHits.join(', ')}]`); }
  if (desk.emojiPrefixes.length) { copyPen += Math.min(8, desk.emojiPrefixes.length * 3); copyNotes.push(`emoji=${desk.emojiPrefixes.length}`); }
  if (desk.emDashCount >= 3) { copyPen += 4; copyNotes.push(`emDash=${desk.emDashCount}`); }
  copyPen = Math.min(15, copyPen);
  add('AI copy slop scanner', copyPen > 0 ? 'FAIL' : 'PASS', copyPen, copyNotes.length ? copyNotes.join('; ') : 'Clean copy');

  // 7. WCAG 2.2 Contrast Audit
  if (desk.contrastFailures.length) {
    add('WCAG 2.2 contrast', 'FAIL', 10, `${desk.contrastFailures.length} fails (${desk.contrastFailures.slice(0, 2).join(', ')})`);
  } else {
    add('WCAG 2.2 contrast', 'PASS', 0, 'All sampled text meets AA');
  }

  // 8. Semantic Accessibility & Headings
  const a11yNotes = [];
  let a11yPen = 0;
  if (desk.fakeClickables.length) { a11yPen += 4; a11yNotes.push(`fakeClickable=${desk.fakeClickables.length}`); }
  if (desk.unnamedControls.length) { a11yPen += 4; a11yNotes.push(`unnamed=${desk.unnamedControls.length}`); }
  if (desk.headingIssues.length) { a11yPen += 4; a11yNotes.push(`headings=[${desk.headingIssues.join(',')}]`); }
  a11yPen = Math.min(8, a11yPen);
  add('Semantic a11y & headings', a11yPen > 0 ? 'WARN' : 'PASS', a11yPen, a11yNotes.length ? a11yNotes.join('; ') : 'Valid roles, names & heading ladder');

  // 9. Retina Canvas / WebGL check
  const allCanvasIssues = [...new Set([...desk.canvasIssues, ...mob.canvasIssues])];
  if (allCanvasIssues.length) {
    add('Retina canvas integrity', 'WARN', 6, allCanvasIssues.slice(0, 2).join(', '));
  } else {
    add('Retina canvas integrity', 'PASS', 0, desk.canvasCount ? `${desk.canvasCount} canvas(es) crisp & active` : 'No canvas elements');
  }

  // 10. Reduced-motion & focus-visible stylesheet check
  const motionNotes = [];
  let motionPen = 0;
  if (!desk.hasReducedMotionRule) { motionPen += 4; motionNotes.push('missing prefers-reduced-motion'); }
  if (!desk.hasFocusVisibleRule || desk.focusSuppressed.length) { motionPen += 4; motionNotes.push('missing/suppressed :focus-visible'); }
  add('Reduced-motion & focus CSS', motionPen > 0 ? 'WARN' : 'PASS', motionPen, motionNotes.length ? motionNotes.join('; ') : 'Both rules present');

  // 11. Precision UX checks
  const uxNotes = [];
  let uxPen = 0;
  if (desk.nonTabularMetrics.length) { uxPen += 4; uxNotes.push(`nonTabular=${desk.nonTabularMetrics.length}`); }
  if (mob.smallInputs.length) { uxPen += 4; uxNotes.push(`mobileInput<16px=${mob.smallInputs.length}`); }
  if (desk.solidHeroBtns.length >= 3) { uxPen += 4; uxNotes.push(`competingHeroCTAs=${desk.solidHeroBtns.length}`); }
  add('Precision UX checks', uxPen > 0 ? 'WARN' : 'PASS', uxPen, uxNotes.length ? uxNotes.join('; ') : 'tabular-nums, >=16px inputs, CTA restraint ok');

  // 12. Positive craft & hierarchy gate (blocks empty/bland 100/100 pages)
  const craftNotes = [];
  let craftPen = 0;
  if (desk.textLen < 250) { craftPen += 6; craftNotes.push(`thinContent=${desk.textLen}ch`); }
  if (desk.h1Ratio < 2.2) { craftPen += 4; craftNotes.push(`h1Ratio=${desk.h1Ratio}x(<2.2x)`); }
  if (desk.distinctRadii > 7) { craftPen += 4; craftNotes.push(`radiiSoup=${desk.distinctRadii}`); }
  craftPen = Math.min(10, craftPen);
  add('Craft & hierarchy gate', craftPen > 0 ? 'FAIL' : 'PASS', craftPen, craftNotes.length ? craftNotes.join('; ') : `H1=${desk.h1Ratio}x body, ${desk.distinctRadii} radii`);

  // 13. Console / runtime / broken images
  const errCount = consoleErrors.length + pageErrors.length + desk.brokenImages.length;
  if (errCount > 0) {
    add('Console & image integrity', 'FAIL', 10, `console=${consoleErrors.length} page=${pageErrors.length} brokenImgs=${desk.brokenImages.length}`);
  } else {
    add('Console & image integrity', 'PASS', 0, '0 errors, 0 broken images');
  }

  return { score: Math.max(0, score), checks };
}

function printScorecard(target, report) {
  console.log('\n=== ANTI-SLOP UI v2 AUDIT SCORECARD ===');
  console.log(`Target:     ${target}`);
  console.log(`Slop Score: ${report.score}/100`);
  console.log('---------------------------------------');
  for (const c of report.checks) {
    const tag = c.status === 'PASS' ? '[PASS]' : c.status === 'WARN' ? '[WARN]' : '[FAIL]';
    const pen = c.penalty > 0 ? `(-${String(c.penalty).padStart(2, ' ')})` : '     ';
    console.log(`${tag} ${pen} ${c.name.padEnd(28)} ${c.detail}`);
  }
  console.log('=======================================\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.target) {
    console.error('Usage: node scripts/audit-slop.mjs <url-or-file> [--json] [--screenshot <path>] [--fold <path>] [--mobile-shot <path>]');
    process.exit(1);
  }

  const url = resolveTarget(args.target);
  const chromium = await loadPlaywright();
  const browser = await launchBrowser(chromium);

  try {
    const deskCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const deskPage = await deskCtx.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    deskPage.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
    deskPage.on('pageerror', (err) => pageErrors.push(String(err)));

    await deskPage.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => deskPage.goto(url, { waitUntil: 'load' }));
    await deskPage.evaluate(() => document.fonts.ready).catch(() => {});
    await deskPage.waitForTimeout(450);

    const desk = await runChecks(deskPage, 'desktop');
    const hover = await probeLiveHover(deskPage);

    if (args.fold || args.screenshot) {
      await deskPage.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
      await deskPage.waitForTimeout(160);
    }
    if (args.fold) {
      const p = path.resolve(process.cwd(), args.fold);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      await deskPage.screenshot({ path: p, fullPage: false });
    }
    if (args.screenshot) {
      const p = path.resolve(process.cwd(), args.screenshot);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      await deskPage.screenshot({ path: p, fullPage: true });
    }
    await deskCtx.close();

    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const mobPage = await mobCtx.newPage();
    await mobPage.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => mobPage.goto(url, { waitUntil: 'load' }));
    await mobPage.evaluate(() => document.fonts.ready).catch(() => {});
    await mobPage.waitForTimeout(400);

    const mob = await runChecks(mobPage, 'mobile');
    if (args.mobileShot) {
      const p = path.resolve(process.cwd(), args.mobileShot);
      fs.mkdirSync(path.dirname(p), { recursive: true });
      await mobPage.screenshot({ path: p, fullPage: false });
    }
    await mobCtx.close();

    const { score, checks } = buildScorecard(desk, mob, hover, consoleErrors, pageErrors);
    const report = { target: fmtTarget(args.target), score, checks, desktop: desk, mobile: mob, hover, consoleErrors, pageErrors };

    if (args.json) console.log(JSON.stringify(report, null, 2));
    else printScorecard(args.target, report);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
