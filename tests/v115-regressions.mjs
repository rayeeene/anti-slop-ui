/**
 * tests/v115-regressions.mjs - Comprehensive regression suite for all v1.1.5 audit findings (B1-B13).
 * Runs hermetically using isolated temp directories cleaned up in finally blocks.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { THROTTLE_PRESETS, HONESTY_PATTERNS } from '../config/thresholds.mjs';
import { getPngDimensions } from '../scripts/lib/png-utils.mjs';
import { assertSafeOutDir, countSequenceFrames, atomicPromoteDir } from '../scripts/prep-media.mjs';
import { lintContent } from '../scripts/lint-static.mjs';
import { pickDesign } from '../scripts/pick-design.mjs';
import { checkRefs } from '../scripts/check-refs.mjs';
import { validateReceipt } from '../scripts/check-grounding.mjs';
import { runSelfTest } from '../evals/run-eval.mjs';

export async function runV115Regressions(ROOT, test, runNode, runJson) {
  const makeTmp = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), `antislop-${prefix}-`));

  // B1: prep-media safety
  await test('v1.1.5 B1: prep-media refuses sentinel/non-owned dir, supports >9,999 frames & rollback', () => {
    const tmp = makeTmp('prep');
    try {
      const victim = path.join(tmp, 'victim');
      fs.mkdirSync(victim, { recursive: true });
      const src = path.join(victim, 'source.mp4');
      const sentinel = path.join(victim, 'USER-DATA-sentinel.txt');
      fs.writeFileSync(src, 'fake-video');
      fs.writeFileSync(sentinel, 'do-not-delete');

      assert.throws(() => assertSafeOutDir(victim, src, { force: true, cwd: ROOT, home: os.homedir() }), /Refusing/);
      assert.ok(fs.existsSync(sentinel) && fs.existsSync(src), 'Sentinel or source deleted!');

      const unowned = path.join(tmp, 'unowned');
      fs.mkdirSync(unowned, { recursive: true });
      fs.writeFileSync(path.join(unowned, 'keep.txt'), 'keep');
      assert.throws(() => assertSafeOutDir(unowned, path.join(tmp, 'other.mp4'), { force: true, cwd: ROOT, home: os.homedir() }), /not owned/);
      assert.ok(fs.existsSync(path.join(unowned, 'keep.txt')));

      const seq = countSequenceFrames(['frame-0001.webp', 'frame-9999.webp', 'frame-10000.webp', 'ignore.txt']);
      assert.equal(seq.frameCount, 3);
      assert.equal(seq.digitWidth, 5);
      assert.equal(seq.pattern, 'frame-%05d.webp');

      // Rollback simulation on rename failure
      const prevDir = path.join(tmp, 'prev');
      const newDir = path.join(tmp, 'new');
      fs.mkdirSync(prevDir, { recursive: true });
      fs.mkdirSync(newDir, { recursive: true });
      fs.writeFileSync(path.join(prevDir, 'old.txt'), 'old');
      fs.writeFileSync(path.join(newDir, 'fresh.txt'), 'fresh');

      let renameCalls = 0;
      const fakeFs = {
        ...fs,
        renameSync(a, b) {
          renameCalls += 1;
          if (renameCalls === 2) throw Object.assign(new Error('Simulated rename failure'), { code: 'EINVAL' });
          return fs.renameSync(a, b);
        },
      };
      assert.throws(() => atomicPromoteDir(newDir, prevDir, fakeFs), /Simulated rename failure/);
      assert.ok(fs.existsSync(path.join(prevDir, 'old.txt')), 'Backup rollback failed!');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // B2: Honesty bypasses (hidden source, hidden fictional, ancestor opacity, aria-hidden, sr-only, mobile-only)
  await test('v1.1.5 B2: audit-slop catches all hidden claim-source and disclosure bypasses', () => {
    const tmp = makeTmp('honesty');
    const write = (name, body) => {
      const p = path.join(tmp, name);
      fs.writeFileSync(p, `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${name}</title><style>
        body{margin:0;padding:40px;background:#F7F7F4;color:#14120B;font-family:sans-serif;font-size:16px;}
        .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);}
        .mc{display:none;}
        @media(max-width:767px){.mc{display:block;}}
      </style></head>${body}</html>`, 'utf8');
      return p;
    };
    try {
      const cases = [
        ['hidden-source.html', `<body><main><span data-claim-source="https://unrelated.example/" hidden></span><h1>Platform Overview</h1><p>SOC 2 certified. Trusted by 10,000+ teams. 99.99% uptime for production workloads.</p></main></body>`],
        ['op0-disclosure.html', `<body data-fictional="true"><main><p style="opacity:0;position:absolute">Fictional demo</p><h1>Platform Overview</h1><p>SOC 2 certified. Trusted by 10,000+ teams for production workloads every day.</p></main></body>`],
        ['anc-op0-disc.html', `<body data-fictional="true"><main><div style="opacity:0"><p>Fictional demo</p></div><h1>Platform Overview</h1><p>SOC 2 certified. Trusted by 10,000+ teams for production workloads every day.</p></main></body>`],
        ['aria-hidden-disc.html', `<body data-fictional="true"><main><p aria-hidden="true">Fictional demo</p><h1>Platform Overview</h1><p>SOC 2 certified. Trusted by 10,000+ teams for production workloads every day.</p></main></body>`],
        ['sr-disc.html', `<body data-fictional="true"><main><p class="sr">Fictional demo</p><h1>Platform Overview</h1><p>SOC 2 certified. Trusted by 10,000+ teams for production workloads every day.</p></main></body>`],
        ['mobile-only-claim.html', `<body><main><h1>Platform Overview</h1><p>Clean neutral product copy describing our calm desktop workflow and documentation tools.</p><div class="mc"><p>SOC 2 certified. Trusted by 10,000+ teams. 99.99% uptime.</p></div></main></body>`],
        ['js-url-source.html', `<body><main><div data-claim-source="javascript:alert(1)"><h1>Platform Overview</h1><p>SOC 2 certified. Trusted by 10,000+ teams for production workloads.</p></div></main></body>`],
      ];
      for (const [name, body] of cases) {
        const f = write(name, body);
        const r = runJson(['scripts/audit-slop.mjs', f, '--json']);
        assert.equal(r.json.gates.honesty.passed, false, `${name} MUST fail honesty gate`);
        assert.ok(r.json.score <= 49, `${name} score must be <= 49 (got ${r.json.score})`);
      }
      // Valid scoped sourced claim passes honesty
      const okFile = write('valid-source.html', `<body><main><div data-claim-source="https://example.com/audit"><h1>Platform Overview</h1><p>SOC 2 certified infrastructure documented clearly for engineering teams reviewing deployment controls.</p></div></main></body>`);
      const okRes = runJson(['scripts/audit-slop.mjs', okFile, '--json']);
      assert.equal(okRes.json.gates.honesty.passed, true, `valid-source.html must pass honesty: ${JSON.stringify(okRes.json.gates.honesty)}`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // B3: Contrast (gradient over opaque bg, transparent/0.04 alpha with & without axe)
  await test('v1.1.5 B3: contrast gate catches gradient-over-opaque-bg and transparent text', () => {
    const tmp = makeTmp('contrast');
    try {
      const gradFile = path.join(tmp, 'grad.html');
      fs.writeFileSync(gradFile, `<!doctype html><html lang="en"><head><title>Grad</title><style>
        body{margin:0;padding:40px;font-family:sans-serif;font-size:16px;background:#000;color:#fff;}
        .box{padding:40px;background-color:#000;background-image:linear-gradient(90deg,#000 0%,#000 50%,#fff 50%,#fff 100%);}
      </style></head><body><main><div class="box"><h1>Heading over split gradient</h1><p>White text stretching over the bright white gradient half must fail contrast checks reliably.</p></div></main></body></html>`);
      const rg = runJson(['scripts/audit-slop.mjs', gradFile, '--json']).json;
      assert.equal(rg.gates.contrast.passed, false, 'gradient-over-opaque-bg must fail contrast gate');
      assert.ok(rg.score <= 49);

      const transFile = path.join(tmp, 'trans.html');
      fs.writeFileSync(transFile, `<!doctype html><html lang="en"><head><title>Trans</title><style>
        body{margin:0;padding:40px;font-family:sans-serif;font-size:16px;background:#F7F7F4;color:#14120B;}
      </style></head><body><main><h1>Visible Title</h1><p style="color:transparent">Invisible transparent paragraph with plenty of readable content words for the content gate check.</p><p style="color:rgba(0,0,0,0.04)">Near zero alpha paragraph text that should definitely fail contrast checks even without axe.</p></main></body></html>`);
      const rtNoAxe = runJson(['scripts/audit-slop.mjs', transFile, '--no-axe', '--json']).json;
      assert.equal(rtNoAxe.gates.contrast.passed, false, 'transparent text must fail contrast gate even with --no-axe');
      assert.equal(rtNoAxe.gates.accessibility.passed, false, '--no-axe must fail accessibility gate (incomplete)');
      assert.ok(rtNoAxe.score <= 49);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // B4 & B7: Keyboard 4-button trap, content hidden/mobile-blank, mobile-only console error, no-axe
  await test('v1.1.5 B4/B7: 4-button trap, sr-only/ancestor-opacity/mobile-blank content, mobile runtime error', () => {
    const tmp = makeTmp('a11y');
    try {
      const trap4 = path.join(tmp, 'trap4.html');
      fs.writeFileSync(trap4, `<!doctype html><html lang="en"><head><title>Trap4</title><style>
        body{margin:0;padding:40px;background:#F7F7F4;color:#14120B;font-family:sans-serif;}
        button{padding:10px 14px;margin:4px;}
      </style></head><body><main><h1>Keyboard Trap Test</h1><p>This page contains a four-button keyboard trap alongside outside focusable buttons.</p>
      <button id="t1">Trap 1</button><button id="t2">Trap 2</button><button id="t3">Trap 3</button><button id="t4">Trap 4</button>
      <button id="o1">Out 1</button><button id="o2">Out 2</button><button id="o3">Out 3</button><button id="o4">Out 4</button><button id="o5">Out 5</button><button id="o6">Out 6</button>
      <script>
        const ids=['t1','t2','t3','t4'].map(i=>document.getElementById(i));
        ids.forEach((b,idx)=>b.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();ids[(idx+(e.shiftKey?3:1))%4].focus();}}));
      </script></main></body></html>`);
      const rt = runJson(['scripts/audit-slop.mjs', trap4, '--json']).json;
      assert.equal(rt.gates.accessibility.passed, false, '4-button trap must fail accessibility');
      assert.equal(rt.keyboard.tabCycleTrap, true, 'tabCycleTrap must be true for 4-button trap');

      const srOnly = path.join(tmp, 'sr.html');
      fs.writeFileSync(srOnly, `<!doctype html><html lang="en"><head><title>SR Only</title><style>
        body{background:#F7F7F4;color:#14120B;}
        .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);}
      </style></head><body><main><h1 class="sr">Hidden heading</h1><p class="sr">Screen reader only paragraph with more than eighty characters of text that is not visible to sighted users.</p></main></body></html>`);
      assert.equal(runJson(['scripts/audit-slop.mjs', srOnly, '--json']).json.gates.content.passed, false, 'sr-only-only must fail content');

      const ancOp = path.join(tmp, 'anc-op.html');
      fs.writeFileSync(ancOp, `<!doctype html><html lang="en"><head><title>Anc Op</title><style>body{background:#F7F7F4;color:#14120B;}</style></head><body><main style="opacity:0"><h1>Invisible Heading</h1><p>Visible DOM text wrapped inside an opacity zero ancestor has zero painted pixels and must fail content.</p></main></body></html>`);
      assert.equal(runJson(['scripts/audit-slop.mjs', ancOp, '--json']).json.gates.content.passed, false, 'ancestor opacity:0 must fail content');

      const mobBlank = path.join(tmp, 'mob-blank.html');
      fs.writeFileSync(mobBlank, `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Mob Blank</title><style>
        body{background:#F7F7F4;color:#14120B;font-family:sans-serif;padding:40px;}
        @media(max-width:767px){main{display:none;}}
      </style></head><body><main><h1>Desktop Only Page</h1><p>Plenty of readable text on desktop viewports, but completely hidden and blank on mobile phones.</p></main></body></html>`);
      assert.equal(runJson(['scripts/audit-slop.mjs', mobBlank, '--json']).json.gates.content.passed, false, 'mobile-blank must fail content');

      const modalNoEsc = path.join(tmp, 'modal.html');
      fs.writeFileSync(modalNoEsc, `<!doctype html><html lang="en"><head><title>Modal</title><style>
        body{margin:0;padding:40px;background:#F7F7F4;color:#14120B;font-family:sans-serif;}
        .dlg{position:fixed;inset:40px;background:#FFF;padding:24px;border:1px solid #333;z-index:20;}
      </style></head><body><main><h1>Modal Test Page</h1><p>Body text behind an open dialog that ignores the Escape key press completely.</p><div class="dlg" role="dialog" aria-modal="true" aria-label="Test dialog"><p>Open dialog ignoring Escape key.</p><button id="okBtn">Keep open</button></div></main></body></html>`);
      const rmRes = runJson(['scripts/audit-slop.mjs', modalNoEsc, '--json']).json;
      assert.equal(rmRes.keyboard.modalProbe.status, 'failed', 'open modal ignoring Escape must fail modalProbe');
      assert.equal(rmRes.gates.accessibility.passed, false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // B5 & B6 & B7: rAF reduced-motion, blank WebGL2 canvas, pointerdown 320ms INP, throttle preset order
  await test('v1.1.5 B5/B6/B7: rAF under reduce, blank WebGL2, pointerdown 320ms, throttle monotonicity', () => {
    assert.ok(THROTTLE_PRESETS.fast3g.latency < THROTTLE_PRESETS.slow4g.latency, 'fast3g must have lower latency than slow4g');
    assert.ok(THROTTLE_PRESETS.fast3g.downloadThroughput > THROTTLE_PRESETS.slow4g.downloadThroughput, 'fast3g must be faster than slow4g');

    const tmp = makeTmp('motion');
    try {
      const rafFile = path.join(tmp, 'raf.html');
      fs.writeFileSync(rafFile, `<!doctype html><html lang="en"><head><title>rAF</title><style>body{background:#F7F7F4;color:#14120B;font-family:sans-serif;padding:40px;}</style></head><body><main><h1>rAF Loop Page</h1><p>This page runs an endless requestAnimationFrame loop even when prefers-reduced-motion is reduce.</p><canvas id="c" width="200" height="80"></canvas><button type="button">Action</button><script>
        const ctx=document.getElementById('c').getContext('2d');let x=0;
        function loop(){x=(x+3)%180;ctx.fillStyle='#F7F7F4';ctx.fillRect(0,0,200,80);ctx.fillStyle='#14120B';ctx.fillRect(x,20,20,40);requestAnimationFrame(loop);}
        requestAnimationFrame(loop);
      </script></main></body></html>`);
      assert.equal(runJson(['scripts/audit-slop.mjs', rafFile, '--json']).json.gates.accessibility.passed, false, 'audit-slop must fail rAF loop under reduce');
      assert.equal(runJson(['scripts/profile-motion.mjs', rafFile, '--json']).json.gates.reducedMotion.passed, false, 'profile-motion must fail rAF loop under reduce');

      const glFile = path.join(tmp, 'blank-gl.html');
      fs.writeFileSync(glFile, `<!doctype html><html lang="en"><head><title>Blank GL</title><style>body{background:#F7F7F4;color:#14120B;font-family:sans-serif;padding:40px;}</style></head><body><main><h1>Blank WebGL2 Page</h1><p>Creates a WebGL2 context with zero draw calls so the canvas appears totally blank.</p><canvas id="gl" width="300" height="150"></canvas><button type="button">Action</button><script>document.getElementById('gl').getContext('webgl2');</script></main></body></html>`);
      const agl = runJson(['scripts/audit-slop.mjs', glFile, '--json']).json;
      assert.ok(agl.canvases.blankCount >= 1, 'audit-slop must detect blank WebGL2 canvas');
      const mgl = runJson(['scripts/profile-motion.mjs', glFile, '--json']).json;
      assert.equal(mgl.gates.canvas.passed, false, 'profile-motion canvas gate must fail blank WebGL2');

      const pdFile = path.join(tmp, 'pd.html');
      fs.writeFileSync(pdFile, `<!doctype html><html lang="en"><head><title>Pointerdown</title><style>body{background:#F7F7F4;color:#14120B;font-family:sans-serif;padding:40px;}</style></head><body><main><h1>Pointerdown Block</h1><p>Clicking the button blocks the main thread during pointerdown for 320 milliseconds.</p><button id="b" type="button">Slow Pointerdown</button><script>document.getElementById('b').addEventListener('pointerdown',()=>{const t=performance.now();while(performance.now()-t<320){}});</script></main></body></html>`);
      const mpd = runJson(['scripts/profile-motion.mjs', pdFile, '--json']).json;
      assert.equal(mpd.gates.interaction.passed, false, `pointerdown 320ms must fail interaction (got ${mpd.inpProxyMs}ms)`);
      assert.ok(mpd.inpProxyMs >= 200, `expected inpProxyMs >= 200, got ${mpd.inpProxyMs}`);

      const noBtnFile = path.join(tmp, 'nobtn.html');
      fs.writeFileSync(noBtnFile, `<!doctype html><html lang="en"><head><title>No Btn</title><style>body{background:#F7F7F4;color:#14120B;font-family:sans-serif;padding:40px;}</style></head><body><main><h1>Static Read Page</h1><p>A static page with zero interactive controls should report interaction as not-measured, not 0ms pass.</p></main></body></html>`);
      const mnb = runJson(['scripts/profile-motion.mjs', noBtnFile, '--json']).json;
      assert.equal(mnb.gates.interaction.status, 'not-measured', 'no-target must report not-measured');
      assert.equal(mnb.gates.interaction.passed, false);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // B8: lint-static parity (fakeStats, multiline, hidden fictional, sourced pass, JSX-in-JS, dead href)
  await test('v1.1.5 B8: lint-static fakeStats, multiline, hidden fictional, sourced PASS, JSX-in-JS', () => {
    const lintSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'lint-static.mjs'), 'utf8');
    for (const key of Object.keys(HONESTY_PATTERNS)) {
      assert.ok(lintSrc.includes(`HONESTY_PATTERNS.${key}`), `HONESTY_PATTERNS.${key} is unused in lint-static.mjs`);
    }
    const f1 = lintContent('t.html', '<html><body><main><p>99.99% uptime for Fortune 50 teams, rated 4.9/5 on G2.</p></main></body></html>');
    assert.ok(f1.some((f) => f.ruleId === 'unverified-metric'), 'Expected fakeStats unverified-metric');

    const f2 = lintContent('t.html', '<html><body><main><p>Trusted by\n10,000+ teams and SOC\n2 certified.</p></main></body></html>');
    assert.ok(f2.some((f) => f.ruleId === 'unverified-social-proof'), 'Expected multiline social proof');
    assert.ok(f2.some((f) => f.ruleId === 'unverified-cert'), 'Expected multiline cert');

    const f3 = lintContent('t.html', '<html><body><main><span data-fictional="true" hidden>Fictional demo</span><p>SOC 2 certified.</p></main></body></html>');
    assert.ok(f3.some((f) => f.ruleId === 'unverified-cert'), 'Hidden fictional span must NOT exempt SOC 2');

    const f4 = lintContent('t.html', '<!doctype html><html lang="en"><head><title>T</title></head><body><main><p data-claim-source="https://example.com/soc2">SOC 2 certified.</p></main></body></html>');
    assert.equal(f4.filter((f) => f.ruleId === 'unverified-cert').length, 0, 'Valid scoped data-claim-source must NOT flag');

    const f5 = lintContent('t.html', '<!doctype html><html lang="en"><head><title>T</title></head><body><main><a href="#">Dead</a><div role="button">Click</div></main></body></html>');
    assert.ok(f5.some((f) => f.ruleId === 'dead-href-hash'));
    assert.ok(f5.some((f) => f.ruleId === 'role-clickable-no-keyboard'));

    const f6 = lintContent('comp.js', 'export function View() { return <img src="x.png" />; }');
    assert.ok(f6.some((f) => f.ruleId === 'static-img-alt'), 'JSX inside .js file must be scanned');
  });

  // B9: extract-dna anatomy, hidden nav, % radius, card radius, multi-blank refusal, section shots & font stack
  await test('v1.1.5 B9: extract-dna hidden nav, % radius, CTA/card ranking, font stack & multi-blank refusal', () => {
    const tmp = makeTmp('dna');
    try {
      const probe = path.join(tmp, 'dna-probe.html');
      fs.writeFileSync(probe, `<!doctype html><html lang="en"><head><title>DNA Probe</title><style>
        body{margin:0;background:#F7F7F4;color:#14120B;font-family:"Times New Roman", serif;}
        header.hidden-nav{height:88px;opacity:0;background:#111111;}
        header.vis-nav{box-sizing:border-box;height:52px;background:#FFFFFF;border-bottom:1px solid #DDD;display:flex;align-items:center;justify-content:space-between;padding:0 24px;}
        .signin{border-radius:9999px;background:#EEEEEE;color:#000;padding:8px 12px;border:0;}
        .cta{border-radius:8px;background:#1D4ED8;color:#FFFFFF;padding:12px 20px;border:0;}
        .card{border-radius:14px;background:#FFFFFF;padding:24px;border:1px solid #DDD;}
        .dot{width:12px;height:12px;border-radius:50%;background:#1D4ED8;}
        section{padding:64px 24px;}
      </style></head><body>
        <header class="hidden-nav"><a href="/">Old 1</a><a href="/x">Old 2</a></header>
        <header class="vis-nav"><a href="/">Brand</a><nav><a href="/a">A</a><a href="/b">B</a><a href="/c">C</a></nav><button class="signin">Sign in</button></header>
        <main>
          <section><h1>Main Product Headline</h1><p>Readable body copy describing the layout anatomy and radius extraction probe cleanly.</p><button class="cta">Get started</button><div class="dot"></div></section>
          <section><article class="card"><h2>Card Heading</h2><p>Card content with a fourteen pixel border radius.</p></article></section>
        </main>
        <footer><div><ul><li>One</li></ul></div><div><ul><li>Two</li></ul></div></footer>
      </body></html>`);
      const dna = runJson(['scripts/extract-dna.mjs', probe, '--json']).json;
      assert.equal(dna.layout.nav.height, 52, `Expected visible 52px nav, got ${dna.layout.nav.height}`);
      assert.equal(dna.layout.buttons.primaryRadius, '8px', `Expected 8px main CTA, got ${dna.layout.buttons.primaryRadius}`);
      assert.equal(dna.layout.radiiByRole.card, '14px', `Expected 14px card radius, got ${dna.layout.radiiByRole.card}`);
      assert.ok(dna.layout.radii.includes('50%'), `Expected 50% radius preserved, got ${JSON.stringify(dna.layout.radii)}`);
      assert.ok(dna.typography.h1.fontStack.join(',').includes('serif'), 'Expected serif fallback preserved');
      assert.equal(dna.layout.footer.columnCount, 2, `Expected 2 footer cols, got ${dna.layout.footer.columnCount}`);
      assert.equal(dna.layout.anatomy.sections.length, 2);

      // Multi-blank refusal
      const b1 = path.join(tmp, 'b1.html');
      const b2 = path.join(tmp, 'b2.html');
      fs.writeFileSync(b1, '<!doctype html><html><head><title>B1</title></head><body></body></html>');
      fs.writeFileSync(b2, '<!doctype html><html><head><title>B2</title></head><body></body></html>');
      assert.notEqual(runNode(['scripts/extract-dna.mjs', b1, b2, '--tokens', 'css']).status, 0, 'multi blank must exit non-zero');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // B9b: extract-dna --shots-dir 2x manifest, synthesis provenance labels, --init-design exclusions
  await test('v1.1.5 B9b: extract-dna 2x shots manifest, honest synthesis labels & DESIGN.md exclusions', () => {
    const tmp = makeTmp('dna-shots');
    try {
      const shotsDir = path.join(tmp, 'shots');
      const targetA = path.join(ROOT, 'demo', 'after.html');
      const targetB = path.join(ROOT, 'tests', 'fixtures', '13-clean-positive.html');
      const res = runJson(['scripts/extract-dna.mjs', targetA, targetB, '--shots-dir', shotsDir, '--dpr', '2', '--shot-max-sections', '2', '--json']);
      assert.equal(res.status, 0, `extract-dna --shots-dir failed: ${res.stderr}`);
      assert.ok(res.json.screenshots && res.json.screenshots.captured, 'Expected screenshots captured in JSON');

      const manifestPath = path.join(shotsDir, 'manifest.json');
      assert.ok(fs.existsSync(manifestPath), 'Expected manifest.json in shotsDir');
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      const targets = manifest.targets || manifest.sites || [];
      assert.equal(targets.length, 2, `Expected 2 targets in manifest, got ${targets.length}`);
      const subdirs = new Set(targets.map((t) => t.dir || t.slug || path.dirname((t.screenshots?.desktopFold || t.desktopFold || ''))));
      assert.equal(subdirs.size, 2, 'Expected 2 targets in separate subdirs');

      let checkedPng = false;
      for (const t of targets) {
        assert.ok(t.captured, `Expected captured=true for target ${t.slug}`);
        const foldRel = t.foldImage?.image || t.fullPageImage?.image || '';
        const candidates = [];
        if (foldRel) candidates.push(path.isAbsolute(foldRel) ? foldRel : path.join(shotsDir, foldRel));
        if (Array.isArray(t.sections)) {
          for (const s of t.sections) {
            if (s.image) candidates.push(path.isAbsolute(s.image) ? s.image : path.join(shotsDir, s.image));
          }
        }
        const existingPng = candidates.find((p) => p.endsWith('.png') && fs.existsSync(p));
        assert.ok(existingPng, `Expected at least one PNG for target ${JSON.stringify(t)}`);
        const dims = getPngDimensions(fs.readFileSync(existingPng));
        assert.equal(dims.width, 2880, `Expected 2x desktop width 2880px for ${existingPng}, got ${dims.width}`);
        checkedPng = true;
      }
      assert.ok(checkedPng, 'No PNG checked');

      // Honest token provenance labels
      const tokPrimary = runNode(['scripts/extract-dna.mjs', targetA, targetB, '--tokens', 'css']);
      assert.equal(tokPrimary.status, 0, tokPrimary.stderr);
      assert.match(tokPrimary.stdout, /Primary Reference Tokens/, 'Expected Primary Reference Tokens label without --pillars');

      const tokSynth = runNode(['scripts/extract-dna.mjs', targetA, targetB, '--tokens', 'css', '--pillars', 'typography=1']);
      assert.equal(tokSynth.status, 0, tokSynth.stderr);
      assert.match(tokSynth.stdout, /Multi-Reference Token Synthesis/, 'Expected Multi-Reference Token Synthesis label with --pillars');

      // --init-design exclusions and required sections
      const designPath = path.join(tmp, 'DESIGN.md');
      const initRes = runNode(['scripts/extract-dna.mjs', targetB, '--init-design', designPath]);
      assert.equal(initRes.status, 0, initRes.stderr);
      const md = fs.readFileSync(designPath, 'utf8');
      assert.match(md, /## Synthesis Blueprint/);
      assert.match(md, /## Visual Anchors/);
      assert.match(md, /## Do Not Borrow/);
      const exclMatch = md.match(/Explicit Exclusions \(>= 3 required\):\*\*([\s\S]*?)(?:\n## |\n- \*\*)/);
      assert.ok(exclMatch, 'Expected Explicit Exclusions (>= 3 required) section in DESIGN.md');
      const bullets = exclMatch[1].split(/\r?\n/).filter((l) => /^\s*-\s+\S/.test(l));
      assert.ok(bullets.length >= 3, `Expected >= 3 exclusion bullets, got ${bullets.length}`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  // B10: Template module hardening (lifecycle, cleanup, error fallback, bounds, wheel ctrlKey)
  await test('v1.1.5 B10: template modules cleanup, cancellation, error fallback & bounds', async () => {
    const mimeMap = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.mjs': 'text/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.png': 'image/png',
      '.svg': 'image/svg+xml',
    };
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      if (reqPath.startsWith('/__missing__/')) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      if (reqPath === '/__b10_test__.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>B10</title></head><body></body></html>');
        return;
      }
      const filePath = path.join(ROOT, decodeURIComponent(reqPath));
      if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': mimeMap[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    let browser;
    try {
      let chromium = null;
      for (const mod of ['playwright-core', 'playwright']) {
        try {
          const m = await import(mod);
          chromium = m.chromium || m.default?.chromium;
          if (chromium) break;
        } catch {}
      }
      assert.ok(chromium, 'Playwright not found');
      const launchArgs = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'];
      try { browser = await chromium.launch({ channel: 'chrome', headless: true, args: launchArgs }); }
      catch { browser = await chromium.launch({ headless: true, args: launchArgs }); }
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      await page.goto(`http://127.0.0.1:${port}/__b10_test__.html`, { waitUntil: 'domcontentloaded' });

      const results = await page.evaluate(async () => {
        const out = {};

        // 1. splitText preserves nested <em> and <a> on revert()
        const { splitText } = await import('/templates/modules/split-text.js');
        const stEl = document.createElement('h1');
        stEl.innerHTML = 'Craft <em>with</em> <a href="https://example.com">intent</a>';
        document.body.appendChild(stEl);
        const st = splitText(stEl, { by: 'words' });
        st.revert();
        out.splitHasEm = Boolean(stEl.querySelector('em'));
        out.splitHasA = Boolean(stEl.querySelector('a[href="https://example.com"]'));

        // 2. createDotMatrixLoader restores nodes, removes role/aria-live/inline styles
        const { createDotMatrixLoader } = await import('/templates/modules/dot-matrix-loader.js');
        const dmEl = document.createElement('div');
        dmEl.innerHTML = '<span>Original</span>';
        document.body.appendChild(dmEl);
        const dm = createDotMatrixLoader(dmEl, { label: 'Scanning' });
        dm.destroy();
        out.dmRestoredText = dmEl.textContent === 'Original';
        out.dmRemovedRole = !dmEl.hasAttribute('role');
        out.dmRemovedAriaLive = !dmEl.hasAttribute('aria-live');
        out.dmClearedStyle = dmEl.getAttribute('style') === null || dmEl.getAttribute('style') === '';

        // 3. createInertiaGallery restores inline styles & removes added tabindex/role/aria-label
        const { createInertiaGallery } = await import('/templates/modules/inertia-gallery.js');
        const igContainer = document.createElement('div');
        const igTrack = document.createElement('div');
        igContainer.style.overflow = 'auto';
        igContainer.appendChild(igTrack);
        document.body.appendChild(igContainer);
        const ig = createInertiaGallery({ container: igContainer, track: igTrack, label: 'Frames' });
        ig.destroy();
        out.igRemovedTabindex = !igContainer.hasAttribute('tabindex');
        out.igRemovedRole = !igContainer.hasAttribute('role');
        out.igRemovedAriaLabel = !igContainer.hasAttribute('aria-label');
        out.igRestoredOverflow = igContainer.style.overflow === 'auto';

        // 4. createOdometerNumber cancels pending rAFs on rapid set() + destroy()
        const { createOdometerNumber } = await import('/templates/modules/odometer-number.js');
        const odEl = document.createElement('span');
        document.body.appendChild(odEl);
        const od = createOdometerNumber(odEl, '100');
        od.set('200');
        od.set('345');
        od.destroy();
        out.odPendingZero = od.pendingCount === 0;

        // 5. createPageTransition destroy() mid-run cancels update callback
        const { createPageTransition } = await import('/templates/modules/page-transition.js');
        const origSvt = document.startViewTransition;
        document.startViewTransition = undefined;
        let ptCalled = false;
        const pt = createPageTransition({ duration: 80 });
        const ptRun = pt.run(() => { ptCalled = true; });
        pt.destroy();
        await ptRun;
        await new Promise((r) => setTimeout(r, 120));
        document.startViewTransition = origSvt;
        out.ptCancelled = ptCalled === false;

        // 6. createScrollSequence missing frame sets data-sequence-error & seq.error
        const { createScrollSequence } = await import('/templates/modules/scroll-sequence.js');
        const sqCanvas = document.createElement('canvas');
        sqCanvas.style.width = '120px';
        sqCanvas.style.height = '80px';
        document.body.appendChild(sqCanvas);
        const seq = createScrollSequence({
          canvas: sqCanvas,
          frameCount: 2,
          preloadRadius: 1,
          getSrc: (n) => `/__missing__/frame-${n}.webp`,
        });
        await new Promise((r) => setTimeout(r, 350));
        out.seqAttr = sqCanvas.getAttribute('data-sequence-error');
        out.seqErr = seq.error;
        seq.destroy();

        // 7. applyStaticGrain / removeStaticGrain clamps bounds & removes --surface-grain
        const { applyStaticGrain, removeStaticGrain } = await import('/templates/modules/static-grain.js');
        const grEl = document.createElement('div');
        document.body.appendChild(grEl);
        const grUrl = applyStaticGrain({ target: grEl, size: 9999, opacity: 1.5 });
        const b64 = grUrl.replace(/^url\(data:image\/png;base64,/, '').replace(/\)$/, '');
        const img = new Image();
        await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = `data:image/png;base64,${b64}`; });
        out.grainClampedSize = img.naturalWidth === 512 && img.naturalHeight === 512;
        out.grainSetVar = Boolean(grEl.style.getPropertyValue('--surface-grain'));
        removeStaticGrain({ target: grEl });
        out.grainRemovedVar = grEl.style.getPropertyValue('--surface-grain') === '';

        // 8. createSmoothScrollBridge does NOT preventDefault() on ctrlKey WheelEvent
        const { createSmoothScrollBridge } = await import('/templates/modules/smooth-scroll-bridge.js');
        const bridge = createSmoothScrollBridge({ enableWheelSmoothing: true });
        const wheelEv = new WheelEvent('wheel', { deltaY: 120, ctrlKey: true, cancelable: true, bubbles: true });
        window.dispatchEvent(wheelEv);
        out.wheelCtrlNotPrevented = wheelEv.defaultPrevented === false;
        bridge.destroy();

        return out;
      });

      assert.equal(results.splitHasEm, true, 'splitText.revert must preserve <em>');
      assert.equal(results.splitHasA, true, 'splitText.revert must preserve <a>');
      assert.equal(results.dmRestoredText, true, 'dot-matrix-loader must restore nodes');
      assert.equal(results.dmRemovedRole, true, 'dot-matrix-loader must remove role');
      assert.equal(results.dmRemovedAriaLive, true, 'dot-matrix-loader must remove aria-live');
      assert.equal(results.dmClearedStyle, true, 'dot-matrix-loader must clear inline styles');
      assert.equal(results.igRemovedTabindex, true, 'inertia-gallery must remove tabindex');
      assert.equal(results.igRemovedRole, true, 'inertia-gallery must remove role');
      assert.equal(results.igRemovedAriaLabel, true, 'inertia-gallery must remove aria-label');
      assert.equal(results.igRestoredOverflow, true, 'inertia-gallery must restore overflow style');
      assert.equal(results.odPendingZero, true, 'odometer-number pendingCount must be 0 after destroy()');
      assert.equal(results.ptCancelled, true, 'page-transition destroy() must cancel update callback');
      assert.equal(results.seqAttr, 'frame-load-failed', `Expected data-sequence-error="frame-load-failed", got ${results.seqAttr}`);
      assert.equal(results.seqErr, 'frame-load-failed', `Expected seq.error="frame-load-failed", got ${results.seqErr}`);
      assert.equal(results.grainClampedSize, true, 'static-grain must clamp size to 512px');
      assert.equal(results.grainSetVar, true, 'static-grain must set --surface-grain');
      assert.equal(results.grainRemovedVar, true, 'removeStaticGrain must remove --surface-grain');
      assert.equal(results.wheelCtrlNotPrevented, true, 'smooth-scroll-bridge must not preventDefault() on ctrlKey wheel');
    } finally {
      if (browser) await browser.close();
      await new Promise((resolve) => server.close(resolve));
    }
  });

  // B11/B12: check-refs, grounding validation & eval self-test
  await test('v1.1.5 B11/B12: check-refs, check-grounding, and eval self-test pass', () => {
    const cr = checkRefs(ROOT);
    assert.equal(cr.ok, true, `check-refs errors: ${cr.errors.join('; ')}`);
    const ev = runSelfTest(ROOT);
    assert.equal(ev.ok, true, `eval self-test failed: ${JSON.stringify(ev.checks)}`);
    const badReceipt = validateReceipt({ task: 'bad', mode: 'synthesis', loaded: [], visualEvidence: [], decisions: [], originalMoves: [], toolEvidence: [], status: 'complete' }, ROOT);
    assert.equal(badReceipt.ok, false, 'incomplete synthesis receipt must fail');
  });

  // B13: pick-design strict empty filter & CLI unknown flags exit 2
  await test('v1.1.5 B13: pick-design fails on empty filter; all CLIs exit 2 on unknown flags', () => {
    assert.throws(() => pickDesign({ themes: [], heroes: [], livingEffects: [], pricing: [], footers: [], microComponents: [] }, { mode: 'persuade' }), /No "themes" entries/);
    for (const s of ['lint-static.mjs', 'audit-slop.mjs', 'profile-motion.mjs', 'extract-dna.mjs', 'prep-media.mjs', 'pick-design.mjs', 'capture-refs.mjs', 'check-refs.mjs', 'check-grounding.mjs', 'bench-refs.mjs']) {
      const r = runNode([`scripts/${s}`, '--totally-unknown-flag']);
      assert.equal(r.status, 2, `${s} must exit 2 on unknown flag (got ${r.status})`);
    }
  });

  // Suppress unused import warning for execFileSync if unused
  void execFileSync;
}
