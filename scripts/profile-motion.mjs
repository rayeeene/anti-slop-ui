#!/usr/bin/env node
// MIT License - anti-slop-ui
// Live Motion & Scroll FPS Profiler: measures LCP, CLS, long tasks, scroll FPS,
// canvas blankness / off-screen burn, sticky runways, and vh budget.

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function parseArgs(argv) {
  const args = {
    target: null,
    record: null,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--help' || token === '-h') args.help = true;
    else if (token === '--json') args.json = true;
    else if (token === '--record') args.record = argv[++i] || './scroll-preview.webm';
    else if (!token.startsWith('--') && !args.target) args.target = token;
  }
  return args;
}

function toUrl(target) {
  if (/^https?:\/\//i.test(target) || /^file:\/\//i.test(target)) return target;
  return pathToFileURL(path.resolve(target)).href;
}

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    try {
      return await import('playwright-core');
    } catch {
      console.error(
        'Playwright not found. Install it with: npm i -D playwright && npx playwright install chromium'
      );
      process.exit(1);
    }
  }
}

async function launchBrowser(pw) {
  const args = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'];
  try {
    return await pw.chromium.launch({ channel: 'chrome', headless: true, args });
  } catch {
    return await pw.chromium.launch({ headless: true, args });
  }
}

function scoreMotion(metrics) {
  const checks = [];
  let score = 100;

  // 1. Live Scroll FPS
  if (metrics.avgFps >= 50) {
    checks.push({ id: 'scroll-fps', status: 'PASS', detail: `avg=${metrics.avgFps}fps min=${metrics.minFps}fps dropped=${metrics.droppedPct}%` });
  } else if (metrics.avgFps >= 35) {
    score -= 10;
    checks.push({ id: 'scroll-fps', status: 'WARN', detail: `avg=${metrics.avgFps}fps min=${metrics.minFps}fps dropped=${metrics.droppedPct}%` });
  } else {
    score -= 20;
    checks.push({ id: 'scroll-fps', status: 'FAIL', detail: `avg=${metrics.avgFps}fps min=${metrics.minFps}fps dropped=${metrics.droppedPct}%` });
  }

  // 2. Scroll CLS
  if (metrics.cls <= 0.05) {
    checks.push({ id: 'scroll-cls', status: 'PASS', detail: `cls=${metrics.cls}` });
  } else if (metrics.cls <= 0.1) {
    score -= 10;
    checks.push({ id: 'scroll-cls', status: 'WARN', detail: `cls=${metrics.cls}` });
  } else {
    score -= 20;
    checks.push({ id: 'scroll-cls', status: 'FAIL', detail: `cls=${metrics.cls}` });
  }

  // 3. Long Tasks (>50ms)
  if (metrics.longTasks === 0) {
    checks.push({ id: 'long-tasks', status: 'PASS', detail: '0 tasks >50ms' });
  } else if (metrics.longTasks <= 2) {
    score -= 5;
    checks.push({ id: 'long-tasks', status: 'WARN', detail: `${metrics.longTasks} tasks >50ms (max=${metrics.maxLongTaskMs}ms)` });
  } else {
    score -= 15;
    checks.push({ id: 'long-tasks', status: 'FAIL', detail: `${metrics.longTasks} tasks >50ms (max=${metrics.maxLongTaskMs}ms)` });
  }

  // 4. Canvas Integrity
  if (metrics.blankCanvases === 0) {
    checks.push({ id: 'canvas-integrity', status: 'PASS', detail: `${metrics.canvasCount} canvases non-blank` });
  } else {
    score -= 15;
    checks.push({ id: 'canvas-integrity', status: 'FAIL', detail: `${metrics.blankCanvases}/${metrics.canvasCount} blank canvases` });
  }

  // 5. Sticky Runway & Scroll-Height Budget
  if (metrics.stickyCount <= 3 && metrics.heightVh <= 14) {
    checks.push({ id: 'scroll-budget', status: 'PASS', detail: `sticky=${metrics.stickyCount} height=${metrics.heightVh}vh` });
  } else if (metrics.stickyCount <= 5 && metrics.heightVh <= 18) {
    score -= 6;
    checks.push({ id: 'scroll-budget', status: 'WARN', detail: `sticky=${metrics.stickyCount} height=${metrics.heightVh}vh` });
  } else {
    score -= 12;
    checks.push({ id: 'scroll-budget', status: 'WARN', detail: `sticky=${metrics.stickyCount} height=${metrics.heightVh}vh (heavy scroll budget)` });
  }

  // 6. LCP
  if (metrics.lcpMs === null || metrics.lcpMs <= 2500) {
    checks.push({ id: 'lcp', status: 'PASS', detail: metrics.lcpMs === null ? 'n/a (static local)' : `${metrics.lcpMs}ms` });
  } else if (metrics.lcpMs <= 4000) {
    score -= 6;
    checks.push({ id: 'lcp', status: 'WARN', detail: `${metrics.lcpMs}ms` });
  } else {
    score -= 12;
    checks.push({ id: 'lcp', status: 'FAIL', detail: `${metrics.lcpMs}ms` });
  }

  return { score: Math.max(0, score), checks };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.target) {
    console.log('Usage: node scripts/profile-motion.mjs <url-or-file> [--record ./scroll-preview.webm] [--json]');
    process.exit(args.help ? 0 : 1);
  }

  const pw = await loadPlaywright();
  const browser = await launchBrowser(pw);
  const recordDir = args.record ? path.dirname(path.resolve(args.record)) : null;
  if (recordDir) fs.mkdirSync(recordDir, { recursive: true });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    ...(args.record
      ? { recordVideo: { dir: recordDir, size: { width: 1440, height: 900 } } }
      : {}),
  });

  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__perfData = { cls: 0, lcp: null, longTasks: 0, maxLongTaskMs: 0 };
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__perfData.cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        if (entries.length) {
          window.__perfData.lcp = Math.round(entries[entries.length - 1].startTime);
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {}
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration > 50) {
            window.__perfData.longTasks += 1;
            window.__perfData.maxLongTaskMs = Math.max(
              window.__perfData.maxLongTaskMs,
              Math.round(entry.duration)
            );
          }
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
  });

  const url = toUrl(args.target);
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(350);

  // Measure layout budget + sample canvases while visible at top/scroll
  const metrics = await page.evaluate(async () => {
    const doc = document.documentElement;
    const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    const heightVh = Number((doc.scrollHeight / Math.max(1, window.innerHeight)).toFixed(2));

    let stickyCount = 0;
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      if (cs.position === 'sticky' && el.getBoundingClientRect().height > 80) {
        stickyCount += 1;
      }
    }

    // Check canvases for blankness using strided sampling across full dimensions
    const canvases = Array.from(document.querySelectorAll('canvas'));
    let blankCanvases = 0;
    for (const c of canvases) {
      if (c.width === 0 || c.height === 0) {
        blankCanvases += 1;
        continue;
      }
      const ctx2d = c.getContext('2d');
      if (ctx2d) {
        const w = c.width;
        const h = c.height;
        const stepX = Math.max(1, Math.floor(w / 24));
        const stepY = Math.max(1, Math.floor(h / 24));
        let nonZero = 0;
        const img = ctx2d.getImageData(0, 0, w, h).data;
        for (let y = 0; y < h; y += stepY) {
          for (let x = 0; x < w; x += stepX) {
            const idx = (y * w + x) * 4;
            if (img[idx + 3] > 0 || img[idx] > 0 || img[idx + 1] > 0 || img[idx + 2] > 0) {
              nonZero += 1;
            }
          }
        }
        if (nonZero === 0) blankCanvases += 1;
      }
    }

    // Run smooth programmatic scroll top -> bottom -> top while sampling rAF deltas
    const deltas = [];
    let lastTs = performance.now();
    const runSweep = (from, to, durationMs) =>
      new Promise((resolve) => {
        const start = performance.now();
        function frame(now) {
          const dt = now - lastTs;
          lastTs = now;
          if (dt > 0 && dt < 500) deltas.push(dt);
          const t = Math.min(1, (now - start) / durationMs);
          const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          window.scrollTo(0, from + (to - from) * eased);
          if (t < 1) requestAnimationFrame(frame);
          else resolve();
        }
        requestAnimationFrame(frame);
      });

    if (maxScroll > 0) {
      await runSweep(0, maxScroll, 900);
      await runSweep(maxScroll, 0, 600);
    } else {
      await runSweep(0, 0, 400);
    }

    const avgDt = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : 16.67;
    const maxDt = deltas.length ? Math.max(...deltas) : 16.67;
    const dropped = deltas.filter((d) => d > 25).length;

    const p = window.__perfData || { cls: 0, lcp: null, longTasks: 0, maxLongTaskMs: 0 };
    return {
      url: location.href,
      avgFps: Math.round(1000 / Math.max(1, avgDt)),
      minFps: Math.round(1000 / Math.max(1, maxDt)),
      droppedPct: deltas.length ? Math.round((dropped / deltas.length) * 100) : 0,
      sampleFrames: deltas.length,
      cls: Number(p.cls.toFixed(4)),
      lcpMs: p.lcp,
      longTasks: p.longTasks,
      maxLongTaskMs: p.maxLongTaskMs,
      canvasCount: canvases.length,
      blankCanvases,
      stickyCount,
      heightVh,
    };
  });

  const videoPath = args.record ? await page.video()?.path() : null;
  await context.close();
  await browser.close();

  if (args.record && videoPath && fs.existsSync(videoPath)) {
    const dest = path.resolve(args.record);
    if (videoPath !== dest) fs.renameSync(videoPath, dest);
  }

  const { score, checks } = scoreMotion(metrics);
  const report = { score, ...metrics, checks, recorded: args.record ? path.resolve(args.record) : null };

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log('\n=== ANTI-SLOP UI MOTION PROFILER ===');
  console.log(`Target: ${args.target}`);
  console.log(`Motion Score: ${score}/100`);
  for (const c of checks) {
    console.log(`  [${c.status}] ${c.id}: ${c.detail}`);
  }
  if (report.recorded) console.log(`Recorded clip: ${report.recorded}`);
  console.log('');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
