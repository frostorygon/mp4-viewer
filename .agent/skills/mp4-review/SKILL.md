---
name: MP4 Video Review
description: Extract frames and metadata from MP4 videos to enable visual review and analysis. Use when needing to analyze video content, verify recordings, or inspect animation/UI flows captured in video format.
---

# MP4 Video Review

Extract frames and metadata from videos for visual analysis.

## Prerequisites

Install once: `cd <workspace>/.agent/skills/mp4-review/scripts && npm install`

## Commands

### Get Metadata
```bash
node .agent/skills/mp4-review/scripts/get-metadata.js "<video.mp4>" [--json]
```
Returns: duration, resolution, codec, fps, file size.

### Extract Frames
```bash
node .agent/skills/mp4-review/scripts/extract-frames.js "<video.mp4>" "<output-dir>" [--interval=5] [--format=jpg]
```
Options: `--interval=N` (seconds), `--format=jpg|png|webp`

## Workflow

1. Get metadata → determine appropriate frame interval
2. Extract frames → generates `<name>_frame_0001.jpg`, etc.
3. View frames → use `view_file` tool on extracted images
