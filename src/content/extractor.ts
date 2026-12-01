import { parseColor, rgbaToHex } from '../shared/color/convert';
import { compose, flattenStack, WHITE } from '../shared/color/compose';
import { clusterColors, type SwatchSample } from '../shared/color/cluster';
import { inferRoles, type RoleInput, type RoleSource } from '../shared/color/roles';
import {
  contrastRatioComposited,
  wcagBadges,
} from '../shared/color/contrast';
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
    // Count only on-screen area for "% of visible area."
    viewportClip: true,
  });

  const bgSamples: SwatchSample[] = [];
  const textSamples: SwatchSample[] = [];
  const borderSamples: SwatchSample[] = [];
  const interactiveColorAreas = new Map<string, number>();
  const a11yPairs = new Map<string, A11yPair>();

  for (let i = 0; i < elements.length; i += CHUNK) {
    const chunk = elements.slice(i, i + CHUNK);
    for (const el of chunk) {
      const rect = (el as HTMLElement).getBoundingClientRect();
      const area = Math.max(0, rect.width) * Math.max(0, rect.height);
      if (area <= 0) continue;

      const opacity = elementOpacity(el);

      // ---- background sample ----
      const bg = readBackground(el);
      if (bg && bg.a > 0.05) {
        bgSamples.push({ rgba: bg, area, appearances: 1 });
        if (isInteractive(el)) {
          const key = quantHex(bg);
          interactiveColorAreas.set(key, (interactiveColorAreas.get(key) ?? 0) + area);
        }
      }

      // ---- border sample (only if a border is actually rendered) ----
      const borderColor = readRenderedBorder(el);
      if (borderColor && borderColor.a > 0.05) {
        const borderArea = Math.max(1, rect.width + rect.height); // perimeter-ish weight
        borderSamples.push({ rgba: borderColor, area: borderArea, appearances: 1 });
      }

      // ---- text sample + accessibility pair ----
      if (hasText(el)) {
        const text = readText(el);
        if (text && text.a > 0.05) {
          const textArea = Math.min(area, estimateTextArea(el, rect));
          textSamples.push({ rgba: text, area: textArea, appearances: 1 });

          const eff = effectiveBackground(el);
          const sample = (el.textContent ?? '').trim().slice(0, 40);
          const key = `${quantHex(text)}|${quantHex(eff.bg)}|${eff.indeterminate ? 'ind' : 'det'}`;
          if (!a11yPairs.has(key)) {
            if (eff.indeterminate) {
              // Honest: can't guarantee contrast on image/gradient bg.
              a11yPairs.set(key, {
                textHex: rgbaToHex(text),
                bgHex: rgbaToHex(eff.bg),
                ratio: 0,
                aaNormal: false,
                aaLarge: false,
                aaaNormal: false,
                aaaLarge: false,
                indeterminate: true,
                sample,
              });
            } else {
              const ratio = contrastRatioComposited(text, eff.bg, {
                opacity,
                ancestorOpacity: ancestorOpacityProduct(el),
              });
              const badges = wcagBadges(ratio);
              a11yPairs.set(key, {
                textHex: rgbaToHex(text),
                bgHex: rgbaToHex(eff.bg),
                ratio: badges.ratio,
                aaNormal: badges.aaNormal,
                aaLarge: badges.aaLarge,
                aaaNormal: badges.aaaNormal,
                aaaLarge: badges.aaaLarge,
                indeterminate: false,
                sample,
              });
            }
          }
        }
      }
    }
    await nextIdle();
  }

  // Cluster bg / text / border SEPARATELY so text isn't labeled background.
  const bgClusters = clusterColors(bgSamples, { max: 12 });
  const textClusters = clusterColors(textSamples, { max: 8 });
  const borderClusters = clusterColors(borderSamples, { max: 4 });

  const totalArea =
    sumArea(bgClusters) + sumArea(textClusters) + sumArea(borderClusters) || 1;

  const tag = (clusters: typeof bgClusters, source: RoleSource): RoleInput[] =>
    clusters.map((c) => ({
      cluster: c,
      source,
      appearsOnInteractive:
        source === 'background' && interactiveColorAreas.has(quantHex(c.rgba)),
    }));

  const roleInputs: RoleInput[] = [
    ...tag(bgClusters, 'background'),
    ...tag(textClusters, 'text'),
    ...tag(borderClusters, 'border'),
  ];

  const entries: PaletteEntry[] = inferRoles(roleInputs, totalArea).slice(0, 12);
  const a11y = Array.from(a11yPairs.values())
    .sort((a, b) => {
      // indeterminate last, then ascending ratio
      if (a.indeterminate !== b.indeterminate) return a.indeterminate ? 1 : -1;
      return a.ratio - b.ratio;
    })
    .slice(0, 20);

  return {
    entries,
    a11y,
    scanned: elements.length,
    elapsedMs: Math.round(performance.now() - t0),
  };
}

