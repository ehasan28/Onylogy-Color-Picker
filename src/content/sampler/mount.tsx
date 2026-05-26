import { createRoot, type Root } from 'react-dom/client';
import { SamplerOverlay, type SamplerState } from './SamplerOverlay';
import samplerCss from './sampler.css?inline';
import { captureViewport } from './capture';
import { SampleBuffer, rgbToHex, type PixelSample } from './sample';
import { getPrefs, pushRecentColor, setLastPicked, setPrefs } from '../../shared/storage';
import { showPageToast } from '../toast';
import { copyText } from '../../shared/clipboard';
import {
  allFormats,
  parseColor,
  rgbaString,
  hslString,
  oklchString,
} from '../../shared/color/convert';
import type { SampleSize } from '../../shared/messaging';
import type { ColorFormat } from '../../shared/types';

const HOST_ID = 'onylogy-sampler-root';

let active = false;
let host: HTMLElement | null = null;
let root: Root | null = null;
let buffer: SampleBuffer | null = null;
let lensCanvas: HTMLCanvasElement | null = null;
let rafId: number | null = null;
let scrollTimer: number | null = null;
let listeners: Array<() => void> = [];

const subscribers = new Set<() => void>();

const state: SamplerState = {
  hex: '#000000',
  rgb: 'rgb(0, 0, 0)',
  hsl: 'hsl(0, 0%, 0%)',
  oklch: 'oklch(0 0 0)',
  swatchColor: '#000000',
  cursor: null,
  element: null,
  size: 1,
  format: 'hex',
  hasCapture: false,
};

function notify() {
  for (const cb of subscribers) cb();
}

export async function startSampler(): Promise<void> {
  if (active) return;
  active = true;

  // Load user prefs (sample size, format)
  try {
    const prefs = await getPrefs();
    state.size = prefs.sampleSize;
    state.format = prefs.defaultFormat;
  } catch {
    /* defaults */
  }

  mountUI();
  await capture();
  notify();
}

export function stopSampler(): void {
  if (!active) return;
  active = false;
  for (const off of listeners) off();
  listeners = [];
  if (rafId !== null) cancelAnimationFrame(rafId);
  rafId = null;
  if (scrollTimer !== null) clearTimeout(scrollTimer);
  scrollTimer = null;
  root?.unmount();
  root = null;
  host?.remove();
  host = null;
  buffer = null;
  lensCanvas = null;
  state.hasCapture = false;
  state.cursor = null;
  state.element = null;
  subscribers.clear();
}

function mountUI(): void {
  host = document.createElement('div');
  host.id = HOST_ID;
  host.style.cssText =
    'all:initial; position:fixed; inset:0; z-index:2147483647; pointer-events:none;';
  document.documentElement.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(samplerCss);
  shadow.adoptedStyleSheets = [sheet];

  const container = document.createElement('div');
  shadow.appendChild(container);
  root = createRoot(container);

  root.render(
    <SamplerOverlay
      getState={() => state}
      subscribe={(cb) => {
        subscribers.add(cb);
        return () => subscribers.delete(cb);
      }}
      callbacks={{
        onSizeChange: (size: SampleSize) => {
          state.size = size;
          setPrefs({ sampleSize: size }).catch(() => undefined);
          recomputeAtCursor();
          notify();
        },
        onFormatChange: (format: ColorFormat) => {
          state.format = format;
          setPrefs({ defaultFormat: format }).catch(() => undefined);
          notify();
        },
        onClose: () => stopSampler(),
        onRefresh: () => capture(),
        onLensCanvas: (c) => {
          lensCanvas = c;
          if (state.cursor) drawLens(state.cursor.x, state.cursor.y);
        },
      }}
    />,
  );

  attachListeners();
}

function attachListeners(): void {
  const onMove = (e: MouseEvent) => {
    state.cursor = { x: e.clientX, y: e.clientY };
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      if (!state.cursor) return;
      pickElementUnderPointer(state.cursor.x, state.cursor.y);
      recomputeAtCursor();
      drawLens(state.cursor.x, state.cursor.y);
      notify();
    });
  };

  const onClick = (e: MouseEvent) => {
    if (!state.hasCapture) return;
    // Capture-phase listener fires before the React handlers on the top bar.
    // Skip if the click landed inside the bar / lens / any interactive shadow
    // element — otherwise every click on the X / refresh / format toggle would
    // be eaten here and the sampler would dismiss before the handler ran.
    if (isClickInChrome(e)) return;
    e.preventDefault();
    e.stopPropagation();
    capturePick(e.clientX, e.clientY);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      stopSampler();
    }
  };

  const onScroll = () => {
    if (scrollTimer !== null) clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      if (active) capture();
    }, 150);
  };

  const onResize = onScroll;

  document.addEventListener('mousemove', onMove, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('scroll', onScroll, { passive: true, capture: true });
  window.addEventListener('resize', onResize);

  listeners.push(
    () => document.removeEventListener('mousemove', onMove, true),
    () => document.removeEventListener('click', onClick, true),
    () => document.removeEventListener('keydown', onKey, true),
    () => window.removeEventListener('scroll', onScroll, true),
    () => window.removeEventListener('resize', onResize),
  );
}

