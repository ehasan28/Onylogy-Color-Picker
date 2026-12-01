import { parseColor, rgbaToHex, rgbaString } from '../shared/color/convert';
import { isExtensionRoot, getComputedStyleSafe, elementSelector } from './dom-walk';
import { effectiveBackground } from './extractor';
import type { ElementColors, RgbaColor } from '../shared/types';

export type HoverCallback = (data: ElementColors) => void;
export type EscapeCallback = () => void;

let active = false;
let rafId: number | null = null;
let lastTarget: Element | null = null;
let lastEvent: MouseEvent | null = null;
let onHover: HoverCallback | null = null;
let onEscape: EscapeCallback | null = null;

export function isInspectorActive(): boolean {
  return active;
}

export function startInspector(
  hoverCb: HoverCallback,
  escapeCb?: EscapeCallback,
): void {
  if (active) {
    // Allow callback re-binding when popup reopens onto a running inspector.
    onHover = hoverCb;
    onEscape = escapeCb ?? null;
    return;
  }
  active = true;
  onHover = hoverCb;
  onEscape = escapeCb ?? null;
  document.addEventListener('mousemove', handleMove, { capture: true, passive: true });
  document.addEventListener('mouseover', handleOver, { capture: true, passive: true });
  document.addEventListener('keydown', handleKey, true);
}

export function stopInspector(): void {
  active = false;
  onHover = null;
  onEscape = null;
  document.removeEventListener('mousemove', handleMove, true);
  document.removeEventListener('mouseover', handleOver, true);
  document.removeEventListener('keydown', handleKey, true);
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  lastTarget = null;
  lastEvent = null;
}

/** Re-attach a hover callback to a running inspector (e.g. popup reopens). */
export function bindHover(cb: HoverCallback | null): void {
  if (active) onHover = cb;
}

function handleKey(e: KeyboardEvent): void {
  if (!active) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    onEscape?.();
  }
}

function handleMove(e: MouseEvent): void {
  if (!active) return;
  lastEvent = e;
  if (rafId === null) {
    rafId = requestAnimationFrame(flush);
  }
}

function handleOver(e: MouseEvent): void {
  if (!active) return;
  lastEvent = e;
  if (rafId === null) {
    rafId = requestAnimationFrame(flush);
  }
}

function flush(): void {
  rafId = null;
  const e = lastEvent;
  if (!e || !active) return;
  const target = pickElementUnderPointer(e);
  if (!target || target === lastTarget) return;
  lastTarget = target;
  const data = collectColors(target);
  if (onHover) onHover(data);
}

function pickElementUnderPointer(e: MouseEvent): Element | null {
  const els = document.elementsFromPoint(e.clientX, e.clientY);
  for (const el of els) {
    if (!(el instanceof Element)) continue;
    if (isExtensionRoot(el)) continue;
    return el;
  }
  return null;
}

export function collectColors(el: Element): ElementColors {
  const style = getComputedStyleSafe(el);
  const rect = (el as HTMLElement).getBoundingClientRect?.() ?? new DOMRect();

  const bg = style ? parseColor(style.backgroundColor) : null;
  const text = style ? parseColor(style.color) : null;

  const shadowColor = extractShadowColor(style?.boxShadow);
  const gradient = extractGradient(style?.backgroundImage);
  const cssVariables = extractCssVariablesUsed(el);

  // Effective rendered background: composite ancestors + flatten over page bg.
  const eff = effectiveBackground(el).bg;

  return {
    selector: elementSelector(el),
    tag: el.tagName.toLowerCase(),
    rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    // null when no own background / fully transparent; raw rgba if translucent.
    background: formatColor(bg, /* hideTransparent */ true),
    backgroundEffective: rgbaToHex(eff),
    text: formatColor(text, true),
    borderTop: renderedBorder(style, 'borderTop'),
    borderRight: renderedBorder(style, 'borderRight'),
    borderBottom: renderedBorder(style, 'borderBottom'),
    borderLeft: renderedBorder(style, 'borderLeft'),
    boxShadow: shadowColor,
    gradient,
    opacity: style ? parseFloat(style.opacity || '1') : 1,
    cssVariables,
  };
}

/** null when transparent; raw rgba(...) for translucent; hex when opaque. */
function formatColor(c: RgbaColor | null, hideTransparent: boolean): string | null {
  if (!c) return null;
  if (c.a === 0) return hideTransparent ? null : 'rgba(0, 0, 0, 0)';
  if (c.a < 0.999) return rgbaString(c);
  return rgbaToHex(c);
}

function renderedBorder(style: CSSStyleDeclaration | null, side: string): string | null {
  if (!style) return null;
  const s = style as unknown as Record<string, string>;
  const borderStyle = s[`${side}Style`] ?? 'none';
  const borderWidth = s[`${side}Width`] ?? '0';
  const borderColor = s[`${side}Color`] ?? '';
  if (borderStyle === 'none' || borderStyle === 'hidden') return null;
  if (parseFloat(borderWidth || '0') <= 0) return null;
  const color = parseColor(borderColor);
  if (!color || color.a <= 0.05) return null;
  return formatColor(color, true);
}

function extractShadowColor(boxShadow: string | undefined): string | null {
  if (!boxShadow || boxShadow === 'none') return null;
  const match = boxShadow.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}|[a-z]+/i);
  if (!match) return null;
  const rgba = parseColor(match[0]);
  return rgba ? rgbaToHex(rgba) : null;
}

function extractGradient(backgroundImage: string | undefined): string | null {
  if (!backgroundImage || backgroundImage === 'none') return null;
  if (!/gradient/i.test(backgroundImage)) return null;
  return backgroundImage;
}

function extractCssVariablesUsed(el: Element): Record<string, string> {
  const out: Record<string, string> = {};
  const style = getComputedStyleSafe(el);
  const names = new Set<string>();

  const collect = (text: string) => {
    const re = /var\(\s*(--[a-zA-Z0-9_-]+)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) names.add(m[1]);
  };

  // inline usage on this element
  collect((el as HTMLElement).getAttribute('style') ?? '');

  // stylesheet usage anywhere in document styles
  try {
    const sheets = Array.from(document.styleSheets);
    for (const sheet of sheets) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue; // cross-origin stylesheet
      }
      for (const rule of Array.from(rules)) {
        const cssText = rule.cssText ?? '';
        collect(cssText);
      }
    }
  } catch {
    /* ignore */
  }

  if (style) {
    for (const name of names) {
      const value = style.getPropertyValue(name);
      if (value && value.trim()) out[name] = value.trim();
    }
  }
  return out;
}
