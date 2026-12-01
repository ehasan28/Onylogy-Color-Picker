// Screenshot-only palette extraction: no DOM required. Works on image-only
// pages, PDFs, local files, data/blob images — anything captureVisibleTab
// can render. Reuses the same OKLCH clustering as DOM palette extraction.

import type { PaletteEntry, PaletteResult, RgbaColor } from '../types';
import { rgbaToHex } from './convert';
import { clusterColors, type SwatchSample } from './cluster';

export interface PixelSource {
  /** RGBA pixel data, row-major, 4 bytes per pixel. */
  data: Uint8ClampedArray | number[];
  width: number;
  height: number;
}

/**
 * Build a palette purely from rendered pixels (screenshot / image).
 * No DOM, no injected content script, no network.
 */
export function extractPaletteFromPixels(
  src: PixelSource,
  options: { max?: number; sampleStep?: number } = {},
): PaletteResult {
  const start =
    typeof performance !== 'undefined' ? performance.now() : Date.now();
  const { data, width, height } = src;
  const max = options.max ?? 12;
  // Sample every Nth pixel for performance on large images.
  const step = Math.max(1, options.sampleStep ?? estimateStep(width * height));

  const counts = new Map<string, SwatchSample>();
  let scanned = 0;

  for (let i = 0; i < width * height; i += step) {
    const o = i * 4;
    const r = data[o] ?? 0;
    const g = data[o + 1] ?? 0;
    const b = data[o + 2] ?? 0;
    const a = data[o + 3] ?? 255;
    if (a < 16) continue; // skip near-transparent
    const rgba: RgbaColor = { r, g, b, a: 1 };
    // quantize to reduce noise; key on raw value for exactness before clustering
    const key = `${r},${g},${b}`;
    const prev = counts.get(key);
    if (prev) {
      prev.area += 1;
      prev.appearances += 1;
    } else {
      counts.set(key, { rgba, area: 1, appearances: 1 });
    }
    scanned += 1;
  }

  const samples = [...counts.values()];
  const total = samples.reduce((s, x) => s + x.area, 0) || 1;
  const clusters = clusterColors(samples, { max });

  const entries: PaletteEntry[] = clusters.map((c) => ({
    hex: rgbaToHex(c.rgba),
    rgba: c.rgba,
    role: 'neutral',
    roleConfidence: 'detected',
    area: c.area,
    percentage: (c.area / total) * 100,
    appearances: c.appearances,
  }));

  const elapsed =
    (typeof performance !== 'undefined' ? performance.now() : Date.now()) -
    start;
  return { entries, a11y: [], scanned, elapsedMs: elapsed };
}

function estimateStep(pixelCount: number): number {
  // ~50k samples max
  if (pixelCount <= 50_000) return 1;
  return Math.ceil(pixelCount / 50_000);
}
