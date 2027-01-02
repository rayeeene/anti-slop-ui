#!/usr/bin/env node
/**
 * prep-media.mjs (v1.1.5) - Safe FFmpeg Media Prep CLI for scroll-scrubbed WebP sequences and muted web videos.
 * Exports testable helpers (assertSafeOutDir, countSequenceFrames, atomicPromoteDir) and runs as a CLI when executed directly.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { TOOL_VERSION, SCHEMA_VERSION } from '../config/thresholds.mjs';
import { parseCliArgs, handleCliError } from './lib/cli-args.mjs';

const USAGE =
  'Usage: node scripts/prep-media.mjs <input.mp4> --mode <sequence|web-video> [--out ./media-out] [--fps 24] [--width 1280] [--quality 80] [--poster-time 0] [--force|--overwrite] [--dry-run] [--json] [--version] [--help]';

export function parseArgs(argv) {
  const { flags, positionals } = parseCliArgs(argv, {
    booleans: ['dry-run', 'force', 'overwrite', 'json'],
    values: ['mode', 'out', 'fps', 'width', 'quality', 'poster-time'],
    maxPositionals: 1,
  });
  return {
    input: positionals[0] || null,
    mode: flags.mode || 'sequence',
    out: flags.out || './media-out',
    fps: flags.fps === null ? 24 : Number(flags.fps),
    width: flags.width === null ? 1280 : Number(flags.width),
    quality: flags.quality === null ? 80 : Number(flags.quality),
    posterTime: flags['poster-time'] === null ? '0' : String(flags['poster-time']),
    force: Boolean(flags.force || flags.overwrite),
    dryRun: Boolean(flags['dry-run']),
    json: Boolean(flags.json),
    help: Boolean(flags.help),
    version: Boolean(flags.version),
  };
}

export function validateArgs(args) {
  const errors = [];
  if (!args.input) errors.push('Missing input video path.');
  if (args.mode !== 'sequence' && args.mode !== 'web-video') {
    errors.push(`Unsupported --mode "${args.mode}". Use "sequence" or "web-video".`);
  }
  if (!Number.isFinite(args.fps) || args.fps < 1 || args.fps > 120) {
    errors.push(`Invalid --fps "${args.fps}". Expected 1-120.`);
  }
  if (!Number.isFinite(args.width) || args.width < 64 || args.width > 7680) {
    errors.push(`Invalid --width "${args.width}". Expected 64-7680.`);
  }
  if (!Number.isFinite(args.quality) || args.quality < 1 || args.quality > 100) {
    errors.push(`Invalid --quality "${args.quality}". Expected 1-100.`);
  }
  return errors;
}

function normalizeForCompare(p) {
  const resolved = path.resolve(p);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

function resolveRealish(targetPath) {
  const abs = path.resolve(targetPath);
  const parts = [];
  let cur = abs;
  while (true) {
    if (fs.existsSync(cur)) {
      try {
        const real = fs.realpathSync(cur);
        return parts.length ? path.join(real, ...parts.reverse()) : real;
      } catch {
        return abs;
      }
    }
    const parent = path.dirname(cur);
    if (parent === cur) return abs;
    parts.push(path.basename(cur));
    cur = parent;
  }
}

function isSameOrAncestor(possibleAncestor, target) {
  const anc = normalizeForCompare(possibleAncestor);
  const tgt = normalizeForCompare(target);
  if (anc === tgt) return true;
  const rel = path.relative(anc, tgt);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

export function isPrepMediaOwnedDir(dirPath) {
  const manifestPath = path.join(dirPath, 'manifest.json');
  if (!fs.existsSync(manifestPath)) return false;
  try {
    const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (!m || typeof m !== 'object') return false;
    if (m.tool !== 'prep-media') return false;
    if (m.mode !== 'sequence' && m.mode !== 'web-video') return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates that outDir is safe to create/replace without destroying user files or the input video.
 */
export function assertSafeOutDir(outDir, inputPath, opts = {}) {
  const cwd = resolveRealish(opts.cwd || process.cwd());
  const home = resolveRealish(opts.home || os.homedir());
  const realOut = resolveRealish(outDir);
  const realInput = inputPath ? resolveRealish(inputPath) : null;
  const parsedRoot = path.parse(realOut).root;

  if (normalizeForCompare(realOut) === normalizeForCompare(parsedRoot)) {
    throw new Error(`Refusing to use filesystem root as --out: ${outDir}`);
  }
  if (normalizeForCompare(realOut) === normalizeForCompare(home)) {
    throw new Error(`Refusing to use home directory as --out: ${outDir}`);
  }
  if (isSameOrAncestor(realOut, cwd)) {
    throw new Error(`Refusing to use cwd or an ancestor of cwd as --out: ${outDir}`);
  }
  if (realInput && isSameOrAncestor(realOut, realInput)) {
    throw new Error(`Refusing to use --out containing the input file (or its directory/ancestors): ${outDir}`);
  }
  if (realInput && normalizeForCompare(realOut) === normalizeForCompare(realInput)) {
    throw new Error(`Refusing to overwrite input file path as --out: ${outDir}`);
  }

  if (fs.existsSync(realOut)) {
    const stat = fs.lstatSync(realOut);
    if (!stat.isDirectory()) {
      throw new Error(`Refusing to overwrite non-directory --out path: ${outDir}`);
    }
    const entries = fs.readdirSync(realOut);
    if (entries.length > 0) {
      const owned = isPrepMediaOwnedDir(realOut);
      if (!owned) {
        throw new Error(
          `Refusing to overwrite non-empty directory not owned by prep-media (missing valid manifest.json with tool:"prep-media"): ${outDir}`
        );
      }
      if (!opts.force) {
        throw new Error(
          `Output directory already contains a prep-media output (${outDir}). Pass --force (or --overwrite) to replace it atomically.`
        );
      }
    }
  }
  return realOut;
}

