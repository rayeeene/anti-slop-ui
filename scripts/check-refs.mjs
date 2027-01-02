#!/usr/bin/env node
/**
 * scripts/check-refs.mjs (v1.1.5) - Validates reference corpus hygiene, Sources & Method,
 * evidence labels, INDEX.json parity, Visual Appendices, screenshot manifest, and README/package counts.
 * Usage: node scripts/check-refs.mjs [--json] [--version] [--help]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { TOOL_VERSION, SCHEMA_VERSION } from '../config/thresholds.mjs';
import { parseCliArgs, handleCliError } from './lib/cli-args.mjs';
import { checkManifest } from './capture-refs.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const USAGE = 'Usage: node scripts/check-refs.mjs [--json] [--version] [--help]';

export function checkRefs(rootDir = ROOT) {
  const errors = [];
  const warnings = [];
  const refsDir = path.join(rootDir, 'references');
  const refFiles = fs.readdirSync(refsDir).filter((f) => /^\d{2}-.*\.md$/.test(f)).sort();

  const labelRe = /\b(measured|observed snapshot|house preference)\b/i;
  const dateRe = /\b20\d{2}-\d{2}-\d{2}\b/;
  const urlRe = /https?:\/\/[^\s)>"']+/g;

  const refStats = [];
  for (const file of refFiles) {
    const abs = path.join(refsDir, file);
    const body = fs.readFileSync(abs, 'utf8');
    const smMatch = body.match(/##\s+Sources\s*&\s*Method([\s\S]*)$/i);
    if (!smMatch) {
      errors.push(`${file}: missing "## Sources & Method" section.`);
      continue;
    }
    const sm = smMatch[1];
    const urls = sm.match(urlRe) || [];
    const hasDate = dateRe.test(sm);
    const hasLabel = labelRe.test(sm);
    const pureHousePref = /\bhouse preference\b/i.test(sm) && /no external/i.test(sm);

    if (urls.length === 0 && !pureHousePref) {
      errors.push(`${file}: "## Sources & Method" has 0 URLs and no pure house-preference justification.`);
    }
    if (!hasDate) {
      errors.push(`${file}: "## Sources & Method" missing access date (YYYY-MM-DD).`);
    }
    if (!hasLabel) {
      errors.push(`${file}: "## Sources & Method" missing evidence label (measured / observed snapshot / house preference).`);
    }

    const num = parseInt(file.slice(0, 2), 10);
    if ([8, 9, 10, 11, 13, 14, 15].includes(num) && !/##\s+Visual Appendix/i.test(body)) {
      errors.push(`${file}: visual-pattern reference missing "## Visual Appendix".`);
    }

    refStats.push({ file, lines: body.split(/\r?\n/).length, urls: urls.length, hasDate, hasLabel });
  }

  // Validate references/INDEX.json parity
  const indexPath = path.join(refsDir, 'INDEX.json');
  if (!fs.existsSync(indexPath)) {
    errors.push('Missing references/INDEX.json.');
  } else {
    try {
      const idx = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
      const indexedFiles = new Set((idx.references || []).map((r) => path.basename(r.file || '')));
      for (const f of refFiles) {
        if (!indexedFiles.has(f)) errors.push(`references/INDEX.json missing entry for ${f}.`);
      }
      for (const r of idx.references || []) {
        if (!fs.existsSync(path.join(rootDir, r.file))) {
          errors.push(`references/INDEX.json points to missing file: ${r.file}`);
        }
        const num = parseInt(path.basename(r.file).slice(0, 2), 10);
        if ([8, 9, 10, 11, 13, 14, 15].includes(num) && (!Array.isArray(r.visualAnchors) || r.visualAnchors.length === 0)) {
          errors.push(`references/INDEX.json entry ${r.id} must declare >= 1 visualAnchor.`);
        }
      }
    } catch (e) {
      errors.push(`Invalid references/INDEX.json: ${e.message}`);
    }
  }

  // Validate references/CONTRADICTIONS.md
  if (!fs.existsSync(path.join(refsDir, 'CONTRADICTIONS.md'))) {
    errors.push('Missing references/CONTRADICTIONS.md.');
  }

  // Validate screenshot manifest
  const manifestRes = checkManifest(path.join(refsDir, 'screenshots'), indexPath);
  if (!manifestRes.ok) {
    for (const e of manifestRes.errors) errors.push(`manifest: ${e}`);
  }

  // Validate README.md / package.json inventory counts match actual filesystem
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const readme = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf8');
  const modCount = fs.readdirSync(path.join(rootDir, 'templates', 'modules')).filter((f) => f.endsWith('.js')).length;
  const shaderCount = fs.readdirSync(path.join(rootDir, 'templates', 'shaders')).filter((f) => f.endsWith('.glsl')).length;
  const cat = JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'design-catalog.json'), 'utf8'));
  const totalBlueprints = cat.heroes.length + cat.livingEffects.length + cat.pricing.length + cat.footers.length + cat.microComponents.length;

  if (pkg.version !== TOOL_VERSION) {
    errors.push(`package.json version "${pkg.version}" != config/thresholds.mjs TOOL_VERSION "${TOOL_VERSION}".`);
  }
  if (!readme.includes(`${modCount} zero-dependency`) && !readme.includes(`**${modCount}** zero-dependency`) && !readme.includes(`${modCount} ES modules`)) {
    errors.push(`README.md does not accurately cite ${modCount} ES modules.`);
  }
  if (!readme.includes(`${shaderCount} GLSL`) && !readme.includes(`**${shaderCount}** GLSL`)) {
    errors.push(`README.md does not accurately cite ${shaderCount} GLSL shaders.`);
  }
  if (!readme.includes(`${refFiles.length} Cited References`) && !readme.includes(`${refFiles.length} References`) && !readme.includes(`${refFiles.length} references`)) {
    errors.push(`README.md does not accurately cite ${refFiles.length} references.`);
  }
  if (/\b(?:eliminates|single most complete|unbeatable)\b/i.test(readme)) {
    errors.push('README.md contains disallowed overclaim wording (eliminates / single most complete / unbeatable).');
  }
  if (!pkg.description.includes(`${refFiles.length} references`) && !pkg.description.includes(`${refFiles.length} cited references`)) {
    warnings.push(`package.json description should cite ${refFiles.length} references.`);
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    inventory: {
      references: refFiles.length,
      modules: modCount,
      shaders: shaderCount,
      themes: cat.themes.length,
      blueprints: totalBlueprints,
      catalogTotal: cat.themes.length + totalBlueprints,
      manifestEntries: manifestRes.entryCount,
      manifestImages: manifestRes.imageCount,
      captureRequired: manifestRes.captureRequiredCount,
    },
    refStats,
  };
}

function main() {
  const { flags } = parseCliArgs(process.argv.slice(2), { booleans: ['json'], maxPositionals: 0 });
  if (flags.help) { console.log(USAGE); process.exit(0); }
  if (flags.version) { console.log(`anti-slop-ui check-refs v${TOOL_VERSION} (schema ${SCHEMA_VERSION})`); process.exit(0); }
  const res = checkRefs(ROOT);
  if (flags.json) {
    console.log(JSON.stringify({ schemaVersion: SCHEMA_VERSION, tool: 'check-refs', toolVersion: TOOL_VERSION, ...res }, null, 2));
  } else if (res.ok) {
    console.log(`check-refs PASS: ${res.inventory.references} refs, ${res.inventory.modules} modules, ${res.inventory.shaders} shaders, ${res.inventory.catalogTotal} catalog entries, ${res.inventory.manifestImages} screenshots.`);
  } else {
    console.error(`check-refs FAIL (${res.errors.length} error(s)):`);
    for (const e of res.errors) console.error(`  - ${e}`);
  }
  process.exit(res.ok ? 0 : 1);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try { main(); }
  catch (err) { handleCliError(err, USAGE, 'check-refs'); }
}
