import type { ElementColors, PaletteResult } from './types';

export type PickColorResult =
  | { ok: true; hex: string }
  | { ok: false; reason: 'unsupported' | 'cancelled' | 'error'; message?: string };

export type ExtractPaletteResult =
  | { ok: true; result: PaletteResult }
  | { ok: false; reason: 'unsupported' | 'error'; message?: string };

export interface ToastPayload {
  message: string;
  tone?: 'success' | 'error';
  swatchHex?: string;
  value?: string;
}

export type SampleSize = 1 | 3 | 5 | 9;

export interface InspectStatus {
  active: boolean;
}

export type RuntimeMsg =
  | { type: 'PICK_COLOR' }
  | { type: 'START_SAMPLER' }
  | { type: 'EXTRACT_PALETTE'; options?: { sampleArea?: number } }
  | { type: 'PING' }
  | { type: 'SHOW_TOAST'; payload: ToastPayload }
  | { type: 'CAPTURE_TAB' }
  | { type: 'INSPECT_START' }
  | { type: 'INSPECT_STOP' }
  | { type: 'INSPECT_STATUS_QUERY' };

export type RuntimeReply =
  | { type: 'PICK_COLOR_RESULT'; payload: PickColorResult }
  | { type: 'EXTRACT_PALETTE_RESULT'; payload: ExtractPaletteResult }
  | { type: 'PONG'; supported: boolean }
  | { type: 'TOAST_ACK' }
  | { type: 'SAMPLER_STARTED' }
  | { type: 'CAPTURE_TAB_RESULT'; ok: true; dataUrl: string }
  | { type: 'CAPTURE_TAB_RESULT'; ok: false; message: string }
  | { type: 'INSPECT_ACK' }
  | { type: 'INSPECT_STATUS'; payload: InspectStatus };

export type PortMsg =
  | { type: 'HOVER'; payload: ElementColors }
  | { type: 'INSPECT_STATUS'; payload: InspectStatus };

export const INSPECT_PORT = 'onylogy-inspect';

/**
 * Ensure a content script is running in the given tab.
 *
 * Tabs that were already open when the extension was installed (or last
 * reloaded) don't have the content script — `chrome.tabs.sendMessage` would
 * throw / `chrome.tabs.connect` would return a port that instantly
 * disconnects. We PING first, and on failure programmatically inject the
 * compiled content script and wait a few frames for it to register.
 *
 * Returns true when the script is reachable, false on hard failures
 * (browser-internal pages, missing scripting permission, etc.).
 */
export async function ensureContentScript(tabId: number): Promise<boolean> {
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'PING' });
    return true;
  } catch {
    // No content script. Inject and try again.
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['/content-scripts/content.js'],
    });
  } catch {
    return false;
  }
  // Let the script register its message listener before we send real traffic.
  await new Promise((r) => setTimeout(r, 80));
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'PING' });
    return true;
  } catch {
    return false;
  }
}

export async function sendToActiveTab<
  T extends RuntimeMsg,
  R extends RuntimeReply,
>(msg: T): Promise<R | { type: 'NO_TAB' } | { type: 'PAGE_UNSUPPORTED' }> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return { type: 'NO_TAB' };
  if (!isInjectablePage(tab.url)) return { type: 'PAGE_UNSUPPORTED' };
  // Don't PING for the PING itself — avoid infinite recursion.
  if (msg.type !== 'PING') {
    const ok = await ensureContentScript(tab.id);
    if (!ok) return { type: 'PAGE_UNSUPPORTED' };
  }
  try {
    return (await chrome.tabs.sendMessage(tab.id, msg)) as R;
  } catch {
    return { type: 'PAGE_UNSUPPORTED' };
  }
}

export function isInjectablePage(url: string | undefined): boolean {
  if (!url) return false;
  return (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('file://')
  );
}
