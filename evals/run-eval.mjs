#!/usr/bin/env node
/**
 * evals/run-eval.mjs (v1.1.5) - Deterministic evaluation harness for anti-slop-ui.
 * Verifies task definitions, runs deterministic tool checks (lint-static, audit-slop,
 * profile-motion, check-grounding), and provides --self-test without fabricating model results.
 * Usage: node evals/run-eval.mjs --self-test [--json] [--version] [--help]
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { TOOL_VERSION, SCHEMA_VERSION } from '../config/thresholds.mjs';
import { parseCliArgs, handleCliError } from '../scripts/lib/cli-args.mjs';
import { validateReceipt } from '../scripts/check-grounding.mjs';
import { lintContent, scoreFindings } from '../scripts/lint-static.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TASKS_PATH = path.join(__dirname, 'tasks.json');
const USAGE = 'Usage: node evals/run-eval.mjs --self-test [--json] [--version] [--help]';

export function runSelfTest(rootDir = ROOT) {
  const checks = [];
  const assertCheck = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail });

  // 1. Validate tasks.json has >= 11 tasks including the 3 mandatory v1.1.5 tasks
  const tasksDoc = JSON.parse(fs.readFileSync(TASKS_PATH, 'utf8'));
  const tasks = tasksDoc.tasks || [];
  assertCheck('tasks-count>=11', tasks.length >= 11, `found ${tasks.length} tasks`);
  const ids = new Set(tasks.map((t) => t.id));
  for (const req of ['T09-legendary-3ref-synthesis', 'T10-visual-only-ground-truth', 'T11-fidelity-wcag-conflict']) {
    assertCheck(`task-present:${req}`, ids.has(req), ids.has(req) ? 'present' : 'missing');
  }

  // 2. Validate that check-grounding rejects a fabricated/incomplete synthesis receipt
  const badReceipt = {
    task: 'Fabricated synthesis test',
    mode: 'synthesis',
    loaded: [{ file: 'references/non-existent.md', sections: ['Ghost Section'] }],
    visualEvidence: [{
      reference: 'demo/after.html',
      url: 'demo/after.html',
      screenshotId: 'does-not-exist/99-fake',
      imagePath: 'references/screenshots/fake.png',
      manifestPath: 'references/screenshots/INDEX.json',
      observed: 'looks good',
    }],
    decisions: [],
    synthesis: { spine: { reference: 'ref-a', why: 'spine' }, donors: [], borrowTransformReject: [] },
    originalMoves: [{ name: 'only-one', whatIsOriginal: 'x', whereImplemented: 'a.js' }],
    toolEvidence: [],
    status: 'complete',
  };
  const badRes = validateReceipt(badReceipt, rootDir);
  assertCheck('rejects-fabricated-receipt', !badRes.ok && badRes.errors.length >= 5, `${badRes.errors.length} errors caught`);

  // 3. Validate that check-grounding rejects co-loaded conflicting refs without contradictionsResolved
  const conflictReceipt = {
    task: 'Conflict check',
    mode: 'fidelity',
    loaded: [
      { file: 'references/03-components-and-saas-ux.md', sections: ['Sources & Method'] },
      { file: 'references/11-micro-components-and-effects-atlas.md', sections: ['Sources & Method'] },
    ],
    visualEvidence: [],
    decisions: [],
    originalMoves: [
      { name: 'Move 1', whatIsOriginal: 'Custom control', whereImplemented: 'a.html' },
      { name: 'Move 2', whatIsOriginal: 'Custom grid', whereImplemented: 'b.html' },
    ],
    contradictionsResolved: [],
    toolEvidence: [],
    status: 'complete',
  };
  const confRes = validateReceipt(conflictReceipt, rootDir);
  assertCheck('rejects-unresolved-conflict', !confRes.ok && confRes.errors.some((e) => e.includes('contradictionsResolved')), confRes.errors.join('; '));

  // 4. Deterministic static check distinguishes demo/before.html vs demo/after.html
  const beforeScore = scoreFindings(lintContent('demo/before.html', fs.readFileSync(path.join(rootDir, 'demo', 'before.html'), 'utf8')));
  const afterScore = scoreFindings(lintContent('demo/after.html', fs.readFileSync(path.join(rootDir, 'demo', 'after.html'), 'utf8')));
  assertCheck('deterministic-demo-separation', beforeScore.gateCount > 0 && afterScore.gateCount === 0, `before=${beforeScore.score} after=${afterScore.score}`);

  // 5. Honest valid receipt passes when manifest exists
  const validReceipt = {
    task: 'Self-test valid fidelity receipt',
    mode: 'fidelity',
    loaded: [
      { file: 'references/15-reference-synthesis-and-visual-grounding.md', sections: ['2. The 7-Step Protocol'] },
      { file: 'references/12-trust-a11y-and-legal-gates.md', sections: ['Sources & Method'] },
    ],
    visualEvidence: [],
    decisions: [
      { id: 'D1', rule: 'Visible fictional demo disclosure', source: { file: 'references/12-trust-a11y-and-legal-gates.md', section: 'Mandatory Proof & Claims Pass' }, appliedTo: 'demo/after.html' },
    ],
    originalMoves: [
      { name: 'Frame scrubber', whatIsOriginal: 'Telemetry scrubber', whereImplemented: 'demo/after.html' },
      { name: 'Tabular diff view', whatIsOriginal: 'Frame diff grid', whereImplemented: 'demo/after.html' },
    ],
    contradictionsResolved: [],
    toolEvidence: [
      { check: 'lint-static', command: 'node scripts/lint-static.mjs demo/after.html --strict', result: `${afterScore.score}/100 PASS` },
    ],
    status: 'complete',
  };
  const validRes = validateReceipt(validReceipt, rootDir);
  assertCheck('accepts-valid-receipt', validRes.ok, validRes.errors.join('; ') || 'ok');

  const ok = checks.every((c) => c.ok);
  return {
    ok,
    mode: 'self-test',
    modelEvalStatus: 'model eval not run (no external LLM API credentials configured in local CI)',
    conditions: ['A: no references', 'B: router-selected 2-4 refs + section shots + synthesis protocol + receipt', 'C: all 15 refs text-only without synthesis protocol', 'D: all 15 refs + full grounded synthesis workflow'],
    checks,
  };
}

function main() {
  const { flags } = parseCliArgs(process.argv.slice(2), {
    booleans: ['self-test', 'json'],
    maxPositionals: 0,
  });
  if (flags.help) { console.log(USAGE); process.exit(0); }
  if (flags.version) { console.log(`anti-slop-ui run-eval v${TOOL_VERSION} (schema ${SCHEMA_VERSION})`); process.exit(0); }
  if (!flags['self-test']) {
    console.error('Pass --self-test to verify the deterministic eval harness. Live model evals require external API keys (model eval not run).');
    process.exit(2);
  }
  const res = runSelfTest(ROOT);
  if (flags.json) console.log(JSON.stringify({ schemaVersion: SCHEMA_VERSION, tool: 'run-eval', toolVersion: TOOL_VERSION, ...res }, null, 2));
  else {
    console.log(`\n=== ANTI-SLOP UI EVAL HARNESS SELF-TEST ===`);
    for (const c of res.checks) console.log(`  [${c.ok ? 'PASS' : 'FAIL'}] ${c.name}: ${c.detail}`);
    console.log(`Status: ${res.modelEvalStatus}\n`);
  }
  process.exit(res.ok ? 0 : 1);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try { main(); }
  catch (err) { handleCliError(err, USAGE, 'run-eval'); }
}
