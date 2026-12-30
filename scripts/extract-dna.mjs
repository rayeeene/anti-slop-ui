#!/usr/bin/env node
/**
 * extract-dna.mjs (v3) - Forensic Design DNA Extractor, Multi-Reference Synthesizer, Token Exporter & DESIGN.md Generator.
 * Usage: node scripts/extract-dna.mjs <url-or-file> [url2 ...] [--out dna.json] [--json] [--tokens css|dtcg] [--init-design DESIGN.md] [--screenshot ref.png] [--wait-for <sel>] [--settle-ms <ms>] [--viewport <WxH>] [--allow-thin] [--version] [--help]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { TOOL_VERSION, SCHEMA_VERSION, MOTION } from '../config/thresholds.mjs';

function parseArgs(argv) {
  const args = {
    targets: [],
    target: null,
    out: null,
    json: false,
    tokens: null,
    initDesign: null,
    screenshot: null,
    waitFor: null,
    settleMs: 0,
    viewport: '1440x900',
    allowThin: false,
    help: false,
    version: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--version' || a === '-v') args.version = true;
    else if (a === '--json') args.json = true;
    else if (a === '--allow-thin') args.allowThin = true;
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--tokens') args.tokens = argv[++i];
    else if (a === '--init-design') args.initDesign = argv[++i];
    else if (a === '--screenshot') args.screenshot = argv[++i];
    else if (a === '--wait-for') args.waitFor = argv[++i];
    else if (a === '--settle-ms') args.settleMs = Number(argv[++i]) || 0;
    else if (a === '--viewport') args.viewport = argv[++i] || '1440x900';
    else if (!a.startsWith('--')) args.targets.push(a);
  }
  args.target = args.targets[0] || null;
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
    } catch {}
  }
  throw new Error('Playwright not found. Install with: npm i -D playwright-core');
}

async function launchBrowser(chromium) {
  const args = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'];
  try { return await chromium.launch({ channel: 'chrome', headless: true, args }); }
  catch { return await chromium.launch({ headless: true, args }); }
}

function summarizeDna(dna) {
  const l = dna.layout || {};
  const m = dna.media || {};
  const h = l.hero || {};
  const s = l.sections || {};
  const b = l.buttons || {};
  const f = l.footer || {};
  const bh = dna.motion?.buttonHover || {};
  const sa = dna.motion?.scrollAnimations || {};
  const r = l.radiiByRole || {};
  const hoverParts = [];
  if (bh.bgChanged) hoverParts.push('bg');
  if (bh.colorChanged) hoverParts.push('color');
  if (bh.transformChanged) hoverParts.push('transform');
  if (bh.shadowChanged) hoverParts.push('shadow');
  if (bh.borderChanged) hoverParts.push('border');
  return [
    ` * Hero composition:          ${h.composition || 'unknown'} (italicSerifInH1=${Boolean(h.hasItalicSerifInH1)}, canvas=${Boolean(h.hasCanvas)})`,
    ` * Dark polarity flips:       ${Boolean(s.hasDarkPolarityFlip)} (map=${(s.polarityMap || []).join('>') || 'n/a'}, sep=${s.separatorStyle || 'n/a'}, padBlock=${s.medianPaddingBlockPx ?? 0}px)`,
    ` * Rounded section shoulders: ${Boolean(s.hasRoundedSectionShoulders)} (cardRadius=${s.cardRadius || 'n/a'})`,
    ` * Radii by role:             btn=${r.button || 'n/a'} pill=${r.pill || 'n/a'} card=${r.card || 'n/a'} input=${r.input || 'n/a'} sec=${r.section || 'n/a'}`,
    ` * Media counts:              img=${m.imgCount ?? 0}, video=${m.videoCount ?? 0}, canvas=${m.canvasCount ?? 0}, svg=${m.svgCount ?? 0}`,
    ` * Primary button shape:      ${b.shape || 'unknown'} (radius=${b.primaryRadius || 'n/a'}, hover=${hoverParts.join('+') || 'none'}, dur=${bh.duration || 'n/a'})`,
    ` * Nav scroll morph:          ${Boolean(l.nav?.morphsOnScroll?.anyChanged)} (scrollTimelines=${sa.cssScrollTimelineCount ?? 0}, keyframes=${sa.keyframesCount ?? 0}, sticky=${sa.stickySectionCount ?? 0})`,
    ` * Dropdowns / Feature grids: triggers=${l.menus?.triggerCount ?? 0} (nav=${Boolean(l.menus?.hasNavDropdowns)}), grids=${(l.features?.gridColumnCounts || []).join(',') || 'none'}, aside=${Boolean(l.features?.hasDashboardSidebar)}`,
    ` * Footer polarity:           ${f.polarity || 'unknown'} (matchesCanvas=${Boolean(f.matchesCanvasPolarity)}, oversizedWordmark=${Boolean(f.hasOversizedWordmark)})`,
  ].join('\n');
}

function formatCssTokens(dna) {
  if (dna.mode === 'multi-reference') {
    const primary = dna.sites[0];
    const p = primary.palette;
    const t = primary.typography;
    const matrix = dna.sites.map((s) => ` * - ${s.source}: bg=${s.palette.canvasBgHex} (${s.palette.canvasPolarity}) hero=${s.layout.hero.composition} btn=${s.layout.buttons.shape} navMorph=${Boolean(s.layout.nav.morphsOnScroll?.anyChanged)} sep=${s.layout.sections.separatorStyle} footer=${s.layout.footer.polarity}`).join('\n');
    return `/* Generated by anti-slop-ui extract-dna v${TOOL_VERSION} (Multi-Reference Synthesis: ${dna.count} sites)
${matrix}
 * RULE: Blend pillars intentionally across references (Nolan Method) instead of cloning one site.
 */
:root {
  --raw-canvas: ${p.canvasBgHex || '#FFFFFF'};
  --raw-ink: ${p.bodyFgHex || '#111111'};
  --raw-surface: ${p.surfaceHexes[0] || p.canvasBgHex || '#F4F4F0'};
  --raw-accent: ${p.accentHexes[0] || '#1D4ED8'};
  --color-bg: var(--raw-canvas);
  --color-surface: var(--raw-surface);
  --color-text: var(--raw-ink);
  --color-accent: var(--raw-accent);
  --font-display: "${t.h1?.fontFamily || 'Inter'}", system-ui, sans-serif;
  --font-body: "${t.body?.fontFamily || 'Inter'}", system-ui, sans-serif;
}
`;
  }
  const p = dna.palette;
  const t = dna.typography;
  return `/* Generated by anti-slop-ui extract-dna v${TOOL_VERSION}
 * === REFERENCE FIDELITY LOCK ===
${summarizeDna(dna)}
 * RULE: Do not inject dark rooms, 3D canvases, italic serifs, 96x96 grain, or giant wordmarks absent from this reference.
 */
