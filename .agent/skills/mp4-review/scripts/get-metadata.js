#!/usr/bin/env node
/**
 * Extract metadata from MP4 video file
 * Usage: node get-metadata.js <video-path> [--json]
 */

import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from 'ffmpeg-static';
import ffprobePath from '@ffprobe-installer/ffprobe';
import { existsSync } from 'fs';
import { resolve } from 'path';

// Configure ffmpeg paths
ffmpeg.setFfmpegPath(ffmpegPath);
ffmpeg.setFfprobePath(ffprobePath.path);

async function getMetadata(videoPath) {
    const absPath = resolve(videoPath);

    if (!existsSync(absPath)) {
        throw new Error(`Video not found: ${absPath}`);
    }

    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(absPath, (err, metadata) => {
            if (err) {
                reject(err);
                return;
            }

            const videoStream = metadata.streams.find(s => s.codec_type === 'video');
            const audioStream = metadata.streams.find(s => s.codec_type === 'audio');

            const result = {
                path: absPath,
                format: metadata.format.format_long_name,
                duration: metadata.format.duration,
                durationFormatted: formatDuration(metadata.format.duration),
                size: metadata.format.size,
                sizeFormatted: formatBytes(metadata.format.size),
                bitrate: metadata.format.bit_rate,
                video: videoStream ? {
                    codec: videoStream.codec_name,
                    width: videoStream.width,
                    height: videoStream.height,
                    resolution: `${videoStream.width}x${videoStream.height}`,
                    fps: eval(videoStream.r_frame_rate),
                    aspectRatio: videoStream.display_aspect_ratio
                } : null,
                audio: audioStream ? {
                    codec: audioStream.codec_name,
                    sampleRate: audioStream.sample_rate,
                    channels: audioStream.channels
                } : null
            };

            resolve(result);
        });
    });
}

function formatDuration(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);

    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatBytes(bytes) {
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    while (bytes >= 1024 && i < units.length - 1) {
        bytes /= 1024;
        i++;
    }
    return `${bytes.toFixed(2)} ${units[i]}`;
}

// CLI
const args = process.argv.slice(2);
if (args.length < 1) {
    console.log(`
MP4 Metadata Extractor
======================
Usage: node get-metadata.js <video-path> [--json]

Options:
  --json    Output raw JSON format

Example:
  node get-metadata.js video.mp4
  node get-metadata.js video.mp4 --json
  `);
    process.exit(1);
}

const videoPath = args[0];
const jsonOutput = args.includes('--json');

getMetadata(videoPath)
    .then(metadata => {
        if (jsonOutput) {
            console.log(JSON.stringify(metadata, null, 2));
        } else {
            console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    VIDEO METADATA                            ║
╠══════════════════════════════════════════════════════════════╣
║ Path:       ${metadata.path.slice(0, 48).padEnd(48)} ║
║ Format:     ${metadata.format.slice(0, 48).padEnd(48)} ║
║ Duration:   ${metadata.durationFormatted.padEnd(48)} ║
║ Size:       ${metadata.sizeFormatted.padEnd(48)} ║
╠══════════════════════════════════════════════════════════════╣
║ VIDEO STREAM                                                 ║
║ Codec:      ${(metadata.video?.codec || 'N/A').padEnd(48)} ║
║ Resolution: ${(metadata.video?.resolution || 'N/A').padEnd(48)} ║
║ FPS:        ${(metadata.video?.fps?.toFixed(2) || 'N/A').padEnd(48)} ║
║ Aspect:     ${(metadata.video?.aspectRatio || 'N/A').padEnd(48)} ║
╠══════════════════════════════════════════════════════════════╣
║ AUDIO STREAM                                                 ║
║ Codec:      ${(metadata.audio?.codec || 'N/A').padEnd(48)} ║
║ Sample:     ${(metadata.audio?.sampleRate ? metadata.audio.sampleRate + ' Hz' : 'N/A').padEnd(48)} ║
║ Channels:   ${(metadata.audio?.channels?.toString() || 'N/A').padEnd(48)} ║
╚══════════════════════════════════════════════════════════════╝
      `);
        }
    })
    .catch(err => {
        console.error('Error:', err.message);
        process.exit(1);
    });
