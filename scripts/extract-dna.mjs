#!/usr/bin/env node
/**
 * extract-dna.mjs (v1.1.5) - Forensic Design DNA Extractor, Full Layout/Nav/Radii Anatomy,
 * Per-Target Section Screenshots & Manifest, Honest Multi-Reference Synthesis, Token Exporter & DESIGN.md Generator.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { TOOL_VERSION, SCHEMA_VERSION, MOTION, MOBILE_USER_AGENT } from '../config/thresholds.mjs';
import { parseCliArgs, handleCliError, CliUsageError } from './lib/cli-args.mjs';
import { VISIBILITY_HELPERS_FN } from './lib/visibility-dom.mjs';
import { getPngDimensions } from './lib/png-utils.mjs';

const USAGE =
  'Usage: node scripts/extract-dna.mjs <url-or-file> [url2 ...] [--out dna.json] [--json] [--tokens css|dtcg] [--init-design DESIGN.md] [--screenshot ref.png] [--shots-dir <dir>] [--shots full|sections|all] [--dpr <n>] [--shot-mobile] [--shot-max-sections <n>] [--primary <index>] [--pillars <pillar=idx,...>] [--wait-for <sel>] [--settle-ms <ms>] [--viewport <WxH>] [--allow-thin] [--version] [--help]';

export function parseArgs(argv) {
  const { flags, positionals } = parseCliArgs(argv, {
    booleans: ['json', 'allow-thin', 'shot-mobile'],
    values: ['out', 'tokens', 'init-design', 'screenshot', 'shots-dir', 'shots', 'dpr', 'shot-max-sections', 'primary', 'pillars', 'wait-for', 'settle-ms', 'viewport'],
  });
  const shotMode = flags.shots || (flags['shots-dir'] ? 'all' : null);
  if (shotMode && !['full', 'sections', 'all'].includes(shotMode)) {
    throw new CliUsageError(`Invalid --shots value "${shotMode}". Expected full, sections, or all.`);
  }
  return {
    targets: positionals,
    target: positionals[0] || null,
    out: flags.out,
    json: Boolean(flags.json),
    tokens: flags.tokens,
    initDesign: flags['init-design'],
    screenshot: flags.screenshot,
    shotsDir: flags['shots-dir'],
    shotsMode: shotMode || 'all',
    dpr: flags.dpr === null ? 2 : Math.max(1, Math.min(3, Number(flags.dpr) || 2)),
    shotMobile: Boolean(flags['shot-mobile'] || (flags['shots-dir'] && (shotMode === 'all' || shotMode === null))),
    shotMaxSections: flags['shot-max-sections'] === null ? 40 : Math.max(1, Number(flags['shot-max-sections']) || 40),
    primary: flags.primary === null ? 0 : Math.max(0, Number(flags.primary) || 0),
    pillars: parsePillarsArg(flags.pillars),
    waitFor: flags['wait-for'],
    settleMs: flags['settle-ms'] === null ? 0 : (Number(flags['settle-ms']) || 0),
    viewport: flags.viewport || '1440x900',
    allowThin: Boolean(flags['allow-thin']),
    help: Boolean(flags.help),
    version: Boolean(flags.version),
  };
}

function parsePillarsArg(raw) {
  if (!raw) return {};
  const map = {};
  for (const pair of String(raw).split(',')) {
    const [k, v] = pair.split('=').map((s) => s.trim());
    if (k && v !== undefined && Number.isFinite(Number(v))) {
      map[k.toLowerCase()] = Number(v);
    }
  }
  return map;
}

export function sanitizeSlug(raw, maxLen = 40) {
  const base = String(raw || 'target')
    .replace(/^https?:\/\//i, '')
    .replace(/^file:\/\//i, '')
    .replace(/\.[a-z0-9]{1,5}$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (base || 'target').slice(0, maxLen).replace(/-+$/g, '') || 'target';
}

export function parseFontStack(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const out = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (quote) {
      if (ch === quote && raw[i - 1] !== '\\') quote = null;
      cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === ',') {
      const tok = cur.trim();
      if (tok) out.push(tok);
      cur = '';
    } else {
      cur += ch;
    }
  }
  const last = cur.trim();
  if (last) out.push(last);
  return out;
}

function formatCssFontFamily(stackArr) {
  if (!Array.isArray(stackArr) || stackArr.length === 0) return 'Inter, system-ui, sans-serif';
  return stackArr.join(', ');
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
  const r = l.radiiByRole || {};
  const bh = dna.motion?.buttonHover || {};
  const sa = dna.motion?.scrollAnimations || {};
  const hoverParts = [];
  if (bh.bgChanged) hoverParts.push('bg');
  if (bh.colorChanged) hoverParts.push('color');
  if (bh.transformChanged) hoverParts.push('transform');
  if (bh.shadowChanged) hoverParts.push('shadow');
  if (bh.borderChanged) hoverParts.push('border');
  return [
    ` * Hero composition:          ${h.composition || 'unknown'} (italicSerifInH1=${Boolean(h.hasItalicSerifInH1)}, canvas=${Boolean(h.hasCanvas)})`,
    ` * Dark polarity flips:       ${Boolean(s.hasDarkPolarityFlip)} (map=${(s.polarityMap || []).join('>') || 'n/a'}, sep=${s.separatorStyle || 'n/a'}, padBlock=${s.medianPaddingBlockPx ?? 0}px)`,
    ` * Rounded section shoulders: ${Boolean(s.hasRoundedSectionShoulders)} (cardRadius=${s.cardRadius ?? 'null'})`,
    ` * Radii by role:             btn=${r.button ?? 'null'} pill=${r.pill ?? 'null'} card=${r.card ?? 'null'} input=${r.input ?? 'null'} sec=${r.section ?? 'null'}`,
    ` * Container max-width:       ${l.anatomy?.container?.maxWidthPx ?? 'null'}px (gutter=${l.anatomy?.container?.inlinePaddingPx ?? 'null'}px)`,
    ` * Media counts:              img=${m.imgCount ?? 0}, video=${m.videoCount ?? 0}, canvas=${m.canvasCount ?? 0}, svg=${m.svgCount ?? 0}`,
    ` * Primary button shape:      ${b.shape || 'unknown'} (radius=${b.primaryRadius ?? 'null'}, hover=${hoverParts.join('+') || 'none'}, dur=${bh.duration || 'n/a'})`,
    ` * Nav scroll morph:          ${Boolean(l.nav?.morphsOnScroll?.anyChanged)} (scrollTimelines=${sa.cssScrollTimelineCount ?? 0}, keyframes=${sa.keyframesCount ?? 0}, sticky=${sa.stickySectionCount ?? 0})`,
    ` * Footer polarity:           ${f.polarity || 'unknown'} (matchesCanvas=${Boolean(f.matchesCanvasPolarity)}, oversizedWordmark=${Boolean(f.hasOversizedWordmark)})`,
  ].join('\n');
}

function resolveSynthesisSites(dna, options = {}) {
  const sites = dna.sites;
  const primaryIdx = Math.min(sites.length - 1, Math.max(0, options.primary ?? dna.primaryIndex ?? 0));
  const pillars = { ...(dna.pillars || {}), ...(options.pillars || {}) };
  const idxFor = (pillar) => {
    const chosen = pillars[pillar];
    if (typeof chosen === 'number' && chosen >= 0 && chosen < sites.length) return chosen;
    return primaryIdx;
  };
  const paletteIdx = idxFor('palette');
  const typeIdx = idxFor('typography');
  const radiiIdx = idxFor('radii');
  const motionIdx = idxFor('motion');
  const layoutIdx = idxFor('layout');
  const usedIndices = new Set([paletteIdx, typeIdx, radiiIdx, motionIdx, layoutIdx]);
  return {
    primaryIdx,
    paletteIdx,
    typeIdx,
    radiiIdx,
    motionIdx,
    layoutIdx,
    isBlended: usedIndices.size >= 2,
    sites,
  };
}

export function formatCssTokens(dna, options = {}) {
  if (dna.mode === 'multi-reference') {
    const s = resolveSynthesisSites(dna, options);
    const palSrc = s.sites[s.paletteIdx];
    const typeSrc = s.sites[s.typeIdx];
    const radSrc = s.sites[s.radiiIdx];
    const motSrc = s.sites[s.motionIdx];
    const laySrc = s.sites[s.layoutIdx];
    const label = s.isBlended
      ? `Multi-Reference Token Synthesis (${dna.count} sites; blended by pillar)`
      : `Primary Reference Tokens (source: ${palSrc.source}; no pillar blend requested)`;
    const matrix = s.sites.map((st, idx) => ` * - [${idx}] ${st.source}: bg=${st.palette.canvasBgHex} (${st.palette.canvasPolarity}) hero=${st.layout.hero.composition} btn=${st.layout.buttons.shape} navMorph=${Boolean(st.layout.nav.morphsOnScroll?.anyChanged)} sep=${st.layout.sections.separatorStyle} footer=${st.layout.footer.polarity}`).join('\n');
    const dispStack = formatCssFontFamily(typeSrc.typography.h1?.fontStack || [typeSrc.typography.h1?.fontFamily || 'Inter', 'system-ui', 'sans-serif']);
    const bodyStack = formatCssFontFamily(typeSrc.typography.body?.fontStack || [typeSrc.typography.body?.fontFamily || 'Inter', 'system-ui', 'sans-serif']);
    return `/* Generated by anti-slop-ui extract-dna v${TOOL_VERSION} (${label})
${matrix}
 * PROVENANCE: palette=[${s.paletteIdx}] typography=[${s.typeIdx}] radii=[${s.radiiIdx}] motion=[${s.motionIdx}] layout=[${s.layoutIdx}]
 */