:root {
  /* Primitive Palette (normalized sRGB hex) */
  --raw-canvas: ${p.canvasBgHex || '#FFFFFF'};
  --raw-ink: ${p.bodyFgHex || '#111111'};
  --raw-surface: ${p.surfaceHexes[0] || p.canvasBgHex || '#F4F4F0'};
  --raw-accent: ${p.accentHexes[0] || '#1D4ED8'};

  /* Semantic Tokens */
  --color-bg: var(--raw-canvas);
  --color-surface: var(--raw-surface);
  --color-text: var(--raw-ink);
  --color-accent: var(--raw-accent);
  --color-border: ${p.borderHexes[0] || 'rgba(0, 0, 0, 0.14)'};

  /* Typography */
  --font-display: "${t.h1?.fontFamily || 'Inter'}", system-ui, sans-serif;
  --font-body: "${t.body?.fontFamily || 'Inter'}", system-ui, sans-serif;
  --text-h1: ${t.h1?.fontSize || '48px'};
  --text-body: ${t.body?.fontSize || '16px'};

  /* Motion */
  --dur-nav: ${dna.motion.navLinkTransition || '0s'};
  --dur-cta: ${dna.motion.buttonTransition?.duration || '180ms'};
}
`;
}

function formatDtcgTokens(dna) {
  const src = dna.mode === 'multi-reference' ? dna.sites[0] : dna;
  const p = src.palette;
  const t = src.typography;
  return JSON.stringify({
    $schema: 'https://design-tokens.github.io/community-group/format/',
    color: {
      canvas: { $type: 'color', $value: p.canvasBgHex || '#FFFFFF' },
      surface: { $type: 'color', $value: p.surfaceHexes[0] || p.canvasBgHex || '#F4F4F0' },
      text: { $type: 'color', $value: p.bodyFgHex || '#111111' },
      accent: { $type: 'color', $value: p.accentHexes[0] || '#1D4ED8' },
    },
    typography: {
      display: { $type: 'fontFamily', $value: t.h1?.fontFamily || 'Inter' },
      bodySize: { $type: 'dimension', $value: t.body?.fontSize || '16px' },
      h1Size: { $type: 'dimension', $value: t.h1?.fontSize || '48px' },
    },
    meta: {
      source: dna.mode === 'multi-reference' ? dna.sites.map((s) => s.source) : dna.source,
      toolVersion: TOOL_VERSION,
      confidence: src.confidence,
    },
  }, null, 2);
}

function formatDesignMd(dna) {
  if (dna.mode === 'multi-reference') {
    const rows = dna.sites.map((s) => `| \`${s.source}\` | \`${s.palette.canvasBgHex}\` (\`${s.palette.canvasPolarity}\`) | \`${s.layout.hero.composition}\` | \`${s.layout.buttons.shape}\` (\`${s.layout.buttons.primaryRadius}\`) | \`${Boolean(s.layout.nav.morphsOnScroll?.anyChanged)}\` | \`${s.layout.sections.separatorStyle}\` | \`${s.layout.footer.polarity}\` | \`${Boolean(s.motion?.smoothScroll)}\` | \`${s.media?.webglCount ?? 0}\` | \`${s.media?.bgPhotoCount ?? 0}\` |`).join('\n');
    return `# DESIGN.md (Multi-Reference Synthesis)

Generated by \`anti-slop-ui extract-dna v${TOOL_VERSION}\` across ${dna.count} references.

## Multi-Reference Blend Matrix
| Reference | Canvas | Hero | Button | Nav Scroll Morph | Separator | Footer | Smooth Scroll | WebGL | BG Photos |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
${rows}

## Proof & Claims Policy
- Every metric, percentage, customer count, logo, certification, award, or testimonial MUST link to a real source via \`data-claim-source="https://..."\` OR be marked \`data-fictional="true"\` with a visible demo disclosure banner.

## Accessibility Decisions
- **Focus style:** Visible \`:focus-visible\` ring (>= 3:1 non-text contrast) on every interactive element.
- **Reduced motion:** Emulate \`prefers-reduced-motion: reduce\`; stop/disable infinite and scroll-driven animations.
- **Target size:** Minimum \`24x24\` CSS px (WCAG 2.5.8 AA); \`44x44\` CSS px advisory on mobile.
- **Reflow breakpoints:** \`1440\`, \`390\`, \`360\`, \`320\` px with zero inner text clipping.
`;
  }

  const p = dna.palette;
  const t = dna.typography;
  const l = dna.layout || {};
  const m = dna.media || {};
  const h = l.hero || {};
  const s = l.sections || {};
  const b = l.buttons || {};
  const f = l.footer || {};
  const r = l.radiiByRole || {};
  const rules = [];
  if (!s.hasDarkPolarityFlip) rules.push('DO NOT add dark polarity-flip rooms (reference stays single-polarity).');
  if (!s.hasRoundedSectionShoulders) rules.push('DO NOT add 28px-36px rounded section shoulders.');
  if (!h.hasItalicSerifInH1) rules.push('DO NOT inject italic serif accent words into H1.');
  if ((m.canvasCount || 0) === 0) rules.push('DO NOT add 3D/ASCII/particle canvases (reference has 0 canvases).');
  if (!f.hasOversizedWordmark) rules.push('DO NOT add an oversized cropped footer wordmark.');
  if (f.matchesCanvasPolarity) rules.push(`Keep footer polarity aligned with canvas (${f.polarity || 'same'}).`);
  return `# DESIGN.md (Project Design Memory)

Generated by \`anti-slop-ui extract-dna v${TOOL_VERSION}\` from \`${dna.source}\` (confidence: ${dna.confidence}).

## Mode & Archetype
- **Mode:** TODO (choose one: Operate | Persuade | Read | Experience)
- **Archetype:** Match extracted reference composition (\`${h.composition || 'TODO'}\`)
- **Explicit Exclusions (>= 3 required):**
${rules.slice(0, 5).map((line) => `  - ${line}`).join('\n') || '  - TODO: add at least 3 explicit exclusions'}

## Reference Fidelity Lock
- **Hero Composition:** \`${h.composition || 'unknown'}\` (align: \`${h.h1Align || 'left'}\`, canvas: \`${Boolean(h.hasCanvas)}\`, video: \`${Boolean(h.hasVideo)}\`, italicSerifInH1: \`${Boolean(h.hasItalicSerifInH1)}\`)
- **Section Polarity Map:** \`${(s.polarityMap || []).join(' -> ') || 'single'}\` (\`separator=${s.separatorStyle || 'n/a'}\`, \`padBlock=${s.medianPaddingBlockPx ?? 0}px\`, \`hasDarkPolarityFlip=${Boolean(s.hasDarkPolarityFlip)}\`, \`hasRoundedSectionShoulders=${Boolean(s.hasRoundedSectionShoulders)}\`)
- **Radii by Role:** \`btn=${r.button || 'n/a'}\`, \`pill=${r.pill || 'n/a'}\`, \`card=${r.card || 'n/a'}\`, \`input=${r.input || 'n/a'}\`, \`section=${r.section || 'n/a'}\`
- **Buttons & Hover:** \`${b.shape || 'unknown'}\` (\`${b.primaryRadius || 'n/a'}\`, \`${b.primaryHeight || 0}px\`, hover probed: \`${Boolean(dna.motion?.buttonHover?.probed)}\`, duration: \`${dna.motion?.buttonHover?.duration || 'n/a'}\`)
- **Scroll & Menus:** navMorph=\`${Boolean(l.nav?.morphsOnScroll?.anyChanged)}\`, smoothScroll=\`${Boolean(dna.motion?.smoothScroll)}\`, stickySections=\`${dna.motion?.scrollAnimations?.stickySectionCount ?? 0}\`, scrollTimelines=\`${dna.motion?.scrollAnimations?.cssScrollTimelineCount ?? 0}\`, dropdownTriggers=\`${l.menus?.triggerCount ?? 0}\`, grids=\`${(l.features?.gridColumnCounts || []).join(',') || 'none'}\`
- **Footer:** \`${f.polarity || 'unknown'}\` (matchesCanvas: \`${Boolean(f.matchesCanvasPolarity)}\`, columns: \`${f.columnCount || 0}\`, oversizedWordmark: \`${Boolean(f.hasOversizedWordmark)}\`)
- **Media:** \`img=${m.imgCount ?? 0}\`, \`bgPhoto=${m.bgPhotoCount ?? 0}\`, \`video=${m.videoCount ?? 0}\`, \`canvas=${m.canvasCount ?? 0}\`, \`webgl=${m.webglCount ?? 0}\`, \`svg=${m.svgCount ?? 0}\`
${rules.length ? rules.map((line) => `- ${line}`).join('\n') : ''}

## Extracted Tokens (sRGB Normalized)
- **Canvas:** \`${p.canvasBgHex || 'TODO'}\`
- **Surface:** \`${p.surfaceHexes[0] || 'TODO'}\`
- **Ink:** \`${p.bodyFgHex || 'TODO'}\`
- **Accent:** \`${p.accentHexes[0] || 'TODO'}\`
- **Display Font:** \`${t.h1?.fontFamily || 'TODO'}\` (\`${t.h1?.fontSize || 'TODO'}\`, ratio \`${t.h1ToBodyRatio}x\`, gapToNext \`${t.separation?.h1ToNextGapPx ?? 'n/a'}px\`)
- **Body Font:** \`${t.body?.fontFamily || 'TODO'}\` (\`${t.body?.fontSize || 'TODO'}\`)

## Proof & Claims Policy
- Every metric, percentage, customer count, logo, certification, award, or testimonial MUST link to a real source via \`data-claim-source="https://..."\` OR be marked \`data-fictional="true"\` with a visible demo disclosure banner.

## Accessibility Decisions
- **Focus style:** Visible \`:focus-visible\` ring (>= 3:1 non-text contrast) on every interactive element.
- **Reduced motion:** Emulate \`prefers-reduced-motion: reduce\`; stop/disable infinite and scroll-driven animations.
- **Target size:** Minimum \`24x24\` CSS px (WCAG 2.5.8 AA); \`44x44\` CSS px advisory on mobile.
- **Reflow breakpoints:** \`1440\`, \`390\`, \`360\`, \`320\` px with zero inner text clipping.
`;
}

