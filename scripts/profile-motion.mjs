#!/usr/bin/env node
/**
 * profile-motion.mjs (v3) - Lab Motion, INP Interaction Proxy, Session-Window CLS & Content Gate.
 * Usage: node scripts/profile-motion.mjs <url-or-file> [--device desktop|mobile|both] [--throttle none|fast3g|slow4g] [--mode operate|persuade|read|experience] [--interact <sel>] [--runs N] [--strict] [--fail-under <n>] [--record <path>] [--json] [--version] [--help]
 *
 * NOTE: Lab proxies only. True Core Web Vitals require p75 field data (CrUX / RUM).
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { TOOL_VERSION, SCHEMA_VERSION, MOTION } from '../config/thresholds.mjs';

function parseArgs(argv) {
  const args = {
    target: null,
    device: 'desktop',
    throttle: 'none',
    mode: 'persuade',
    runs: 1,
    interact: null,
    strict: false,
    failUnder: null,
    waitFor: null,
    settleMs: 0,
    record: null,
    json: false,
    help: false,
    version: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === '--help' || t === '-h') args.help = true;
    else if (t === '--version' || t === '-v') args.version = true;
    else if (t === '--json') args.json = true;
    else if (t === '--strict') args.strict = true;
    else if (t === '--device') args.device = argv[++i] || 'desktop';
    else if (t === '--throttle') args.throttle = argv[++i] || 'none';
    else if (t === '--mode') args.mode = argv[++i] || 'persuade';
    else if (t === '--runs') args.runs = Math.max(1, Number(argv[++i]) || 1);
    else if (t === '--interact') args.interact = argv[++i];
    else if (t === '--fail-under') args.failUnder = Number(argv[++i]);
    else if (t === '--wait-for') args.waitFor = argv[++i];
    else if (t === '--settle-ms') args.settleMs = Number(argv[++i]) || 0;
    else if (t === '--record') args.record = argv[++i] || './scroll-preview.webm';
    else if (!t.startsWith('--') && !args.target) args.target = t;
  }
  return args;
}

function toUrl(target) {
  if (/^https?:\/\//i.test(target) || /^file:\/\//i.test(target)) return target;
  const abs = path.resolve(target);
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

async function runSingleProfile(browser, url, opts, viewport) {
  const recordDir = opts.record ? path.dirname(path.resolve(opts.record)) : null;
  if (recordDir) fs.mkdirSync(recordDir, { recursive: true });

  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: viewport.width <= 640 ? 2 : 1,
    ...(opts.record ? { recordVideo: { dir: recordDir, size: viewport } } : {}),
  });
  const page = await ctx.newPage();

  if (opts.throttle !== 'none') {
    const client = await ctx.newCDPSession(page).catch(() => null);
    if (client) {
      await client.send('Emulation.setCPUThrottlingRate', { rate: 4 }).catch(() => {});
      const net = opts.throttle === 'slow4g'
        ? { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 }
        : { offline: false, latency: 300, downloadThroughput: (750 * 1024) / 8, uploadThroughput: (250 * 1024) / 8 };
      await client.send('Network.emulateNetworkConditions', net).catch(() => {});
    }
  }

  await page.addInitScript(() => {
    window.__mp = {
      lcp: null,
      fcp: null,
      ttfb: null,
      loadLongTasks: 0,
      maxLoadLongTaskMs: 0,
      clsEntries: [],
    };
    try {
      const nav = performance.getEntriesByType('navigation')[0];
      if (nav) window.__mp.ttfb = Math.round(nav.responseStart);
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.name === 'first-contentful-paint') window.__mp.fcp = Math.round(e.startTime);
        }
      }).observe({ type: 'paint', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        const es = list.getEntries();
        if (es.length) window.__mp.lcp = Math.round(es[es.length - 1].startTime);
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (!e.hadRecentInput) window.__mp.clsEntries.push({ start: e.startTime, value: e.value });
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.duration > 50) {
            window.__mp.loadLongTasks += 1;
            window.__mp.maxLoadLongTaskMs = Math.max(window.__mp.maxLoadLongTaskMs, Math.round(e.duration));
          }
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
  });

  const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
  const httpStatus = resp ? resp.status() : 200;
  if (httpStatus >= 400) {
    await ctx.close();
    throw new Error(`HTTP ${httpStatus} returned for target: ${url}`);
  }
  await page.waitForLoadState('load', { timeout: 15000 }).catch(() => {});
  if (opts.waitFor) await page.waitForSelector(opts.waitFor, { timeout: 6000 }).catch(() => {});
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(300 + opts.settleMs);

  // Content gate check (before scoring)
  const contentCheck = await page.evaluate(() => {
    const txt = (document.body?.innerText || '').replace(/\s+/g, ' ').trim();
    const isLoadingShell = txt.length < 120 && /\bloading\b|\binitializing\b/i.test(txt);
    return { textLength: txt.length, isLoadingShell };
  });

  // Interaction / INP proxy probe (click primary button/CTA and measure click-to-next-paint)
  let worstInpMs = 0;
  const interactTarget = opts.interact || 'button, a.btn, a[class*="btn"], [role="button"]';
  const btn = page.locator(interactTarget).first();
  if (await btn.isVisible().catch(() => false)) {
    worstInpMs = await btn.evaluate((el) => new Promise((resolve) => {
      const start = performance.now();
      try { el.click(); } catch {}
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(Math.round(performance.now() - start))));
    })).catch(() => 0);
  }

  // Real wheel scroll sweep
  const deltas = await page.evaluate(async () => {
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const d = [];
    let last = performance.now();
    const sweep = (dir, steps) => new Promise((resolve) => {
      let i = 0;
      const tick = (now) => {
        const dt = now - last;
        last = now;
        if (dt > 0 && dt < 500) d.push(dt);
        if (maxY > 0) window.scrollBy({ top: dir * Math.round(maxY / steps), behavior: 'instant' });
        i += 1;
        if (i < steps) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
    await sweep(1, 24);
    await sweep(-1, 16);
    window.scrollTo({ top: 0, behavior: 'instant' });
    return d;
  });

  // Canvas composited check
  const canvasHandles = await page.locator('canvas').all();
  let blankCanvases = 0;
  for (const ch of canvasHandles) {
    const ok = await ch.evaluate((c) => {
      if (c.width < 2 || c.height < 2) return false;
      const ctx2 = c.getContext('2d');
      if (ctx2) {
        const data = ctx2.getImageData(0, 0, c.width, c.height).data;
        const step = Math.max(4, Math.floor(data.length / 4000) * 4);
        for (let i = 0; i < data.length; i += step) {
          if (data[i + 3] > 0 && (data[i] > 0 || data[i + 1] > 0 || data[i + 2] > 0)) return true;
        }
        return false;
      }
      return true; // WebGL/WebGPU non-zero backing store
    }).catch(() => true);
    if (!ok) blankCanvases += 1;
  }

  // Session-window CLS (WCAG/CWV: max window with 1s gap, 5s max duration)
  const perf = await page.evaluate(() => {
    const p = window.__mp || { clsEntries: [] };
    let maxWin = 0;
    let curWin = 0;
    let winStart = 0;
    let lastEnd = 0;
    for (const e of p.clsEntries) {
      if (curWin === 0 || (e.start - lastEnd <= 1000 && e.start - winStart <= 5000)) {
        if (curWin === 0) winStart = e.start;
        curWin += e.value;
      } else {
        curWin = e.value;
        winStart = e.start;
      }
      lastEnd = e.start;
      if (curWin > maxWin) maxWin = curWin;
    }
    const nav = document.querySelector('header, nav');
    const stickyRunways = [...document.querySelectorAll('main *, body > section *')].filter((el) => {
      if (el === nav) return false;
      if (/^(HEADER|NAV|ASIDE|THEAD|TH)$/.test(el.tagName)) return false;
      const cs = getComputedStyle(el);
      return cs.position === 'sticky' && el.getBoundingClientRect().height >= window.innerHeight * 0.55;
    }).length;
    return {
      cls: Number(maxWin.toFixed(4)),
      lcpMs: p.lcp,
      fcpMs: p.fcp,
      ttfbMs: p.ttfb,
      loadLongTasks: p.loadLongTasks,
      maxLoadLongTaskMs: p.maxLoadLongTaskMs,
      heightVh: Number((document.documentElement.scrollHeight / Math.max(1, window.innerHeight)).toFixed(2)),
      stickyRunways,
    };
  });

  // Reduced-motion loop check
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(100);
  const rmRunningInfinite = await page.evaluate(() => {
    if (typeof document.getAnimations !== 'function') return 0;
    return document.getAnimations().filter((a) => {
      const t = a.effect?.getComputedTiming?.();
      return t && t.iterations === Infinity && (Number(t.duration) || 0) > 50 && a.playState === 'running';
    }).length;
  });

  const videoPath = opts.record ? await page.video()?.path() : null;
  await ctx.close();
  if (opts.record && videoPath && fs.existsSync(videoPath)) {
    const dest = path.resolve(opts.record);
    if (videoPath !== dest) fs.renameSync(videoPath, dest);
  }

  const avgDt = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : 16.67;
  const maxDt = deltas.length ? Math.max(...deltas) : 16.67;
  const droppedPct = deltas.length ? Math.round((deltas.filter((d) => d > 25).length / deltas.length) * 100) : 0;

  return {
    httpStatus,
    ...contentCheck,
    ...perf,
    inpProxyMs: worstInpMs,
    avgFps: Math.round(1000 / Math.max(1, avgDt)),
    minFps: Math.round(1000 / Math.max(1, maxDt)),
    droppedPct,
    canvasCount: canvasHandles.length,
    blankCanvases,
    rmRunningInfinite,
  };
}

function scoreProfile(m, mode) {
  const gates = {
    content: { passed: m.textLength >= MOTION.minContentChars && !m.isLoadingShell, detail: m.isLoadingShell ? 'loading-shell' : `${m.textLength}ch` },
    interaction: { passed: m.inpProxyMs <= MOTION.inpGoodMs, detail: `inpProxy=${m.inpProxyMs}ms (<= ${MOTION.inpGoodMs}ms)` },
    cls: { passed: m.cls <= MOTION.clsCwvGood, detail: `cls=${m.cls} (house<=${MOTION.clsHouseTarget}, cwv<=${MOTION.clsCwvGood})` },
    reducedMotion: { passed: m.rmRunningInfinite === 0, detail: `runningInfinite=${m.rmRunningInfinite}` },
    canvas: { passed: m.blankCanvases === 0, detail: `${m.canvasCount - m.blankCanvases}/${m.canvasCount} active` },
  };
  const anyGateFailed = Object.values(gates).some((g) => !g.passed);

  let softScore = 100;
  if (m.avgFps < MOTION.fpsHouseTarget) softScore -= 15;
  else if (m.loadLongTasks > 3) softScore -= 10;
  if (mode === 'experience' && m.stickyRunways > 3) softScore -= 10;
  if (m.lcpMs !== null && m.lcpMs > MOTION.lcpGoodMs) softScore -= 12;
  softScore = Math.max(0, softScore);

  const score = anyGateFailed ? Math.min(49, softScore) : softScore;
  return { score, softScore, passed: !anyGateFailed, gates };
}

function median(nums) {
  const valid = nums.filter((n) => typeof n === 'number' && Number.isFinite(n)).sort((a, b) => a - b);
  if (valid.length === 0) return null;
  const mid = Math.floor(valid.length / 2);
  return valid.length % 2 === 1 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2;
}

function aggregateRuns(runs) {
  if (runs.length === 1) return runs[0];
  const base = runs[0];
  return {
    ...base,
    cls: Number((median(runs.map((r) => r.cls)) ?? 0).toFixed(4)),
    inpProxyMs: Math.round(median(runs.map((r) => r.inpProxyMs)) ?? 0),
    avgFps: Math.round(median(runs.map((r) => r.avgFps)) ?? 0),
    minFps: Math.round(median(runs.map((r) => r.minFps)) ?? 0),
    droppedPct: Math.round(median(runs.map((r) => r.droppedPct)) ?? 0),
    lcpMs: median(runs.map((r) => r.lcpMs)),
    fcpMs: median(runs.map((r) => r.fcpMs)),
    ttfbMs: median(runs.map((r) => r.ttfbMs)),
    blankCanvases: Math.max(...runs.map((r) => r.blankCanvases || 0)),
    rmRunningInfinite: Math.max(...runs.map((r) => r.rmRunningInfinite || 0)),
    isLoadingShell: runs.some((r) => r.isLoadingShell),
    runsCount: runs.length,
  };
}

async function runDevice(browser, url, args, vp) {
  const samples = [];
  for (let i = 0; i < args.runs; i++) {
    samples.push(await runSingleProfile(browser, url, args, vp));
  }
  const metrics = aggregateRuns(samples);
  const scored = scoreProfile(metrics, args.mode);
  return { metrics, ...scored };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/profile-motion.mjs <url-or-file> [--device desktop|mobile|both] [--throttle none|fast3g|slow4g] [--mode operate|persuade|read|experience] [--interact <sel>] [--runs N] [--strict] [--fail-under <n>] [--record <path>] [--json] [--version] [--help]');
    process.exit(0);
  }
  if (args.version) {
    console.log(`anti-slop-ui profile-motion v${TOOL_VERSION} (schema ${SCHEMA_VERSION})`);
    process.exit(0);
  }
  if (!args.target) {
    console.error('Missing target URL or file. Run with --help for usage.');
    process.exit(1);
  }

  const url = toUrl(args.target);
  const chromium = await loadPlaywright();
  const browser = await launchBrowser(chromium);

  try {
    let report;
    if (args.device === 'both') {
      const desktopRes = await runDevice(browser, url, args, { width: 1440, height: 900 });
      const mobileRes = await runDevice(browser, url, args, { width: 390, height: 844 });
      const passed = desktopRes.passed && mobileRes.passed;
      const score = Math.min(desktopRes.score, mobileRes.score);
      const softScore = Math.min(desktopRes.softScore, mobileRes.softScore);
      report = {
        schemaVersion: SCHEMA_VERSION,
        tool: 'profile-motion',
        toolVersion: TOOL_VERSION,
        target: args.target,
        device: 'both',
        throttle: args.throttle,
        mode: args.mode,
        runs: args.runs,
        score,
        softScore,
        passed,
        ...desktopRes.metrics,
        gates: desktopRes.gates,
        devices: {
          desktop: { score: desktopRes.score, softScore: desktopRes.softScore, passed: desktopRes.passed, ...desktopRes.metrics, gates: desktopRes.gates },
          mobile: { score: mobileRes.score, softScore: mobileRes.softScore, passed: mobileRes.passed, ...mobileRes.metrics, gates: mobileRes.gates },
        },
        note: 'Lab proxies only. True Core Web Vitals (LCP/INP/CLS) require p75 field data.',
      };
    } else {
      const vp = args.device === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
      const res = await runDevice(browser, url, args, vp);
      report = {
        schemaVersion: SCHEMA_VERSION,
        tool: 'profile-motion',
        toolVersion: TOOL_VERSION,
        target: args.target,
        device: args.device,
        throttle: args.throttle,
        mode: args.mode,
        runs: args.runs,
        score: res.score,
        softScore: res.softScore,
        passed: res.passed,
        ...res.metrics,
        gates: res.gates,
        note: 'Lab proxies only. True Core Web Vitals (LCP/INP/CLS) require p75 field data.',
      };
    }

    if (args.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      console.log('\n=== ANTI-SLOP UI MOTION PROFILER (v3) ===');
      console.log(`Target: ${args.target} (${args.device}, throttle=${args.throttle}, mode=${args.mode}, runs=${args.runs})`);
      console.log(`Motion Score: ${report.score}/100 | Verdict: ${report.passed ? 'PASS' : 'FAIL'}`);
      for (const [k, g] of Object.entries(report.gates)) {
        console.log(`  [${g.passed ? 'PASS' : 'FAIL'}] ${k.padEnd(14)} ${g.detail}`);
      }
      console.log(`  [INFO] fps=${report.avgFps} (min=${report.minFps}, dropped=${report.droppedPct}%) lcp=${report.lcpMs ?? 'n/a'}ms fcp=${report.fcpMs ?? 'n/a'}ms ttfb=${report.ttfbMs ?? 'n/a'}ms\n`);
    }

    if (args.strict && !report.passed) process.exit(1);
    if (args.failUnder !== null && !Number.isNaN(args.failUnder) && report.score < args.failUnder) process.exit(1);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(`profile-motion error: ${err.message}`);
  process.exit(1);
});