:root {
  --raw-canvas: ${palSrc.palette.canvasBgHex || '#FFFFFF'}; /* source: ${palSrc.source} */
  --raw-ink: ${palSrc.palette.bodyFgHex || '#111111'}; /* source: ${palSrc.source} */
  --raw-surface: ${palSrc.palette.surfaceHexes[0] || palSrc.palette.canvasBgHex || '#F4F4F0'}; /* source: ${palSrc.source} */
  --raw-accent: ${palSrc.palette.accentHexes[0] || '#1D4ED8'}; /* source: ${palSrc.source} */
  --color-bg: var(--raw-canvas);
  --color-surface: var(--raw-surface);
  --color-text: var(--raw-ink);
  --color-accent: var(--raw-accent);
  --font-display: ${dispStack}; /* source: ${typeSrc.source} */
  --font-body: ${bodyStack}; /* source: ${typeSrc.source} */
  --radius-button: ${radSrc.layout.radiiByRole.button || '8px'}; /* source: ${radSrc.source} */
  --radius-card: ${radSrc.layout.radiiByRole.card || '0px'}; /* source: ${radSrc.source} */
  --nav-height: ${laySrc.layout.nav.height || 56}px; /* source: ${laySrc.source} */
  --dur-cta: ${motSrc.motion.buttonTransition?.duration || '180ms'}; /* source: ${motSrc.source} */
}
`;
  }
  const p = dna.palette;
  const t = dna.typography;
  const dispStack = formatCssFontFamily(t.h1?.fontStack || [t.h1?.fontFamily || 'Inter', 'system-ui', 'sans-serif']);
  const bodyStack = formatCssFontFamily(t.body?.fontStack || [t.body?.fontFamily || 'Inter', 'system-ui', 'sans-serif']);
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
  --font-display: ${dispStack};
  --font-body: ${bodyStack};
  --text-h1: ${t.h1?.fontSize || '48px'};
  --text-body: ${t.body?.fontSize || '16px'};

  /* Anatomy */
  --container-max: ${dna.layout.anatomy?.container?.maxWidthPx || 1280}px;
  --nav-height: ${dna.layout.nav?.height || 56}px;
  --radius-button: ${dna.layout.radiiByRole?.button || '8px'};
  --radius-card: ${dna.layout.radiiByRole?.card || '0px'};

  /* Motion */
  --dur-nav: ${dna.motion.navLinkTransition || '0s'};
  --dur-cta: ${dna.motion.buttonTransition?.duration || '180ms'};
}
`;
}

export function formatDtcgTokens(dna, options = {}) {
  const isMulti = dna.mode === 'multi-reference';
  const s = isMulti ? resolveSynthesisSites(dna, options) : null;
  const palSrc = isMulti ? s.sites[s.paletteIdx] : dna;
  const typeSrc = isMulti ? s.sites[s.typeIdx] : dna;
  const radSrc = isMulti ? s.sites[s.radiiIdx] : dna;
  const laySrc = isMulti ? s.sites[s.layoutIdx] : dna;
  const accessedAt = new Date().toISOString().slice(0, 10);

  return JSON.stringify({
    $schema: 'https://www.designtokens.org/tr/drafts/format/',
    color: {
      canvas: { $type: 'color', $value: palSrc.palette.canvasBgHex || '#FFFFFF', $extensions: { source: palSrc.source, role: 'palette' } },
      surface: { $type: 'color', $value: palSrc.palette.surfaceHexes[0] || palSrc.palette.canvasBgHex || '#F4F4F0', $extensions: { source: palSrc.source, role: 'palette' } },
      text: { $type: 'color', $value: palSrc.palette.bodyFgHex || '#111111', $extensions: { source: palSrc.source, role: 'palette' } },
      accent: { $type: 'color', $value: palSrc.palette.accentHexes[0] || '#1D4ED8', $extensions: { source: palSrc.source, role: 'palette' } },
    },
    typography: {
      display: { $type: 'fontFamily', $value: typeSrc.typography.h1?.fontStack || [typeSrc.typography.h1?.fontFamily || 'Inter'], $extensions: { source: typeSrc.source, role: 'typography' } },
      body: { $type: 'fontFamily', $value: typeSrc.typography.body?.fontStack || [typeSrc.typography.body?.fontFamily || 'Inter'], $extensions: { source: typeSrc.source, role: 'typography' } },
      bodySize: { $type: 'dimension', $value: typeSrc.typography.body?.fontSize || '16px', $extensions: { source: typeSrc.source, role: 'typography' } },
      h1Size: { $type: 'dimension', $value: typeSrc.typography.h1?.fontSize || '48px', $extensions: { source: typeSrc.source, role: 'typography' } },
    },
    radius: {
      button: { $type: 'dimension', $value: radSrc.layout.radiiByRole?.button || '8px', $extensions: { source: radSrc.source, role: 'radii' } },
      card: { $type: 'dimension', $value: radSrc.layout.radiiByRole?.card || '0px', $extensions: { source: radSrc.source, role: 'radii' } },
    },
    layout: {
      navHeight: { $type: 'dimension', $value: `${laySrc.layout.nav?.height || 56}px`, $extensions: { source: laySrc.source, role: 'layout' } },
    },
    meta: {
      mode: isMulti ? (s.isBlended ? 'multi-reference-synthesis' : 'primary-reference-tokens') : 'single-reference-fidelity',
      primarySource: palSrc.source,
      sources: isMulti ? s.sites.map((x) => x.source) : [dna.source],
      accessedAt,
      toolVersion: TOOL_VERSION,
      confidence: palSrc.confidence,
    },
  }, null, 2);
}

export function buildGuaranteedExclusions(dna) {
  const l = dna.layout || {};
  const m = dna.media || {};
  const h = l.hero || {};
  const s = l.sections || {};
  const f = l.footer || {};
  const out = [];
  if (!s.hasDarkPolarityFlip) out.push('DO NOT add dark polarity-flip rooms (reference stays single-polarity).');
  if (!s.hasRoundedSectionShoulders) out.push('DO NOT add 28px-36px rounded section shoulders.');
  if (!h.hasItalicSerifInH1) out.push('DO NOT inject italic serif accent words into H1.');
  if ((m.canvasCount || 0) === 0) out.push('DO NOT add 3D/ASCII/particle canvases (reference has 0 canvases).');
  if (!f.hasOversizedWordmark) out.push('DO NOT add an oversized cropped footer wordmark.');
  if (f.matchesCanvasPolarity) out.push(`Keep footer polarity aligned with canvas (${f.polarity || 'same'}).`);
  if (!l.nav?.isFloatingPill) out.push('DO NOT substitute a floating pill navbar (match extracted nav chrome).');
  if (out.length < 3) out.push('TODO: add a domain-specific exclusion to reach at least 3 exclusions.');
  while (out.length < 3) {
    out.push('DO NOT add decorative hero eyebrow pills or ungrounded glow shadows (house preference).');
  }
  return out;
}

export function formatDesignMd(dna) {
  if (dna.mode === 'multi-reference') {
    const primary = dna.sites[0];
    const rows = dna.sites.map((s, idx) => `| [${idx}] \`${s.source}\` | \`${s.palette.canvasBgHex}\` (\`${s.palette.canvasPolarity}\`) | \`${s.layout.hero.composition}\` | \`${s.layout.buttons.shape}\` (\`${s.layout.buttons.primaryRadius}\`) | \`${Boolean(s.layout.nav.morphsOnScroll?.anyChanged)}\` | \`${s.layout.sections.separatorStyle}\` | \`${s.layout.footer.polarity}\` | \`${Boolean(s.motion?.smoothScroll)}\` | \`${s.media?.webglCount ?? 0}\` | \`${s.media?.bgPhotoCount ?? 0}\` |`).join('\n');
    const excl = buildGuaranteedExclusions(primary);
    const conflictLines = (dna.synthesis?.conflicts || []).map((c) => `- **${c.pillar}:** ${c.detail} (resolution: ${c.resolution})`).join('\n') || '- None detected automatically; verify manually.';
    return `# DESIGN.md (Multi-Reference Synthesis)

Generated by \`anti-slop-ui extract-dna v${TOOL_VERSION}\` across ${dna.count} references.

## Mode & Archetype
- **Mode:** TODO (choose one: Operate | Persuade | Read | Experience)
- **Workflow:** \`synthesis\` (Primary Spine: \`${primary.source}\`; assign Donor pillars explicitly below)
- **Explicit Exclusions (>= 3 required):**
${excl.slice(0, 5).map((line) => `  - ${line}`).join('\n')}

## Synthesis Blueprint
- **Design Thesis:** TODO (1-2 sentences describing the original world this product inhabits)
- **Primary Spine:** \`[0] ${primary.source}\` (governs layout, container, nav, and section rhythm)
- **Donors:** TODO (max 2 donors mapped to named pillars, e.g., typography from \`[1]\`)
- **Conflicts Detected:**
${conflictLines}

## Visual Anchors (Screenshot IDs)
${dna.sites.map((s, idx) => `- \`[${idx}] ${s.source}\`: ${s.screenshots?.captured ? `${s.screenshots.sections?.length || 0} section shots in manifest` : 'TODO: run with --shots-dir to capture every section'}`).join('\n')}

