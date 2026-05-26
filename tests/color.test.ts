import { describe, expect, it } from 'vitest';
import {
  allFormats,
  hslString,
  oklchString,
  parseColor,
  rgbaString,
  rgbaToHex,
} from '../src/shared/color/convert';
import { contrastRatio, wcagBadges } from '../src/shared/color/contrast';
import { compose, WHITE, BLACK } from '../src/shared/color/compose';
import { clusterColors } from '../src/shared/color/cluster';
import { inferRoles } from '../src/shared/color/roles';
import { exportCssVars } from '../src/shared/exporters/css-vars';
import { exportTailwind } from '../src/shared/exporters/tailwind';
import { exportScss } from '../src/shared/exporters/scss';
import { exportJson } from '../src/shared/exporters/json';
import { exportKadence } from '../src/shared/exporters/kadence';
import type { PaletteEntry } from '../src/shared/types';

describe('color conversion', () => {
  it('parses hex', () => {
    const c = parseColor('#7c5cff');
    expect(c).toEqual({ r: 124, g: 92, b: 255, a: 1 });
  });
  it('parses rgb and rgba', () => {
    expect(parseColor('rgb(10, 20, 30)')).toEqual({ r: 10, g: 20, b: 30, a: 1 });
    expect(parseColor('rgba(0, 0, 0, 0.5)')).toEqual({ r: 0, g: 0, b: 0, a: 0.5 });
  });
  it('returns null for invalid input', () => {
    expect(parseColor('not a color')).toBeNull();
  });
  it('round-trips rgba → hex → rgba', () => {
    const original = { r: 18, g: 184, b: 134, a: 1 };
    const hex = rgbaToHex(original);
    expect(hex).toBe('#12b886');
    expect(parseColor(hex)).toEqual(original);
  });
  it('emits rgb / hsl / oklch strings', () => {
    const c = parseColor('#7c5cff')!;
    expect(rgbaString(c)).toMatch(/^rgb\(/);
    expect(hslString(c)).toMatch(/^hsl\(/);
    expect(oklchString(c)).toMatch(/^oklch\(/);
  });
  it('allFormats returns all four representations', () => {
    const c = parseColor('#ff6b6b')!;
    const f = allFormats(c);
    expect(f.hex).toBe('#ff6b6b');
    expect(f.rgb).toContain('255');
    expect(f.hsl).toMatch(/^hsl/);
    expect(f.oklch).toMatch(/^oklch/);
  });
});

describe('contrast (WCAG 2.1)', () => {
  it('black on white = 21:1', () => {
    const r = contrastRatio(BLACK, WHITE);
    expect(Math.round(r * 100) / 100).toBe(21);
  });
  it('same color = 1:1', () => {
    const r = contrastRatio(WHITE, WHITE);
    expect(r).toBeCloseTo(1, 5);
  });
  it('AA-pass for 4.5+ ratio', () => {
    expect(wcagBadges(4.5).aaNormal).toBe(true);
    expect(wcagBadges(4.49).aaNormal).toBe(false);
  });
  it('AAA-pass for 7+ ratio', () => {
    expect(wcagBadges(7).aaaNormal).toBe(true);
    expect(wcagBadges(6.99).aaaNormal).toBe(false);
  });
});

describe('alpha compose', () => {
  it('opaque over anything returns top', () => {
    const result = compose({ r: 255, g: 0, b: 0, a: 1 }, WHITE);
    expect(result).toEqual({ r: 255, g: 0, b: 0, a: 1 });
  });
  it('50% black over white = mid gray', () => {
    const result = compose({ r: 0, g: 0, b: 0, a: 0.5 }, WHITE);
    expect(result.r).toBeGreaterThanOrEqual(126);
    expect(result.r).toBeLessThanOrEqual(128);
    expect(result.a).toBe(1);
  });
  it('transparent over white = white', () => {
    const result = compose({ r: 0, g: 0, b: 0, a: 0 }, WHITE);
    expect(result).toEqual(WHITE);
  });
});

describe('palette clustering', () => {
  it('merges near-duplicate colors', () => {
    const samples = [
      { rgba: { r: 124, g: 92, b: 255, a: 1 }, area: 100, appearances: 1 },
      { rgba: { r: 125, g: 93, b: 254, a: 1 }, area: 80, appearances: 1 },
      { rgba: { r: 18, g: 184, b: 134, a: 1 }, area: 60, appearances: 1 },
    ];
    const clusters = clusterColors(samples, { deltaE: 8 });
    expect(clusters.length).toBe(2);
    expect(clusters[0].area).toBe(180);
  });
  it('caps output at max', () => {
    const samples = Array.from({ length: 20 }, (_, i) => ({
      rgba: { r: (i * 13) % 256, g: (i * 47) % 256, b: (i * 73) % 256, a: 1 },
      area: 100 - i,
      appearances: 1,
    }));
    const clusters = clusterColors(samples, { deltaE: 4, max: 5 });
    expect(clusters.length).toBeLessThanOrEqual(5);
  });
  it('ranks by area', () => {
    const clusters = clusterColors([
      { rgba: { r: 200, g: 200, b: 200, a: 1 }, area: 10, appearances: 1 },
      { rgba: { r: 50, g: 50, b: 50, a: 1 }, area: 500, appearances: 1 },
    ]);
    expect(clusters[0].rgba.r).toBe(50);
  });
});

describe('role inference', () => {
  it('classifies low-chroma colors as neutral or background', () => {
    const cluster = {
      rgba: { r: 200, g: 200, b: 200, a: 1 },
      area: 1000,
      appearances: 1,
      oklch: { l: 0.8, c: 0.01, h: 0 },
    };
    const roles = inferRoles([{ cluster }], 1000);
    expect(['neutral', 'background']).toContain(roles[0].role);
  });
  it('marks high-chroma interactive color as primary', () => {
    const cluster = {
      rgba: { r: 124, g: 92, b: 255, a: 1 },
      area: 800,
      appearances: 1,
      oklch: { l: 0.55, c: 0.22, h: 290 },
    };
    const roles = inferRoles(
      [{ cluster, appearsOnInteractive: true }],
      1000,
    );
    expect(roles[0].role).toBe('primary');
  });
});

describe('exporters', () => {
  const palette: PaletteEntry[] = [
    {
      hex: '#7c5cff',
      rgba: { r: 124, g: 92, b: 255, a: 1 },
      role: 'primary',
      roleConfidence: 'likely',
      area: 1200,
      percentage: 32.5,
      appearances: 8,
    },
    {
      hex: '#12b886',
      rgba: { r: 18, g: 184, b: 134, a: 1 },
      role: 'accent',
      roleConfidence: 'likely',
      area: 400,
      percentage: 11.1,
      appearances: 3,
    },
  ];

  it('css-vars exports root with hex + oklch fallback', () => {
    const out = exportCssVars(palette);
    expect(out).toContain(':root');
    expect(out).toContain('--primary-1: #7c5cff;');
    expect(out).toContain('@supports (color: oklch(0 0 0))');
  });
  it('tailwind exports theme.extend.colors', () => {
    const out = exportTailwind(palette);
    expect(out).toContain('module.exports');
    expect(out).toContain('colors:');
    expect(out).toContain('#7c5cff');
  });
  it('scss exports $-prefixed variables', () => {
    const out = exportScss(palette);
    expect(out).toContain('$primary-1: #7c5cff;');
    expect(out).toContain('$accent-2: #12b886;');
  });
  it('json exports valid JSON with all formats', () => {
    const out = exportJson(palette);
    const parsed = JSON.parse(out);
    expect(parsed.palette).toHaveLength(2);
    expect(parsed.palette[0].hex).toBe('#7c5cff');
    expect(parsed.palette[0].oklch).toMatch(/^oklch/);
  });
  it('kadence exports the experimental palette shape', () => {
    const out = exportKadence(palette);
    const parsed = JSON.parse(out);
    expect(parsed.palette).toHaveLength(2);
    expect(parsed.palette[0].slug).toBe('palette1');
    expect(parsed._note).toMatch(/experimental/i);
  });
});
