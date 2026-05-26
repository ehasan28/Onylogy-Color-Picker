import { parseColor, rgbaToHex } from '../shared/color/convert';
import { isExtensionRoot, getComputedStyleSafe, elementSelector } from './dom-walk';
import type { ElementColors } from '../shared/types';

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

  const borderTop = style ? parseColor(style.borderTopColor) : null;
  const borderRight = style ? parseColor(style.borderRightColor) : null;
  const borderBottom = style ? parseColor(style.borderBottomColor) : null;
  const borderLeft = style ? parseColor(style.borderLeftColor) : null;

  const shadowColor = extractShadowColor(style?.boxShadow);
  const gradient = extractGradient(style?.backgroundImage);
  const cssVariables = extractCssVariablesUsed(el);

  return {
    selector: elementSelector(el),
    tag: el.tagName.toLowerCase(),
    rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    background: bg ? rgbaToHex(bg) : null,
    backgroundEffective: bg && bg.a >= 0.999 ? rgbaToHex(bg) : null,
    text: text ? rgbaToHex(text) : null,
    borderTop: borderTop && borderTop.a > 0 ? rgbaToHex(borderTop) : null,
    borderRight: borderRight && borderRight.a > 0 ? rgbaToHex(borderRight) : null,
    borderBottom: borderBottom && borderBottom.a > 0 ? rgbaToHex(borderBottom) : null,
    borderLeft: borderLeft && borderLeft.a > 0 ? rgbaToHex(borderLeft) : null,
    boxShadow: shadowColor,
    gradient,
    opacity: style ? parseFloat(style.opacity || '1') : 1,
    cssVariables,
  };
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
  const sheets = document.styleSheets;
  // shallow scan: read inline style for var(--x) usage
  const inline = (el as HTMLElement).getAttribute('style') ?? '';
  const matches = inline.match(/var\(--[a-zA-Z0-9_-]+\)/g);
  if (matches) {
    const style = getComputedStyleSafe(el);
    if (style) {
      for (const m of matches) {
        const name = m.slice(4, -1);
        const value = style.getPropertyValue(name);
        if (value) out[name] = value.trim();
      }
    }
  }
  void sheets;
  return out;
}