## Do Not Borrow
- No 1:1 layout cloning, copied wordmarks/logos, proprietary photography, verbatim copy, or unlicensed fonts.
- Reject at least 1 named pattern from every contributing reference (including the spine).

## Multi-Reference Pillar Matrix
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
  const rules = buildGuaranteedExclusions(dna);

  return `# DESIGN.md (Project Design Memory)

Generated by \`anti-slop-ui extract-dna v${TOOL_VERSION}\` from \`${dna.source}\` (confidence: ${dna.confidence}).

## Mode & Archetype
- **Mode:** TODO (choose one: Operate | Persuade | Read | Experience)
- **Archetype:** Match extracted reference composition (\`${h.composition || 'TODO'}\`)
- **Explicit Exclusions (>= 3 required):**
${rules.slice(0, 5).map((line) => `  - ${line}`).join('\n')}

## Synthesis Blueprint
- **Workflow:** \`fidelity\` (single primary reference)
- **Design Thesis:** TODO (1-2 sentences)
- **Original Signature Moves (>= 2 required):** TODO

## Visual Anchors (Screenshot IDs)
- \`${dna.source}\`: ${dna.screenshots?.captured ? `${dna.screenshots.sections?.length || 0} section shots captured` : 'TODO: run with --shots-dir to capture every section'}

## Do Not Borrow
- No copied logos, wordmarks, proprietary imagery, verbatim copy, or unlicensed fonts.

## Reference Fidelity Lock
- **Hero Composition:** \`${h.composition || 'unknown'}\` (align: \`${h.h1Align || 'left'}\`, canvas: \`${Boolean(h.hasCanvas)}\`, video: \`${Boolean(h.hasVideo)}\`, italicSerifInH1: \`${Boolean(h.hasItalicSerifInH1)}\`)
- **Section Polarity Map:** \`${(s.polarityMap || []).join(' -> ') || 'single'}\` (\`separator=${s.separatorStyle || 'n/a'}\`, \`padBlock=${s.medianPaddingBlockPx ?? 0}px\`, \`hasDarkPolarityFlip=${Boolean(s.hasDarkPolarityFlip)}\`, \`hasRoundedSectionShoulders=${Boolean(s.hasRoundedSectionShoulders)}\`)
- **Radii by Role:** \`btn=${r.button ?? 'null'}\`, \`pill=${r.pill ?? 'null'}\`, \`card=${r.card ?? 'null'}\`, \`input=${r.input ?? 'null'}\`, \`section=${r.section ?? 'null'}\`
- **Buttons & Hover:** \`${b.shape || 'unknown'}\` (\`${b.primaryRadius ?? 'null'}\`, \`${b.primaryHeight || 0}px\`, hover probed: \`${Boolean(dna.motion?.buttonHover?.probed)}\`, duration: \`${dna.motion?.buttonHover?.duration || 'n/a'}\`)
- **Footer:** \`${f.polarity || 'unknown'}\` (matchesCanvas: \`${Boolean(f.matchesCanvasPolarity)}\`, columns: \`${f.columnCount || 0}\`, oversizedWordmark: \`${Boolean(f.hasOversizedWordmark)}\`)
- **Media:** \`img=${m.imgCount ?? 0}\`, \`bgPhoto=${m.bgPhotoCount ?? 0}\`, \`video=${m.videoCount ?? 0}\`, \`canvas=${m.canvasCount ?? 0}\`, \`webgl=${m.webglCount ?? 0}\`, \`svg=${m.svgCount ?? 0}\`

## Extracted Tokens (sRGB Normalized)
- **Canvas:** \`${p.canvasBgHex || 'TODO'}\`
- **Surface:** \`${p.surfaceHexes[0] || 'TODO'}\`
- **Ink:** \`${p.bodyFgHex || 'TODO'}\`
- **Accent:** \`${p.accentHexes[0] || 'TODO'}\`
- **Display Font:** \`${formatCssFontFamily(t.h1?.fontStack || [t.h1?.fontFamily || 'TODO'])}\` (\`${t.h1?.fontSize || 'TODO'}\`, ratio \`${t.h1ToBodyRatio}x\`)
- **Body Font:** \`${formatCssFontFamily(t.body?.fontStack || [t.body?.fontFamily || 'TODO'])}\` (\`${t.body?.fontSize || 'TODO'}\`)

## Proof & Claims Policy
- Every metric, percentage, customer count, logo, certification, award, or testimonial MUST link to a real source via \`data-claim-source="https://..."\` OR be marked \`data-fictional="true"\` with a visible demo disclosure banner.

## Accessibility Decisions
- **Focus style:** Visible \`:focus-visible\` ring (>= 3:1 non-text contrast) on every interactive element.
- **Reduced motion:** Emulate \`prefers-reduced-motion: reduce\`; stop/disable infinite and scroll-driven animations.
- **Target size:** Minimum \`24x24\` CSS px (WCAG 2.5.8 AA); \`44x44\` CSS px advisory on mobile.
- **Reflow breakpoints:** \`1440\`, \`390\`, \`360\`, \`320\` px with zero inner text clipping.
`;
}

function sha256OfBuffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function writeShotFile(absPath, buf) {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, buf);
  const dims = getPngDimensions(buf);
  return {
    width: dims?.width || 0,
    height: dims?.height || 0,
    bytes: buf.length,
    sha256: sha256OfBuffer(buf),
  };
}

/**
 * Captures full-page, fold, nav, every top-level section, and footer at DPR 2x (plus optional mobile).
 */
