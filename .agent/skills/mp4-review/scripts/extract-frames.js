#!/usr/bin/env node
/**
 * Extract frames from MP4 video at specified intervals
 * Usage: node extract-frames.js <video-path> <output-dir> [--interval=5] [--format=jpg]
 */

import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from 'ffmpeg-static';
import ffprobePath from '@ffprobe-installer/ffprobe';
import { mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { basename, join, resolve } from 'path';

// Configure ffmpeg paths
ffmpeg.setFfmpegPath(ffmpegPath);
ffmpeg.setFfprobePath(ffprobePath.path);

async function getVideoDuration(videoPath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(videoPath, (err, metadata) => {
      if (err) reject(err);
      else resolve(metadata.format.duration);
    });
  });
}

async function extractFrames(videoPath, outputDir, options = {}) {
  const { interval = 5, format = 'jpg' } = options;
  
  // Resolve paths
  const absVideoPath = resolve(videoPath);
  const absOutputDir = resolve(outputDir);
  
  if (!existsSync(absVideoPath)) {
    throw new Error(`Video not found: ${absVideoPath}`);
  }
  
  // Create output directory
  await mkdir(absOutputDir, { recursive: true });
  
  // Get video duration
  const duration = await getVideoDuration(absVideoPath);
  const videoName = basename(absVideoPath, '.mp4');
  
  console.log(`Video: ${absVideoPath}`);
  console.log(`Duration: ${duration.toFixed(2)}s`);
  console.log(`Extracting frames every ${interval}s...`);
  
  return new Promise((resolve, reject) => {
    const outputPattern = join(absOutputDir, `${videoName}_frame_%04d.${format}`);
    
    ffmpeg(absVideoPath)
      .outputOptions([
        `-vf`, `fps=1/${interval}`,
        `-q:v`, `2`  // High quality
      ])
      .output(outputPattern)
      .on('start', (cmd) => {
        console.log('Running ffmpeg...');
      })
      .on('progress', (progress) => {
        if (progress.percent) {
          process.stdout.write(`\rProgress: ${progress.percent.toFixed(1)}%`);
        }
      })
      .on('end', () => {
        console.log('\nFrame extraction complete!');
        console.log(`Frames saved to: ${absOutputDir}`);
        resolve(absOutputDir);
      })
      .on('error', (err) => {
        reject(err);
      })
      .run();
  });
}

// CLI
const args = process.argv.slice(2);
if (args.length < 2) {
  console.log(`
MP4 Frame Extractor
===================
Usage: node extract-frames.js <video-path> <output-dir> [options]

Options:
  --interval=N   Extract frame every N seconds (default: 5)
  --format=FMT   Output format: jpg, png, webp (default: jpg)

Example:
  node extract-frames.js video.mp4 ./frames --interval=10
  `);
  process.exit(1);
}

const videoPath = args[0];
const outputDir = args[1];
const options = {};

args.slice(2).forEach(arg => {
  if (arg.startsWith('--interval=')) {
    options.interval = parseFloat(arg.split('=')[1]);
  } else if (arg.startsWith('--format=')) {
    options.format = arg.split('=')[1];
  }
});

extractFrames(videoPath, outputDir, options)
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
  });
