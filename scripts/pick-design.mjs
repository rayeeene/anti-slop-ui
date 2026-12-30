#!/usr/bin/env node
/**
 * pick-design.mjs - Randomized or seeded Theme & Template Mixer for anti-slop-ui.
 * Zero external dependencies. Picks 1 WCAG-AA-verified Theme + 1 Hero + 1 Living Effect
 * + 1 Pricing + 1 Footer + 3 Micro-Components + >= 3 Explicit Exclusions.
 *
 * Usage: node scripts/pick-design.mjs [--mode <operate|persuade|read|experience>] [--seed <str>] [--css] [--list] [--json] [--version] [--help]
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { TOOL_VERSION, SCHEMA_VERSION } from '../config/thresholds.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CATALOG_PATH = path.resolve(__dirname, '../config/design-catalog.json');

function parseArgs(argv) {
  const args = { mode: null, seed: null, css: false, list: false, json: false, help: false, version: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--version' || a === '-v') args.version = true;
    else if (a === '--css') args.css = true;
    else if (a === '--list') args.list = true;
    else if (a === '--json') args.json = true;
    else if (a === '--mode') args.mode = String(argv[++i] || '').toLowerCase();
    else if (a === '--seed') args.seed = String(argv[++i] || '');
  }
  return args;
}

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seedNum) {
  let t = seedNum >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRng(seedStr) {
  if (seedStr !== null && seedStr !== '') return mulberry32(hashSeed(seedStr));
  const buf = crypto.randomBytes(4);
  return mulberry32(buf.readUInt32LE(0));
}

function pickOne(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function pickMany(arr, count, rng) {
  const copy = [...arr];
  const out = [];
  while (out.length < Math.min(count, copy.length)) {
    const idx = Math.floor(rng() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

function filterByMode(items, mode) {
  if (!mode) return items;
  const matched = items.filter((item) => Array.isArray(item.modes) && item.modes.includes(mode));
  return matched.length > 0 ? matched : items;
}

function filterByModeAndPolarity(items, mode, polarity) {
  const byMode = filterByMode(items, mode);
  if (!polarity) return byMode;
  const matched = byMode.filter((item) => !Array.isArray(item.polarity) || item.polarity.includes(polarity));
  return matched.length > 0 ? matched : byMode;
}

function toCss(pick) {
  const { theme, hero, livingEffect, pricing, footer, microComponents, exclusions } = pick;
  const p = theme.palette;
  const comment = [
    `/* === ANTI-SLOP UI BLUEPRINT (mode=${pick.mode}, seed=${pick.seed}) ===`,
    ` * Theme:            ${theme.name} [${theme.id}] (polarity=${theme.polarity})`,
    ` * Font Pair:        ${theme.fontPair}`,
    ` * Chrome:           radius=${theme.radius} | btn=${theme.buttonStyle} | nav=${theme.navStyle}`,
    ` * Footer Style:     ${theme.footerStyle}`,
    ` * Hero:             ${hero.id} - ${hero.name}`,
    ` * Living Moment:    ${livingEffect.id} - ${livingEffect.name} [${livingEffect.moduleOrShader}]`,
    ` * Pricing:          ${pricing.id} - ${pricing.name}`,
    ` * Footer:           ${footer.id} - ${footer.name}`,
    ` * Micro-Components: ${microComponents.map((m) => `${m.id} (${m.name})`).join(', ')}`,
    ` * Exclusions (>=3): ${exclusions.join('; ')}`,
    ` * RULE: Strictly obey polarity, chrome, fontPair, and exclusions. Do not substitute dark-monolith defaults.`,
    ` */`,
  ].join('\n');
  const vars = `:root {\n  /* Theme: ${theme.name} (${theme.id}, ${theme.polarity}) */\n  --bg: ${p.bg};\n  --surface: ${p.surface};\n  --surface-subtle: ${p.surfaceSubtle};\n  --line: ${p.line};\n  --ink: ${p.ink};\n  --ink-muted: ${p.inkMuted};\n  --accent: ${p.accent};\n  --accent-ink: ${p.accentInk};\n  --radius-base: ${theme.radius};\n}`;
  return `${comment}\n${vars}`;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/pick-design.mjs [--mode <operate|persuade|read|experience>] [--seed <str>] [--css] [--list] [--json] [--version] [--help]');
    console.log('Randomizes or reproducibly seeds a WCAG-AA-verified theme, hero, living centerpiece, pricing, footer, and micro-components.');
    process.exit(0);
  }
  if (args.version) {
    console.log(`anti-slop-ui pick-design v${TOOL_VERSION} (schema ${SCHEMA_VERSION})`);
    process.exit(0);
  }

  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));

  if (args.list) {
    console.log(`\n=== ANTI-SLOP UI DESIGN CATALOG (v${TOOL_VERSION}) ===`);
    console.log(`Themes (${catalog.themes.length}):          ${catalog.themes.map((t) => t.id).join(', ')}`);
    console.log(`Heroes (${catalog.heroes.length}):          ${catalog.heroes.map((h) => h.id).join(', ')}`);
    console.log(`Living Effects (${catalog.livingEffects.length}):  ${catalog.livingEffects.map((e) => e.id).join(', ')}`);
    console.log(`Pricing (${catalog.pricing.length}):         ${catalog.pricing.map((p) => p.id).join(', ')}`);
    console.log(`Footers (${catalog.footers.length}):         ${catalog.footers.map((f) => f.id).join(', ')}`);
    console.log(`Micro-Components (${catalog.microComponents.length}): ${catalog.microComponents.map((m) => m.id).join(', ')}\n`);
    process.exit(0);
  }

  const validModes = ['operate', 'persuade', 'read', 'experience'];
  const mode = args.mode && validModes.includes(args.mode) ? args.mode : null;
  const rng = makeRng(args.seed);

  const theme = pickOne(filterByMode(catalog.themes, mode), rng);
  const polarity = theme.polarity || null;
  const hero = pickOne(filterByModeAndPolarity(catalog.heroes, mode, polarity), rng);
  const livingEffect = pickOne(filterByModeAndPolarity(catalog.livingEffects, mode, polarity), rng);
  const pricing = pickOne(filterByModeAndPolarity(catalog.pricing, mode, polarity), rng);
  const footer = pickOne(filterByModeAndPolarity(catalog.footers, mode, polarity), rng);
  const microComponents = pickMany(filterByModeAndPolarity(catalog.microComponents, mode, polarity), 3, rng);

  const result = {
    schemaVersion: SCHEMA_VERSION,
    tool: 'pick-design',
    toolVersion: TOOL_VERSION,
    mode: mode || 'any',
    seed: args.seed || 'random',
    theme,
    hero,
    livingEffect,
    pricing,
    footer,
    microComponents,
    exclusions: theme.exclusions,
  };

  if (args.css) {
    console.log(toCss(result));
    process.exit(0);
  }

  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  }

  console.log(`\n=== ANTI-SLOP UI DESIGN PICK (mode=${result.mode}, seed=${result.seed}) ===`);
  console.log(`Theme:            ${theme.name} [${theme.id}]`);
  console.log(`  Polarity:       ${theme.polarity || 'unspecified'}`);
  console.log(`  Palette:        bg=${theme.palette.bg} surface=${theme.palette.surface} ink=${theme.palette.ink} muted=${theme.palette.inkMuted} accent=${theme.palette.accent}`);
  console.log(`  Chrome:         radius=${theme.radius} | fonts=${theme.fontPair}`);
  console.log(`  Button/Nav/Ftr: ${theme.buttonStyle} | ${theme.navStyle} | ${theme.footerStyle}`);
  console.log(`Hero:             ${hero.id} - ${hero.name} (${hero.sourceUrl})`);
  console.log(`Living Moment:    ${livingEffect.id} - ${livingEffect.name} [${livingEffect.moduleOrShader}]`);
  console.log(`Pricing:          ${pricing.id} - ${pricing.name}`);
  console.log(`Footer:           ${footer.id} - ${footer.name}`);
  console.log(`Micro-Components: ${microComponents.map((m) => `${m.id} (${m.name})`).join(', ')}`);
  console.log(`Exclusions (>=3): ${theme.exclusions.join('; ')}`);
  console.log(`\nObey polarity, chrome, fontPair, and exclusions strictly. Run with --css for ready-to-paste :root tokens + blueprint.\n`);
}

main();
