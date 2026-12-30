#!/usr/bin/env node
/**
 * extract-dna.mjs — Live URL Forensic Design DNA Extractor
 * Operationalizes the Nolan Method: extract structural physics before mutating.
 * Usage: node scripts/extract-dna.mjs <url-or-file> [--out dna.json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function parseArgs(argv) {
  const args = { target: null, out: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out' && argv[i + 1]) args.out = argv[++i];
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

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.target) {
    console.error('Usage: node scripts/extract-dna.mjs <url-or-file> [--out dna.json]');
    process.exit(1);
  }

  const url = resolveTarget(args.target);
  const chromium = await loadPlaywright();
  const browser = await launchBrowser(chromium);

  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() =>
      page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 })
    );
    await page.evaluate(() => document.fonts.ready).catch(() => {});
    await page.waitForTimeout(400);

    const dna = await page.evaluate(() => {
      const isVis = (el) => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
      };

      const readType = (el) => {
        if (!el) return null;
        const cs = getComputedStyle(el);
        return {
          fontFamily: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(),
          fontSize: cs.fontSize,
          lineHeight: cs.lineHeight,
          letterSpacing: cs.letterSpacing,
          fontWeight: cs.fontWeight,
        };
      };

      // Typography DNA
      const h1El = [...document.querySelectorAll('h1')].find(isVis);
      const h2El = [...document.querySelectorAll('h2')].find(isVis);
      const bodyEl = [...document.querySelectorAll('main p, section p, p')].find(
        (el) => isVis(el) && (el.innerText || '').trim().length >= 30
      );
      const microEl = [...document.querySelectorAll('small, [class*="eyebrow"], [class*="label"], thead th, figcaption')].find(
        (el) => isVis(el) && parseFloat(getComputedStyle(el).fontSize) <= 13
      );
      const h1Px = h1El ? parseFloat(getComputedStyle(h1El).fontSize) : 0;
      const bodyPx = bodyEl ? parseFloat(getComputedStyle(bodyEl).fontSize) : 16;

      // Palette & Surface DNA
      const parseRgba = (str) => {
        const m = (str || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
        if (!m) return null;
        return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
      };
      const isTransparent = (str) => {
        const c = parseRgba(str);
        return !c || c.a < 0.05;
      };
      const isChromatic = (str) => {
        const c = parseRgba(str);
        if (!c || c.a < 0.6) return false;
        const max = Math.max(c.r, c.g, c.b);
        const min = Math.min(c.r, c.g, c.b);
        return (max - min) > 28;
      };

      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const htmlBg = getComputedStyle(document.documentElement).backgroundColor;
      const canvasBg = !isTransparent(bodyBg) ? bodyBg : (!isTransparent(htmlBg) ? htmlBg : 'rgb(255, 255, 255)');
      const bodyFg = getComputedStyle(document.body).color;

      const surfaces = [...new Set(
        [...document.querySelectorAll('section, main > div, footer, header, article')]
          .filter(isVis)
          .map((el) => getComputedStyle(el).backgroundColor)
          .filter((bg) => !isTransparent(bg) && bg !== canvasBg)
      )].slice(0, 6);

      const borders = [...new Set(
        [...document.querySelectorAll('section, header, footer, article, table, td, th, button')]
          .filter(isVis)
          .map((el) => {
            const cs = getComputedStyle(el);
            return [cs.borderTopColor, cs.borderBottomColor].find((c) => !isTransparent(c));
          })
          .filter(Boolean)
      )].slice(0, 5);

      const accents = [...new Set(
        [...document.querySelectorAll('a, button, [class*="btn"], [class*="badge"], [class*="pill"], [class*="dot"]')]
          .filter(isVis)
          .map((el) => getComputedStyle(el).backgroundColor)
          .filter(isChromatic)
      )].slice(0, 4);

      // Layout & Geometry DNA
      const nav = document.querySelector('header, nav');
      const hero = document.querySelector('section, main > div');
      const footer = document.querySelector('footer');
      const containerCandidates = [...document.querySelectorAll('[class*="wrap"], [class*="container"], main > section > div, main > div')]
        .map((el) => getComputedStyle(el).maxWidth)
        .filter((mw) => mw && mw !== 'none' && parseFloat(mw) >= 720 && parseFloat(mw) <= 1600);
      const sectionPads = [...document.querySelectorAll('section')]
        .filter((el) => isVis(el) && el.getBoundingClientRect().height >= 160)
        .slice(0, 6)
        .map((el) => ({
          top: getComputedStyle(el).paddingTop,
          bottom: getComputedStyle(el).paddingBottom,
        }));

      const buttonTokens = [...document.querySelectorAll('button, a[class*="btn"], a[class*="cta"]')]
        .filter(isVis)
        .slice(0, 4)
        .map((el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return {
            label: (el.textContent || '').trim().slice(0, 24),
            height: Math.round(r.height),
            padding: `${cs.paddingTop} ${cs.paddingRight}`,
            borderRadius: cs.borderRadius,
            fontSize: cs.fontSize,
            transitionDuration: cs.transitionDuration,
            transitionTimingFunction: cs.transitionTimingFunction,
          };
        });

      const listLink = document.querySelector('nav a, footer a, li a');
      const sampleCard = document.querySelector('article, [class*="card"]');

      return {
        meta: {
          title: document.title,
          viewport: '1440x900',
          scrollHeight: document.documentElement.scrollHeight,
          vhRatio: +(document.documentElement.scrollHeight / 900).toFixed(2),
          canvases: document.querySelectorAll('canvas').length,
          videos: document.querySelectorAll('video').length,
        },
        typography: {
          h1: readType(h1El),
          h2: readType(h2El),
          body: readType(bodyEl),
          micro: readType(microEl),
          h1ToBodyRatio: bodyPx > 0 ? +(h1Px / bodyPx).toFixed(2) : 0,
        },
        palette: {
          canvasBg,
          bodyFg,
          surfaces,
          borders,
          accents,
        },
        layout: {
          contentMaxWidth: containerCandidates[0] || null,
          navHeight: nav ? Math.round(nav.getBoundingClientRect().height) : 0,
          navPosition: nav ? getComputedStyle(nav).position : 'none',
          heroHeight: hero ? Math.round(hero.getBoundingClientRect().height) : 0,
          footerHeight: footer ? Math.round(footer.getBoundingClientRect().height) : 0,
          sectionPaddingY: sectionPads,
          buttonTokens,
        },
        motion: {
          navLinkTransition: listLink ? getComputedStyle(listLink).transitionDuration : null,
          buttonTransition: buttonTokens[0] ? {
            duration: buttonTokens[0].transitionDuration,
            easing: buttonTokens[0].transitionTimingFunction,
          } : null,
          cardTransition: sampleCard ? getComputedStyle(sampleCard).transitionDuration : null,
        },
      };
    });

    // Live hover sampling on first visible card for translateY delta
    let cardTranslateY = 0;
    const cardLoc = page.locator('article, [class*="card"]').first();
    if (await cardLoc.isVisible().catch(() => false)) {
      const before = await cardLoc.evaluate((el) => getComputedStyle(el).transform);
      await cardLoc.hover({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(220);
      const after = await cardLoc.evaluate((el) => getComputedStyle(el).transform);
      if (after !== before && after && after !== 'none') {
        const m = after.match(/matrix\([^,]+,[^,]+,[^,]+,[^,]+,[^,]+,\s*([-\d.]+)\)/);
        if (m) cardTranslateY = +Number(m[1]).toFixed(1);
      }
    }

    const result = {
      source: args.target,
      ...dna,
      motion: {
        ...dna.motion,
        cardTranslateY,
        hoverSpeedSplit: dna.motion.navLinkTransition === '0s' && dna.motion.buttonTransition?.duration !== '0s',
      },
    };

    const outJson = JSON.stringify(result, null, 2);
    if (args.out) {
      const outPath = path.resolve(process.cwd(), args.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, outJson + '\n', 'utf8');
      console.log(`Saved Design DNA to ${outPath}`);
    } else {
      console.log(outJson);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