async function capture(): Promise<void> {
  state.hasCapture = false;
  notify();
  if (!host) return;
  // Hide our overlay so it doesn't pollute the captured pixels.
  const prevDisplay = host.style.display;
  host.style.display = 'none';
  await new Promise((r) => requestAnimationFrame(r));
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await captureViewport();
  } catch (err) {
    showPageToast(
      err instanceof Error ? err.message : 'Capture failed',
      { tone: 'error' },
    );
    stopSampler();
    return;
  } finally {
    if (host) host.style.display = prevDisplay;
  }
  if (!active) {
    bitmap.close?.();
    return;
  }
  buffer = new SampleBuffer();
  buffer.setBitmap(bitmap);
  state.hasCapture = true;
  if (state.cursor) {
    recomputeAtCursor();
    drawLens(state.cursor.x, state.cursor.y);
  }
  notify();
}

function pickElementUnderPointer(x: number, y: number): void {
  if (!host) return;
  // Temporarily disable our overlay's pointer-events surface so elementFromPoint
  // sees the real page element, then restore.
  const prevPe = host.style.pointerEvents;
  host.style.pointerEvents = 'none';
  const target = document.elementFromPoint(x, y);
  host.style.pointerEvents = prevPe;
  if (!target || !(target instanceof Element)) {
    state.element = null;
    return;
  }
  // Skip our own UI
  if (target.id?.startsWith?.('onylogy-') || target.closest('[id^="onylogy-"]')) {
    state.element = null;
    return;
  }
  const rect = target.getBoundingClientRect();
  state.element = {
    tag: target.tagName.toLowerCase(),
    selector: shortSelector(target),
    rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
  };
}

function shortSelector(el: Element): string {
  if (el.id) return `#${cssEscape(el.id)}`;
  const tag = el.tagName.toLowerCase();
  const cls = (el.getAttribute('class') ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((c) => `.${cssEscape(c)}`)
    .join('');
  return `${tag}${cls}`;
}

function cssEscape(s: string): string {
  if (typeof CSS !== 'undefined' && CSS.escape) return CSS.escape(s);
  return s.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}

function recomputeAtCursor(): void {
  if (!buffer || !state.cursor) return;
  const sample = buffer.sampleAt(state.cursor.x, state.cursor.y, state.size);
  if (!sample) return;
  applySample(sample);
}

function applySample(sample: PixelSample): void {
  const hex = rgbToHex(sample);
  state.hex = hex;
  state.swatchColor = hex;
  const rgba = parseColor(hex);
  if (rgba) {
    const f = allFormats({ ...rgba, a: 1 });
    state.rgb = f.rgb;
    state.hsl = f.hsl;
    state.oklch = f.oklch;
  } else {
    state.rgb = rgbaString({ r: sample.r, g: sample.g, b: sample.b, a: 1 });
    state.hsl = hslString({ r: sample.r, g: sample.g, b: sample.b, a: 1 });
    state.oklch = oklchString({ r: sample.r, g: sample.g, b: sample.b, a: 1 });
  }
}

function drawLens(x: number, y: number): void {
  if (!buffer || !lensCanvas) return;
  // Grid size: zoom level. Smaller = higher zoom.
  const gridSize = 13;
  buffer.drawLens(lensCanvas, x, y, gridSize);
}

/**
 * Returns true when the captured click landed on our own sampler UI (the top
 * bar, its controls, etc.) rather than the page surface we want to sample.
 *
 * Event retargeting hides the inner shadow element behind the host, so we
 * walk `composedPath()` and look for any element belonging to the bar.
 */
function isClickInChrome(e: MouseEvent): boolean {
  const path = e.composedPath?.() ?? [];
  for (const node of path) {
    if (!(node instanceof Element)) continue;
    if (node.classList?.contains?.('bar')) return true;
    if (node.classList?.contains?.('lens')) return true;
    if (node.tagName === 'BUTTON' || node.tagName === 'SELECT') {
      // Inside our shadow root, these are bar controls.
      const ancestors = path.slice(path.indexOf(node));
      if (ancestors.some(
        (n) => n instanceof Element && n.classList?.contains?.('root'),
      )) {
        return true;
      }
    }
  }
  return false;
}

async function capturePick(x: number, y: number): Promise<void> {
  if (!buffer) return;
  const sample = buffer.sampleAt(x, y, state.size);
  if (!sample) return;
  applySample(sample);
  const hex = state.hex;
  const value = pickedValue();

  // Persist to recents regardless of clipboard outcome so the user can still
  // grab the color from the popup afterwards.
  try {
    await pushRecentColor(hex);
    await setLastPicked(hex);
  } catch {
    /* non-fatal */
  }

  const copied = await copyText(value);

  stopSampler();

  if (copied) {
    showPageToast('Copied', {
      tone: 'success',
      swatchHex: hex,
      value,
    });
  } else {
    showPageToast('Picked — copy manually', {
      tone: 'error',
      swatchHex: hex,
      value,
    });
  }
}

function pickedValue(): string {
  switch (state.format) {
    case 'hex':
      return state.hex;
    case 'rgb':
      return state.rgb;
    case 'hsl':
      return state.hsl;
    case 'oklch':
      return state.oklch;
  }
}
