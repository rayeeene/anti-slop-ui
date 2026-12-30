#!/usr/bin/env node
// MIT License - anti-slop-ui
// FFmpeg Media Prep CLI: prepares scroll-scrubbed WebP frame sequences or muted web videos.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const args = {
    input: null,
    mode: 'sequence',
    out: './media-out',
    fps: 24,
    width: 1280,
    quality: 80,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--help' || token === '-h') args.help = true;
    else if (token === '--dry-run') args.dryRun = true;
    else if (token === '--mode') args.mode = argv[++i] || 'sequence';
    else if (token === '--out') args.out = argv[++i] || './media-out';
    else if (token === '--fps') args.fps = Number(argv[++i]) || 24;
    else if (token === '--width') args.width = Number(argv[++i]) || 1280;
    else if (token === '--quality') args.quality = Number(argv[++i]) || 80;
    else if (!token.startsWith('--') && !args.input) args.input = token;
  }
  return args;
}

function hasBinary(name) {
  try {
    execFileSync(name, ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function probeVideo(filePath) {
  try {
    const raw = execFileSync(
      'ffprobe',
      [
        '-v', 'error',
        '-select_streams', 'v:0',
        '-show_entries', 'stream=width,height,r_frame_rate',
        '-of', 'json',
        filePath,
      ],
      { encoding: 'utf8' }
    );
    const data = JSON.parse(raw);
    const stream = data.streams?.[0] || {};
    return {
      width: Number(stream.width) || 0,
      height: Number(stream.height) || 0,
    };
  } catch {
    return { width: 0, height: 0 };
  }
}

function buildCommands(args) {
  const outDir = path.resolve(args.out);
  const inputPath = path.resolve(args.input);
  const scaleFilter = `scale='min(${args.width},iw)':-2`;

  if (args.mode === 'sequence') {
    const framePattern = path.join(outDir, 'frame-%04d.webp');
    const posterPath = path.join(outDir, 'poster.webp');
    return {
      outDir,
      outputs: [framePattern, posterPath, path.join(outDir, 'manifest.json')],
      commands: [
        {
          bin: 'ffmpeg',
          args: [
            '-y', '-i', inputPath,
            '-vf', `fps=${args.fps},${scaleFilter}`,
            '-c:v', 'libwebp',
            '-q:v', String(args.quality),
            '-preset', 'picture',
            '-an',
            framePattern,
          ],
        },
        {
          bin: 'ffmpeg',
          args: [
            '-y', '-i', inputPath,
            '-frames:v', '1',
            '-vf', scaleFilter,
            '-c:v', 'libwebp',
            '-q:v', String(args.quality),
            '-an',
            posterPath,
          ],
        },
      ],
    };
  }

  const mp4Path = path.join(outDir, 'hero.mp4');
  const webmPath = path.join(outDir, 'hero.webm');
  const posterPath = path.join(outDir, 'poster.webp');
  return {
    outDir,
    outputs: [mp4Path, webmPath, posterPath],
    commands: [
      {
        bin: 'ffmpeg',
        args: [
          '-y', '-i', inputPath,
          '-vf', scaleFilter,
          '-c:v', 'libx264',
          '-pix_fmt', 'yuv420p',
          '-crf', '22',
          '-movflags', '+faststart',
          '-an',
          mp4Path,
        ],
      },
      {
        bin: 'ffmpeg',
        args: [
          '-y', '-i', inputPath,
          '-vf', scaleFilter,
          '-c:v', 'libvpx-vp9',
          '-b:v', '0',
          '-crf', '32',
          '-an',
          webmPath,
        ],
      },
      {
        bin: 'ffmpeg',
        args: [
          '-y', '-i', inputPath,
          '-frames:v', '1',
          '-vf', scaleFilter,
          '-c:v', 'libwebp',
          '-q:v', String(args.quality),
          '-an',
          posterPath,
        ],
      },
    ],
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.input) {
    console.log(
      'Usage: node scripts/prep-media.mjs <input.mp4> --mode <sequence|web-video> [--out ./media-out] [--fps 24] [--width 1280] [--quality 80] [--dry-run]'
    );
    process.exit(args.help ? 0 : 1);
  }

  if (args.mode !== 'sequence' && args.mode !== 'web-video') {
    console.error(`Unsupported --mode "${args.mode}". Use "sequence" or "web-video".`);
    process.exit(1);
  }

  const plan = buildCommands(args);

  if (args.dryRun) {
    console.log(
      JSON.stringify(
        {
          mode: args.mode,
          dryRun: true,
          fps: args.fps,
          width: args.width,
          quality: args.quality,
          outDir: plan.outDir,
          outputs: plan.outputs,
          commands: plan.commands.map((c) => `${c.bin} ${c.args.join(' ')}`),
        },
        null,
        2
      )
    );
    return;
  }

  if (!hasBinary('ffmpeg')) {
    console.error(
      'ffmpeg not found. Install it first: winget install Gyan.FFmpeg (Windows) | brew install ffmpeg (macOS) | sudo apt install ffmpeg (Linux)'
    );
    process.exit(1);
  }

  const resolvedInput = path.resolve(args.input);
  if (!fs.existsSync(resolvedInput)) {
    console.error(`Input file not found: ${resolvedInput}`);
    process.exit(1);
  }

  fs.mkdirSync(plan.outDir, { recursive: true });
  for (const cmd of plan.commands) {
    execFileSync(cmd.bin, cmd.args, { stdio: 'inherit' });
  }

  if (args.mode === 'sequence') {
    const frames = fs
      .readdirSync(plan.outDir)
      .filter((f) => /^frame-\d{4}\.webp$/.test(f))
      .sort();
    const totalBytes = frames.reduce(
      (sum, f) => sum + fs.statSync(path.join(plan.outDir, f)).size,
      0
    );
    const meta = probeVideo(resolvedInput);
    const firstFrameMeta = frames.length ? probeVideo(path.join(plan.outDir, frames[0])) : meta;
    const width = firstFrameMeta.width || Math.min(args.width, meta.width || args.width);
    const height = firstFrameMeta.height || meta.height || 0;
    const manifest = {
      frameCount: frames.length,
      fps: args.fps,
      width,
      height,
      aspectRatio: width && height ? Number((width / height).toFixed(4)) : null,
      totalKB: Math.round(totalBytes / 1024),
      poster: 'poster.webp',
      pattern: 'frame-%04d.webp',
    };
    fs.writeFileSync(path.join(plan.outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
    console.log(`Prepared ${manifest.frameCount} WebP frames (${manifest.totalKB} KB) in ${plan.outDir}`);
  } else {
    console.log(`Prepared hero.mp4, hero.webm, and poster.webp in ${plan.outDir}`);
  }
}

main();