export async function captureTargetScreenshots(page, targetIndex, targetRaw, finalUrl, title, anatomy, shotsDir, opts = {}) {
  const slug = sanitizeSlug(path.basename(targetRaw, path.extname(targetRaw)) || targetRaw);
  const folderName = `${targetIndex}-${slug}`;
  const targetDir = path.join(shotsDir, folderName);
  fs.mkdirSync(targetDir, { recursive: true });
  const mode = opts.shotsMode || 'all';
  const maxSections = opts.shotMaxSections || 40;
  const errors = [];
  const result = {
    target: targetRaw,
    targetIndex,
    slug: folderName,
    finalUrl,
    title,
    fullPageImage: null,
    foldImage: null,
    nav: null,
    sections: [],
    footer: null,
    errors,
  };

  const toRel = (abs) => path.relative(shotsDir, abs).replace(/\\/g, '/');

  // Scroll through to trigger lazy media
  await page.evaluate(async () => {
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const step = Math.max(400, Math.round(window.innerHeight * 0.8));
    for (let y = 0; y <= maxY; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 120));
  }).catch(() => {});

  if (mode === 'full' || mode === 'all') {
    try {
      const foldBuf = await page.screenshot({ fullPage: false, animations: 'disabled' });
      const foldAbs = path.join(targetDir, 'fold.png');
      result.foldImage = { image: toRel(foldAbs), ...writeShotFile(foldAbs, foldBuf) };
    } catch (e) { errors.push({ part: 'fold', error: e.message }); }

    try {
      const fullBuf = await page.screenshot({ fullPage: true, animations: 'disabled' });
      const fullAbs = path.join(targetDir, 'full.png');
      result.fullPageImage = { image: toRel(fullAbs), ...writeShotFile(fullAbs, fullBuf) };
    } catch (e) { errors.push({ part: 'full', error: e.message }); }
  }

  if (mode === 'sections' || mode === 'all') {
    // Capture primary nav
    if (anatomy?.nav?.selector) {
      try {
        const navLoc = page.locator(anatomy.nav.selector).first();
        if (await navLoc.isVisible().catch(() => false)) {
          const buf = await navLoc.screenshot({ animations: 'disabled', timeout: 8000 });
          const navAbs = path.join(targetDir, 'nav.png');
          result.nav = {
            selector: anatomy.nav.selector,
            bbox: anatomy.nav.bbox || null,
            image: toRel(navAbs),
            ...writeShotFile(navAbs, buf),
          };
        }
      } catch (e) {
        errors.push({ part: 'nav', selector: anatomy.nav.selector, error: e.message });
      }
    }

    // Capture top-level sections in visual order
    const secs = (anatomy?.sections || []).slice(0, maxSections);
    for (let i = 0; i < secs.length; i++) {
      const sec = secs[i];
      const num = String(i + 1).padStart(2, '0');
      const role = sanitizeSlug(sec.roleGuess || 'section', 24);
      const fileName = `${num}-${role}.png`;
      const abs = path.join(targetDir, fileName);
      const screenshotId = `${folderName}/${num}-${role}`;
      try {
        await page.evaluate((y) => window.scrollTo({ top: Math.max(0, y - 40), behavior: 'instant' }), sec.bbox.y);
        await page.waitForTimeout(90);
        const docMetrics = await page.evaluate(() => ({
          scrollY: window.scrollY,
          scrollX: window.scrollX,
          vw: window.innerWidth,
          vh: window.innerHeight,
        }));
        const clipX = Math.max(0, sec.bbox.x - docMetrics.scrollX);
        const clipY = Math.max(0, sec.bbox.y - docMetrics.scrollY);
        const clipW = Math.min(docMetrics.vw - clipX, Math.max(1, sec.bbox.width));
        const clipH = Math.min(docMetrics.vh - clipY, Math.max(1, sec.bbox.height));
        const buf = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
          clip: { x: Math.floor(clipX), y: Math.floor(clipY), width: Math.ceil(clipW), height: Math.ceil(clipH) },
        });
        const meta = writeShotFile(abs, buf);
        result.sections.push({
          index: i,
          screenshotId,
          roleGuess: sec.roleGuess,
          selector: sec.selector,
          bbox: sec.bbox,
          image: toRel(abs),
          headingText: sec.heading || null,
          notes: sec.separatorStyle || null,
          ...meta,
        });
        sec.screenshotId = screenshotId;
      } catch (e) {
        errors.push({ part: `section-${num}`, selector: sec.selector, error: e.message });
        result.sections.push({
          index: i,
          screenshotId: null,
          roleGuess: sec.roleGuess,
          selector: sec.selector,
          bbox: sec.bbox,
          image: null,
          error: e.message,
        });
      }
    }

    // Footer clip
    if (anatomy?.footer?.selector && anatomy.footer.bbox) {
      try {
        await page.evaluate((y) => window.scrollTo({ top: Math.max(0, y - 40), behavior: 'instant' }), anatomy.footer.bbox.y);
        await page.waitForTimeout(90);
        const dm = await page.evaluate(() => ({ scrollY: window.scrollY, vw: window.innerWidth, vh: window.innerHeight }));
        const clipY = Math.max(0, anatomy.footer.bbox.y - dm.scrollY);
        const clipH = Math.min(dm.vh - clipY, Math.max(1, anatomy.footer.bbox.height));
        const buf = await page.screenshot({
          fullPage: false,
          animations: 'disabled',
          clip: { x: 0, y: Math.floor(clipY), width: dm.vw, height: Math.ceil(clipH) },
        });
        const fAbs = path.join(targetDir, 'footer.png');
        result.footer = {
          selector: anatomy.footer.selector,
          bbox: anatomy.footer.bbox,
          image: toRel(fAbs),
          ...writeShotFile(fAbs, buf),
        };
      } catch (e) {
        errors.push({ part: 'footer', selector: anatomy.footer.selector, error: e.message });
      }
    }

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })).catch(() => {});
  }

  return result;
}

