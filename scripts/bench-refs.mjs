#!/usr/bin/env node
/**
 * bench-refs.mjs (v1.1.5) - Optional 14-site calibration benchmark (not run in default CI).
 * Usage: node scripts/bench-refs.mjs [--out research/calibration.json] [--json] [--version] [--help]
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { TOOL_VERSION, SCHEMA_VERSION } from '../config/thresholds.mjs';
import { parseCliArgs, handleCliError } from './lib/cli-args.mjs';

const USAGE = 'Usage: node scripts/bench-refs.mjs [--out research/calibration.json] [--json] [--version] [--help]';

const SITES = [
  'https://base-ui.com',
  'https://emilkowal.ski',
  'https://interfaces.rauno.me',
  'https://www.radix-ui.com',
  'https://www.apple.com',
  'https://tailwindcss.com',
  'https://vercel.com',
  'https://www.figma.com',
  'https://pixlpin.com',
  'https://github.com',
  'https://linear.app',
  'https://zed.dev',
  'https://stripe.com',
  'https://www.raycast.com',
];

function main() {
  const { flags } = parseCliArgs(process.argv.slice(2), {
    booleans: ['json'],
    values: ['out'],
    maxPositionals: 0,
  });
  if (flags.help) {
    console.log(USAGE);
    process.exit(0);
  }
  if (flags.version) {
    console.log(`anti-slop-ui bench-refs v${TOOL_VERSION} (schema ${SCHEMA_VERSION})`);
    process.exit(0);
  }

  const results = [];
  for (const url of SITES) {
    const r = spawnSync(process.execPath, ['scripts/audit-slop.mjs', url, '--json'], { encoding: 'utf8', timeout: 90000 });
    try {
      const j = JSON.parse(r.stdout);
      const failedGates = Object.entries(j.gates).filter(([, g]) => !g.passed).map(([k]) => k);
      results.push({ url, score: j.score, softScore: j.softScore, passed: j.passed, failedGates, contrastFails: j.gates.contrast.total, thirdPartyErrors: j.gates.runtime.thirdPartyErrors });
      if (!flags.json) {
        console.log(`${url.padEnd(32)} score=${String(j.score).padStart(3)} soft=${String(j.softScore).padStart(3)} gates=[${failedGates.join(',') || 'ALL PASS'}]`);
      }
    } catch (e) {
      results.push({ url, error: r.stderr || e.message });
      if (!flags.json) console.log(`${url.padEnd(32)} ERROR`);
    }
  }

  const payload = { schemaVersion: SCHEMA_VERSION, tool: 'bench-refs', toolVersion: TOOL_VERSION, date: new Date().toISOString(), results };
  if (flags.json) console.log(JSON.stringify(payload, null, 2));
  if (flags.out) {
    const dest = path.resolve(flags.out);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, JSON.stringify(payload, null, 2));
    if (!flags.json) console.log(`Saved calibration snapshot to ${dest}`);
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try { main(); }
  catch (err) { handleCliError(err, USAGE, 'bench-refs'); }
}
