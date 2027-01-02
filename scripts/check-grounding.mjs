#!/usr/bin/env node
/**
 * scripts/check-grounding.mjs (v1.1.5) - Validates a Grounding Receipt JSON against
 * real references/ files, Markdown headings, screenshot manifests, SHA-256 hashes,
 * synthesis requirements (spine/donors/borrowTransformReject/originalMoves), and conflicts.
 * Usage: node scripts/check-grounding.mjs <receipt.json> [--json] [--version] [--help]
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { TOOL_VERSION, SCHEMA_VERSION } from '../config/thresholds.mjs';
import { parseCliArgs, handleCliError } from './lib/cli-args.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const USAGE = 'Usage: node scripts/check-grounding.mjs <receipt.json> [--json] [--version] [--help]';

function extractHeadings(md) {
  return [...md.matchAll(/^#{1,6}\s+(.+?)\s*$/gm)].map((m) => m[1].trim().toLowerCase());
}

function sha256File(absPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

function collectManifestShots(manifestObj) {
  const map = new Map();
  const addShot = (id, relPath, sha256) => {
    if (id) map.set(id, { image: relPath, sha256: sha256 || null });
    if (relPath) map.set(relPath, { image: relPath, sha256: sha256 || null });
  };
  for (const e of manifestObj.entries || []) {
    if (e.foldImage) addShot(`${e.refId || ''}/fold`, e.foldImage, null);
    for (const s of e.sections || []) {
      addShot(s.screenshotId, s.image, s.sha256);
    }
  }
  for (const t of manifestObj.targets || []) {
    if (t.foldImage?.image) addShot(`${t.slug}/fold`, t.foldImage.image, t.foldImage.sha256);
    for (const s of t.sections || []) {
      addShot(s.screenshotId, s.image, s.sha256);
    }
  }
  return map;
}

export function validateReceipt(receipt, rootDir = ROOT) {
  const errors = [];
  if (!receipt || typeof receipt !== 'object') {
    return { ok: false, errors: ['Receipt must be a JSON object.'] };
  }

  for (const key of ['task', 'mode', 'loaded', 'visualEvidence', 'decisions', 'originalMoves', 'toolEvidence', 'status']) {
    if (receipt[key] === undefined) errors.push(`Missing required receipt field: "${key}".`);
  }
  if (receipt.mode !== 'fidelity' && receipt.mode !== 'synthesis') {
    errors.push(`Invalid mode "${receipt.mode}". Expected "fidelity" or "synthesis".`);
  }

  // Validate loaded references and section headings exist
  const refIndexPath = path.join(rootDir, 'references', 'INDEX.json');
  const refIndex = fs.existsSync(refIndexPath) ? JSON.parse(fs.readFileSync(refIndexPath, 'utf8')) : { references: [] };
  const byFile = new Map((refIndex.references || []).map((r) => [r.file.replace(/\\/g, '/'), r]));

  const loadedFiles = new Set();
  for (const item of Array.isArray(receipt.loaded) ? receipt.loaded : []) {
    if (!item.file) { errors.push('loaded[] entry missing "file".'); continue; }
    const norm = String(item.file).replace(/\\/g, '/');
    loadedFiles.add(norm);
    const abs = path.join(rootDir, norm);
    if (!fs.existsSync(abs)) {
      errors.push(`loaded[] file does not exist: ${norm}`);
      continue;
    }
    const headings = extractHeadings(fs.readFileSync(abs, 'utf8'));
    for (const sec of item.sections || []) {
      const needle = String(sec).trim().toLowerCase();
      if (!headings.some((h) => h.includes(needle))) {
        errors.push(`loaded[] section heading not found in ${norm}: "${sec}"`);
      }
    }
  }

  // Validate decisions cite real files and existing headings
  for (const d of Array.isArray(receipt.decisions) ? receipt.decisions : []) {
    if (!d.id || !d.rule || !d.appliedTo) {
      errors.push(`decision missing id/rule/appliedTo: ${JSON.stringify(d)}`);
      continue;
    }
    const f = d.source?.file ? String(d.source.file).replace(/\\/g, '/') : null;
    if (!f || !fs.existsSync(path.join(rootDir, f))) {
      errors.push(`decision ${d.id} cites missing source file: ${f}`);
      continue;
    }
    if (d.source.section) {
      const headings = extractHeadings(fs.readFileSync(path.join(rootDir, f), 'utf8'));
      const needle = String(d.source.section).trim().toLowerCase();
      if (!headings.some((h) => h.includes(needle))) {
        errors.push(`decision ${d.id} cites non-existent section "${d.source.section}" in ${f}`);
      }
    }
  }

  // Validate visualEvidence against manifest + file existence + sha256 + concrete observation
  const manifestCache = new Map();
  for (const v of Array.isArray(receipt.visualEvidence) ? receipt.visualEvidence : []) {
    if (!v.screenshotId || !v.imagePath || !v.manifestPath) {
      errors.push(`visualEvidence entry missing screenshotId/imagePath/manifestPath.`);
      continue;
    }
    if (!v.observed || String(v.observed).trim().length < 16 || /^(looks good|clean|nice|matches)$/i.test(String(v.observed).trim())) {
      errors.push(`visualEvidence ${v.screenshotId} requires a concrete observation (>= 16 chars).`);
    }
    const mAbs = path.join(rootDir, v.manifestPath);
    if (!fs.existsSync(mAbs)) {
      errors.push(`visualEvidence ${v.screenshotId} manifest missing: ${v.manifestPath}`);
      continue;
    }
    if (!manifestCache.has(mAbs)) {
      const parsed = JSON.parse(fs.readFileSync(mAbs, 'utf8'));
      manifestCache.set(mAbs, collectManifestShots(parsed));
    }
    const shotMap = manifestCache.get(mAbs);
    const entry = shotMap.get(v.screenshotId);
    if (!entry) {
      errors.push(`visualEvidence screenshotId not found in manifest: ${v.screenshotId}`);
      continue;
    }
    const imgAbs = path.join(rootDir, v.imagePath);
    if (!fs.existsSync(imgAbs)) {
      errors.push(`visualEvidence imagePath missing: ${v.imagePath}`);
      continue;
    }
    if (entry.sha256) {
      const actualSha = sha256File(imgAbs);
      if (actualSha !== entry.sha256) {
        errors.push(`visualEvidence ${v.screenshotId} SHA-256 mismatch (manifest vs disk).`);
      }
    }
  }

  // Validate synthesis mode requirements
  if (receipt.mode === 'synthesis') {
    const syn = receipt.synthesis;
    if (!syn || typeof syn !== 'object') {
      errors.push('Synthesis mode requires a "synthesis" object.');
    } else {
      if (!syn.spine?.reference || !syn.spine?.why) {
        errors.push('Synthesis mode requires synthesis.spine { reference, why }.');
      }
      if (!Array.isArray(syn.donors) || syn.donors.length === 0) {
        errors.push('Synthesis mode requires at least 1 donor in synthesis.donors.');
      }
      if (!Array.isArray(syn.borrowTransformReject) || syn.borrowTransformReject.length === 0) {
        errors.push('Synthesis mode requires a non-empty synthesis.borrowTransformReject matrix.');
      } else {
        const contributors = new Set([syn.spine?.reference, ...(syn.donors || []).map((d) => d.reference)].filter(Boolean));
        const rejectedBy = new Set();
        for (const row of syn.borrowTransformReject) {
          if (row.rejected && String(row.rejected).trim().length > 0 && row.sourceRef) {
            rejectedBy.add(row.sourceRef);
          }
        }
        for (const c of contributors) {
          if (!rejectedBy.has(c)) {
            errors.push(`synthesis.borrowTransformReject must record >= 1 explicit rejection for contributor "${c}".`);
          }
        }
      }
    }
  }

  // Validate originalMoves (>= 2 with whereImplemented)
  const moves = Array.isArray(receipt.originalMoves) ? receipt.originalMoves : [];
  if (moves.length < 2) {
    errors.push(`originalMoves must contain at least 2 entries (got ${moves.length}).`);
  }
  for (const m of moves) {
    if (!m.name || !m.whatIsOriginal || !m.whereImplemented) {
      errors.push(`originalMoves entry missing name/whatIsOriginal/whereImplemented: ${JSON.stringify(m)}`);
    }
  }

  // Validate contradictionsResolved when conflicting references are co-loaded
  const loadedMeta = [...loadedFiles].map((f) => byFile.get(f)).filter(Boolean);
  let hasConflict = false;
  for (const m of loadedMeta) {
    for (const cid of m.conflictsWith || []) {
      if (loadedMeta.some((o) => o.id === cid)) hasConflict = true;
    }
  }
  if (hasConflict && (!Array.isArray(receipt.contradictionsResolved) || receipt.contradictionsResolved.length === 0)) {
    errors.push('Conflicting references are co-loaded; contradictionsResolved must list how they were resolved with precedence.');
  }

  // Validate toolEvidence shape
  for (const t of Array.isArray(receipt.toolEvidence) ? receipt.toolEvidence : []) {
    if (!t.check || !t.command || !t.result) {
      errors.push(`toolEvidence entry missing check/command/result: ${JSON.stringify(t)}`);
    }
  }

  return { ok: errors.length === 0, errors };
}

function main() {
  const { flags, positionals } = parseCliArgs(process.argv.slice(2), {
    booleans: ['json'],
    maxPositionals: 1,
  });
  if (flags.help) { console.log(USAGE); process.exit(0); }
  if (flags.version) { console.log(`anti-slop-ui check-grounding v${TOOL_VERSION} (schema ${SCHEMA_VERSION})`); process.exit(0); }
  if (!positionals[0]) {
    console.error('Missing receipt JSON path. Run with --help for usage.');
    process.exit(1);
  }
  const abs = path.resolve(process.cwd(), positionals[0]);
  if (!fs.existsSync(abs)) {
    console.error(`Receipt not found: ${abs}`);
    process.exit(1);
  }
  const receipt = JSON.parse(fs.readFileSync(abs, 'utf8'));
  const res = validateReceipt(receipt, ROOT);
  if (flags.json) console.log(JSON.stringify({ schemaVersion: SCHEMA_VERSION, tool: 'check-grounding', toolVersion: TOOL_VERSION, ...res }, null, 2));
  else if (res.ok) console.log('check-grounding PASS: receipt validated against references and manifests.');
  else {
    console.error(`check-grounding FAIL (${res.errors.length} error(s)):`);
    for (const e of res.errors) console.error(`  - ${e}`);
  }
  process.exit(res.ok ? 0 : 1);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try { main(); }
  catch (err) { handleCliError(err, USAGE, 'check-grounding'); }
}