async function extractOne(browser, target, targetIndex, args, legacyShotPath = null) {
  const [vpW, vpH] = (args.viewport || '1440x900').split('x').map(Number);
  const url = resolveTarget(target);
  const dprForExtract = args.shotsDir ? args.dpr : 1;
  const ctx = await browser.newContext({ viewport: { width: vpW || 1440, height: vpH || 900 }, deviceScaleFactor: dprForExtract });
  const page = await ctx.newPage();

  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    if (resp && resp.status() >= 400) throw new Error(`HTTP ${resp.status()} returned for target: ${url}`);
    await page.waitForLoadState('load', { timeout: 15000 }).catch(() => {});
    if (args.waitFor) await page.waitForSelector(args.waitFor, { timeout: 6000 }).catch(() => {});
    await page.evaluate(() => document.fonts?.ready).catch(() => {});

    // Bounded hydration settle using effective visibility
    const start = Date.now();
    let lastLen = -1;
    let stable = 0;
    while (Date.now() - start < 3400) {
      const len = await page.evaluate((helpers) => {
        const fn = new Function(`${helpers}; return __getEffectivelyVisibleText(document.body || document.documentElement, { checkSrOnly: true, excludeAriaHidden: false });`);
        return fn().length;
      }, VISIBILITY_HELPERS_FN);
      if (len >= 80 && len === lastLen) { stable += 1; if (stable >= 2) break; }
      else stable = 0;
      lastLen = len;
      await page.waitForTimeout(350);
    }
    if (args.settleMs > 0) await page.waitForTimeout(args.settleMs);

    if (legacyShotPath) {
      await page.screenshot({ path: path.resolve(legacyShotPath), fullPage: false });
    }

    // Live scroll morph probe on the ranked visible primary nav
    const getVisibleNavSnapshot = async () => page.evaluate((helpers) => {
      const visApi = new Function(`${helpers}; return { isVis: __isEffectivelyVisible };`)();
      const cands = [...document.querySelectorAll('header, nav, [role="navigation"]')].filter((el) => {
        if (!visApi.isVis(el, { checkSrOnly: true, excludeAriaHidden: false })) return false;
        const r = el.getBoundingClientRect();
        return r.width >= window.innerWidth * 0.4 && r.height >= 28 && r.height <= 200;
      });
      if (!cands.length) return null;
      cands.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      const nav = cands[0];
      const cs = getComputedStyle(nav);
      return {
        height: Math.round(nav.getBoundingClientRect().height),
        bg: cs.backgroundColor,
        backdropFilter: cs.backdropFilter || cs.webkitBackdropFilter || 'none',
        borderBottomWidth: cs.borderBottomWidth,
      };
    }, VISIBILITY_HELPERS_FN);

    const navAtTop = await getVisibleNavSnapshot();
    await page.evaluate(() => window.scrollTo({ top: Math.min(650, Math.max(0, document.documentElement.scrollHeight - window.innerHeight)), behavior: 'instant' }));
    await page.waitForTimeout(220);
    const navScrolled = await getVisibleNavSnapshot();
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

    // Live primary CTA hover probe (preferring main/hero over nav buttons)
    let buttonHover = { probed: false, bgChanged: false, colorChanged: false, transformChanged: false, shadowChanged: false, borderChanged: false, duration: '0s', easing: 'ease' };
    try {
      const idx = await page.evaluate((helpers) => {
        const visApi = new Function(`${helpers}; return { isVis: __isEffectivelyVisible };`)();
        const els = [...document.querySelectorAll('main button, main a, button, a')];
        for (let i = 0; i < els.length; i++) {
          const el = els[i];
          if (el.closest('header, nav')) continue;
          if (!visApi.isVis(el, { checkSrOnly: true, excludeAriaHidden: false })) continue;
          const r = el.getBoundingClientRect();
          if (r.height < 28 || r.width < 60 || r.top < 0 || r.top > window.innerHeight) continue;
          const bg = getComputedStyle(el).backgroundColor;
          if (bg && bg !== 'transparent' && !/^rgba\(\s*0,\s*0,\s*0,\s*0\s*\)$/i.test(bg)) {
            return [...document.querySelectorAll('button, a')].indexOf(el);
          }
        }
        return -1;
      }, VISIBILITY_HELPERS_FN);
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
      }
    } catch {}

    const dna = await page.evaluate(({ helpers, maxSections }) => {
      const visApi = new Function(`${helpers}; return { parent: __parentAcrossShadow, isVis: __isEffectivelyVisible, getText: __getEffectivelyVisibleText };`)();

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

      const isVis = (el) => visApi.isVis(el, { checkSrOnly: true, excludeAriaHidden: false });
      const selOf = (el) => {
        if (!el || !el.tagName) return 'unknown';
        const tag = el.tagName.toLowerCase();
        if (el.id) return `${tag}#${el.id}`;
        const cls = typeof el.className === 'string' && el.className.trim()
          ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
          : '';
        return `${tag}${cls}`;
      };

      const cc = document.createElement('canvas');
      cc.width = 1; cc.height = 1;
      const cctx = cc.getContext('2d', { willReadFrequently: true });
      const toHex = (str, compositeBg = null) => {
        if (!str || str === 'transparent') return null;
        try {
          cctx.clearRect(0, 0, 1, 1);
          if (compositeBg) { cctx.fillStyle = compositeBg; cctx.fillRect(0, 0, 1, 1); }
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

      // Quote-aware font stack parser
      const splitFonts = (raw) => {
        if (!raw) return [];
        const out = [];
        let cur = '';
        let q = null;
        for (let i = 0; i < raw.length; i++) {
          const ch = raw[i];
          if (q) {
            if (ch === q && raw[i - 1] !== '\\') q = null;
            cur += ch;
          } else if (ch === '"' || ch === "'") {
            q = ch; cur += ch;
          } else if (ch === ',') {
            if (cur.trim()) out.push(cur.trim());
            cur = '';
          } else cur += ch;
        }
        if (cur.trim()) out.push(cur.trim());
        return out;
      };

      // Unit-preserving radius normalizer (NEVER turns 50% into 50px!)
      const normalizeRadius = (raw) => {
        if (!raw) return '0px';
        const s = String(raw).trim();
        const first = s.split(/\s+/)[0];
        if (!first) return '0px';
        if (/%$/.test(first)) {
          const v = parseFloat(first);
          return Number.isFinite(v) && v > 0 ? `${Math.round(v * 10) / 10}%` : '0px';
        }
        const n = parseFloat(first);
        if (!Number.isFinite(n) || n <= 0) return '0px';
        if (n >= 999) return '9999px';
        return `${Math.round(n * 10) / 10}px`;
      };
      const isPillRadius = (raw, hPx = 40) => {
        if (!raw) return false;
        if (/%$/.test(raw)) return parseFloat(raw) >= 50;
        const n = parseFloat(raw);
        return Number.isFinite(n) && (n >= 999 || (hPx > 0 && n >= hPx / 2 - 2));
      };
      const modeOf = (arr) => {
        if (!arr.length) return null;
        const counts = {};
        for (const v of arr) counts[v] = (counts[v] || 0) + 1;
        return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
      };
      const medianNum = (arr) => {
        if (!arr.length) return null;
        const s = [...arr].sort((a, b) => a - b);
        return s[Math.floor(s.length / 2)];
      };

      const fullText = visApi.getText(document.body || document.documentElement, { checkSrOnly: true, excludeAriaHidden: false });
      const h1El = all.find((el) => el.tagName === 'H1' && isVis(el));
      const h2El = all.find((el) => el.tagName === 'H2' && isVis(el));
      const h3El = all.find((el) => el.tagName === 'H3' && isVis(el));
      const bodyEl = all.find((el) => el.tagName === 'P' && isVis(el) && (el.textContent || '').trim().length >= 30);

      const readType = (el) => {
        if (!el) return null;
        const cs = getComputedStyle(el);
        const fontStack = splitFonts(cs.fontFamily);
        return {
          fontFamily: (fontStack[0] || '').replace(/^["']|["']$/g, '').trim(),
          fontStack,
          fontSize: cs.fontSize,
          lineHeight: cs.lineHeight,
          letterSpacing: cs.letterSpacing,
          fontWeight: cs.fontWeight,
          textTransform: cs.textTransform,
          colorHex: toHex(cs.color),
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
      const canvasPolarity = polarityOf(canvasBgHex);

      // Rank visible NAV candidates (ignore hidden, footer navs, breadcrumbs, sidebars, skip links)
      const navCandidates = all
        .filter((el) => (el.tagName === 'HEADER' || el.tagName === 'NAV' || el.getAttribute('role') === 'navigation') && isVis(el))
        .filter((el) => {
          if (el.closest('footer, aside')) return false;
          const aria = (el.getAttribute('aria-label') || '').toLowerCase();
          if (/breadcrumb|pagination|footer|skip/.test(aria)) return false;
          const r = el.getBoundingClientRect();
          return r.width >= 200 && r.height >= 24 && r.height <= 220;
        })
        .map((el) => {
          const r = el.getBoundingClientRect();
          const links = [...el.querySelectorAll('a')].filter((a) => isVis(a));
          let score = 0;
          if (el.tagName === 'HEADER') score += 30;
          if (r.top <= 40) score += 25;
          if (r.width >= window.innerWidth * 0.6) score += 20;
          score += Math.min(20, links.length * 4);
          if (el.querySelector('svg, img')) score += 10;
          return { el, r, linkCount: links.length, score };
        })
        .sort((a, b) => b.score - a.score);

      const navEntry = navCandidates[0] || null;
      const nav = navEntry ? navEntry.el : null;
      const navCs = nav ? getComputedStyle(nav) : null;
      const navRect = nav ? nav.getBoundingClientRect() : null;
      const navBgHex = nav ? (toHex(navCs.backgroundColor) || canvasBgHex) : canvasBgHex;
      const navLinks = nav ? [...nav.querySelectorAll('a')].filter((a) => isVis(a)) : [];
      const navLinkCs = navLinks[0] ? getComputedStyle(navLinks[0]) : null;
      const navCtas = nav ? [...nav.querySelectorAll('button, a')].filter((b) => isVis(b) && !/menu|close|toggle/i.test(b.getAttribute('aria-label') || '')) : [];
      const navIsFloatingPill = nav
        ? (parseFloat(normalizeRadius(navCs.borderRadius)) >= 20 && navRect.width < window.innerWidth * 0.92 && navRect.top >= 4)
        : false;

      // Footer (count direct column containers, not nested ULs)
      const footer = all.find((el) => el.tagName === 'FOOTER' && isVis(el));
      const footerBgHex = footer ? (toHex(getComputedStyle(footer).backgroundColor) || canvasBgHex) : canvasBgHex;
      const footerPolarity = polarityOf(footerBgHex);
      let footerColumns = 0;
      if (footer) {
        const directGrid = [...footer.querySelectorAll('div')].find((d) => {
          const cs = getComputedStyle(d);
          return cs.display === 'grid' && d.children.length >= 2;
        });
        if (directGrid) footerColumns = directGrid.children.length;
        else footerColumns = [...footer.querySelectorAll(':scope > ul, :scope > div > ul, :scope > nav > ul')].length || [...footer.children].length;
      }
      const footerOversizedWordmark = footer ? (
        [...footer.querySelectorAll('*')].some((el) => isVis(el) && parseFloat(getComputedStyle(el).fontSize) >= 72 && (el.textContent || '').trim().length >= 2) ||
        [...footer.querySelectorAll('svg')].some((svgEl) => {
          if (!isVis(svgEl)) return false;
          const r = svgEl.getBoundingClientRect();
          return r.width >= 260 && r.height >= 48;
        })
      ) : false;

      // Top-level sections in visual order (supports pages without <section>)
      const mainEl = all.find((el) => (el.tagName === 'MAIN' || el.getAttribute('role') === 'main') && isVis(el));
      let rawSections = [];
      if (mainEl) {
        rawSections = [...mainEl.querySelectorAll(':scope > section, :scope > [role="region"], :scope > article')].filter((el) => isVis(el) && el.getBoundingClientRect().height >= 80);
        if (rawSections.length === 0) {
          rawSections = [...mainEl.children].filter((el) => isVis(el) && el.getBoundingClientRect().height >= 120);
        }
      }
      if (rawSections.length === 0) {
        rawSections = all.filter((el) => el.tagName === 'SECTION' && isVis(el) && el.getBoundingClientRect().height >= 120);
      }

      const guessRole = (el, idx) => {
        const txt = ((el.id || '') + ' ' + (el.className || '') + ' ' + (el.getAttribute('aria-label') || '')).toLowerCase();
        const headingTxt = (el.querySelector('h1, h2')?.textContent || '').toLowerCase();
        if (el.querySelector('h1') || /hero/.test(txt) || idx === 0) return 'hero';
        if (/pricing|plan|tier/.test(txt + ' ' + headingTxt)) return 'pricing';
        if (/faq|question/.test(txt + ' ' + headingTxt)) return 'faq';
        if (/testimonial|review|quote/.test(txt + ' ' + headingTxt)) return 'testimonials';
        if (/metric|stat|number|kpi/.test(txt + ' ' + headingTxt)) return 'metrics';
        if (/logo|partner|customer/.test(txt + ' ' + headingTxt)) return 'logos';
        if (/cta|get started|start/.test(txt + ' ' + headingTxt)) return 'cta';
        if (/feature|capabilit/.test(txt + ' ' + headingTxt)) return 'features';
        if (/showcase|demo|product|preview/.test(txt + ' ' + headingTxt)) return 'showcase';
        return 'other';
      };

      const sectionsAnatomy = [];
      const polarityMap = [];
      const sectionPads = [];
      const sectionRadii = [];
      let hasRoundedSectionShoulders = false;
      let hasHairlineSectionBorder = false;

      rawSections.slice(0, maxSections).forEach((sec, idx) => {
        const r = sec.getBoundingClientRect();
        const cs = getComputedStyle(sec);
        const secBg = toHex(cs.backgroundColor) || canvasBgHex;
        const pol = polarityOf(secBg);
        if (polarityMap[polarityMap.length - 1] !== pol) polarityMap.push(pol);
        const pt = Math.round(parseFloat(cs.paddingTop) || 0);
        const pb = Math.round(parseFloat(cs.paddingBottom) || 0);
        const pl = Math.round(parseFloat(cs.paddingLeft) || 0);
        const pr = Math.round(parseFloat(cs.paddingRight) || 0);
        if (pt + pb > 0) sectionPads.push(Math.round((pt + pb) / 2));
        const tl = parseFloat(cs.borderTopLeftRadius) || 0;
        const tr = parseFloat(cs.borderTopRightRadius) || 0;
        const rad = normalizeRadius(cs.borderTopLeftRadius);
        sectionRadii.push(rad);
        if ((tl >= 20 || tr >= 20) && r.width >= window.innerWidth * 0.85) hasRoundedSectionShoulders = true;
        if (parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderBottomWidth) > 0) hasHairlineSectionBorder = true;

        const mediaTypes = [];
        if (sec.querySelector('img')) mediaTypes.push('img');
        if (sec.querySelector('video')) mediaTypes.push('video');
        if (sec.querySelector('canvas')) mediaTypes.push('canvas');
        if (sec.querySelector('svg')) mediaTypes.push('svg');

        const innerGrid = [...sec.querySelectorAll('div')].find((d) => isVis(d) && getComputedStyle(d).display === 'grid');
        const cols = innerGrid ? getComputedStyle(innerGrid).gridTemplateColumns.split(' ').filter((tok) => tok && tok !== 'none').length : 1;

        sectionsAnatomy.push({
          index: idx,
          roleGuess: guessRole(sec, idx),
          selector: selOf(sec),
          bbox: { x: Math.round(r.left + window.scrollX), y: Math.round(r.top + window.scrollY), width: Math.round(r.width), height: Math.round(r.height) },
          padding: { top: pt, right: pr, bottom: pb, left: pl },
          marginBlock: Math.round(parseFloat(cs.marginTop) || 0),
          backgroundHex: secBg,
          polarity: pol,
          separatorStyle: (tl >= 20 || tr >= 20) ? 'rounded-slab' : (parseFloat(cs.borderTopWidth) > 0 ? 'hairline-border' : 'whitespace-step'),
          radius: rad,
          layout: { display: cs.display, columns: cols, direction: cs.flexDirection || null },
          hasMedia: mediaTypes.length > 0,
          mediaTypes,
          heading: (sec.querySelector('h1, h2, h3')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80) || null,
          eyebrow: (sec.querySelector('[class*="eyebrow"], [class*="kicker"], [class*="label"]')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) || null,
          ctaText: (sec.querySelector('button, a[class*="btn"]')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) || null,
          screenshotId: null,
        });
      });

      if (polarityMap.length === 0) polarityMap.push(canvasPolarity);
      const hasDarkPolarityFlip = canvasPolarity === 'light' ? polarityMap.includes('dark') : polarityMap.includes('light');
      const medianPaddingBlockPx = medianNum(sectionPads) || 0;
      const separatorStyle = hasRoundedSectionShoulders
        ? 'rounded-slab'
        : hasDarkPolarityFlip
          ? 'polarity-flip'
          : hasHairlineSectionBorder
            ? 'hairline-border'
            : 'whitespace-step';

      // Hero region: prefer the region containing visible <h1>
      let hero = null;
      if (h1El) {
        hero = h1El.closest('section, [role="region"], article, header') || rawSections[0] || h1El.parentElement;
      } else {
        hero = rawSections[0] || null;
      }
      const heroRect = hero ? hero.getBoundingClientRect() : null;
      const h1Rect = h1El ? h1El.getBoundingClientRect() : null;
      const heroMedias = hero ? [...hero.querySelectorAll('img, video, canvas, picture')].filter((el) => isVis(el) && el.getBoundingClientRect().width >= 180 && el.getBoundingClientRect().height >= 120) : [];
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
        const centeredText = h1Align === 'center' || (Math.abs(h1Center - window.innerWidth / 2) < 60 && h1Rect.width < window.innerWidth * 0.72);
        const rightMedia = heroMedias.find((el) => {
          const r = el.getBoundingClientRect();
          return r.left > h1Rect.left + h1Rect.width * 0.55 && r.width < window.innerWidth * 0.65 && r.top < h1Rect.bottom + 80 && r.bottom > h1Rect.top - 40;
        });
        const belowMedia = heroMedias.find((el) => {
          const r = el.getBoundingClientRect();
          return r.top >= h1Rect.bottom - 20 && r.width >= window.innerWidth * 0.55;
        });
        if (rightMedia) heroComposition = 'split-2col';
        else if (belowMedia) heroComposition = 'stacked-over-media';
        else if (heroMedias.some((el) => el.getBoundingClientRect().width >= window.innerWidth * 0.75)) heroComposition = 'editorial-photo';
        else if (centeredText) heroComposition = 'centered';
      }

      // Rank primary CTA candidates (PREFER main/hero CTAs over nav Sign-in pills!)
      const btnCandidates = all
        .filter((el) => ['BUTTON', 'A'].includes(el.tagName) && isVis(el))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.height >= 28 && r.width >= 56;
        })
        .map((el) => {
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          const bg = toHex(cs.backgroundColor);
          const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
          const inNav = Boolean(el.closest('header, nav'));
          const inMain = Boolean(el.closest('main'));
          const inHero = Boolean(hero && hero.contains(el));
          const isAuthToggle = /^(sign\s*in|log\s*in|login|menu|close|lang|en|fr|theme)$/i.test(txt);
          let score = 0;
          if (inHero) score += 45;
          else if (inMain) score += 30;
          if (!inNav) score += 20;
          if (bg && bg !== canvasBgHex) score += 25;
          if (isChromaticHex(bg)) score += 15;
          if (isAuthToggle) score -= 40;
          if (el.tagName === 'BUTTON' || parseFloat(cs.paddingLeft) >= 10) score += 10;
          return { el, cs, r, bg, fg: toHex(cs.color), txt, inNav, score };
        })
        .sort((a, b) => b.score - a.score);

      const primaryBtnInfo = btnCandidates[0] || null;
      const primaryRadius = primaryBtnInfo ? normalizeRadius(primaryBtnInfo.cs.borderRadius) : null;
      const buttonShape = primaryBtnInfo
        ? (isPillRadius(primaryRadius, primaryBtnInfo.r.height) ? 'pill' : (parseFloat(primaryRadius) <= 2 ? 'sharp' : 'rounded'))
        : 'unknown';

      // Role-separated radii (card radius NEVER falls back to pill/nav radii!)
      const cardNodes = all.filter((el) => isVis(el) && !el.closest('header, nav')).filter((el) => {
        if (['ARTICLE', 'FIGURE'].includes(el.tagName)) return true;
        if (typeof el.className === 'string' && /\bcard\b/i.test(el.className)) return true;
        return false;
      });
      const cardRadii = cardNodes.map((el) => normalizeRadius(getComputedStyle(el).borderRadius)).filter((r) => r && r !== '0px');
      const cardRadius = cardRadii.length ? modeOf(cardRadii) : null;

      const inputNodes = all.filter((el) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) && isVis(el));
      const inputRadii = inputNodes.map((el) => normalizeRadius(getComputedStyle(el).borderRadius));
      const pillRadii = all.filter((el) => ['BUTTON', 'A', 'SPAN'].includes(el.tagName) && isVis(el))
        .map((el) => {
          const r = el.getBoundingClientRect();
          const rad = normalizeRadius(getComputedStyle(el).borderRadius);
          return isPillRadius(rad, r.height) ? rad : null;
        })
        .filter(Boolean);

      const allRadii = [...new Set(
        all.filter((el) => isVis(el) && ['BUTTON', 'ARTICLE', 'INPUT', 'DIV', 'SPAN', 'FIGURE'].includes(el.tagName))
          .slice(0, 160)
          .map((el) => normalizeRadius(getComputedStyle(el).borderRadius))
          .filter((r) => r && r !== '0px')
      )].slice(0, 10);

      // Container anatomy
      const containerCandidates = all.filter((el) => isVis(el) && ['DIV', 'SECTION', 'MAIN'].includes(el.tagName)).filter((el) => {
        const cs = getComputedStyle(el);
        const mw = parseFloat(cs.maxWidth);
        return Number.isFinite(mw) && mw >= 600 && mw <= 1800;
      });
      const containerMaxW = containerCandidates.length ? modeOf(containerCandidates.map((el) => Math.round(parseFloat(getComputedStyle(el).maxWidth)))) : null;
      const containerGutter = containerCandidates[0] ? Math.round(parseFloat(getComputedStyle(containerCandidates[0]).paddingLeft) || 0) : null;

      // Surface, accent, border, shadow tokens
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
      const shadows = [...new Set(
        all.filter((el) => isVis(el)).slice(0, 120)
          .map((el) => getComputedStyle(el).boxShadow)
          .filter((s) => s && s !== 'none')
      )].slice(0, 6);

      const loadedFonts = [];
      if (document.fonts) {
        for (const f of document.fonts) {
          if (f.status === 'loaded') loadedFonts.push(`${f.family.replace(/["']/g, '')}:${f.weight}`);
        }
      }

      const gridColumnCounts = [...new Set(
        all.filter((el) => isVis(el) && getComputedStyle(el).display === 'grid')
          .slice(0, 60)
          .map((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter((tok) => tok && tok !== 'none').length)
          .filter((n) => n >= 2 && n <= 6)
      )].sort((a, b) => a - b);
      const hasDashboardSidebar = all.some((el) => el.tagName === 'ASIDE' && isVis(el) && el.getBoundingClientRect().width >= 160 && el.getBoundingClientRect().height >= 360);

      const menuTriggers = all.filter((el) => isVis(el) && (
        el.hasAttribute('aria-haspopup') ||
        (el.tagName === 'SUMMARY' && el.parentElement?.tagName === 'DETAILS') ||
        (nav && nav.contains(el) && el.hasAttribute('aria-expanded'))
      ));

      let cssScrollTimelineCount = 0;
      let keyframesCount = 0;
      const scanCss = (rules) => {
        for (const r of rules) {
          if (r.type === 7) keyframesCount += 1;
          if (r.style && r.style.cssText && /animation-timeline/i.test(r.style.cssText)) cssScrollTimelineCount += 1;
          if (r.cssRules && r.cssRules.length) scanCss(r.cssRules);
        }
      };
      for (const ss of document.styleSheets) {
        try { if (ss.cssRules) scanCss(ss.cssRules); } catch {}
      }
      const stickySectionCount = all.filter((el) => {
        if (!isVis(el) || /^(HEADER|NAV|ASIDE|THEAD|TH)$/.test(el.tagName)) return false;
        return getComputedStyle(el).position === 'sticky' && el.getBoundingClientRect().height >= window.innerHeight * 0.55;
      }).length;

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
        for (const m of bgImg.match(/url\(([^)]+)\)/gi) || []) {
          const clean = m.slice(4, -1).trim().replace(/^['"]|['"]$/g, '');
          if (clean && !/^data:/i.test(clean)) bgPhotoUrls.add(clean);
        }
      }

      const imgCount = all.filter((el) => el.tagName === 'IMG' && isVis(el)).length;
      const videoCount = all.filter((el) => el.tagName === 'VIDEO' && isVis(el)).length;
      const visibleCanvases = all.filter((el) => el.tagName === 'CANVAS' && isVis(el));
      const webglCount = visibleCanvases.filter((c) => {
        try { return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
      }).length;
      const svgCount = all.filter((el) => el.tagName && el.tagName.toUpperCase() === 'SVG' && isVis(el)).length;

      const listLink = navLinks[0] || all.find((el) => el.tagName === 'A' && isVis(el));
      const parseDurZero = (d) => !d || d.split(',').every((x) => parseFloat(x) === 0);
      const navDur = listLink ? getComputedStyle(listLink).transitionDuration : null;
      const btnDur = primaryBtnInfo ? primaryBtnInfo.cs.transitionDuration : null;
      const footerRect = footer ? footer.getBoundingClientRect() : null;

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
            h1ToNextGapPx: null,
            h2ToNextGapPx: null,
            hasMonoEyebrows: all.some((el) => isVis(el) && ['P', 'SPAN', 'DIV'].includes(el.tagName) && /mono/i.test(getComputedStyle(el).fontFamily) && getComputedStyle(el).textTransform === 'uppercase' && parseFloat(getComputedStyle(el).fontSize) <= 13),
          },
          anatomy: {
            method: 'computed-style',
            confidence: h1El && bodyEl ? 'high' : 'medium',
            roles: {
              h1: readType(h1El),
              h2: readType(h2El),
              h3: readType(h3El),
              body: readType(bodyEl),
            },
            h1ToBodyRatio: bodyPx > 0 ? Number((h1Px / bodyPx).toFixed(2)) : 0,
            loadedFonts: [...new Set(loadedFonts)].slice(0, 12),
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
          navHeight: navRect ? Math.round(navRect.height) : 0,
          heroHeight: heroRect ? Math.round(heroRect.height) : 0,
          footerHeight: footerRect ? Math.round(footerRect.height) : 0,
          radii: allRadii,
          radiiByRole: {
            button: primaryRadius,
            pill: pillRadii[0] || null,
            card: cardRadius,
            input: inputRadii.length ? modeOf(inputRadii) : null,
            section: modeOf(sectionRadii) || '0px',
          },
          nav: {
            height: navRect ? Math.round(navRect.height) : 0,
            position: navCs ? navCs.position : 'none',
            isFloatingPill: navIsFloatingPill,
            hasBottomBorder: navCs ? parseFloat(navCs.borderBottomWidth) > 0 : false,
            linkCount: navLinks.length,
            bgHex: navBgHex,
          },
          hero: {
            height: heroRect ? Math.round(heroRect.height) : 0,
            composition: heroComposition,
            h1Align,
            hasCanvas: hero ? Boolean(hero.querySelector('canvas')) : false,
            hasVideo: hero ? Boolean(hero.querySelector('video')) : false,
            hasLargeMedia: heroMedias.length > 0,
            hasItalicSerifInH1,
          },
          buttons: {
            shape: buttonShape,
            primaryRadius,
            primaryBgHex: primaryBtnInfo ? primaryBtnInfo.bg : null,
            primaryFgHex: primaryBtnInfo ? primaryBtnInfo.fg : null,
            primaryHeight: primaryBtnInfo ? Math.round(primaryBtnInfo.r.height) : 0,
            primaryPadding: primaryBtnInfo ? `${primaryBtnInfo.cs.paddingTop} ${primaryBtnInfo.cs.paddingRight}` : null,
            primaryText: primaryBtnInfo ? primaryBtnInfo.txt.slice(0, 40) : null,
          },
          sections: {
            count: sectionsAnatomy.length,
            polarityMap,
            hasDarkPolarityFlip,
            hasRoundedSectionShoulders,
            cardRadius,
            sectionRadius: modeOf(sectionRadii) || '0px',
            medianPaddingBlockPx,
            separatorStyle,
          },
          features: { gridColumnCounts, hasDashboardSidebar },
          menus: {
            triggerCount: menuTriggers.length,
            hasNavDropdowns: Boolean(nav && menuTriggers.some((el) => nav.contains(el))),
            sampleTriggerRadius: menuTriggers[0] ? normalizeRadius(getComputedStyle(menuTriggers[0]).borderRadius) : null,
          },
          footer: {
            height: footerRect ? Math.round(footerRect.height) : 0,
            bgHex: footerBgHex,
            polarity: footerPolarity,
            matchesCanvasPolarity: footerPolarity === canvasPolarity,
            columnCount: footerColumns,
            hasOversizedWordmark: footerOversizedWordmark,
          },
          anatomy: {
            container: {
              method: 'max-width-mode',
              confidence: containerMaxW ? 'high' : 'low',
              maxWidthPx: containerMaxW ? Number(containerMaxW) : null,
              inlinePaddingPx: containerGutter,
              isFullBleed: !containerMaxW,
            },
            nav: nav ? {
              method: 'ranked-visible-candidates',
              confidence: 'high',
              selector: selOf(nav),
              bbox: { x: Math.round(navRect.left + window.scrollX), y: Math.round(navRect.top + window.scrollY), width: Math.round(navRect.width), height: Math.round(navRect.height) },
              height: Math.round(navRect.height),
              position: navCs.position,
              bgHex: navBgHex,
              backdropFilter: navCs.backdropFilter || 'none',
              linkCount: navLinks.length,
              linkFontSize: navLinkCs?.fontSize || null,
              linkFontWeight: navLinkCs?.fontWeight || null,
              ctaCount: navCtas.length,
              candidatesCount: navCandidates.length,
              selectionReason: `highest-rank (score=${navEntry.score}, top=${Math.round(navRect.top)}px, visible=true)`,
            } : null,
            sections: sectionsAnatomy,
            sectionCount: sectionsAnatomy.length,
            omittedCount: Math.max(0, rawSections.length - sectionsAnatomy.length),
            buttons: {
              method: 'ranked-region-candidates',
              confidence: primaryBtnInfo ? 'high' : 'low',
              candidatesCount: btnCandidates.length,
              primary: primaryBtnInfo ? {
                text: primaryBtnInfo.txt.slice(0, 40),
                inNav: primaryBtnInfo.inNav,
                height: Math.round(primaryBtnInfo.r.height),
                radius: primaryRadius,
                bgHex: primaryBtnInfo.bg,
                fgHex: primaryBtnInfo.fg,
              } : null,
            },
            cards: {
              method: 'card-nodes-only',
              confidence: cardNodes.length ? 'high' : 'low',
              count: cardNodes.length,
              radius: cardRadius,
            },
            spacing: {
              method: 'median-computed',
              confidence: sectionPads.length ? 'medium' : 'low',
              medianSectionPaddingBlockPx: medianPaddingBlockPx,
              containerInlinePaddingPx: containerGutter,
            },
            elevation: {
              method: 'computed-box-shadow',
              confidence: shadows.length ? 'medium' : 'low',
              shadowTokens: shadows,
            },
            footer: footer ? {
              selector: selOf(footer),
              bbox: { x: Math.round(footerRect.left + window.scrollX), y: Math.round(footerRect.top + window.scrollY), width: Math.round(footerRect.width), height: Math.round(footerRect.height) },
              polarity: footerPolarity,
              columnCount: footerColumns,
            } : null,
          },
        },
        media: {
          imgCount,
          bgPhotoCount: bgPhotoUrls.size,
          videoCount,
          canvasCount: visibleCanvases.length,
          webglCount,
          svgCount,
        },
        motion: {
          navLinkTransition: navDur,
          buttonTransition: primaryBtnInfo ? { duration: btnDur, easing: primaryBtnInfo.cs.transitionTimingFunction } : null,
          hoverSpeedSplit: parseDurZero(navDur) && !parseDurZero(btnDur),
          smoothScroll,
          scrollAnimations: { cssScrollTimelineCount, keyframesCount, stickySectionCount },
        },
      };
    }, { helpers: VISIBILITY_HELPERS_FN, maxSections: args.shotMaxSections });

    dna.layout.nav.morphsOnScroll = morphsOnScroll;
    dna.motion.buttonHover = buttonHover;

    let screenshots = { captured: false, reason: 'pass --shots-dir <dir> to capture 2x section screenshots' };
    if (args.shotsDir) {
      const shotsAbs = path.resolve(args.shotsDir);
      screenshots = {
        captured: true,
        ...(await captureTargetScreenshots(
          page,
          targetIndex,
          target,
          page.url(),
          dna.meta.title,
          dna.layout.anatomy,
          shotsAbs,
          { shotsMode: args.shotsMode, shotMaxSections: args.shotMaxSections }
        )),
      };
      if (args.shotMobile) {
        const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: args.dpr, isMobile: true, hasTouch: true, userAgent: MOBILE_USER_AGENT });
        try {
          const mp = await mCtx.newPage();
          await mp.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
          await mp.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
          await mp.waitForTimeout(250);
          const mDir = path.join(shotsAbs, screenshots.slug, 'mobile');
          fs.mkdirSync(mDir, { recursive: true });
          const mFoldBuf = await mp.screenshot({ fullPage: false, animations: 'disabled' });
          const mFoldAbs = path.join(mDir, 'fold.png');
          screenshots.mobileFoldImage = { image: path.relative(shotsAbs, mFoldAbs).replace(/\\/g, '/'), ...writeShotFile(mFoldAbs, mFoldBuf) };
        } catch (e) {
          screenshots.errors.push({ part: 'mobile-fold', error: e.message });
        } finally {
          await mCtx.close();
        }
      }
    }

    const isThin = dna.meta.textLength < MOTION.minContentChars && !dna.typography.h1;
    const confidence = isThin ? 'low' : (dna.typography.h1 && dna.palette.surfaceHexes.length > 0 ? 'high' : 'medium');
    const warnings = [];
    if (isThin) warnings.push(`Thin or empty page (${dna.meta.textLength} chars, no visible h1).`);
    if (dna.layout.radiiByRole.card === null) warnings.push('No card-like elements found; radiiByRole.card is null.');

    return {
      schemaVersion: SCHEMA_VERSION,
      tool: 'extract-dna',
      toolVersion: TOOL_VERSION,
      source: target,
      confidence,
      warnings,
      screenshots,
      ...dna,
    };
  } finally {
    await ctx.close();
  }
}