async function extractOne(browser, target, args, takeShotPath = null) {
  const [vpW, vpH] = (args.viewport || '1440x900').split('x').map(Number);
  const url = resolveTarget(target);
  const ctx = await browser.newContext({ viewport: { width: vpW || 1440, height: vpH || 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();

  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    if (resp && resp.status() >= 400) throw new Error(`HTTP ${resp.status()} returned for target: ${url}`);
    await page.waitForLoadState('load', { timeout: 15000 }).catch(() => {});
    if (args.waitFor) await page.waitForSelector(args.waitFor, { timeout: 6000 }).catch(() => {});
    await page.evaluate(() => document.fonts?.ready).catch(() => {});

    // Bounded hydration settle
    const start = Date.now();
    let lastLen = -1;
    let stable = 0;
    while (Date.now() - start < 3400) {
      const len = await page.evaluate(() => {
        let t = '';
        const walk = (n) => {
          if (n.nodeType === 3) { t += n.textContent + ' '; return; }
          if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
          if (n.shadowRoot) walk(n.shadowRoot);
          for (const c of n.childNodes) walk(c);
        };
        walk(document.body || document.documentElement);
        return t.replace(/\s+/g, ' ').trim().length;
      });
      if (len >= 80 && len === lastLen) { stable += 1; if (stable >= 2) break; }
      else stable = 0;
      lastLen = len;
      await page.waitForTimeout(350);
    }
    if (args.settleMs > 0) await page.waitForTimeout(args.settleMs);

    if (takeShotPath) {
      const shotAbs = path.resolve(takeShotPath);
      await page.screenshot({ path: shotAbs, fullPage: false });
      if (!args.json && !args.tokens) console.error(`Saved reference screenshot to ${shotAbs}`);
    }

    // Live scroll morph probe on header/nav
    const navAtTop = await page.evaluate(() => {
      const nav = document.querySelector('header, nav');
      if (!nav) return null;
      const cs = getComputedStyle(nav);
      return {
        height: Math.round(nav.getBoundingClientRect().height),
        bg: cs.backgroundColor,
        backdropFilter: cs.backdropFilter || cs.webkitBackdropFilter || 'none',
        borderBottomWidth: cs.borderBottomWidth,
      };
    });

    await page.evaluate(() => window.scrollTo({ top: Math.min(650, Math.max(0, document.documentElement.scrollHeight - window.innerHeight)), behavior: 'instant' }));
    await page.waitForTimeout(220);

    const navScrolled = await page.evaluate(() => {
      const nav = document.querySelector('header, nav');
      if (!nav) return null;
      const cs = getComputedStyle(nav);
      return {
        height: Math.round(nav.getBoundingClientRect().height),
        bg: cs.backgroundColor,
        backdropFilter: cs.backdropFilter || cs.webkitBackdropFilter || 'none',
        borderBottomWidth: cs.borderBottomWidth,
      };
    });

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(100);

    const morphsOnScroll = navAtTop && navScrolled ? {
      heightChanged: navAtTop.height !== navScrolled.height,
      bgChanged: navAtTop.bg !== navScrolled.bg,
      blurChanged: navAtTop.backdropFilter !== navScrolled.backdropFilter,
      borderChanged: navAtTop.borderBottomWidth !== navScrolled.borderBottomWidth,
      anyChanged: (
        navAtTop.height !== navScrolled.height ||
        navAtTop.bg !== navScrolled.bg ||
        navAtTop.backdropFilter !== navScrolled.backdropFilter ||
        navAtTop.borderBottomWidth !== navScrolled.borderBottomWidth
      ),
    } : { heightChanged: false, bgChanged: false, blurChanged: false, borderChanged: false, anyChanged: false };

    // Live primary button hover probe
    let buttonHover = { probed: false, bgChanged: false, colorChanged: false, transformChanged: false, shadowChanged: false, borderChanged: false, duration: '0s', easing: 'ease' };
    try {
      const btnLoc = page.locator('button, a').filter({ hasText: /\S+/ }).first();
      const idx = await page.evaluate(() => {
        const els = [...document.querySelectorAll('button, a')];
        for (let i = 0; i < els.length; i++) {
          const el = els[i];
          const r = el.getBoundingClientRect();
          if (r.height < 28 || r.width < 60 || r.top < 0 || r.top > window.innerHeight) continue;
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          const bg = cs.backgroundColor;
          if (bg && bg !== 'transparent' && !/^rgba\(\s*0,\s*0,\s*0,\s*0\s*\)$/i.test(bg)) return i;
        }
        return -1;
      });
      if (idx >= 0) {
        const targetBtn = page.locator('button, a').nth(idx);
        const before = await targetBtn.evaluate((el) => {
          const cs = getComputedStyle(el);
          return { bg: cs.backgroundColor, color: cs.color, transform: cs.transform, shadow: cs.boxShadow, border: cs.borderTopColor, duration: cs.transitionDuration, easing: cs.transitionTimingFunction };
        });
        await targetBtn.hover({ timeout: 2500 }).catch(() => {});
        await page.waitForTimeout(220);
        const after = await targetBtn.evaluate((el) => {
          const cs = getComputedStyle(el);
          return { bg: cs.backgroundColor, color: cs.color, transform: cs.transform, shadow: cs.boxShadow, border: cs.borderTopColor };
        });
        await page.mouse.move(0, 0).catch(() => {});
        buttonHover = {
          probed: true,
          bgChanged: before.bg !== after.bg,
          colorChanged: before.color !== after.color,
          transformChanged: before.transform !== after.transform,
          shadowChanged: before.shadow !== after.shadow,
          borderChanged: before.border !== after.border,
          duration: before.duration,
          easing: before.easing,
        };
      } else {
        void btnLoc;
      }
    } catch {}

    const dna = await page.evaluate(() => {
      const all = [];
      let shadowRootsVisited = 0;
      const visit = (root) => {
        if (!root) return;
        for (const el of root.children || []) {
          all.push(el);
          if (el.shadowRoot) { shadowRootsVisited += 1; visit(el.shadowRoot); }
          visit(el);
        }
      };
      visit(document.documentElement);

      const isVis = (el) => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
      };

      const cc = document.createElement('canvas');
      cc.width = 1; cc.height = 1;
      const cctx = cc.getContext('2d', { willReadFrequently: true });
      const toHex = (str, compositeBg = null) => {
        if (!str || str === 'transparent') return null;
        try {
          cctx.clearRect(0, 0, 1, 1);
          if (compositeBg) {
            cctx.fillStyle = compositeBg;
            cctx.fillRect(0, 0, 1, 1);
          } else {
            cctx.fillStyle = 'rgba(0,0,0,0)';
          }
          cctx.fillStyle = str;
          cctx.fillRect(0, 0, 1, 1);
          const d = cctx.getImageData(0, 0, 1, 1).data;
          if (!compositeBg && d[3] < 10) return null;
          return '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
        } catch { return null; }
      };
      const isChromaticHex = (hex) => {
        if (!hex || hex.length !== 7) return false;
        const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
        return (Math.max(r, g, b) - Math.min(r, g, b)) > 28;
      };
      const hexLuma = (hex) => {
        if (!hex || hex.length !== 7) return 1;
        const ch = [1, 3, 5].map((i) => {
          const v = parseInt(hex.slice(i, i + 2), 16) / 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
      };
      const polarityOf = (hex) => (hexLuma(hex) < 0.35 ? 'dark' : 'light');

      const readText = (node) => {
        let out = '';
        const walk = (n) => {
          if (n.nodeType === 3) { out += n.textContent + ' '; return; }
          if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
          if (n.shadowRoot) walk(n.shadowRoot);
          for (const ch of n.childNodes) walk(ch);
        };
        walk(node);
        return out.replace(/\s+/g, ' ').trim();
      };

      const fullText = readText(document.body || document.documentElement);
      const h1El = all.find((el) => el.tagName === 'H1' && isVis(el));
      const h2El = all.find((el) => el.tagName === 'H2' && isVis(el));
      const bodyEl = all.find((el) => el.tagName === 'P' && isVis(el) && (el.textContent || '').trim().length >= 30);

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

      const h1Px = h1El ? parseFloat(getComputedStyle(h1El).fontSize) : 0;
      const bodyPx = bodyEl ? parseFloat(getComputedStyle(bodyEl).fontSize) : 16;

      // Resolve real visible canvas background
      const bgCandidates = [document.body, document.documentElement, ...all.slice(0, 8)].filter(Boolean);
      let canvasBg = 'rgb(255, 255, 255)';
      let canvasBgHex = '#FFFFFF';
      for (const node of bgCandidates) {
        const raw = getComputedStyle(node).backgroundColor;
        const hex = toHex(raw, '#FFFFFF');
        if (hex && raw !== 'transparent' && !/^rgba\(\s*0,\s*0,\s*0,\s*0\s*\)$/i.test(raw)) {
          canvasBg = raw; canvasBgHex = hex; break;
        }
      }
      const fgNode = h1El || bodyEl || document.body;
      const bodyFg = getComputedStyle(fgNode).color;
      const bodyFgHex = toHex(bodyFg) || '#111111';

      if (hexLuma(canvasBgHex) > 0.7 && hexLuma(bodyFgHex) > 0.65) {
        const stack = document.elementsFromPoint(Math.round(window.innerWidth / 2), Math.round(window.innerHeight * 0.35));
        for (const el of stack) {
          const raw = getComputedStyle(el).backgroundColor;
          const hex = toHex(raw);
          if (hex && hexLuma(hex) < 0.35) { canvasBg = raw; canvasBgHex = hex; break; }
        }
        if (hexLuma(canvasBgHex) > 0.7) {
          const darkFoot = all.find((el) => el.tagName === 'FOOTER' && isVis(el));
          const fHex = darkFoot ? toHex(getComputedStyle(darkFoot).backgroundColor) : null;
          if (fHex && hexLuma(fHex) < 0.35) { canvasBg = fHex; canvasBgHex = fHex; }
        }
      }

      const surfaceHexes = [...new Set(
        all.filter((el) => ['SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'DIV'].includes(el.tagName) && isVis(el))
          .slice(0, 120)
          .map((el) => toHex(getComputedStyle(el).backgroundColor))
          .filter((h) => h && h !== canvasBgHex)
      )].slice(0, 6);

      const accentHexes = [...new Set(
        all.filter((el) => ['BUTTON', 'A', 'SPAN'].includes(el.tagName) && isVis(el))
          .slice(0, 160)
          .flatMap((el) => {
            const cs = getComputedStyle(el);
            return [toHex(cs.backgroundColor), toHex(cs.color)];
          })
          .filter(isChromaticHex)
      )].slice(0, 5);

      const borderHexes = [...new Set(
        all.filter((el) => isVis(el)).slice(0, 120)
          .map((el) => toHex(getComputedStyle(el).borderTopColor))
          .filter(Boolean)
      )].slice(0, 5);

      const heroCandidates = all.filter((el) => ['SECTION', 'MAIN', 'DIV'].includes(el.tagName) && isVis(el))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.top < window.innerHeight && r.height >= 200 && el.querySelector('h1, h2');
        })
        .sort((a, b) => a.getBoundingClientRect().height - b.getBoundingClientRect().height);
      const hero = heroCandidates[0] || all.find((el) => el.tagName === 'SECTION' && isVis(el));
      const nav = all.find((el) => (el.tagName === 'HEADER' || el.tagName === 'NAV') && isVis(el));
      const footer = all.find((el) => el.tagName === 'FOOTER' && isVis(el));
      const listLink = all.find((el) => el.tagName === 'A' && isVis(el));
      const btn = all.find((el) => el.tagName === 'BUTTON' && isVis(el));

      const loadedFonts = [];
      if (document.fonts) {
        for (const f of document.fonts) {
          if (f.status === 'loaded') loadedFonts.push(`${f.family.replace(/["']/g, '')}:${f.weight}`);
        }
      }

      const normalizeRadius = (raw) => {
        if (!raw) return '0px';
        const first = String(raw).split(' ')[0];
        const n = parseFloat(first);
        if (!Number.isFinite(n) || n <= 0) return '0px';
        if (n >= 999) return '9999px';
        return `${Math.round(n * 10) / 10}px`;
      };

      const modeOf = (arr) => {
        if (!arr.length) return null;
        const counts = {};
        for (const v of arr) counts[v] = (counts[v] || 0) + 1;
        return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
      };

      const radii = [...new Set(
        all.filter((el) => ['BUTTON', 'ARTICLE', 'INPUT', 'DIV'].includes(el.tagName) && isVis(el))
          .slice(0, 120)
          .map((el) => normalizeRadius(getComputedStyle(el).borderRadius))
          .filter((r) => r && r !== '0px')
      )].slice(0, 8);

      const canvasPolarity = polarityOf(canvasBgHex);

      // Typography separation metrics
      const gapToNext = (el) => {
        if (!el || !el.nextElementSibling) return null;
        const a = el.getBoundingClientRect();
        const b = el.nextElementSibling.getBoundingClientRect();
        const g = Math.round(b.top - a.bottom);
        return g >= -4 && g <= 240 ? g : null;
      };
      const hasMonoEyebrows = all.some((el) => {
        if (!isVis(el) || !['P', 'SPAN', 'DIV'].includes(el.tagName)) return false;
        const cs = getComputedStyle(el);
        return /mono|plex mono|jetbrains|geist mono|berkeley/i.test(cs.fontFamily) && cs.textTransform === 'uppercase' && parseFloat(cs.fontSize) <= 13;
      });

      // Nav structural DNA
      const navCs = nav ? getComputedStyle(nav) : null;
      const navRect = nav ? nav.getBoundingClientRect() : null;
      const navBgHex = nav ? (toHex(navCs.backgroundColor) || canvasBgHex) : canvasBgHex;
      const navBorderBottom = nav ? parseFloat(navCs.borderBottomWidth) > 0 : false;
      const navIsFloatingPill = nav
        ? (parseFloat(normalizeRadius(navCs.borderRadius)) >= 20 && navRect.width < window.innerWidth * 0.92 && navRect.top >= 4)
        : false;
      const navLinkCount = nav ? nav.querySelectorAll('a').length : 0;

      // Hero structural DNA
      const h1Rect = h1El ? h1El.getBoundingClientRect() : null;
      const heroRect = hero ? hero.getBoundingClientRect() : null;
      const heroHasCanvas = hero ? Boolean(hero.querySelector('canvas')) : false;
      const heroHasVideo = hero ? Boolean(hero.querySelector('video')) : false;
      const heroMedias = hero ? [...hero.querySelectorAll('img, video, canvas, picture')].filter((el) => {
        if (!isVis(el)) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 180 && r.height >= 120;
      }) : [];
      const heroHasLargeMedia = heroMedias.length > 0;
      const hasItalicSerifInH1 = h1El ? [...h1El.querySelectorAll('*'), h1El].some((node) => {
        const cs = getComputedStyle(node);
        const isItalic = cs.fontStyle === 'italic';
        const fam = cs.fontFamily.toLowerCase();
        const isSerif = /serif|newsreader|instrument serif|playfair|fraunces|garamond|georgia|times/.test(fam) && !/sans-serif/.test(fam.split(',')[0]);
        return isItalic && isSerif;
      }) : false;

      let heroComposition = 'compact-lead';
      const h1Align = h1El ? getComputedStyle(h1El).textAlign : 'left';
      if (h1Rect) {
        const h1Center = h1Rect.left + h1Rect.width / 2;
        const centeredText = (h1Align === 'center') || (Math.abs(h1Center - window.innerWidth / 2) < 60 && h1Rect.width < window.innerWidth * 0.72);
        const rightMedia = heroMedias.find((el) => {
          const r = el.getBoundingClientRect();
          const verticalOverlap = r.top < h1Rect.bottom + 80 && r.bottom > h1Rect.top - 40;
          return r.left > h1Rect.left + h1Rect.width * 0.55 && r.width < window.innerWidth * 0.65 && verticalOverlap;
        });
        const belowMedia = heroMedias.find((el) => {
          const r = el.getBoundingClientRect();
          return r.top >= h1Rect.bottom - 20 && r.width >= window.innerWidth * 0.55;
        });
        if (rightMedia) heroComposition = 'split-2col';
        else if (belowMedia) heroComposition = 'stacked-over-media';
        else if (heroRect && heroHasLargeMedia && heroMedias.some((el) => {
          const r = el.getBoundingClientRect();
          return r.width >= window.innerWidth * 0.75 && r.top <= h1Rect.top + 40;
        })) heroComposition = 'editorial-photo';
        else if (centeredText) heroComposition = 'centered';
        else heroComposition = 'compact-lead';
      }

      // Primary button & role-separated radii
      const primaryBtn = all.find((el) => {
        if (!isVis(el) || !['BUTTON', 'A'].includes(el.tagName)) return false;
        const r = el.getBoundingClientRect();
        if (r.height < 28 || r.width < 60) return false;
        const cs = getComputedStyle(el);
        const bg = toHex(cs.backgroundColor);
        return Boolean(bg && bg !== canvasBgHex && (el.tagName === 'BUTTON' || parseFloat(cs.paddingLeft) >= 10));
      }) || btn;
      const pbCs = primaryBtn ? getComputedStyle(primaryBtn) : null;
      const pbRect = primaryBtn ? primaryBtn.getBoundingClientRect() : null;
      const primaryRadius = pbCs ? normalizeRadius(pbCs.borderRadius) : '0px';
      const pbRadNum = parseFloat(primaryRadius);
      const buttonShape = pbRadNum >= 999 || (pbRect && pbRadNum >= pbRect.height / 2 - 2)
        ? 'pill'
        : (pbRadNum <= 2 ? 'sharp' : 'rounded');

      const pillRadii = all.filter((el) => ['BUTTON', 'A', 'SPAN'].includes(el.tagName) && isVis(el))
        .slice(0, 80)
        .map((el) => normalizeRadius(getComputedStyle(el).borderRadius))
        .filter((r) => parseFloat(r) >= 999);
      const inputRadii = all.filter((el) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) && isVis(el))
        .slice(0, 20)
        .map((el) => normalizeRadius(getComputedStyle(el).borderRadius));
      const cardRadii = all.filter((el) => ['ARTICLE', 'FIGURE'].includes(el.tagName) && isVis(el))
        .slice(0, 30)
        .map((el) => normalizeRadius(getComputedStyle(el).borderRadius));

      // Sections, padding, separators & rounded shoulders
      const sectionNodes = all.filter((el) => el.tagName === 'SECTION' && isVis(el) && el.getBoundingClientRect().height >= 120);
      const polarityMap = [];
      const sectionPads = [];
      const sectionRadii = [];
      let hasRoundedSectionShoulders = false;
      let hasHairlineSectionBorder = false;
      for (const sec of sectionNodes.slice(0, 12)) {
        const cs = getComputedStyle(sec);
        const secBg = toHex(cs.backgroundColor) || canvasBgHex;
        const pol = polarityOf(secBg);
        if (polarityMap[polarityMap.length - 1] !== pol) polarityMap.push(pol);
        const pt = parseFloat(cs.paddingTop) || 0;
        const pb = parseFloat(cs.paddingBottom) || 0;
        if (pt + pb > 0) sectionPads.push(Math.round((pt + pb) / 2));
        const tl = parseFloat(cs.borderTopLeftRadius) || 0;
        const tr = parseFloat(cs.borderTopRightRadius) || 0;
        sectionRadii.push(normalizeRadius(cs.borderTopLeftRadius));
        if ((tl >= 20 || tr >= 20) && sec.getBoundingClientRect().width >= window.innerWidth * 0.85) {
          hasRoundedSectionShoulders = true;
        }
        if (parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderBottomWidth) > 0) hasHairlineSectionBorder = true;
      }
      if (polarityMap.length === 0) polarityMap.push(canvasPolarity);
      const hasDarkPolarityFlip = canvasPolarity === 'light'
        ? polarityMap.includes('dark')
        : polarityMap.includes('light');
      const sortedPads = [...sectionPads].sort((a, b) => a - b);
      const medianPaddingBlockPx = sortedPads.length ? sortedPads[Math.floor(sortedPads.length / 2)] : 0;
      const separatorStyle = hasRoundedSectionShoulders
        ? 'rounded-slab'
        : hasDarkPolarityFlip
          ? 'polarity-flip'
          : hasHairlineSectionBorder
            ? 'hairline-border'
            : 'whitespace-step';
      const cardRadius = modeOf(cardRadii) || radii[0] || '0px';
      const sectionRadius = modeOf(sectionRadii) || '0px';

      // Feature grids & dashboard sidebars
      const gridColumnCounts = [...new Set(
        all.filter((el) => isVis(el) && getComputedStyle(el).display === 'grid')
          .slice(0, 60)
          .map((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter((tok) => tok && tok !== 'none').length)
          .filter((n) => n >= 2 && n <= 6)
      )].sort((a, b) => a - b);
      const hasDashboardSidebar = all.some((el) => {
        if (el.tagName !== 'ASIDE' || !isVis(el)) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 160 && r.width <= 380 && r.height >= 360;
      });

      // Dropdown / menu triggers
      const menuTriggers = all.filter((el) => isVis(el) && (
        el.hasAttribute('aria-haspopup') ||
        (el.tagName === 'SUMMARY' && el.parentElement?.tagName === 'DETAILS') ||
        (nav && nav.contains(el) && el.hasAttribute('aria-expanded'))
      ));
      const hasNavDropdowns = Boolean(nav && menuTriggers.some((el) => nav.contains(el)));
      const sampleTriggerRadius = menuTriggers[0] ? normalizeRadius(getComputedStyle(menuTriggers[0]).borderRadius) : null;

      // CSS scroll-driven animation & keyframes counts
      let cssScrollTimelineCount = 0;
      let keyframesCount = 0;
      const scanCss = (rules) => {
        for (const r of rules) {
          if (r.type === 7) keyframesCount += 1; // CSSKeyframesRule
          if (r.style && r.style.cssText && /animation-timeline/i.test(r.style.cssText)) cssScrollTimelineCount += 1;
          if (r.cssRules && r.cssRules.length) scanCss(r.cssRules);
        }
      };
      for (const ss of document.styleSheets) {
        try { if (ss.cssRules) scanCss(ss.cssRules); } catch {}
      }
      const stickySectionCount = all.filter((el) => {
        if (!isVis(el)) return false;
        if (/^(HEADER|NAV|ASIDE|THEAD|TH)$/.test(el.tagName)) return false;
        return getComputedStyle(el).position === 'sticky' && el.getBoundingClientRect().height >= window.innerHeight * 0.55;
      }).length;

      // Footer structural DNA
      const footerBgHex = footer ? (toHex(getComputedStyle(footer).backgroundColor) || canvasBgHex) : canvasBgHex;
      const footerPolarity = polarityOf(footerBgHex);
      const footerColumns = footer ? footer.querySelectorAll('ul').length : 0;
      const footerOversizedWordmark = footer ? (
        [...footer.querySelectorAll('*')].some((el) => {
          if (!isVis(el)) return false;
          return parseFloat(getComputedStyle(el).fontSize) >= 72 && (el.textContent || '').trim().length >= 2;
        }) ||
        [...footer.querySelectorAll('svg')].some((svgEl) => {
          if (!isVis(svgEl)) return false;
          const r = svgEl.getBoundingClientRect();
          return r.width >= 260 && r.height >= 48;
        })
      ) : false;

      const smoothScroll = (
        document.documentElement.classList.contains('lenis') ||
        Boolean(window.lenis) ||
        [...document.scripts].some((s) => /lenis|locomotive/i.test(s.src || '')) ||
        Boolean(document.querySelector('[data-lenis-prevent],[data-scroll-smooth]'))
      );

      const bgPhotoUrls = new Set();
      for (const el of all) {
        if (!isVis(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 240 || r.height < 140) continue;
        const bgImg = getComputedStyle(el).backgroundImage;
        if (!bgImg || bgImg === 'none') continue;
        const matches = bgImg.match(/url\(([^)]+)\)/gi) || [];
        for (const m of matches) {
          const clean = m.slice(4, -1).trim().replace(/^['"]|['"]$/g, '');
          if (clean && !/^data:/i.test(clean)) bgPhotoUrls.add(clean);
        }
      }
      const bgPhotoCount = bgPhotoUrls.size;

      const imgCount = all.filter((el) => el.tagName === 'IMG' && isVis(el)).length;
      const videoCount = all.filter((el) => el.tagName === 'VIDEO' && isVis(el)).length;
      const visibleCanvases = all.filter((el) => el.tagName === 'CANVAS' && isVis(el));
      const canvasCount = visibleCanvases.length;
      const webglCount = visibleCanvases.filter((c) => {
        try { return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
      }).length;
      const svgCount = all.filter((el) => el.tagName && el.tagName.toUpperCase() === 'SVG' && isVis(el)).length;

      const parseDurZero = (d) => !d || d.split(',').every((x) => parseFloat(x) === 0);
      const navDur = listLink ? getComputedStyle(listLink).transitionDuration : null;
      const btnDur = btn ? getComputedStyle(btn).transitionDuration : null;

      return {
        meta: {
          title: document.title,
          textLength: fullText.length,
          shadowRootsVisited,
          scrollHeight: document.documentElement.scrollHeight,
          vhRatio: Number((document.documentElement.scrollHeight / Math.max(1, window.innerHeight)).toFixed(2)),
          loadedFonts: [...new Set(loadedFonts)].slice(0, 12),
        },
        typography: {
          h1: readType(h1El),
          h2: readType(h2El),
          body: readType(bodyEl),
          h1ToBodyRatio: bodyPx > 0 ? Number((h1Px / bodyPx).toFixed(2)) : 0,
          separation: {
            h1ToNextGapPx: gapToNext(h1El),
            h2ToNextGapPx: gapToNext(h2El),
            hasMonoEyebrows,
          },
        },
        palette: {
          canvasBg,
          canvasBgHex,
          canvasPolarity,
          bodyFg,
          bodyFgHex,
          surfaceHexes,
          accentHexes,
          borderHexes,
        },
        layout: {
          navHeight: nav ? Math.round(navRect.height) : 0,
          heroHeight: hero ? Math.round(hero.getBoundingClientRect().height) : 0,
          footerHeight: footer ? Math.round(footer.getBoundingClientRect().height) : 0,
          radii,
          radiiByRole: {
            button: primaryRadius,
            pill: pillRadii[0] || null,
            card: cardRadius,
            input: modeOf(inputRadii) || null,
            section: sectionRadius,
          },
          nav: {
            height: nav ? Math.round(navRect.height) : 0,
            position: navCs ? navCs.position : 'none',
            isFloatingPill: navIsFloatingPill,
            hasBottomBorder: navBorderBottom,
            linkCount: navLinkCount,
            bgHex: navBgHex,
          },
          hero: {
            height: hero ? Math.round(hero.getBoundingClientRect().height) : 0,
            composition: heroComposition,
            h1Align,
            hasCanvas: heroHasCanvas,
            hasVideo: heroHasVideo,
            hasLargeMedia: heroHasLargeMedia,
            hasItalicSerifInH1,
          },
          buttons: {
            shape: buttonShape,
            primaryRadius,
            primaryBgHex: pbCs ? (toHex(pbCs.backgroundColor) || null) : null,
            primaryFgHex: pbCs ? (toHex(pbCs.color) || null) : null,
            primaryHeight: pbRect ? Math.round(pbRect.height) : 0,
            primaryPadding: pbCs ? `${pbCs.paddingTop} ${pbCs.paddingRight}` : null,
          },
          sections: {
            count: sectionNodes.length,
            polarityMap,
            hasDarkPolarityFlip,
            hasRoundedSectionShoulders,
            cardRadius,
            sectionRadius,
            medianPaddingBlockPx,
            separatorStyle,
          },
          features: {
            gridColumnCounts,
            hasDashboardSidebar,
          },
          menus: {
            triggerCount: menuTriggers.length,
            hasNavDropdowns,
            sampleTriggerRadius,
          },
          footer: {
            height: footer ? Math.round(footer.getBoundingClientRect().height) : 0,
            bgHex: footerBgHex,
            polarity: footerPolarity,
            matchesCanvasPolarity: footerPolarity === canvasPolarity,
            columnCount: footerColumns,
            hasOversizedWordmark: footerOversizedWordmark,
          },
        },
        media: {
          imgCount,
          bgPhotoCount,
          videoCount,
          canvasCount,
          webglCount,
          svgCount,
        },
        motion: {
          navLinkTransition: navDur,
          buttonTransition: btn ? { duration: btnDur, easing: getComputedStyle(btn).transitionTimingFunction } : null,
          hoverSpeedSplit: parseDurZero(navDur) && !parseDurZero(btnDur),
          smoothScroll,
          scrollAnimations: {
            cssScrollTimelineCount,
            keyframesCount,
            stickySectionCount,
          },
        },
      };
    });

    dna.layout.nav.morphsOnScroll = morphsOnScroll;
    dna.motion.buttonHover = buttonHover;

    const isThin = dna.meta.textLength < MOTION.minContentChars && !dna.typography.h1;
    const confidence = isThin ? 'low' : (dna.typography.h1 && dna.palette.surfaceHexes.length > 0 ? 'high' : 'medium');
    const warnings = [];
    if (isThin) warnings.push(`Thin or empty page (${dna.meta.textLength} chars, no visible h1).`);

    return {
      schemaVersion: SCHEMA_VERSION,
      tool: 'extract-dna',
      toolVersion: TOOL_VERSION,
      source: target,
      confidence,
      warnings,
      ...dna,
    };
  } finally {
    await ctx.close();
  }
}

function buildMultiSynthesis(sites) {
  return {
    schemaVersion: SCHEMA_VERSION,
    tool: 'extract-dna',
    toolVersion: TOOL_VERSION,
    mode: 'multi-reference',
    count: sites.length,
    sites,
    synthesis: {
      paletteOptions: sites.map((s) => ({ source: s.source, bg: s.palette.canvasBgHex, polarity: s.palette.canvasPolarity, accent: s.palette.accentHexes[0] || null })),
      typographyOptions: sites.map((s) => ({ source: s.source, h1: s.typography.h1?.fontFamily, h1Size: s.typography.h1?.fontSize, ratio: s.typography.h1ToBodyRatio })),
      navPatterns: sites.map((s) => ({ source: s.source, height: s.layout.nav.height, floatingPill: s.layout.nav.isFloatingPill, morphsOnScroll: Boolean(s.layout.nav.morphsOnScroll?.anyChanged) })),
      heroCompositions: [...new Set(sites.map((s) => s.layout.hero.composition))],
      buttonAnimations: sites.map((s) => ({ source: s.source, shape: s.layout.buttons.shape, radius: s.layout.buttons.primaryRadius, hover: s.motion.buttonHover })),
      scrollBehaviors: sites.map((s) => ({ source: s.source, smoothScroll: Boolean(s.motion?.smoothScroll), ...s.motion.scrollAnimations })),
      mediaSummary: sites.map((s) => ({ source: s.source, img: s.media?.imgCount ?? 0, bgPhoto: s.media?.bgPhotoCount ?? 0, canvas: s.media?.canvasCount ?? 0, webgl: s.media?.webglCount ?? 0 })),
      sectionSeparators: [...new Set(sites.map((s) => s.layout.sections.separatorStyle))],
      footerPatterns: sites.map((s) => ({ source: s.source, polarity: s.layout.footer.polarity, height: s.layout.footer.height, oversizedWordmark: s.layout.footer.hasOversizedWordmark })),
    },
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/extract-dna.mjs <url-or-file> [url2 ...] [--out dna.json] [--json] [--tokens css|dtcg] [--init-design DESIGN.md] [--screenshot ref.png] [--wait-for <sel>] [--settle-ms <ms>] [--viewport <WxH>] [--allow-thin] [--version] [--help]');
    process.exit(0);
  }
  if (args.version) {
    console.log(`anti-slop-ui extract-dna v${TOOL_VERSION} (schema ${SCHEMA_VERSION})`);
    process.exit(0);
  }
  if (args.targets.length === 0) {
    console.error('Missing target URL or file. Run with --help for usage.');
    process.exit(1);
  }

  const chromium = await loadPlaywright();
  const browser = await launchBrowser(chromium);

  try {
    const sites = [];
    for (let i = 0; i < args.targets.length; i++) {
      const shotPath = i === 0 ? args.screenshot : null;
      sites.push(await extractOne(browser, args.targets[i], args, shotPath));
    }

    const result = sites.length === 1 ? sites[0] : buildMultiSynthesis(sites);
    const isThin = sites.length === 1 && sites[0].meta.textLength < MOTION.minContentChars && !sites[0].typography.h1;

    if ((args.tokens || args.initDesign) && isThin && !args.allowThin) {
      console.error('Refusing to emit tokens/DESIGN.md for thin or blank page. Pass --allow-thin to override.');
      process.exit(1);
    }

    if (args.tokens === 'css') {
      console.log(formatCssTokens(result));
      return;
    }
    if (args.tokens === 'dtcg') {
      console.log(formatDtcgTokens(result));
      return;
    }
    if (args.initDesign) {
      fs.writeFileSync(path.resolve(args.initDesign), formatDesignMd(result), 'utf8');
      console.log(`Wrote DESIGN.md to ${path.resolve(args.initDesign)}`);
      return;
    }

    const outJson = JSON.stringify(result, null, 2);
    if (args.out) {
      fs.writeFileSync(path.resolve(args.out), outJson, 'utf8');
      console.log(`Saved DNA JSON to ${path.resolve(args.out)}`);
    } else {
      console.log(outJson);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(`extract-dna error: ${err.message}`);
  process.exit(1);
});
