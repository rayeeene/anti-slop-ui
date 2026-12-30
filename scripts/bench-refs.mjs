#!/usr/bin/env node
/**
 * bench-refs.mjs - Optional 14-site calibration benchmark (not run in default CI).
 * Usage: node scripts/bench-refs.mjs [--out research/calibration.json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { TOOL_VERSION } from '../config/thresholds.mjs';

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

const results = [];
for (const url of SITES) {
  const r = spawnSync(process.execPath, ['scripts/audit-slop.mjs', url, '--json'], { encoding: 'utf8', timeout: 90000 });
  try {
    const j = JSON.parse(r.stdout);
    const failedGates = Object.entries(j.gates).filter(([, g]) => !g.passed).map(([k]) => k);
    results.push({ url, score: j.score, softScore: j.softScore, passed: j.passed, failedGates, contrastFails: j.gates.contrast.total, thirdPartyErrors: j.gates.runtime.thirdPartyErrors });
    console.log(`${url.padEnd(32)} score=${String(j.score).padStart(3)} soft=${String(j.softScore).padStart(3)} gates=[${failedGates.join(',') || 'ALL PASS'}]`);
  } catch (e) {
    results.push({ url, error: r.stderr || e.message });
    console.log(`${url.padEnd(32)} ERROR`);
  }
}

const outIdx = process.argv.indexOf('--out');
if (outIdx !== -1 && process.argv[outIdx + 1]) {
  const dest = path.resolve(process.argv[outIdx + 1]);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, JSON.stringify({ toolVersion: TOOL_VERSION, date: new Date().toISOString(), results }, null, 2));
  console.log(`Saved calibration snapshot to ${dest}`);
}
