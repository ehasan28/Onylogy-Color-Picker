import type { RgbaColor } from '../types';
import { compose, WHITE } from './compose';

function srgbToLin(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

/** WCAG relative luminance; ignores alpha (callers should pre-composite). */
export function relativeLuminance(c: RgbaColor): number {
  return (
    0.2126 * srgbToLin(c.r) +
    0.7152 * srgbToLin(c.g) +
    0.0722 * srgbToLin(c.b)
  );
}

export function contrastRatio(a: RgbaColor, b: RgbaColor): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * Apply an extra opacity factor to a color's alpha.
 */
export function applyOpacity(c: RgbaColor, opacity: number): RgbaColor {
  return { r: c.r, g: c.g, b: c.b, a: clamp01(c.a * clamp01(opacity)) };
}

/**
 * Composite a (possibly translucent) color over an opaque-ish base,
 * returning the effective rendered color.
 */
export function compositeOver(top: RgbaColor, bottom: RgbaColor): RgbaColor {
  return compose(top, bottom);
}

/**
 * Contrast ratio compositing BOTH text and background over an effective
 * base, honoring element `opacity` (and ancestor opacity) and text alpha.
 *
 * - `effectiveBg` should already be composited (see extractor / inspector).
 * - `opacity` = element `opacity`; `ancestorOpacity` = product of ancestors'.
 * - `base` = underlying page color beneath effectiveBg (default white).
 */
export function contrastRatioComposited(
  text: RgbaColor,
  effectiveBg: RgbaColor,
  opts: { opacity?: number; ancestorOpacity?: number; base?: RgbaColor } = {},
): number {
  const opacity = clamp01(opts.opacity ?? 1);
  const ancestorOpacity = clamp01(opts.ancestorOpacity ?? 1);
  const base = opts.base ?? WHITE;

  // Render effectiveBg over base (it may itself be translucent), applying
  // ancestor opacity to the whole element group.
  const bgRendered = compose(applyOpacity(effectiveBg, ancestorOpacity), base);
  const opaqueBg = bgRendered.a < 0.999 ? compose(bgRendered, base) : bgRendered;

  // Text sits inside the element; element opacity applies to it too.
  const textRendered = compose(
    applyOpacity(applyOpacity(text, opacity), ancestorOpacity),
    opaqueBg,
  );

  return contrastRatio(textRendered, opaqueBg);
}

export interface WcagBadges {
  ratio: number;
  aaNormal: boolean;
  aaLarge: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
}

export function wcagBadges(ratio: number): WcagBadges {
  return {
    ratio: Math.round(ratio * 100) / 100,
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3,
    aaaNormal: ratio >= 7,
    aaaLarge: ratio >= 4.5,
  };
}
