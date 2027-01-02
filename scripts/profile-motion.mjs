#!/usr/bin/env node
/**
 * profile-motion.mjs (v1.1.5) - Lab Motion, Real-Input INP Proxy, Session-Window CLS,
 * Composited Canvas, Reduced-Motion Loop Detector & Effective-Visibility Content Gate.
 *
 * NOTE: Lab proxies only. True Core Web Vitals require p75 field data (CrUX / RUM).
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { TOOL_VERSION, SCHEMA_VERSION, MOTION, THROTTLE_PRESETS, MOBILE_USER_AGENT } from '../config/thresholds.mjs';
import { parseCliArgs, handleCliError } from './lib/cli-args.mjs';
import { analyzeCanvasPixels, diffPngBuffers } from './lib/png-utils.mjs';
import { VISIBILITY_HELPERS_FN } from './lib/visibility-dom.mjs';

const USAGE =
  'Usage: node scripts/profile-motion.mjs <url-or-file> [--device desktop|mobile|both] [--throttle none|fast3g|slow4g] [--mode operate|persuade|read|experience] [--interact <sel>] [--runs N] [--wait-for <sel>] [--settle-ms <ms>] [--strict] [--fail-under <n>] [--record <path>] [--json] [--version] [--help]';

export function parseArgs(argv) {
  const { flags, positionals } = parseCliArgs(argv, {
    booleans: ['json', 'strict'],
    values: ['device', 'throttle', 'mode', 'runs', 'interact', 'fail-under', 'wait-for', 'settle-ms', 'record'],
    maxPositionals: 1,
  });
  return {
    target: positionals[0] || null,
    device: flags.device || 'desktop',
    throttle: flags.throttle || 'none',
    mode: flags.mode || 'persuade',
    runs: flags.runs === null ? 1 : Math.max(1, Number(flags.runs) || 1),
    interact: flags.interact,
    strict: Boolean(flags.strict),
    failUnder: flags['fail-under'] === null ? null : Number(flags['fail-under']),
    waitFor: flags['wait-for'],
    settleMs: flags['settle-ms'] === null ? 0 : (Number(flags['settle-ms']) || 0),
    record: flags.record,
    json: Boolean(flags.json),
    help: Boolean(flags.help),
    version: Boolean(flags.version),
  };
}

export function getThrottlePreset(name) {
  if (!name || name === 'none') return THROTTLE_PRESETS.none;
  if (THROTTLE_PRESETS[name]) return THROTTLE_PRESETS[name];
  throw new Error(`Unknown --throttle preset "${name}". Expected none, fast3g, or slow4g.`);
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

function percentile(arr, p) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1));
  return Math.round(s[idx]);
}

async function runSingleProfile(browser, url, opts, vpConfig) {
  const { width, height, isMobile } = vpConfig;
  const recordDir = opts.record ? path.dirname(path.resolve(opts.record)) : null;
  if (recordDir) fs.mkdirSync(recordDir, { recursive: true });
  const throttlePreset = getThrottlePreset(opts.throttle);

  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: isMobile ? 2 : 1,
    isMobile,
    hasTouch: isMobile,
    ...(isMobile ? { userAgent: MOBILE_USER_AGENT } : {}),
    ...(opts.record ? { recordVideo: { dir: recordDir, size: { width, height } } } : {}),
  });
  const page = await ctx.newPage();

  if (opts.throttle !== 'none') {
    const client = await ctx.newCDPSession(page).catch(() => null);
    if (client) {
      await client.send('Emulation.setCPUThrottlingRate', { rate: throttlePreset.cpuRate }).catch(() => {});
      await client.send('Network.emulateNetworkConditions', {
        offline: throttlePreset.offline,
        latency: throttlePreset.latency,
        downloadThroughput: throttlePreset.downloadThroughput,
        uploadThroughput: throttlePreset.uploadThroughput,
      }).catch(() => {});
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
    window.__inpProbe = { worstMs: 0, events: [] };

    const trackStart = (type) => {
      document.addEventListener(type, () => {
        const t0 = performance.now();
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const dt = Math.round(performance.now() - t0);
            window.__inpProbe.events.push({ type, ms: dt });
            if (dt > window.__inpProbe.worstMs) window.__inpProbe.worstMs = dt;
          });
        });
      }, { capture: true, passive: true });
    };
    trackStart('pointerdown');
    trackStart('click');
    trackStart('keydown');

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

  // Content gate using shared effective-visibility across open shadow roots
  const contentCheck = await page.evaluate((helpers) => {
    const fn = new Function(`${helpers}; return __getEffectivelyVisibleText(document.body || document.documentElement, { checkSrOnly: true, excludeAriaHidden: false });`);
    const txt = fn();
    const isLoadingShell = txt.length < 120 && /\bloading\b|\binitializing\b/i.test(txt);
    return { textLength: txt.length, isLoadingShell };
  }, VISIBILITY_HELPERS_FN);

  // Real trusted Playwright interaction probe (dispatches pointerdown, pointerup, click, keydown)
  let interactionMeasured = false;
  let worstInpMs = null;
  const interactTarget = opts.interact || 'button, a.btn, a[class*="btn"], [role="button"], input:not([type="hidden"])';
  const btn = page.locator(interactTarget).first();
  if (await btn.isVisible().catch(() => false)) {
    interactionMeasured = true;
    await page.evaluate(() => {
      if (window.__inpProbe) {
        window.__inpProbe.worstMs = 0;
        window.__inpProbe.events = [];
      }
    });
    const wallT0 = Date.now();
    await btn.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(120);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const wallElapsed = Date.now() - wallT0;
    const probeMs = await page.evaluate(() => window.__inpProbe?.worstMs || 0);
    worstInpMs = Math.max(probeMs, Math.max(0, wallElapsed - 140));
  }

  // Real wheel / touch scroll sweep while sampling rAF frame deltas
  await page.evaluate(() => {
    window.__scrollFrames = [];
    window.__scrollLast = performance.now();
    window.__scrollActive = true;
    const tick = (now) => {
      if (!window.__scrollActive) return;
      const dt = now - window.__scrollLast;
      window.__scrollLast = now;
      if (dt > 0 && dt < 500) window.__scrollFrames.push(dt);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  let scrollInputMethod = 'mouse.wheel';
  if (isMobile) {
    const client = await ctx.newCDPSession(page).catch(() => null);
    if (client) {
      scrollInputMethod = 'cdp.touch';
      const midX = Math.round(width / 2);
      const startY = Math.round(height * 0.78);
      const endY = Math.round(height * 0.25);
      for (let pass = 0; pass < 3; pass++) {
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: midX, y: startY }] }).catch(() => {});
        for (let s = 1; s <= 5; s++) {
          const y = Math.round(startY + ((endY - startY) * s) / 5);
          await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: midX, y }] }).catch(() => {});
          await page.waitForTimeout(24);
        }
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {});
        await page.waitForTimeout(60);
      }
    } else {
      scrollInputMethod = 'mouse.wheel';
      for (let i = 0; i < 8; i++) {
        await page.mouse.wheel(0, 220);
        await page.waitForTimeout(30);
      }
    }
  } else {
    for (let i = 0; i < 10; i++) {
      await page.mouse.wheel(0, 240);
      await page.waitForTimeout(25);
    }
    for (let i = 0; i < 8; i++) {
      await page.mouse.wheel(0, -240);
      await page.waitForTimeout(25);
    }
  }

  const deltas = await page.evaluate(() => {
    window.__scrollActive = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
    return window.__scrollFrames || [];
  });

  // Composited canvas pixel check (works for 2D, WebGL, WebGL2, WebGPU)
  const canvasHandles = await page.locator('canvas').all();
  let blankCanvases = 0;
  for (const ch of canvasHandles) {
    await ch.scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(60);
    const meta = await ch.evaluate((c) => {
      const r = c.getBoundingClientRect();
      let bgRgb = { r: 255, g: 255, b: 255 };
      let cur = c;
      while (cur && cur.nodeType === 1) {
        const bg = getComputedStyle(cur).backgroundColor;
        const m = bg && bg.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/i);
        if (m && (m[4] === undefined || +m[4] > 0.9)) {
          bgRgb = { r: +m[1], g: +m[2], b: +m[3] };
          break;
        }
        cur = cur.parentElement;
      }
      return { w: r.width, h: r.height, bufW: c.width, bufH: c.height, bgRgb };
    }).catch(() => null);
    if (!meta || meta.w < 2 || meta.h < 2 || meta.bufW < 1 || meta.bufH < 1) {
      blankCanvases += 1;
      continue;
    }
    try {
      const pngBuf = await ch.screenshot({ type: 'png', animations: 'allow', timeout: 8000 });
      if (analyzeCanvasPixels(pngBuf, meta.bgRgb).isBlank) blankCanvases += 1;
    } catch {
      blankCanvases += 1;
    }
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })).catch(() => {});

  // Session-window CLS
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

  const videoPath = opts.record ? await page.video()?.path() : null;
  await ctx.close();
  if (opts.record && videoPath && fs.existsSync(videoPath)) {
    const dest = path.resolve(opts.record);
    if (videoPath !== dest) fs.renameSync(videoPath, dest);
  }

  // Separate reduced-motion probe with rAF/interval instrumentation + screenshot diff
  const rmCtx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    isMobile,
    hasTouch: isMobile,
    ...(isMobile ? { userAgent: MOBILE_USER_AGENT } : {}),
  });
  let rmInfo = { rmRunningInfinite: 0, rmRafCalls: 0, rmIntervalCalls: 0, rmPixelDiff: 0, rmFailed: false, rmReasons: [] };
  try {
    const rmp = await rmCtx.newPage();
    await rmp.addInitScript(() => {
      const s = { rafCalls: 0, intervalCalls: 0 };
      window.__rmMon = s;
      const origRaf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => origRaf((ts) => { s.rafCalls += 1; return cb(ts); });
      const origInt = window.setInterval.bind(window);
      window.setInterval = (fn, d, ...rest) => origInt((...a) => { s.intervalCalls += 1; return typeof fn === 'function' ? fn(...a) : undefined; }, d, ...rest);
    });
    await rmp.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await rmp.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
    await rmp.waitForTimeout(250);
    await rmp.evaluate(() => {
      if (window.__rmMon) { window.__rmMon.rafCalls = 0; window.__rmMon.intervalCalls = 0; }
    });
    const shotA = await rmp.screenshot({ fullPage: false }).catch(() => null);
    await rmp.waitForTimeout(600);
    const shotB = await rmp.screenshot({ fullPage: false }).catch(() => null);
    const stats = await rmp.evaluate(() => {
      const anims = typeof document.getAnimations === 'function' ? document.getAnimations() : [];
      const runningInf = anims.filter((a) => {
        const t = a.effect?.getComputedTiming?.();
        return t && t.iterations === Infinity && (Number(t.duration) || 0) > 50 && a.playState === 'running';
      }).length;
      const runningLong = anims.filter((a) => {
        if (a.playState !== 'running') return false;
        const t = a.effect?.getComputedTiming?.();
        if (!t) return false;
        const dur = Number(t.duration) || 0;
        return (t.iterations === Infinity && dur > 50) || (t.iterations >= 2 && dur * t.iterations > 400) || dur >= 800;
      }).length;
      return { runningInf, runningLong, rafCalls: window.__rmMon?.rafCalls || 0, intervalCalls: window.__rmMon?.intervalCalls || 0 };
    });
    const diff = shotA && shotB ? diffPngBuffers(shotA, shotB, 10) : { changedRatio: 0 };
    const reasons = [];
    if (stats.runningLong > 0) reasons.push(`runningAnims=${stats.runningLong}`);
    if (stats.rafCalls > 10) reasons.push(`rafLoop=${stats.rafCalls}/600ms`);
    if (stats.intervalCalls >= 2 && diff.changedRatio > 0.001) reasons.push(`intervalMotion=${stats.intervalCalls}`);
    if (diff.changedRatio > 0.005) reasons.push(`pixelDiff=${(diff.changedRatio * 100).toFixed(2)}%`);
    rmInfo = {
      rmRunningInfinite: stats.runningInf,
      rmRunningLong: stats.runningLong,
      rmRafCalls: stats.rafCalls,
      rmIntervalCalls: stats.intervalCalls,
      rmPixelDiff: diff.changedRatio,
      rmFailed: reasons.length > 0,
      rmReasons: reasons,
    };
  } finally {
    await rmCtx.close();
  }

  const avgDt = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : 16.67;
  const maxDt = deltas.length ? Math.max(...deltas) : 16.67;
  const droppedPct = deltas.length ? Math.round((deltas.filter((d) => d > 25).length / deltas.length) * 100) : 0;

  return {
    httpStatus,
    emulation: { width, height, isMobile, hasTouch: isMobile },
    appliedThrottle: opts.throttle === 'none' ? null : throttlePreset,
    scrollInputMethod,
    ...contentCheck,
    ...perf,
    interactionMeasured,
    inpProxyMs: worstInpMs,
    avgFps: Math.round(1000 / Math.max(1, avgDt)),
    minFps: Math.round(1000 / Math.max(1, maxDt)),
    p95FrameMs: percentile(deltas, 95),
    p99FrameMs: percentile(deltas, 99),
    droppedPct,
    canvasCount: canvasHandles.length,
    blankCanvases,
    ...rmInfo,
  };
}

function scoreProfile(m, mode) {
  const interactionGate = !m.interactionMeasured || m.inpProxyMs === null
    ? { passed: false, status: 'not-measured', detail: 'no interactive target found (not measured)' }
    : { passed: m.inpProxyMs <= MOTION.inpGoodMs, status: m.inpProxyMs <= MOTION.inpGoodMs ? 'pass' : 'fail', detail: `inpProxy=${m.inpProxyMs}ms (<= ${MOTION.inpGoodMs}ms)` };

  const gates = {
    content: { passed: m.textLength >= MOTION.minContentChars && !m.isLoadingShell, detail: m.isLoadingShell ? 'loading-shell' : `${m.textLength}ch` },
    interaction: interactionGate,
    cls: { passed: m.cls <= MOTION.clsCwvGood, detail: `cls=${m.cls} (house<=${MOTION.clsHouseTarget}, cwv<=${MOTION.clsCwvGood})` },
    reducedMotion: {
      passed: !m.rmFailed,
      detail: m.rmFailed ? m.rmReasons.join(', ') : `runningInfinite=${m.rmRunningInfinite}`,
    },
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
    inpProxyMs: median(runs.map((r) => r.inpProxyMs)) === null ? null : Math.round(median(runs.map((r) => r.inpProxyMs))),
    interactionMeasured: runs.every((r) => r.interactionMeasured),
    avgFps: Math.round(median(runs.map((r) => r.avgFps)) ?? 0),
    minFps: Math.round(median(runs.map((r) => r.minFps)) ?? 0),
    droppedPct: Math.round(median(runs.map((r) => r.droppedPct)) ?? 0),
    lcpMs: median(runs.map((r) => r.lcpMs)),
    fcpMs: median(runs.map((r) => r.fcpMs)),
    ttfbMs: median(runs.map((r) => r.ttfbMs)),
    blankCanvases: Math.max(...runs.map((r) => r.blankCanvases || 0)),
    rmRunningInfinite: Math.max(...runs.map((r) => r.rmRunningInfinite || 0)),
    rmFailed: runs.some((r) => r.rmFailed),
    rmReasons: [...new Set(runs.flatMap((r) => r.rmReasons || []))],
    isLoadingShell: runs.some((r) => r.isLoadingShell),
    runsCount: runs.length,
  };
}

async function runDevice(browser, url, args, vpConfig) {
  const samples = [];
  for (let i = 0; i < args.runs; i++) {
    samples.push(await runSingleProfile(browser, url, args, vpConfig));
  }
  const metrics = aggregateRuns(samples);
  const scored = scoreProfile(metrics, args.mode);
  return { metrics, ...scored };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(USAGE);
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
  // Validate throttle eagerly
  getThrottlePreset(args.throttle);

  const url = toUrl(args.target);
  const chromium = await loadPlaywright();
  const browser = await launchBrowser(chromium);

  try {
    let report;
    if (args.device === 'both') {
      const desktopRes = await runDevice(browser, url, args, { width: 1440, height: 900, isMobile: false });
      const mobileRes = await runDevice(browser, url, args, { width: 390, height: 844, isMobile: true });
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
      const isMobile = args.device === 'mobile';
      const vpConfig = isMobile ? { width: 390, height: 844, isMobile: true } : { width: 1440, height: 900, isMobile: false };
      const res = await runDevice(browser, url, args, vpConfig);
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
      console.log('\n=== ANTI-SLOP UI MOTION PROFILER (v1.1.5) ===');
      console.log(`Target: ${args.target} (${args.device}, throttle=${args.throttle}, mode=${args.mode}, runs=${args.runs})`);
      console.log(`Motion Score: ${report.score}/100 | Verdict: ${report.passed ? 'PASS' : 'FAIL'}`);
      for (const [k, g] of Object.entries(report.gates)) {
        console.log(`  [${g.passed ? 'PASS' : 'FAIL'}] ${k.padEnd(14)} ${g.detail}`);
      }
      console.log(`  [INFO] fps=${report.avgFps} (min=${report.minFps}, p95=${report.p95FrameMs}ms, dropped=${report.droppedPct}%) input=${report.scrollInputMethod} lcp=${report.lcpMs ?? 'n/a'}ms fcp=${report.fcpMs ?? 'n/a'}ms ttfb=${report.ttfbMs ?? 'n/a'}ms\n`);
    }

    if (args.strict && !report.passed) process.exit(1);
    if (args.failUnder !== null && !Number.isNaN(args.failUnder) && report.score < args.failUnder) process.exit(1);
  } finally {
    await browser.close();
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main().catch((err) => handleCliError(err, USAGE, 'profile-motion'));
}