function buildMultiSynthesis(sites, opts = {}) {
  const conflicts = [];
  const polarities = [...new Set(sites.map((s) => s.palette.canvasPolarity))];
  if (polarities.length > 1) {
    conflicts.push({ pillar: 'palette-polarity', detail: `Conflicting canvas polarities: ${polarities.join(' vs ')}`, resolution: `Follow primary spine [${opts.primary || 0}] polarity unless explicit section flip.` });
  }
  const shapes = [...new Set(sites.map((s) => s.layout.buttons.shape))];
  if (shapes.length > 1) {
    conflicts.push({ pillar: 'button-shape', detail: `Conflicting button shapes: ${shapes.join(' vs ')}`, resolution: 'Pick one primary button geometry from spine or assigned radii donor; never average.' });
  }
  const heroes = [...new Set(sites.map((s) => s.layout.hero.composition))];
  if (heroes.length > 1) {
    conflicts.push({ pillar: 'hero-composition', detail: `Conflicting hero compositions: ${heroes.join(' vs ')}`, resolution: `Use primary spine [${opts.primary || 0}] hero composition.` });
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    tool: 'extract-dna',
    toolVersion: TOOL_VERSION,
    mode: 'multi-reference',
    count: sites.length,
    primaryIndex: opts.primary || 0,
    pillars: opts.pillars || {},
    sites,
    screenshots: opts.shotsDir ? {
      captured: true,
      manifestPath: path.join(path.resolve(opts.shotsDir), 'manifest.json'),
      targets: sites.map((s) => s.screenshots),
    } : { captured: false, reason: 'pass --shots-dir <dir> to capture 2x section screenshots' },
    synthesis: {
      paletteOptions: sites.map((s) => ({ source: s.source, bg: s.palette.canvasBgHex, polarity: s.palette.canvasPolarity, accent: s.palette.accentHexes[0] || null })),
      typographyOptions: sites.map((s) => ({ source: s.source, h1: s.typography.h1?.fontFamily, h1Size: s.typography.h1?.fontSize, ratio: s.typography.h1ToBodyRatio })),
      navPatterns: sites.map((s) => ({ source: s.source, height: s.layout.nav.height, floatingPill: s.layout.nav.isFloatingPill, morphsOnScroll: Boolean(s.layout.nav.morphsOnScroll?.anyChanged) })),
      heroCompositions: heroes,
      buttonAnimations: sites.map((s) => ({ source: s.source, shape: s.layout.buttons.shape, radius: s.layout.buttons.primaryRadius, hover: s.motion.buttonHover })),
      scrollBehaviors: sites.map((s) => ({ source: s.source, smoothScroll: Boolean(s.motion?.smoothScroll), ...s.motion.scrollAnimations })),
      mediaSummary: sites.map((s) => ({ source: s.source, img: s.media?.imgCount ?? 0, bgPhoto: s.media?.bgPhotoCount ?? 0, canvas: s.media?.canvasCount ?? 0, webgl: s.media?.webglCount ?? 0 })),
      sectionSeparators: [...new Set(sites.map((s) => s.layout.sections.separatorStyle))],
      footerPatterns: sites.map((s) => ({ source: s.source, polarity: s.layout.footer.polarity, height: s.layout.footer.height, oversizedWordmark: s.layout.footer.hasOversizedWordmark })),
      conflicts,
      recommendedSpine: sites[opts.primary || 0]?.source || null,
    },
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(USAGE);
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
      const legacyShot = i === 0 ? args.screenshot : null;
      sites.push(await extractOne(browser, args.targets[i], i, args, legacyShot));
    }

    if (args.shotsDir) {
      const shotsAbs = path.resolve(args.shotsDir);
      fs.mkdirSync(shotsAbs, { recursive: true });
      const manifest = {
        schemaVersion: SCHEMA_VERSION,
        tool: 'extract-dna',
        toolVersion: TOOL_VERSION,
        generatedAt: new Date().toISOString(),
        viewport: args.viewport,
        dpr: args.dpr,
        targets: sites.map((s) => s.screenshots),
      };
      fs.writeFileSync(path.join(shotsAbs, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
    }

    const result = sites.length === 1
      ? sites[0]
      : buildMultiSynthesis(sites, { primary: args.primary, pillars: args.pillars, shotsDir: args.shotsDir });

    // Refuse thin/blank pages across ALL targets (single OR multi-reference) unless --allow-thin
    const thinSites = sites.filter((s) => s.meta.textLength < MOTION.minContentChars && !s.typography.h1);
    if ((args.tokens || args.initDesign) && thinSites.length > 0 && !args.allowThin) {
      console.error(`Refusing to emit tokens/DESIGN.md: ${thinSites.length}/${sites.length} target(s) are thin or blank (${thinSites.map((s) => s.source).join(', ')}). Pass --allow-thin to override.`);
      process.exit(1);
    }

    if (args.tokens === 'css') {
      console.log(formatCssTokens(result, { primary: args.primary, pillars: args.pillars }));
      return;
    }
    if (args.tokens === 'dtcg') {
      console.log(formatDtcgTokens(result, { primary: args.primary, pillars: args.pillars }));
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

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main().catch((err) => handleCliError(err, USAGE, 'extract-dna'));
}