/**
 * Counts generated sequence frames of any numeric digit width (handles >9,999 frames).
 */
export function countSequenceFrames(fileNames) {
  const frames = fileNames
    .filter((f) => /^frame-\d+\.webp$/.test(f))
    .sort((a, b) => {
      const na = parseInt(a.match(/^frame-(\d+)\.webp$/)[1], 10);
      const nb = parseInt(b.match(/^frame-(\d+)\.webp$/)[1], 10);
      return na - nb;
    });
  let maxDigits = 4;
  for (const f of frames) {
    const m = f.match(/^frame-(\d+)\.webp$/);
    if (m && m[1].length > maxDigits) maxDigits = m[1].length;
  }
  return {
    frames,
    frameCount: frames.length,
    digitWidth: maxDigits,
    pattern: `frame-%0${maxDigits}d.webp`,
  };
}

/**
 * Atomically swaps tmpDir into outDir using backup + rollback (never deletes outDir first).
 */
export function atomicPromoteDir(tmpDir, outDir, ops = fs) {
  const parent = path.dirname(outDir);
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const backupDir = path.join(parent, `.bak-media-${stamp}`);
  const copyStageDir = path.join(parent, `.stage-media-${stamp}`);
  const hadExisting = ops.existsSync(outDir);
  let movedExistingToBackup = false;

  try {
    if (hadExisting) {
      ops.renameSync(outDir, backupDir);
      movedExistingToBackup = true;
    }

    try {
      ops.renameSync(tmpDir, outDir);
    } catch (renameErr) {
      if (renameErr && ['EPERM', 'EXDEV', 'EBUSY'].includes(renameErr.code)) {
        ops.cpSync(tmpDir, copyStageDir, { recursive: true });
        ops.renameSync(copyStageDir, outDir);
        ops.rmSync(tmpDir, { recursive: true, force: true });
      } else {
        throw renameErr;
      }
    }

    if (movedExistingToBackup && ops.existsSync(backupDir)) {
      ops.rmSync(backupDir, { recursive: true, force: true });
    }
  } catch (err) {
    // Clean up any partial copy stage
    try {
      if (ops.existsSync(copyStageDir)) ops.rmSync(copyStageDir, { recursive: true, force: true });
    } catch {}
    // Roll back previous outDir intact if backup was created
    if (movedExistingToBackup) {
      try {
        if (!ops.existsSync(outDir) && ops.existsSync(backupDir)) {
          ops.renameSync(backupDir, outDir);
        }
      } catch {}
    }
    throw err;
  }
}

function hasBinary(name) {
  try { execFileSync(name, ['-version'], { stdio: 'ignore' }); return true; }
  catch { return false; }
}

function probeVideo(filePath) {
  const raw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', filePath],
    { encoding: 'utf8' }
  );
  const data = JSON.parse(raw);
  const s = data.streams?.[0] || {};
  return {
    width: Number(s.width) || 0,
    height: Number(s.height) || 0,
    durationSec: Number(data.format?.duration) ? Number(Number(data.format.duration).toFixed(3)) : null,
  };
}

