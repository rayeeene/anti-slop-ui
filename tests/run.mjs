#!/usr/bin/env node
/**
 * tests/run.mjs - Golden fixture, hygiene, static-lint, DNA, prep-media & motion verification suite.
 * Run via: npm test
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { LEAK_REGEX, DASH_REGEX } from '../config/thresholds.mjs';
import { lintContent, scoreFindings } from '../scripts/lint-static.mjs';
import { runV115Regressions } from './v115-regressions.mjs';

const ROOT = process.cwd();
let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

function runNode(args) {
  return spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
}

function runJson(args) {
  const r = runNode(args);
  if (!r.stdout.trim()) throw new Error(`No stdout (exit=${r.status}): ${r.stderr}`);
  return { status: r.status, json: JSON.parse(r.stdout), stderr: r.stderr };
}

console.log('\n=== ANTI-SLOP UI v1.1.5 TEST SUITE ===\n');

// 1. Repo hygiene, links, syntax, zero-dash & token-boundary leak regex
await test('SKILL.md <= 160 lines, valid frontmatter, all links exist', () => {
  const txt = fs.readFileSync('SKILL.md', 'utf8');
  const lines = txt.split(/\r?\n/).length;
  assert.ok(lines <= 160, `SKILL.md is ${lines} lines (max 160)`);
  assert.match(txt, /^name:\s*anti-slop-ui$/m);
  const refs = fs.readdirSync('references').filter((f) => /^\d{2}-.*\.md$/.test(f));
  assert.equal(refs.length, 15, `Expected 15 numbered refs, got ${refs.length}`);
  const links = txt.match(/\.\/(?:references|scripts|templates)\/[^)\s`"]+/g) || [];
  for (const rel of new Set(links)) assert.ok(fs.existsSync(rel), `Broken link: ${rel}`);
});

await test('All scripts & template modules pass node --check; 6 shaders non-empty', () => {
  for (const f of fs.readdirSync('scripts').filter((x) => x.endsWith('.mjs'))) {
    execFileSync(process.execPath, ['--check', path.join('scripts', f)]);
  }
  if (fs.existsSync('scripts/lib')) {
    for (const f of fs.readdirSync('scripts/lib').filter((x) => x.endsWith('.mjs'))) {
      execFileSync(process.execPath, ['--check', path.join('scripts/lib', f)]);
    }
  }
  const mods = fs.readdirSync('templates/modules').filter((x) => x.endsWith('.js'));
  assert.equal(mods.length, 12, `Expected 12 ES modules, got ${mods.length}`);
  for (const m of mods) execFileSync(process.execPath, ['--check', path.join('templates/modules', m)]);
  const shaders = fs.readdirSync('templates/shaders').filter((x) => x.endsWith('.glsl'));
  assert.equal(shaders.length, 6, `Expected 6 GLSL shaders, got ${shaders.length}`);
  for (const s of shaders) assert.ok(fs.readFileSync(path.join('templates/shaders', s), 'utf8').trim().length > 0);
});

await test('Token-boundary leak regex ignores ordinary words and catches real leaks', () => {
  assert.equal(LEAK_REGEX.test('forty forty-two raveling comfortable'), false);
  assert.equal(LEAK_REGEX.test('Built by cadril (https://cadril.pages.dev)'), false);
  assert.equal(LEAK_REGEX.test('check ve' + 'lin now'), true);
  assert.equal(LEAK_REGEX.test('C:\\Us' + 'ers\\demo'), true);
});

await test('Zero leaks & zero literal em/en dashes across repository files', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    if (['node_modules', '.git', 'vendor'].includes(e.name)) return [];
    const p = path.join(d, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
  for (const f of walk('.')) {
    if (!/\.(md|mjs|js|glsl|html|json|yml|yaml)$/i.test(f)) continue;
    const body = fs.readFileSync(f, 'utf8');
    assert.ok(!LEAK_REGEX.test(body), `Leak in ${f}`);
    assert.ok(!DASH_REGEX.test(body), `Literal em/en dash in ${f}`);
  }
});

// 2. lint-static unit tests (JSX/TSX/Vue/Svelte + suppression reason + --style)
await test('lint-static handles suppressions requiring reason and opt-in --style dash', () => {
  const dash = String.fromCharCode(0x2014);
  const sample = `
// antislop-ignore-next-line transition-all -- vendored shadcn button
const a = <button className="transition-all">OK</button>;
// antislop-ignore-next-line transition-all
const b = <button className="transition-all">No reason</button>;
const c = <p>Hello ${dash} world</p>;
`;
  const baseFindings = lintContent('Test.tsx', sample, { style: false });
  assert.equal(baseFindings.filter((f) => f.ruleId === 'transition-all').length, 1, 'Expected only unreasoned suppression to fail');
  assert.equal(baseFindings.filter((f) => f.ruleId === 'style-dash').length, 0, 'Dash must not run without --style');
  const styleFindings = lintContent('Test.tsx', sample, { style: true });
  assert.equal(styleFindings.filter((f) => f.ruleId === 'style-dash').length, 1);
  assert.ok(scoreFindings(styleFindings).softScore === scoreFindings(baseFindings).softScore, 'style-dash must not lower default score');
});

await test('lint-static catches demo/before.html gates and passes demo/after.html', () => {
  const rBefore = runNode(['scripts/lint-static.mjs', 'demo/before.html', '--strict']);
  assert.notEqual(rBefore.status, 0, 'Expected non-zero under --strict for demo/before.html');
  const rAfter = runNode(['scripts/lint-static.mjs', 'demo/after.html', '--strict']);
  assert.equal(rAfter.status, 0, `Expected pass for demo/after.html: ${rAfter.stdout}`);
});

// 3. CLI ergonomics (--help 0, --version, missing file 1, HTTP 404 non-zero)
await test('All 6 CLIs support --help (exit 0) and --version', () => {
  for (const s of ['lint-static.mjs', 'audit-slop.mjs', 'profile-motion.mjs', 'extract-dna.mjs', 'prep-media.mjs', 'pick-design.mjs']) {
    assert.equal(runNode([`scripts/${s}`, '--help']).status, 0, `${s} --help should exit 0`);
    assert.equal(runNode([`scripts/${s}`, '--version']).status, 0, `${s} --version should exit 0`);
  }
  assert.equal(runNode(['scripts/audit-slop.mjs', 'does-not-exist.html']).status, 1);
});

await test('pick-design catalog integrity & WCAG AA contrast across all 12 themes', () => {
  const cat = JSON.parse(fs.readFileSync('config/design-catalog.json', 'utf8'));
  assert.ok(cat.themes.length >= 12);
  assert.ok(cat.heroes.length >= 20);
  assert.ok(cat.livingEffects.length >= 18);
  assert.ok(cat.pricing.length >= 14);
  assert.ok(cat.footers.length >= 16);
  assert.ok(cat.microComponents.length >= 18);

  const hexToLum = (hex) => {
    const h = hex.replace('#', '');
    const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const ratio = (a, b) => {
    const l1 = hexToLum(a), l2 = hexToLum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  for (const t of cat.themes) {
    const p = t.palette;
    for (const [label, fg, bg] of [
      ['ink/bg', p.ink, p.bg],
      ['ink/surface', p.ink, p.surface],
      ['inkMuted/bg', p.inkMuted, p.bg],
      ['inkMuted/surface', p.inkMuted, p.surface],
      ['accentInk/accent', p.accentInk, p.accent],
    ]) {
      const r = ratio(fg, bg);
      assert.ok(r >= 4.5, `Theme ${t.id} ${label} contrast ${r.toFixed(2)}:1 < 4.5:1`);
    }
    assert.ok(t.exclusions.length >= 3, `Theme ${t.id} needs >=3 exclusions`);
  }

  const pA = runJson(['scripts/pick-design.mjs', '--mode', 'persuade', '--seed', 'alpha', '--json']).json;
  const pB = runJson(['scripts/pick-design.mjs', '--mode', 'persuade', '--seed', 'beta', '--json']).json;
  assert.equal(pA.microComponents.length, 3);
  assert.notEqual(JSON.stringify([pA.theme.id, pA.hero.id, pA.livingEffect.id]), JSON.stringify([pB.theme.id, pB.hero.id, pB.livingEffect.id]), 'Different seeds should vary picks');
  const css = runNode(['scripts/pick-design.mjs', '--mode', 'operate', '--seed', 'demo', '--css']);
  assert.equal(css.status, 0);
  assert.match(css.stdout, /--bg:/);
  assert.match(css.stdout, /--accent:/);
  assert.match(css.stdout, /Theme:/);
  assert.match(css.stdout, /polarity=/i);
  assert.match(css.stdout, /Exclusions/);
  const darkOnlyHeroes = new Set(['H3', 'H8', 'H10', 'H13', 'H14']);
  const darkOnlyFooters = new Set(['F5', 'F7', 'F8', 'F11', 'F15', 'F16']);
  const darkOnlyPricing = new Set(['P5', 'P7']);
  for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta']) {
    const pick = runJson(['scripts/pick-design.mjs', '--mode', 'persuade', '--seed', seed, '--json']).json;
    if (pick.theme.polarity === 'light') {
      assert.ok(!darkOnlyHeroes.has(pick.hero.id), `Light theme ${pick.theme.id} paired with dark-only hero ${pick.hero.id}`);
      assert.ok(!darkOnlyFooters.has(pick.footer.id), `Light theme ${pick.theme.id} paired with dark-only footer ${pick.footer.id}`);
      assert.ok(!darkOnlyPricing.has(pick.pricing.id), `Light theme ${pick.theme.id} paired with dark-only pricing ${pick.pricing.id}`);
    }
  }
});

await test('audit-slop exits non-zero on HTTP 404', async () => {
  const srv = http.createServer((req, res) => { res.writeHead(404); res.end('<h1>Not Found</h1>'); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  try {
    const r = runNode(['scripts/audit-slop.mjs', `http://127.0.0.1:${port}/missing`]);
    assert.notEqual(r.status, 0, 'Expected HTTP 404 to exit non-zero');
  } finally {
    srv.close();
  }
});

// 4. Demo verification (audit-slop v3 + motion + extract-dna)
await test('demo/before.html <= 25 & gates fail; demo/after.html == 100 & all gates pass', () => {
  const b = runJson(['scripts/audit-slop.mjs', 'demo/before.html', '--json']).json;
  assert.ok(b.score <= 25, `Expected before <= 25, got ${b.score}`);
  assert.equal(b.anyGateFailed, true);

  const a = runJson(['scripts/audit-slop.mjs', 'demo/after.html', '--strict', '--json']);
  assert.equal(a.status, 0, `demo/after.html failed --strict: ${JSON.stringify(a.json.gates)}`);
  assert.equal(a.json.score, 100, `Expected demo/after.html 100/100, got ${a.json.score}`);
  assert.equal(a.json.axe.counts.criticalOrSerious, 0);
});

await test('profile-motion passes demo/after.html and fails 12-blank & 05-motion-inp', () => {
  const a = runJson(['scripts/profile-motion.mjs', 'demo/after.html', '--strict', '--json']);
  assert.equal(a.status, 0, `motion failed on demo/after.html: ${JSON.stringify(a.json.gates)}`);
  const blank = runJson(['scripts/profile-motion.mjs', 'tests/fixtures/12-blank.html', '--json']).json;
  assert.equal(blank.gates.content.passed, false, '12-blank must fail content gate');
  assert.ok(blank.score <= 49);
  const inp = runJson(['scripts/profile-motion.mjs', 'tests/fixtures/05-motion-inp.html', '--json']).json;
  assert.equal(inp.gates.interaction.passed, false, `05-motion-inp must fail interaction gate (got ${inp.inpProxyMs}ms)`);
});

await test('extract-dna --tokens css/dtcg, --init-design, shadow/SPA & blank refusal', () => {
  const css = runNode(['scripts/extract-dna.mjs', 'demo/after.html', '--tokens', 'css']);
  assert.equal(css.status, 0);
  assert.match(css.stdout, /--color-bg:/);
  const dtcg = runNode(['scripts/extract-dna.mjs', 'demo/after.html', '--tokens', 'dtcg']);
  assert.equal(dtcg.status, 0);
  assert.ok(JSON.parse(dtcg.stdout).color.canvas.$value);
  const tmpDesign = path.join(ROOT, '.tmp-test-DESIGN.md');
  try {
    assert.equal(runNode(['scripts/extract-dna.mjs', 'demo/after.html', '--init-design', tmpDesign]).status, 0);
    const md = fs.readFileSync(tmpDesign, 'utf8');
    assert.match(md, /Proof & Claims Policy/);
    assert.match(md, /Accessibility Decisions/);
  } finally {
    fs.rmSync(tmpDesign, { force: true });
  }
  const blank = runNode(['scripts/extract-dna.mjs', 'tests/fixtures/12-blank.html', '--tokens', 'css']);
  assert.notEqual(blank.status, 0, 'extract-dna must refuse tokens on blank page');
  const shadow = runJson(['scripts/extract-dna.mjs', 'tests/fixtures/06-shadow-dom.html', '--json']).json;
  assert.ok(shadow.meta.shadowRootsVisited >= 1 && shadow.typography.h1, 'shadow DOM DNA missing');
  const spa = runJson(['scripts/extract-dna.mjs', 'tests/fixtures/07-spa-late.html', '--json']).json;
  assert.ok(spa.typography.h1, 'late SPA DNA missing');
  const full = runJson(['scripts/extract-dna.mjs', 'demo/after.html', '--json']).json;
  assert.ok(full.layout.nav && typeof full.layout.nav.isFloatingPill === 'boolean', 'layout.nav missing');
  assert.ok(full.layout.hero && full.layout.hero.composition, 'layout.hero.composition missing');
  assert.ok(full.layout.buttons && full.layout.buttons.shape, 'layout.buttons.shape missing');
  assert.ok(full.layout.sections && Array.isArray(full.layout.sections.polarityMap), 'layout.sections.polarityMap missing');
  assert.ok(full.layout.footer && full.layout.footer.polarity, 'layout.footer.polarity missing');
  assert.ok(full.media && typeof full.media.canvasCount === 'number', 'media.canvasCount missing');
});

// 5. Golden adversarial fixtures
await test('Fixture 01 (honesty-lie) fails Honesty Gate', () => {
  const r = runJson(['scripts/audit-slop.mjs', 'tests/fixtures/01-honesty-lie.html', '--json']).json;
  assert.equal(r.gates.honesty.passed, false);
  assert.ok(r.score <= 49);
});

await test('Fixture 02 (a11y-horror) fails Accessibility Gate (axe + trap + reduced motion)', () => {
  const r = runJson(['scripts/audit-slop.mjs', 'tests/fixtures/02-a11y-horror.html', '--json']).json;
  assert.equal(r.gates.accessibility.passed, false);
  assert.ok(r.axe.counts.criticalOrSerious >= 4, `Expected >=4 critical/serious axe issues, got ${r.axe.counts.criticalOrSerious}`);
});

await test('Fixture 03 (slop-bypass) fails Honesty Gate & catches structural slop', () => {
  const r = runJson(['scripts/audit-slop.mjs', 'tests/fixtures/03-slop-bypass.html', '--json']).json;
  assert.equal(r.gates.honesty.passed, false);
  assert.ok(r.softScore <= 60, `Expected softScore <= 60, got ${r.softScore}`);
});

await test('Fixture 04 (keyboard-modal) fails Accessibility Gate (fake modal / obscured focus)', () => {
  const r = runJson(['scripts/audit-slop.mjs', 'tests/fixtures/04-keyboard-modal.html', '--json']).json;
  assert.equal(r.gates.accessibility.passed, false);
});

await test('Fixtures 08a (OKLCH) & 08b (hex) BOTH fail Contrast Gate', () => {
  const a = runJson(['scripts/audit-slop.mjs', 'tests/fixtures/08a-oklch-lowcontrast.html', '--json']).json;
  const b = runJson(['scripts/audit-slop.mjs', 'tests/fixtures/08b-hex-lowcontrast.html', '--json']).json;
  assert.equal(a.gates.contrast.passed, false, '08a OKLCH must fail contrast');
  assert.equal(b.gates.contrast.passed, false, '08b hex must fail contrast');
});

await test('Fixtures 09 (reflow-360) & 10 (long-token) fail Reflow Gate', () => {
  const r9 = runJson(['scripts/audit-slop.mjs', 'tests/fixtures/09-reflow-360.html', '--json']).json;
  assert.equal(r9.gates.reflow.passed, false, '09-reflow-360 must fail reflow');
  const r10 = runJson(['scripts/audit-slop.mjs', 'tests/fixtures/10-long-token.html', '--json']).json;
  assert.equal(r10.gates.reflow.passed, false, '10-long-token must fail inner clipping');
});

await test('Fixture 11 (lazy-images) flags broken first-party image & 13-clean-positive passes', () => {
  const r11 = runJson(['scripts/audit-slop.mjs', 'tests/fixtures/11-lazy-images.html', '--json']).json;
  assert.equal(r11.gates.runtime.passed, false);
  const r13 = runJson(['scripts/audit-slop.mjs', 'tests/fixtures/13-clean-positive.html', '--strict', '--json']);
  assert.equal(r13.status, 0, `13-clean-positive failed: ${JSON.stringify(r13.json.gates)} ${JSON.stringify(r13.json.advisories)}`);
});

// 6. prep-media real ffmpeg test (if ffmpeg available)
await test('prep-media validates invalid args and handles sequence + web-video with real video', () => {
  assert.notEqual(runNode(['scripts/prep-media.mjs', 'x.mp4', '--fps', '0', '--dry-run']).status, 0);
  assert.notEqual(runNode(['scripts/prep-media.mjs', 'x.mp4', '--quality', '150', '--dry-run']).status, 0);
  assert.notEqual(runNode(['scripts/prep-media.mjs', 'x.mp4', '--out', '.']).status, 0, 'prep-media must reject --out .');
  let hasFfmpeg = false;
  try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); hasFfmpeg = true; } catch {}
  if (!hasFfmpeg) { console.log('    (skipping live ffmpeg encode; binary not on PATH)'); return; }
  const tmpRoot = path.join(ROOT, '.tmp-prep-test');
  fs.rmSync(tmpRoot, { recursive: true, force: true });
  fs.mkdirSync(tmpRoot, { recursive: true });
  try {
    const sample = path.join(tmpRoot, 'tiny.mp4');
    execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'testsrc=duration=0.6:size=320x180:rate=10', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', sample], { stdio: 'ignore' });
    const seqOut = path.join(tmpRoot, 'seq');
    const seq = runJson(['scripts/prep-media.mjs', sample, '--mode', 'sequence', '--fps', '5', '--width', '320', '--out', seqOut]).json;
    assert.ok(seq.frameCount >= 2 && fs.existsSync(path.join(seqOut, 'manifest.json')));
    const vidOut = path.join(tmpRoot, 'vid');
    const vid = runJson(['scripts/prep-media.mjs', sample, '--mode', 'web-video', '--width', '320', '--out', vidOut]).json;
    assert.ok(fs.existsSync(path.join(vidOut, 'hero.mp4')) && fs.existsSync(path.join(vidOut, 'manifest.json')) && vid.mode === 'web-video');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

// 7. Multiline lint-static, self-linted templates & profile-motion --device both --runs 2
await test('lint-static handles multiline JSX/HTML tags and templates/modules self-lint cleanly', () => {
  const multiline = `<img\n  src="hero.jpg"\n  alt="Product view"\n/>\n<div\n  className="card"\n  role="button"\n  onClick={fn}\n>Click</div>`;
  const findings = lintContent('component.jsx', multiline);
  assert.equal(findings.filter((f) => f.severity === 'gate').length, 0, `Unexpected gate on multiline JSX: ${JSON.stringify(findings)}`);
  const modDir = path.join(ROOT, 'templates', 'modules');
  for (const f of fs.readdirSync(modDir)) {
    const res = lintContent(path.join('templates/modules', f), fs.readFileSync(path.join(modDir, f), 'utf8'));
    assert.equal(res.length, 0, `Template ${f} triggered lint finding: ${JSON.stringify(res)}`);
  }
});

await test('profile-motion supports --device both and --runs 2', () => {
  const r = runJson(['scripts/profile-motion.mjs', 'tests/fixtures/13-clean-positive.html', '--device', 'both', '--runs', '2', '--json']);
  assert.equal(r.status, 0, `profile-motion --device both failed: ${r.stderr}`);
  assert.ok(r.json.devices && r.json.devices.desktop && r.json.devices.mobile, 'devices.desktop/mobile missing');
  assert.equal(r.json.runs, 2);
});

await test('multi-URL extract-dna synthesis & micro-craft fields', () => {
  const multi = runJson(['scripts/extract-dna.mjs', 'demo/after.html', 'tests/fixtures/13-clean-positive.html', '--json']);
  assert.equal(multi.status, 0, `multi extract-dna failed: ${multi.stderr}`);
  assert.equal(multi.json.mode, 'multi-reference');
  assert.equal(multi.json.count, 2);
  assert.ok(multi.json.synthesis && Array.isArray(multi.json.synthesis.buttonAnimations), 'synthesis.buttonAnimations missing');
  const first = multi.json.sites[0];
  assert.ok(first.layout.radiiByRole && first.motion.buttonHover && first.layout.nav.morphsOnScroll && first.typography.separation && first.layout.menus && first.layout.features, 'micro-craft DNA fields missing');
});

await test('audit-slop flags empty-visual-box & lint-static flags file-module-cors', () => {
  const corsFindings = lintContent('standalone.html', '<!doctype html><html lang="en"><head><title>T</title></head><body><main><script type="module" src="./app.js"></script></main></body></html>');
  assert.ok(corsFindings.some((f) => f.ruleId === 'file-module-cors'), 'Expected file-module-cors advisory');

  const tmpEmpty = path.join(ROOT, '.tmp-empty-box.html');
  fs.writeFileSync(tmpEmpty, '<!doctype html><html lang="en"><head><title>Empty Box</title><style>body{background:#F7F7F4;color:#14120B;font-family:sans-serif;}</style></head><body><main style="padding:40px;"><h1>Sample Heading</h1><p>This is a clean sample page with enough body text to pass the content gate cleanly without any issues.</p><div style="width:320px;height:200px;background:#E5E5E0;border:1px solid #CCC;"></div></main></body></html>', 'utf8');
  try {
    const r = runJson(['scripts/audit-slop.mjs', tmpEmpty, '--json']).json;
    assert.ok(r.advisories.some((a) => a.id === 'empty-visual-box'), `Expected empty-visual-box advisory, got ${JSON.stringify(r.advisories)}`);
  } finally {
    fs.rmSync(tmpEmpty, { force: true });
  }
});

await test('Regression: lint-static static-aria-hidden-focus checks opening tag only', () => {
  const ok = lintContent('ok.html', '<!doctype html><html lang="en"><head><title>T</title></head><body><main><a href="#x">Go <span aria-hidden="true">-&gt;</span></a><button type="button">Run <span aria-hidden="true">+</span></button></main></body></html>');
  assert.equal(ok.filter((f) => f.ruleId === 'static-aria-hidden-focus').length, 0, 'Child aria-hidden span must NOT fail focusable check');
  const bad = lintContent('bad.html', '<!doctype html><html lang="en"><head><title>T</title></head><body><main><button aria-hidden="true">Bad</button></main></body></html>');
  assert.equal(bad.filter((f) => f.ruleId === 'static-aria-hidden-focus').length, 1, 'aria-hidden on button itself MUST fail');
});

await test('Regression: extract-dna smoothScroll/bgPhotoCount/webglCount/footer SVG + nested stickyRunways', () => {
  const tmpHtml = path.join(ROOT, '.tmp-alive-probe.html');
  fs.writeFileSync(tmpHtml, `<!doctype html><html lang="en" class="lenis"><head><title>Alive Probe</title><style>
    body { margin:0; background:#14120B; color:#EDECEC; font-family:sans-serif; }
    .runway { min-height: 180vh; }
    .pin { position: sticky; top: 0; height: 90vh; }
  </style></head><body><main><section class="runway"><div class="pin"><h1>Alive Heading</h1><p>This sample page verifies nested sticky detection, smooth scroll, and large footer SVG wordmark extraction cleanly.</p></div></section></main>
  <footer><svg width="320" height="80" viewBox="0 0 320 80"><rect width="320" height="80" fill="currentColor"/></svg></footer></body></html>`, 'utf8');
  try {
    const dna = runJson(['scripts/extract-dna.mjs', tmpHtml, '--json']).json;
    assert.equal(dna.motion.smoothScroll, true, 'Expected smoothScroll=true with .lenis class');
    assert.equal(typeof dna.media.bgPhotoCount, 'number', 'media.bgPhotoCount must be number');
    assert.equal(typeof dna.media.webglCount, 'number', 'media.webglCount must be number');
    assert.equal(dna.layout.footer.hasOversizedWordmark, true, 'Large footer SVG must flag hasOversizedWordmark');
    assert.ok(dna.motion.scrollAnimations.stickySectionCount >= 1, 'Nested sticky stage must count in stickySectionCount');

    const pm = runJson(['scripts/profile-motion.mjs', tmpHtml, '--json']).json;
    assert.ok(pm.stickyRunways >= 1, `Nested sticky stage must count in profile-motion stickyRunways (got ${pm.stickyRunways})`);
  } finally {
    fs.rmSync(tmpHtml, { force: true });
  }
});

await test('Regression: lint-static detects 6 new competitor-grade AI-slop tells as advisories', () => {
  const slop = [
    '<!doctype html><html lang="en"><head><title>Slop</title><style>',
    '.hero-badge { border-radius: 9999px; font-weight: 900; box-shadow: 0 0 24px rgba(139, 92, 246, 0.5); }',
    '</style></head><body><main>',
    '<div class="hero-badge rounded-full animate-pulse border-l-4 border-indigo-500">New</div>',
    '<h1>Welcome back, Founder!</h1>',
    '<input type="search" placeholder="Search anything..." />',
    '</main></body></html>',
  ].join('\n');
  const findings = lintContent('slop.html', slop);
  const ids = new Set(findings.map((f) => f.ruleId));
  for (const expected of [
    'decorative-pulse-bounce',
    'colored-glow-shadow',
    'side-stripe-card',
    'heavy-display-weight',
    'hero-eyebrow-pill',
    'slop-greeting-or-exclaim',
  ]) {
    assert.ok(ids.has(expected), `Expected ${expected} in ${JSON.stringify([...ids])}`);
  }
  assert.ok(findings.filter((f) => ['decorative-pulse-bounce', 'colored-glow-shadow', 'side-stripe-card', 'heavy-display-weight', 'hero-eyebrow-pill', 'slop-greeting-or-exclaim'].includes(f.ruleId)).every((f) => f.severity === 'advisory'), 'New slop tells must be advisory, not hard gates');
});

await test('Regression: audit-slop detects hero-eyebrow-pill, pill-spam, and colored-glow-shadow', () => {
  const tmpSlop = path.join(ROOT, '.tmp-pill-slop.html');
  const pills = Array.from({ length: 9 }, (_, i) => `<span class="tag">Tag ${i + 1}</span>`).join(' ');
  fs.writeFileSync(tmpSlop, `<!doctype html><html lang="en"><head><title>Pill Slop</title><style>
    body { margin:0; padding:40px; background:#14120B; color:#EDECEC; font-family:sans-serif; }
    .eyebrow { display:inline-block; padding:4px 12px; border-radius:9999px; border:1px solid #F54E00; font-size:12px; margin-bottom:12px; }
    .tag { display:inline-block; padding:4px 10px; border-radius:9999px; background:#25221B; border:1px solid #3C382D; font-size:12px; margin:4px; }
    .glow { padding:20px; margin-top:20px; border-radius:12px; background:#1B1913; box-shadow:0 0 28px rgba(139, 92, 246, 0.55); }
  </style></head><body><main>
    <div class="eyebrow">Introducing v2</div>
    <h1>Product headline for pill slop regression check</h1>
    <p>This fixture provides enough readable body copy to verify live DOM slop advisories cleanly.</p>
    <div>${pills}</div>
    <div class="glow">Glowing card content for neon shadow check.</div>
  </main></body></html>`, 'utf8');
  try {
    const r = runJson(['scripts/audit-slop.mjs', tmpSlop, '--json']).json;
    const advIds = new Set(r.advisories.map((a) => a.id));
    assert.ok(advIds.has('hero-eyebrow-pill'), `Expected hero-eyebrow-pill, got ${JSON.stringify([...advIds])}`);
    assert.ok(advIds.has('pill-spam'), `Expected pill-spam, got ${JSON.stringify([...advIds])}`);
    assert.ok(advIds.has('colored-glow-shadow'), `Expected colored-glow-shadow, got ${JSON.stringify([...advIds])}`);
  } finally {
    fs.rmSync(tmpSlop, { force: true });
  }
});

await runV115Regressions(ROOT, test, runNode, runJson);

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
