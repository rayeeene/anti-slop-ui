#!/usr/bin/env node
/**
 * prep-media.mjs (v3) - FFmpeg Media Prep CLI for scroll-scrubbed WebP sequences and muted web videos.
 * Exports testable helpers and runs as a CLI when executed directly.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { TOOL_VERSION, SCHEMA_VERSION } from '../config/thresholds.mjs';

export function parseArgs(argv) {
  const args = {
    input: null,
    mode: 'sequence',
    out: './media-out',
    fps: 24,
    width: 1280,
    quality: 80,
    posterTime: '0',
    dryRun: false,
    help: false,
    version: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === '--help' || t === '-h') args.help = true;
    else if (t === '--version' || t === '-v') args.version = true;
    else if (t === '--dry-run') args.dryRun = true;
    else if (t === '--mode') args.mode = argv[++i];
    else if (t === '--out') args.out = argv[++i];
    else if (t === '--fps') args.fps = Number(argv[++i]);
    else if (t === '--width') args.width = Number(argv[++i]);
    else if (t === '--quality') args.quality = Number(argv[++i]);
    else if (t === '--poster-time') args.posterTime = String(argv[++i] ?? '0');
    else if (!t.startsWith('--') && !args.input) args.input = t;
  }
  return args;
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

  const outDir = path.resolve(args.out);
  if (outDir === process.cwd()) {
    throw new Error('Refusing to use current working directory as --out; specify a dedicated output subdirectory.');
  }
  fs.mkdirSync(path.dirname(outDir), { recursive: true });
  const tmpDir = path.join(path.dirname(outDir), `.tmp-media-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
  fs.mkdirSync(tmpDir, { recursive: true });

  try {
    const plan = buildCommands(args, tmpDir);
    for (const cmd of plan.commands) {
      execFileSync(cmd.bin, cmd.args, { stdio: 'pipe' });
    }

    const srcMeta = probeVideo(resolvedInput);
    let manifest;
    if (args.mode === 'sequence') {
      const frames = fs.readdirSync(tmpDir).filter((f) => /^frame-\d{4}\.webp$/.test(f)).sort();
      const firstMeta = frames.length ? probeVideo(path.join(tmpDir, frames[0])) : srcMeta;
      const totalBytes = frames.reduce((s, f) => s + fs.statSync(path.join(tmpDir, f)).size, 0);
      manifest = {
        schemaVersion: SCHEMA_VERSION,
        toolVersion: TOOL_VERSION,
        mode: 'sequence',
        source: path.basename(resolvedInput),
        durationSec: srcMeta.durationSec,
        frameCount: frames.length,
        fps: args.fps,
        width: firstMeta.width,
        height: firstMeta.height,
        aspectRatio: firstMeta.width && firstMeta.height ? Number((firstMeta.width / firstMeta.height).toFixed(4)) : null,
        totalKB: Math.round(totalBytes / 1024),
        poster: 'poster.webp',
        pattern: 'frame-%04d.webp',
      };
    } else {
      const mp4Bytes = fs.statSync(path.join(tmpDir, 'hero.mp4')).size;
      const webmBytes = fs.statSync(path.join(tmpDir, 'hero.webm')).size;
      manifest = {
        schemaVersion: SCHEMA_VERSION,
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

    // Clean stale frames/outputs and atomically promote tmpDir -> outDir (with Windows/EXDEV fallback)
    fs.rmSync(outDir, { recursive: true, force: true });
    try {
      fs.renameSync(tmpDir, outDir);
    } catch (renameErr) {
      if (renameErr && ['EPERM', 'EXDEV', 'EBUSY'].includes(renameErr.code)) {
        fs.cpSync(tmpDir, outDir, { recursive: true });
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } else {
        throw renameErr;
      }
    }
    return manifest;
  } catch (err) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    throw new Error(`Media processing failed: ${err.message}`);
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node scripts/prep-media.mjs <input.mp4> --mode <sequence|web-video> [--out ./media-out] [--fps 24] [--width 1280] [--quality 80] [--poster-time 0] [--dry-run] [--version] [--help]');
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
  try { main(); }
  catch (err) {
    console.error(`prep-media error: ${err.message}`);
    process.exit(1);
  }
}