export function buildCommands(args, targetDir = path.resolve(args.out)) {
  const inputPath = path.resolve(args.input);
  const scaleFilter = `scale='min(${Math.round(args.width)},iw)':-2`;

  if (args.mode === 'sequence') {
    const framePattern = path.join(targetDir, 'frame-%04d.webp');
    const posterPath = path.join(targetDir, 'poster.webp');
    return {
      targetDir,
      outputs: [framePattern, posterPath, path.join(targetDir, 'manifest.json')],
      commands: [
        {
          bin: 'ffmpeg',
          args: ['-y', '-i', inputPath, '-vf', `fps=${args.fps},${scaleFilter}`, '-c:v', 'libwebp', '-q:v', String(Math.round(args.quality)), '-preset', 'picture', '-an', framePattern],
        },
        {
          bin: 'ffmpeg',
          args: ['-y', '-ss', args.posterTime, '-i', inputPath, '-frames:v', '1', '-vf', scaleFilter, '-c:v', 'libwebp', '-q:v', String(Math.round(args.quality)), '-an', posterPath],
        },
      ],
    };
  }

  const mp4Path = path.join(targetDir, 'hero.mp4');
  const webmPath = path.join(targetDir, 'hero.webm');
  const posterPath = path.join(targetDir, 'poster.webp');
  return {
    targetDir,
    outputs: [mp4Path, webmPath, posterPath, path.join(targetDir, 'manifest.json')],
    commands: [
      { bin: 'ffmpeg', args: ['-y', '-i', inputPath, '-vf', scaleFilter, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', '-an', mp4Path] },
      { bin: 'ffmpeg', args: ['-y', '-i', inputPath, '-vf', scaleFilter, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '32', '-an', webmPath] },
      { bin: 'ffmpeg', args: ['-y', '-ss', args.posterTime, '-i', inputPath, '-frames:v', '1', '-vf', scaleFilter, '-c:v', 'libwebp', '-q:v', String(Math.round(args.quality)), '-an', posterPath] },
    ],
  };
}

export function prepMedia(args) {
  const errs = validateArgs(args);
  if (errs.length > 0) throw new Error(errs.join(' '));

  const resolvedInput = path.resolve(args.input);
  const inputExists = fs.existsSync(resolvedInput);

  if (args.dryRun) {
    const plan = buildCommands(args);
    return {
      schemaVersion: SCHEMA_VERSION,
      tool: 'prep-media',
      toolVersion: TOOL_VERSION,
      mode: args.mode,
      dryRun: true,
      warning: inputExists ? null : `Input file not found locally: ${resolvedInput}`,
      outDir: plan.targetDir,
      outputs: plan.outputs,
      commands: plan.commands.map((c) => `${c.bin} ${c.args.join(' ')}`),
    };
  }

  if (!hasBinary('ffmpeg') || !hasBinary('ffprobe')) {
    throw new Error('ffmpeg and ffprobe are required. Install: winget install Gyan.FFmpeg | brew install ffmpeg | sudo apt install ffmpeg');
  }
  if (!inputExists) throw new Error(`Input file not found: ${resolvedInput}`);

  // Enforce strict destination safety BEFORE creating any staging files or invoking ffmpeg.
  const outDir = assertSafeOutDir(args.out, resolvedInput, { force: args.force });

  fs.mkdirSync(path.dirname(outDir), { recursive: true });
  const tmpDir = path.join(path.dirname(outDir), `.tmp-media-${Date.now()}-${Math.floor(Math.random() * 1e6)}`);
  fs.mkdirSync(tmpDir, { recursive: true });

  try {
    const plan = buildCommands(args, tmpDir);
    for (const cmd of plan.commands) {
      execFileSync(cmd.bin, cmd.args, { stdio: 'pipe' });
    }

    const srcMeta = probeVideo(resolvedInput);
    let manifest;
    if (args.mode === 'sequence') {
      const seq = countSequenceFrames(fs.readdirSync(tmpDir));
      if (seq.frameCount === 0) {
        throw new Error('FFmpeg produced zero sequence frames; aborting without modifying output directory.');
      }
      const firstMeta = probeVideo(path.join(tmpDir, seq.frames[0]));
      const totalBytes = seq.frames.reduce((s, f) => s + fs.statSync(path.join(tmpDir, f)).size, 0);
      const expectedFrames = srcMeta.durationSec ? Math.max(1, Math.round(srcMeta.durationSec * args.fps)) : null;
      manifest = {
        schemaVersion: SCHEMA_VERSION,
        tool: 'prep-media',
        toolVersion: TOOL_VERSION,
        mode: 'sequence',
        source: path.basename(resolvedInput),
        durationSec: srcMeta.durationSec,
        frameCount: seq.frameCount,
        expectedFrameCount: expectedFrames,
        fps: args.fps,
        width: firstMeta.width,
        height: firstMeta.height,
        aspectRatio: firstMeta.width && firstMeta.height ? Number((firstMeta.width / firstMeta.height).toFixed(4)) : null,
        totalKB: Math.round(totalBytes / 1024),
        poster: 'poster.webp',
        pattern: seq.pattern,
      };
    } else {
      const mp4Bytes = fs.statSync(path.join(tmpDir, 'hero.mp4')).size;
      const webmBytes = fs.statSync(path.join(tmpDir, 'hero.webm')).size;
      manifest = {
        schemaVersion: SCHEMA_VERSION,
        tool: 'prep-media',
        toolVersion: TOOL_VERSION,
        mode: 'web-video',
        source: path.basename(resolvedInput),
        durationSec: srcMeta.durationSec,
        mp4KB: Math.round(mp4Bytes / 1024),
        webmKB: Math.round(webmBytes / 1024),
        poster: 'poster.webp',
      };
    }
    fs.writeFileSync(path.join(tmpDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

    atomicPromoteDir(tmpDir, outDir);
    return manifest;
  } catch (err) {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
    throw new Error(`Media processing failed: ${err.message}`);
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(USAGE);
    process.exit(0);
  }
  if (args.version) {
    console.log(`anti-slop-ui prep-media v${TOOL_VERSION} (schema ${SCHEMA_VERSION})`);
    process.exit(0);
  }
  const result = prepMedia(args);
  console.log(JSON.stringify(result, null, 2));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  try {
    main();
  } catch (err) {
    handleCliError(err, USAGE, 'prep-media');
  }
}
