#!/usr/bin/env node
// Generates the toolbar icon set at 16/32/48/96/128 px.
//
// Design goals:
//  - Solid #004bd0 background — high contrast against light & dark Vivaldi/Chrome chromes.
//  - Bold white eyedropper silhouette — recognizable down to 16×16.
//  - No fine detail that disappears at small sizes.
//
// To tweak: edit `svg` below and run `npm run gen:icons`.

import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, '..', 'public', 'icon');
const SIZES = [16, 32, 48, 96, 128];

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="26" fill="#004bd0"/>
  <!-- subtle inner highlight for a touch of depth -->
  <rect x="0" y="0" width="128" height="64" rx="26" fill="url(#sheen)" opacity="0.18"/>
  <!-- bold eyedropper silhouette, centered, generous strokes -->
  <g stroke="#ffffff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <!-- pipette body -->
    <path d="M82 30 L98 46"/>
    <path d="M76 36 L92 52"/>
    <!-- dropper handle along diagonal -->
    <path d="M78 50 L40 88 L30 98 L42 98 L52 88 L90 50"/>
  </g>
  <!-- color dot at tip -->
  <circle cx="35" cy="93" r="6" fill="#ffd400"/>
  <defs>
    <linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
</svg>
`.trim();

await mkdir(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const out = resolve(OUT_DIR, `${size}.png`);
  await sharp(Buffer.from(svg))
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(out);
  console.log(`✓ ${size}.png`);
}
console.log('Icons regenerated.');
