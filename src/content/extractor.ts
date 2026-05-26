import { parseColor, rgbaToHex } from '../shared/color/convert';
import { compose } from '../shared/color/compose';
import { clusterColors, type SwatchSample } from '../shared/color/cluster';
import { inferRoles, type RoleInput } from '../shared/color/roles';
import { contrastRatio, wcagBadges } from '../shared/color/contrast';
import {
  walkVisibleElements,
  readBackground,
  readText,
  isInteractive,
  hasText,
  ancestorsWithStyles,
  getComputedStyleSafe,
  nextIdle,
} from './dom-walk';
import type {
  A11yPair,
  PaletteEntry,
  PaletteResult,
  RgbaColor,
} from '../shared/types';

const CHUNK = 200;

export async function extractPalette(options: { sampleArea?: number } = {}): Promise<PaletteResult> {
  const minArea = options.sampleArea ?? 64;
  const t0 = performance.now();

  const elements: Element[] = [];
  await walkVisibleElements(document, (el) => elements.push(el), {
    minArea,
    visibleOnly: true,
  });

  const bgSamples: SwatchSample[] = [];
  const textSamples: SwatchSample[] = [];
  const interactiveColorAreas = new Map<string, number>();
  const a11yPairs = new Map<string, A11yPair>();

  for (let i = 0; i < elements.length; i += CHUNK) {
    const chunk = elements.slice(i, i + CHUNK);
    for (const el of chunk) {
      const rect = (el as HTMLElement).getBoundingClientRect();
      const area = Math.max(0, rect.width) * Math.max(0, rect.height);
      if (area <= 0) continue;

      const bg = readBackground(el);
      if (bg && bg.a > 0.05) {
        bgSamples.push({ rgba: bg, area, appearances: 1 });
        if (isInteractive(el)) {
          const key = quantHex(bg);
          interactiveColorAreas.set(key, (interactiveColorAreas.get(key) ?? 0) + area);
        }
      }

      if (hasText(el)) {
        const text = readText(el);
        if (text && text.a > 0.05) {
          const textArea = Math.min(area, estimateTextArea(el, rect));
          textSamples.push({ rgba: text, area: textArea, appearances: 1 });

          const effectiveBg = computeEffectiveBackground(el);
          if (effectiveBg && effectiveBg.a > 0.5) {
            const key = `${quantHex(text)}|${quantHex(effectiveBg)}`;
            if (!a11yPairs.has(key)) {
              const ratio = contrastRatio(text, effectiveBg);
              const badges = wcagBadges(ratio);
              a11yPairs.set(key, {
                textHex: rgbaToHex(text),
                bgHex: rgbaToHex(effectiveBg),
                ratio: badges.ratio,
                aaNormal: badges.aaNormal,
                aaLarge: badges.aaLarge,
                aaaNormal: badges.aaaNormal,
                aaaLarge: badges.aaaLarge,
                indeterminate: false,
                sample: (el.textContent ?? '').trim().slice(0, 40),
              });
            }
          }
        }
      }
    }
    await nextIdle();
  }

  const combined = [...bgSamples, ...textSamples];
  const clusters = clusterColors(combined, { max: 16 });
  const totalArea = clusters.reduce((s, c) => s + c.area, 0);

  const roleInputs: RoleInput[] = clusters.map((c) => ({
    cluster: c,
    appearsOnInteractive: interactiveColorAreas.has(quantHex(c.rgba)),
  }));

  const entries: PaletteEntry[] = inferRoles(roleInputs, totalArea).slice(0, 12);
  const a11y = Array.from(a11yPairs.values()).sort((a, b) => a.ratio - b.ratio).slice(0, 20);

  return {
    entries,
    a11y,
    scanned: elements.length,
    elapsedMs: Math.round(performance.now() - t0),
  };
}

function computeEffectiveBackground(el: Element): RgbaColor | null {
  const ancestors = ancestorsWithStyles(el);
  let composed: RgbaColor | null = null;
  for (const a of ancestors) {
    const bg = readBackground(a);
    const style = getComputedStyleSafe(a);
    const hasImage =
      style && style.backgroundImage && style.backgroundImage !== 'none';
    if (!bg) continue;
    if (composed === null) {
      composed = bg;
    } else {
      composed = compose(composed, bg);
    }
    if (composed.a >= 0.999) return composed;
    if (hasImage) {
      // a background image means we can't be sure of the base — flag indeterminate
      return null;
    }
  }
  return composed;
}

function estimateTextArea(el: Element, rect: DOMRect): number {
  const style = getComputedStyleSafe(el);
  const fontSize = style ? parseFloat(style.fontSize || '16') : 16;
  const text = el.textContent?.trim() ?? '';
  const approxGlyphArea = fontSize * fontSize * 0.55;
  return Math.min(rect.width * rect.height, text.length * approxGlyphArea);
}

function quantHex(rgba: RgbaColor): string {
  const q = (n: number) => Math.round(n / 8) * 8;
  return `${q(rgba.r)}-${q(rgba.g)}-${q(rgba.b)}`;
}
