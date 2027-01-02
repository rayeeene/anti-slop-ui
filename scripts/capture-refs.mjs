#!/usr/bin/env node
/**
 * capture-refs.mjs (v1.1.5) - Reference Screenshot Capture, Manifest & Static Contact-Sheet Gallery Builder.
 * Reads references/INDEX.json visualAnchors (or explicit URLs/files) and captures 2x section shots.
 * Usage: node scripts/capture-refs.mjs [url...] [--refs id1,id2] [--all-refs] [--out references/screenshots] [--viewport 1440x900] [--mobile] [--dpr 2] [--max-pages N] [--max-sections N] [--timeout ms] [--refresh] [--dry-run] [--check] [--json] [--version] [--help]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { TOOL_VERSION, SCHEMA_VERSION } from '../config/thresholds.mjs';
import { parseCliArgs, handleCliError } from './lib/cli-args.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const REF_INDEX_PATH = path.join(ROOT, 'references', 'INDEX.json');
const DEFAULT_OUT = path.join(ROOT, 'references', 'screenshots');
const USAGE =
  'Usage: node scripts/capture-refs.mjs [url...] [--refs id1,id2] [--all-refs] [--out references/screenshots] [--viewport 1440x900] [--mobile] [--dpr 2] [--max-pages N] [--max-sections N] [--timeout ms] [--refresh] [--dry-run] [--check] [--json] [--version] [--help]';

export function parseArgs(argv) {
  const { flags, positionals } = parseCliArgs(argv, {
    booleans: ['all-refs', 'mobile', 'refresh', 'dry-run', 'check', 'json'],
    values: ['refs', 'out', 'viewport', 'dpr', 'max-pages', 'max-sections', 'timeout'],
  });
  return {
    urls: positionals,
    refs: flags.refs ? String(flags.refs).split(',').map((s) => s.trim()).filter(Boolean) : [],
    allRefs: Boolean(flags['all-refs']),
    out: flags.out || DEFAULT_OUT,
    viewport: flags.viewport || '1440x900',
    mobile: Boolean(flags.mobile),
    dpr: flags.dpr === null ? 2 : Math.max(1, Math.min(3, Number(flags.dpr) || 2)),
    maxPages: flags['max-pages'] === null ? 25 : Math.max(1, Number(flags['max-pages']) || 25),
    maxSections: flags['max-sections'] === null ? 40 : Math.max(1, Number(flags['max-sections']) || 40),
    timeout: flags.timeout === null ? 45000 : Math.max(5000, Number(flags.timeout) || 45000),
    refresh: Boolean(flags.refresh),
    dryRun: Boolean(flags['dry-run']),
    check: Boolean(flags.check),
    json: Boolean(flags.json),
    help: Boolean(flags.help),
    version: Boolean(flags.version),
  };
}

export function checkManifest(outDir = DEFAULT_OUT, refIndexPath = REF_INDEX_PATH) {
  const errors = [];
  const manifestPath = path.join(outDir, 'INDEX.json');
  if (!fs.existsSync(manifestPath)) {
    return { ok: false, errors: [`Missing screenshot manifest: ${manifestPath}`], entryCount: 0, imageCount: 0, captureRequiredCount: 0 };
  }
  if (!fs.existsSync(refIndexPath)) {
    return { ok: false, errors: [`Missing reference index: ${refIndexPath}`], entryCount: 0, imageCount: 0, captureRequiredCount: 0 };
  }

  let manifest;
  let refIndex;
  try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')); }
  catch (e) { return { ok: false, errors: [`Invalid JSON in ${manifestPath}: ${e.message}`], entryCount: 0, imageCount: 0, captureRequiredCount: 0 }; }
  try { refIndex = JSON.parse(fs.readFileSync(refIndexPath, 'utf8')); }
  catch (e) { return { ok: false, errors: [`Invalid JSON in ${refIndexPath}: ${e.message}`], entryCount: 0, imageCount: 0, captureRequiredCount: 0 }; }

  const entriesByUrl = new Map();
  let imageCount = 0;
  let captureRequiredCount = 0;

  for (const entry of manifest.entries || []) {
    entriesByUrl.set(entry.url, entry);
    if (entry.captureRequired) {
      captureRequiredCount += 1;
      if (!entry.reason) errors.push(`Entry ${entry.url} marked captureRequired without reason.`);
      if (!entry.captureCommand) errors.push(`Entry ${entry.url} marked captureRequired without captureCommand.`);
      continue;
    }
    const imgs = [];
    if (entry.foldImage) imgs.push(entry.foldImage);
    if (entry.fullPageImage) imgs.push(entry.fullPageImage);
    if (entry.navImage) imgs.push(entry.navImage);
    if (entry.footerImage) imgs.push(entry.footerImage);
    for (const s of entry.sections || []) {
      if (s.image) imgs.push(s.image);
    }
    for (const rel of imgs) {
      const abs = path.join(outDir, rel);
      if (!fs.existsSync(abs)) {
        errors.push(`Missing screenshot image referenced by manifest: ${rel}`);
      } else if (fs.statSync(abs).size === 0) {
        errors.push(`Zero-byte screenshot image: ${rel}`);
      } else {
        imageCount += 1;
      }
    }
  }

  // Every visualAnchor declared in references/INDEX.json must have a manifest entry
  for (const ref of refIndex.references || []) {
    for (const anchor of ref.visualAnchors || []) {
      if (!entriesByUrl.has(anchor.url)) {
        errors.push(`visualAnchor missing from screenshot manifest: ${ref.id} -> ${anchor.url}`);
      }
    }
  }

  // Verify gallery exists and contains no broken local img src references
  const galleryPath = path.join(outDir, 'index.html');
  if (!fs.existsSync(galleryPath)) {
    errors.push(`Missing static gallery: ${galleryPath}`);
  } else {
    const html = fs.readFileSync(galleryPath, 'utf8');
    const srcMatches = [...html.matchAll(/src=["']([^"']+)["']/gi)];
    for (const m of srcMatches) {
      const src = m[1];
      if (/^https?:|^data:/i.test(src)) continue;
      const abs = path.join(outDir, src);
      if (!fs.existsSync(abs)) errors.push(`Broken gallery image link: ${src}`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    entryCount: (manifest.entries || []).length,
    imageCount,
    captureRequiredCount,
  };
}

export function buildGalleryHtml(manifest) {
  const cards = (manifest.entries || []).map((e) => {
    if (e.captureRequired) {
      return `<article class="card card-pending">
        <div class="meta"><strong>${escapeHtml(e.refId || 'external')}</strong> · captureRequired</div>
        <h3>${escapeHtml(e.title || e.url)}</h3>
        <p>${escapeHtml(e.reason || 'Capture on demand locally.')}</p>
        <code>${escapeHtml(e.captureCommand || '')}</code>
      </article>`;
    }
    const imgs = [];
    if (e.foldImage) imgs.push({ label: 'fold', src: e.foldImage });
    for (const s of e.sections || []) {
      if (s.image) imgs.push({ label: `${s.roleGuess || 'section'}`, src: s.image });
    }
    if (e.footerImage) imgs.push({ label: 'footer', src: e.footerImage });
    const imgHtml = imgs.map((im) => `<figure><img src="${escapeHtml(im.src)}" alt="${escapeHtml(im.label)}" loading="lazy" /><figcaption>${escapeHtml(im.label)}</figcaption></figure>`).join('\n');
    return `<article class="card">
      <div class="meta"><strong>${escapeHtml(e.refId || 'local')}</strong> · ${imgs.length} shots · ${escapeHtml(e.capturedAt || '')}</div>
      <h3>${escapeHtml(e.title || e.url)}</h3>
      <div class="grid">${imgHtml}</div>
    </article>`;
  }).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>anti-slop-ui Reference Screenshot Gallery</title>
  <style>
    body { margin: 0; padding: 32px; background: #F4F3EE; color: #14120B; font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; }
    header { max-width: 1280px; margin: 0 auto 28px; border-bottom: 1px solid rgba(20,18,11,0.14); padding-bottom: 16px; }
    h1 { margin: 0 0 6px; font-size: 28px; letter-spacing: -0.02em; }
    main { max-width: 1280px; margin: 0 auto; display: grid; gap: 20px; }
    .card { background: #FFFFFF; border: 1px solid rgba(20,18,11,0.12); border-radius: 12px; padding: 20px; }
    .card-pending { background: #FBFBF8; border-style: dashed; }
    .meta { font-family: ui-monospace, monospace; font-size: 12px; color: #57534E; margin-bottom: 6px; }
    h3 { margin: 0 0 12px; font-size: 16px; word-break: break-all; }
    code { display: block; padding: 8px 10px; background: #14120B; color: #F7F7F4; border-radius: 6px; font-size: 12px; overflow-x: auto; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; }
    figure { margin: 0; border: 1px solid rgba(20,18,11,0.1); border-radius: 8px; overflow: hidden; background: #F7F7F4; }
    figure img { display: block; width: 100%; height: auto; }
    figcaption { font-family: ui-monospace, monospace; font-size: 11px; padding: 6px 8px; color: #44403C; }
  </style>
</head>
<body>
  <header>
    <h1>Reference Screenshot Gallery</h1>
    <p>Generated by <code>capture-refs.mjs</code> (v${escapeHtml(TOOL_VERSION)}). MIT-licensed local specimens are committed; third-party URLs are marked <code>captureRequired</code> for on-demand local inspection.</p>
  </header>
  <main>
    ${cards}
  </main>
</body>
</html>
`;
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(USAGE);
    process.exit(0);
  }
  if (args.version) {
    console.log(`anti-slop-ui capture-refs v${TOOL_VERSION} (schema ${SCHEMA_VERSION})`);
    process.exit(0);
  }

  const outAbs = path.resolve(args.out);
  if (args.check) {
    const res = checkManifest(outAbs);
    if (args.json) console.log(JSON.stringify({ schemaVersion: SCHEMA_VERSION, tool: 'capture-refs', toolVersion: TOOL_VERSION, ...res }, null, 2));
    else if (res.ok) console.log(`capture-refs check PASS: ${res.entryCount} entries, ${res.imageCount} images verified, ${res.captureRequiredCount} captureRequired.`);
    else {
      console.error(`capture-refs check FAIL (${res.errors.length} error(s)):`);
      for (const e of res.errors) console.error(`  - ${e}`);
    }
    process.exit(res.ok ? 0 : 1);
  }

  const targets = [...args.urls];
  if ((args.allRefs || args.refs.length > 0) && fs.existsSync(REF_INDEX_PATH)) {
    const idx = JSON.parse(fs.readFileSync(REF_INDEX_PATH, 'utf8'));
    for (const ref of idx.references || []) {
      if (args.allRefs || args.refs.includes(ref.id)) {
        for (const a of ref.visualAnchors || []) {
          if (a.url) targets.push(a.url);
        }
      }
    }
  }
  const uniqueTargets = [...new Set(targets)].slice(0, args.maxPages);
  if (uniqueTargets.length === 0) {
    console.error('No URLs or --refs/--all-refs targets provided. Run with --help for usage.');
    process.exit(1);
  }

  if (args.dryRun) {
    const plan = {
      schemaVersion: SCHEMA_VERSION,
      tool: 'capture-refs',
      toolVersion: TOOL_VERSION,
      dryRun: true,
      outDir: outAbs,
      targets: uniqueTargets,
      dpr: args.dpr,
      viewport: args.viewport,
      mobile: args.mobile,
    };
    console.log(JSON.stringify(plan, null, 2));
    process.exit(0);
  }

  // Capture via extract-dna.mjs so both CLIs share one engine
  fs.mkdirSync(outAbs, { recursive: true });
  const dnaArgs = [
    path.join(ROOT, 'scripts', 'extract-dna.mjs'),
    ...uniqueTargets,
    '--shots-dir', outAbs,
    '--shots', 'all',
    '--dpr', String(args.dpr),
    '--viewport', args.viewport,
    '--shot-max-sections', String(args.maxSections),
    '--json',
  ];
  if (args.mobile) dnaArgs.push('--shot-mobile');

  const r = spawnSync(process.execPath, dnaArgs, { encoding: 'utf8', timeout: args.timeout * uniqueTargets.length, maxBuffer: 25 * 1024 * 1024 });
  if (r.status !== 0) {
    throw new Error(`extract-dna capture failed (exit=${r.status}): ${r.stderr || r.stdout}`);
  }
  const dna = JSON.parse(r.stdout);
  const sites = dna.mode === 'multi-reference' ? dna.sites : [dna];
  const entries = sites.map((s) => {
    const sh = s.screenshots || {};
    return {
      url: s.source,
      refId: null,
      title: s.meta?.title || s.source,
      capturedAt: new Date().toISOString().slice(0, 10),
      captureRequired: false,
      foldImage: sh.foldImage?.image || null,
      fullPageImage: sh.fullPageImage?.image || null,
      navImage: sh.nav?.image || null,
      footerImage: sh.footer?.image || null,
      sections: (sh.sections || []).map((sec) => ({
        screenshotId: sec.screenshotId,
        roleGuess: sec.roleGuess,
        image: sec.image,
        sha256: sec.sha256,
        width: sec.width,
        height: sec.height,
        headingText: sec.headingText,
      })),
      errors: sh.errors || [],
    };
  });

  const manifest = {
    schemaVersion: SCHEMA_VERSION,
    tool: 'capture-refs',
    toolVersion: TOOL_VERSION,
    generatedAt: new Date().toISOString(),
    viewport: args.viewport,
    dpr: args.dpr,
    entries,
  };
  fs.writeFileSync(path.join(outAbs, 'INDEX.json'), JSON.stringify(manifest, null, 2), 'utf8');
  fs.writeFileSync(path.join(outAbs, 'index.html'), buildGalleryHtml(manifest), 'utf8');
  if (args.json) console.log(JSON.stringify(manifest, null, 2));
  else console.log(`Captured ${entries.length} target(s) into ${outAbs}`);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try { main(); }
  catch (err) { handleCliError(err, USAGE, 'capture-refs'); }
}
