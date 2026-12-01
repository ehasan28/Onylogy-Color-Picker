import { describe, expect, it } from 'vitest';
import {
  canInjectContentScript,
  canCaptureScreenshot,
  isFileUrl,
  isImageUrl,
  isInjectablePage,
} from '../src/shared/messaging';
import { extractPaletteFromPixels } from '../src/shared/color/palette-from-pixels';
import { contrastRatioComposited, contrastRatio } from '../src/shared/color/contrast';
import { flattenStack, WHITE } from '../src/shared/color/compose';
import { inferRoles } from '../src/shared/color/roles';

const BLACK = { r: 0, g: 0, b: 0, a: 1 };

describe('canInjectContentScript', () => {
  it('allows http/https', () => {
    expect(canInjectContentScript('http://example.com')).toBe(true);
    expect(canInjectContentScript('https://example.com')).toBe(true);
    expect(canInjectContentScript('https://example.com/x.png')).toBe(true);
  });
  it('allows local file://', () => {
    expect(canInjectContentScript('file:///Users/me/page.html')).toBe(true);
  });
  it('blocks browser-internal schemes', () => {
    for (const u of [
      'chrome://extensions',
      'chrome-extension://abc/popup.html',
      'about:blank',
      'edge://settings',
      'view-source:https://x.com',
      'devtools://devtools/',
    ]) {
      expect(canInjectContentScript(u)).toBe(false);
    }
  });
  it('blocks data: and blob: (cannot inject content script)', () => {
    expect(canInjectContentScript('data:image/png;base64,AAAA')).toBe(false);
    expect(canInjectContentScript('blob:https://x.com/uuid')).toBe(false);
  });
  it('isInjectablePage alias matches canInjectContentScript', () => {
    expect(isInjectablePage('https://x.com')).toBe(true);
    expect(isInjectablePage('chrome://x')).toBe(false);
  });
});

describe('canCaptureScreenshot', () => {
  it('allows any rendered tab incl. images + file + data + pdf', () => {
    expect(canCaptureScreenshot('https://x.com/a.png')).toBe(true);
    expect(canCaptureScreenshot('file:///x/y.jpg')).toBe(true);
    expect(canCaptureScreenshot('data:image/png;base64,AAAA')).toBe(true);
    expect(canCaptureScreenshot('blob:https://x.com/uuid')).toBe(true);
    expect(canCaptureScreenshot('https://x.com/doc.pdf')).toBe(true);
  });
  it('blocks browser-internal schemes', () => {
    expect(canCaptureScreenshot('chrome://settings')).toBe(false);
    expect(canCaptureScreenshot('about:blank')).toBe(false);
    expect(canCaptureScreenshot('view-source:https://x.com')).toBe(false);
    expect(canCaptureScreenshot('chrome-extension://abc/x')).toBe(false);
  });
});

describe('scheme helpers', () => {
  it('isFileUrl', () => {
    expect(isFileUrl('file:///a')).toBe(true);
    expect(isFileUrl('https://a')).toBe(false);
  });
  it('isImageUrl', () => {
    expect(isImageUrl('https://x/a.PNG')).toBe(true);
    expect(isImageUrl('https://x/a.svg?q=1')).toBe(true);
    expect(isImageUrl('https://x/a.html')).toBe(false);
    expect(isImageUrl('file:///x/b.webp')).toBe(true);
  });
});

describe('extractPaletteFromPixels', () => {
  it('clusters raw pixels without DOM', () => {
    // 2x2: red, red, blue, white
    const data = [
      255, 0, 0, 255, 255, 0, 0, 255,
      0, 0, 255, 255, 255, 255, 255, 255,
    ];
    const res = extractPaletteFromPixels({ data, width: 2, height: 2 });
    expect(res.entries.length).toBeGreaterThan(0);
    expect(res.entries[0].hex).toBe('#ff0000'); // most area first
    const hexes = res.entries.map((e) => e.hex);
    expect(hexes).toContain('#0000ff');
    expect(res.scanned).toBe(4);
    expect(res.a11y).toEqual([]);
  });
  it('skips transparent pixels', () => {
    const data = [255, 0, 0, 0, 0, 255, 0, 255]; // first transparent
    const res = extractPaletteFromPixels({ data, width: 2, height: 1 });
    expect(res.entries[0].hex).toBe('#00ff00');
    expect(res.scanned).toBe(1);
  });
});

describe('effective background flattening', () => {
  it('flattenStack over WHITE yields opaque', () => {
    const out = flattenStack([], WHITE);
    expect(out).toEqual(WHITE);
  });
  it('transparent layer over white stays white', () => {
    const out = flattenStack([{ r: 0, g: 0, b: 0, a: 0 }], WHITE);
    expect(out.a).toBe(1);
    expect(out.r).toBe(255);
  });
  it('no explicit bg -> white canvas -> black text contrast 21', () => {
    const bg = flattenStack([], WHITE);
    expect(contrastRatio(BLACK, bg)).toBeCloseTo(21, 1);
  });
});

describe('contrastRatioComposited', () => {
  it('black on white = 21', () => {
    expect(contrastRatioComposited(BLACK, WHITE)).toBeCloseTo(21, 1);
  });
  it('opacity reduces effective contrast', () => {
    const full = contrastRatioComposited(BLACK, WHITE);
    const faded = contrastRatioComposited(BLACK, WHITE, { opacity: 0.3 });
    expect(faded).toBeLessThan(full);
  });
  it('translucent text composited over bg', () => {
    const r = contrastRatioComposited({ r: 0, g: 0, b: 0, a: 0.5 }, WHITE);
    expect(r).toBeGreaterThan(1);
    expect(r).toBeLessThan(21);
  });
});

describe('role source separation', () => {
  const mk = (r: number, g: number, b: number, l: number, area = 100) => ({
    rgba: { r, g, b, a: 1 }, area, appearances: 1, oklch: { l, c: 0.01, h: 0 },
  });
  it('dark text-sourced neutral is not labeled background', () => {
    const roles = inferRoles([{ cluster: mk(10, 10, 10, 0.1), source: 'text' }], 100);
    expect(roles[0].role).toBe('text');
  });
  it('dark background-sourced neutral can be background', () => {
    const roles = inferRoles([{ cluster: mk(10, 10, 10, 0.1), source: 'background' }], 100);
    expect(roles[0].role).toBe('background');
  });
  it('border-sourced color emits border role', () => {
    const roles = inferRoles([{ cluster: mk(200, 200, 200, 0.8), source: 'border' }], 100);
    expect(roles[0].role).toBe('border');
  });
});
