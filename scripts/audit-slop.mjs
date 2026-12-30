#!/usr/bin/env node
/**
 * audit-slop.mjs — Executable Playwright DOM/CSS Anti-Slop Linter
 * Usage: node scripts/audit-slop.mjs <url-or-file> [--json] [--screenshot <path>]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function parseArgs(argv) {
  const args = { target: null, json: false, screenshot: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--screenshot' && argv[i + 1]) args.screenshot = argv[++i];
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
  throw new Error('Playwright not installed. Run `npm install` inside the skill folder.');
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
  return t.length > 52 ? t.slice(0, 49) + '...' : t;
}

async function collectDesktopAudit(page) {
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  return { consoleErrors, pageErrors };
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

    // 1. Horizontal overflow
    const overflowPx = Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth));

    // 2. transition: all
    const transitionAll = [];
    for (const el of document.querySelectorAll('a, button, input, select, textarea, article, [class*="card"], [class*="btn"], img')) {
      if (!isVisible(el)) continue;
      const tp = getComputedStyle(el).transitionProperty;
      const td = getComputedStyle(el).transitionDuration;
      if (tp.split(',').some((p) => p.trim() === 'all') && td !== '0s') {
        transitionAll.push(sel(el));
      }
    }

    // 3. CSS :hover rules for lift / single-image zoom / suppressed focus outline
    const cssHoverLifts = [];
    const cssImgZooms = [];
    const focusSuppressed = [];
    for (const sheet of document.styleSheets) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      const walk = (list) => {
        for (const rule of list) {
          if (rule.cssRules) {
            walk(rule.cssRules);
            continue;
          }
          if (!rule.selectorText) continue;
          const s = rule.selectorText;
          const body = rule.style?.cssText || '';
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

    // Check inline style / blanket outline: none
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

    // 5. Touch / icon hit targets (skip inline text links inside <p>, <li>, <small>)
    const smallTargets24 = [];
    const smallTargets44 = [];
    for (const el of document.querySelectorAll('button, a, [role="button"], input[type="submit"], input[type="button"]')) {
      if (!isVisible(el)) continue;
      if (el.tagName === 'A' && el.closest('p, li, small, footer')) {
        const display = getComputedStyle(el).display;
        if (display === 'inline') continue;
      }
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
      if (txt && emojiRe.test(txt)) {
        emojiPrefixes.push(`${sel(el)}: "${txt.slice(0, 28)}"`);
      }
    }

    // 7. Precision UX checks
    const nonTabularMetrics = [];
    for (const el of document.querySelectorAll('table, td, th, [class*="metric"], [class*="kpi"], [class*="stat-val"], [class*="price"]')) {
      if (!isVisible(el)) continue;
      const txt = (el.textContent || '').trim();
      if (!/\d/.test(txt)) continue;
      const fvn = getComputedStyle(el).fontVariantNumeric || '';
      if (!/tabular-nums/i.test(fvn)) {
        nonTabularMetrics.push(sel(el));
      }
    }

    const smallInputs = [];
    if (vp === 'mobile') {
      for (const el of document.querySelectorAll('input, textarea, select')) {
        if (!isVisible(el) || el.type === 'hidden' || el.type === 'checkbox' || el.type === 'radio') continue;
        const fsPx = parseFloat(getComputedStyle(el).fontSize);
        if (fsPx < 16) smallInputs.push(`${sel(el)} (${fsPx}px)`);
      }
    }

    // Competing solid primary CTAs inside initial fold (y < 900)
    const parseLuma = (rgbStr) => {
      const m = rgbStr.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
      if (!m) return null;
      const a = m[4] === undefined ? 1 : Number(m[4]);
      if (a < 0.85) return null;
      return { r: +m[1], g: +m[2], b: +m[3], sat: Math.max(+m[1], +m[2], +m[3]) - Math.min(+m[1], +m[2], +m[3]) };
    };
    const solidHeroBtns = [];
    if (vp === 'desktop') {
      for (const el of document.querySelectorAll('button, a, [role="button"]')) {
        if (!isVisible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.top > 900 || r.height < 32 || r.width < 60) continue;
        const cs = getComputedStyle(el);
        const bg = parseLuma(cs.backgroundColor);
        const hasGrad = /linear-gradient|radial-gradient/i.test(cs.backgroundImage);
        const isPrimaryClass = /primary|cta|btn-glow|btn-neon|btn-solid/i.test(el.className || '');
        if ((bg && (bg.sat > 35 || isPrimaryClass)) || (hasGrad && r.width > 80)) {
          solidHeroBtns.push(sel(el) + `: "${(el.textContent || '').trim().slice(0, 22)}"`);
        }
      }
    }

    // 8. Broken images
    const brokenImages = [];
    for (const img of document.querySelectorAll('img')) {
      if (!img.complete || img.naturalWidth === 0) brokenImages.push(img.getAttribute('src') || '(no src)');
    }

    return {
      viewport: vp,
      overflowPx,
      transitionAll: [...new Set(transitionAll)].slice(0, 12),
      cssHoverLifts: [...new Set(cssHoverLifts)].slice(0, 8),
      cssImgZooms: [...new Set(cssImgZooms)].slice(0, 8),
      focusSuppressed: [...new Set(focusSuppressed)].slice(0, 8),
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
    await page.waitForTimeout(260);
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
    await page.waitForTimeout(260);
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
  const transCount = desk.transitionAll.length;
  if (transCount > 0) {
    const pen = transCount >= 4 ? 15 : 10;
    add('transition: all usage', 'FAIL', pen, `${transCount} elements (${desk.transitionAll.slice(0, 3).join(', ')})`);
  } else {
    add('transition: all usage', 'PASS', 0, '0 elements');
  }

  // 3. Card hover lift / single-image zoom
  const liftAll = [...new Set([...desk.cssHoverLifts, ...hover.lifts])];
  const zoomAll = [...new Set([...desk.cssImgZooms, ...hover.zooms])];
  if (liftAll.length || zoomAll.length) {
    const rawPen = (liftAll.length ? 10 : 0) + (zoomAll.length ? 10 : 0);
    const pen = Math.min(15, rawPen);
    add('Card lift / image zoom', 'FAIL', pen, `lifts=${liftAll.length} zooms=${zoomAll.length}`);
  } else {
    add('Card lift / image zoom', 'PASS', 0, 'dY=0px, scale=1');
  }

  // 4. Pure #000 / #fff halation
  const bg = parseRgb(desk.bgStr);
  const fg = parseRgb(desk.fgStr);
  if (isPureBlack(bg) && isPureWhite(fg)) {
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
  if (desk.hypeHits.length) {
    copyPen += Math.min(8, desk.hypeHits.length * 3);
    copyNotes.push(`hype=[${desk.hypeHits.join(', ')}]`);
  }
  if (desk.emojiPrefixes.length) {
    copyPen += Math.min(8, desk.emojiPrefixes.length * 3);
    copyNotes.push(`emoji=${desk.emojiPrefixes.length}`);
  }
  if (desk.emDashCount >= 3) {
    copyPen += 4;
    copyNotes.push(`emDash=${desk.emDashCount}`);
  }
  copyPen = Math.min(15, copyPen);
  add('AI copy slop scanner', copyPen > 0 ? 'FAIL' : 'PASS', copyPen, copyNotes.length ? copyNotes.join('; ') : 'Clean copy');

  // 7. Precision UX checks
  let uxPen = 0;
  const uxNotes = [];
  if (desk.nonTabularMetrics.length) {
    uxPen += 4;
    uxNotes.push(`nonTabular=${desk.nonTabularMetrics.length}`);
  }
  if (desk.focusSuppressed.length) {
    uxPen += 4;
    uxNotes.push(`noFocusRing=${desk.focusSuppressed.length}`);
  }
  if (mob.smallInputs.length) {
    uxPen += 4;
    uxNotes.push(`mobileInput<16px=${mob.smallInputs.length}`);
  }
  if (desk.solidHeroBtns.length >= 3) {
    uxPen += 4;
    uxNotes.push(`competingHeroCTAs=${desk.solidHeroBtns.length}`);
  }
  uxPen = Math.min(16, uxPen);
  add('Precision UX checks', uxPen > 0 ? 'WARN' : 'PASS', uxPen, uxNotes.length ? uxNotes.join('; ') : 'tabular-nums, focus rings, >=16px inputs, CTA restraint ok');

  // 8. Console / runtime / broken images
  const errCount = consoleErrors.length + pageErrors.length + desk.brokenImages.length;
  if (errCount > 0) {
    add('Console & image integrity', 'FAIL', 10, `console=${consoleErrors.length} page=${pageErrors.length} brokenImgs=${desk.brokenImages.length}`);
  } else {
    add('Console & image integrity', 'PASS', 0, '0 errors, 0 broken images');
  }

  return { score: Math.max(0, score), checks };
}

function printScorecard(target, report) {
  console.log('\n=== ANTI-SLOP UI AUDIT SCORECARD ===');
  console.log(`Target:     ${target}`);
  console.log(`Slop Score: ${report.score}/100`);
  console.log('------------------------------');
  for (const c of report.checks) {
    const tag = c.status === 'PASS' ? '[PASS]' : c.status === 'WARN' ? '[WARN]' : '[FAIL]';
    const pen = c.penalty > 0 ? `(-${c.penalty})` : '     ';
    console.log(`${tag} ${pen} ${c.name.padEnd(30)} ${c.detail}`);
  }
  console.log('==============================\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.target) {
    console.error('Usage: node scripts/audit-slop.mjs <url-or-file> [--json] [--screenshot <path>]');
    process.exit(1);
  }

  const url = resolveTarget(args.target);
  const chromium = await loadPlaywright();
  const browser = await launchBrowser(chromium);

  try {
    // Desktop pass (1440x900)
    const deskCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const deskPage = await deskCtx.newPage();
    const { consoleErrors, pageErrors } = await collectDesktopAudit(deskPage);
    await deskPage.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => deskPage.goto(url, { waitUntil: 'load' }));
    await deskPage.evaluate(() => document.fonts.ready);
    await deskPage.waitForTimeout(300);

    const desk = await runChecks(deskPage, 'desktop');
    const hover = await probeLiveHover(deskPage);

    if (args.screenshot) {
      const outPath = path.resolve(process.cwd(), args.screenshot);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      await deskPage.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
      await deskPage.waitForTimeout(120);
      await deskPage.screenshot({ path: outPath, fullPage: true });
    }
    await deskCtx.close();

    // Mobile pass (390x844)
    const mobCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const mobPage = await mobCtx.newPage();
    await mobPage.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => mobPage.goto(url, { waitUntil: 'load' }));
    await mobPage.evaluate(() => document.fonts.ready);
    await mobPage.waitForTimeout(250);

    const mob = await runChecks(mobPage, 'mobile');
    await mobCtx.close();

    const { score, checks } = buildScorecard(desk, mob, hover, consoleErrors, pageErrors);
    const report = { target: fmtTarget(args.target), score, checks, desktop: desk, mobile: mob, hover, consoleErrors, pageErrors };

    if (args.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      printScorecard(args.target, report);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