interface EffectiveBg {
  bg: RgbaColor;
  indeterminate: boolean;
}

/**
 * Composite background-color layers from the element up through ancestors,
 * then FLATTEN over a base (page canvas/body bg, default WHITE).
 * Image/gradient backgrounds → indeterminate (can't guarantee contrast).
 */
export function effectiveBackground(el: Element): EffectiveBg {
  const ancestors = ancestorsWithStyles(el);
  const layers: RgbaColor[] = [];
  let indeterminate = false;
  let base: RgbaColor = WHITE;

  // base = page canvas / body background
  const docEl = document.documentElement;
  const bodyBg = document.body ? readBackground(document.body) : null;
  const rootBg = readBackground(docEl);
  if (rootBg && rootBg.a >= 0.999) base = rootBg;
  else if (bodyBg && bodyBg.a >= 0.999) base = bodyBg;
  else if (rootBg && rootBg.a > 0.05) base = compose(rootBg, WHITE);
  else if (bodyBg && bodyBg.a > 0.05) base = compose(bodyBg, base);

  for (const a of ancestors) {
    const style = getComputedStyleSafe(a);
    const hasImage =
      !!style && !!style.backgroundImage && style.backgroundImage !== 'none';
    if (hasImage) indeterminate = true;
    const bg = readBackground(a);
    if (bg && bg.a > 0.05) layers.push(bg);
  }

  // flatten element + ancestors over base; always returns opaque
  const bg = flattenStack(layers, base);
  return { bg, indeterminate };
}

/** Back-compat name used previously. */
export function computeEffectiveBackground(el: Element): RgbaColor {
  return effectiveBackground(el).bg;
}

function elementOpacity(el: Element): number {
  const s = getComputedStyleSafe(el);
  const o = s ? parseFloat(s.opacity || '1') : 1;
  return Number.isFinite(o) ? o : 1;
}

function ancestorOpacityProduct(el: Element): number {
  let cur = el.parentElement;
  let p = 1;
  while (cur) {
    const s = getComputedStyleSafe(cur);
    const o = s ? parseFloat(s.opacity || '1') : 1;
    if (Number.isFinite(o)) p *= o;
    cur = cur.parentElement;
  }
  return p;
}

function readRenderedBorder(el: Element): RgbaColor | null {
  const style = getComputedStyleSafe(el);
  if (!style) return null;
  const sides = [
    { c: style.borderTopColor, s: style.borderTopStyle, w: style.borderTopWidth },
    { c: style.borderRightColor, s: style.borderRightStyle, w: style.borderRightWidth },
    { c: style.borderBottomColor, s: style.borderBottomStyle, w: style.borderBottomWidth },
    { c: style.borderLeftColor, s: style.borderLeftStyle, w: style.borderLeftWidth },
  ];
  for (const side of sides) {
    if (side.s === 'none' || side.s === 'hidden') continue;
    if (parseFloat(side.w || '0') <= 0) continue;
    const color = parseColor(side.c);
    if (color && color.a > 0.05) return color;
  }
  return null;
}

function sumArea(clusters: Array<{ area: number }>): number {
  return clusters.reduce((s, c) => s + c.area, 0);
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
