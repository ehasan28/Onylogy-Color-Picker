import type { ElementColors, PaletteResult } from './types';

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
  | { type: 'START_SAMPLER' }
  | { type: 'EXTRACT_PALETTE'; options?: { sampleArea?: number } }
  | { type: 'PING' }
  | { type: 'SHOW_TOAST'; payload: ToastPayload }
  | { type: 'CAPTURE_TAB' }
  | { type: 'CAPTURE_TAB_FOR'; tabId: number }
  | { type: 'INSPECT_START' }
  | { type: 'INSPECT_STOP' }
  | { type: 'INSPECT_STATUS_QUERY' };

export type RuntimeReply =
  | { type: 'EXTRACT_PALETTE_RESULT'; payload: ExtractPaletteResult }
  | { type: 'PONG'; supported: boolean }
  | { type: 'TOAST_ACK' }
  | { type: 'SAMPLER_STARTED' }
  | { type: 'CAPTURE_TAB_RESULT'; ok: true; dataUrl: string }
  | { type: 'CAPTURE_TAB_RESULT'; ok: false; message: string }
  | { type: 'PAGE_UNSUPPORTED'; reason?: string }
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

export type PageUnsupported = { type: 'PAGE_UNSUPPORTED'; reason?: string };
export type NoTab = { type: 'NO_TAB' };

export async function sendToActiveTab<
  T extends RuntimeMsg,
  R extends RuntimeReply,
>(msg: T): Promise<R | NoTab | PageUnsupported> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return { type: 'NO_TAB' };

  const url = tab.url;

  // Local files require the user-enabled "Allow access to file URLs" toggle.
  if (isFileUrl(url) && !(await isAllowedFileSchemeAccess())) {
    return { type: 'PAGE_UNSUPPORTED', reason: 'file-access-disabled' };
  }

  // Screenshot-only flows don't need an injected content script.
  if (msg.type === 'CAPTURE_TAB_FOR' || msg.type === 'CAPTURE_TAB') {
    if (!canCaptureScreenshot(url)) {
      return { type: 'PAGE_UNSUPPORTED', reason: 'not-capturable' };
    }
    // Normalize to explicit-tab capture so it works from popup (no sender.tab).
    const forMsg: RuntimeMsg = { type: 'CAPTURE_TAB_FOR', tabId: tab.id };
    return (await chrome.runtime.sendMessage(forMsg)) as R;
  }

  if (!canInjectContentScript(url)) {
    return { type: 'PAGE_UNSUPPORTED', reason: 'not-injectable' };
  }
  // Don't PING for the PING itself — avoid infinite recursion.
  if (msg.type !== 'PING') {
    const ok = await ensureContentScript(tab.id);
    if (!ok) return { type: 'PAGE_UNSUPPORTED', reason: 'injection-failed' };
  }
  try {
    return (await chrome.tabs.sendMessage(tab.id, msg)) as R;
  } catch {
    return { type: 'PAGE_UNSUPPORTED', reason: 'message-failed' };
  }
}

/* ------------------------------------------------------------------ */
/* Page capability detection                                          */
/* ------------------------------------------------------------------ */

export type PageCapability = 'inject' | 'capture-only' | 'unsupported';

/** Schemes Chromium never allows content scripts on. */
const NON_INJECTABLE_PREFIXES = [
  'chrome://',
  'chrome-extension://',
  'chrome-untrusted://',
  'edge://',
  'about:',
  'devtools://',
  'view-source:',
  'moz-extension://',
  'resource://',
  'data:',
  'blob:',
];

/** Schemes Chromium never allows `captureVisibleTab` on. */
const NON_CAPTURABLE_PREFIXES = [
  'chrome://',
  'chrome-extension://',
  'chrome-untrusted://',
  'edge://',
  'about:',
  'devtools://',
  'view-source:',
  'moz-extension://',
  'resource://',
];

export function isFileUrl(url: string | undefined): boolean {
  return !!url && url.startsWith('file://');
}

/** http(s) only image URLs (Chromium image viewer pages). */
export function isImageUrl(url: string | undefined): boolean {
  if (!url) return false;
  return /\.(png|jpe?g|gif|webp|avif|bmp|ico|svg|svgz)(\?.*)?(#.*)?$/i.test(url);
}

/**
 * Whether a content script can be injected.
 * Chromium requires an HTML document + scheme allowlist; local `file://`
 * additionally requires the user-enabled "Allow access to file URLs".
 * (Runtime access checked separately via {@link isAllowedFileSchemeAccess}.)
 */
export function canInjectContentScript(url: string | undefined): boolean {
  if (!url) return false;
  if (NON_INJECTABLE_PREFIXES.some((p) => url.startsWith(p))) return false;
  return (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('file://')
  );
}

/**
 * Whether `chrome.tabs.captureVisibleTab` can capture pixels.
 * Broader than injection: any rendered tab (images, PDFs, local files,
 * data/blob rendered images) works; only browser-internal pages don't.
 */
export function canCaptureScreenshot(url: string | undefined): boolean {
  if (!url) return false;
  if (NON_CAPTURABLE_PREFIXES.some((p) => url.startsWith(p))) return false;
  return true;
}

/** Capability classification for UI gating. */
export async function getPageCapability(
  url: string | undefined,
): Promise<PageCapability> {
  if (!url) return 'unsupported';
  // Local files need BOTH injection + capture; without file access neither works.
  if (isFileUrl(url) && !(await isAllowedFileSchemeAccess())) {
    return 'unsupported';
  }
  const inject = canInjectContentScript(url);
  if (inject) return 'inject';
  if (canCaptureScreenshot(url)) return 'capture-only';
  return 'unsupported';
}

/** Why a page is unsupported, for accurate UI messaging. */
export async function getPageUnsupportedReason(
  url: string | undefined,
): Promise<string | undefined> {
  if (!url) return 'not-injectable';
  if (isFileUrl(url) && !(await isAllowedFileSchemeAccess())) {
    return 'file-access-disabled';
  }
  if (!canInjectContentScript(url) && !canCaptureScreenshot(url)) {
    return 'not-capturable';
  }
  return undefined;
}

/**
 * Whether the user has enabled "Allow access to file URLs" for this extension.
 * `chrome.extension.isAllowedFileSchemeAccess` is not always present.
 */
export async function isAllowedFileSchemeAccess(): Promise<boolean> {
  const ext = (chrome as unknown as {
    extension?: {
      isAllowedFileSchemeAccess?: (cb: (allowed: boolean) => void) => void;
    };
  }).extension;
  if (!ext?.isAllowedFileSchemeAccess) return false;
  return new Promise<boolean>((resolve) => {
    try {
      ext.isAllowedFileSchemeAccess!(resolve);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Deep-link to this extension's details page where "Allow access to file URLs"
 * can be toggled. Returns null if the extension id is unavailable.
 */
export function fileAccessSettingsUrl(): string | null {
  const id = chrome.runtime?.id;
  if (!id) return null;
  return `chrome://extensions?id=${id}`;
}

/* ------------------------------------------------------------------ */
/* Back-compat                                                         */
/* ------------------------------------------------------------------ */

/**
 * @deprecated Use {@link canInjectContentScript}. Kept for existing callers.
 */
export function isInjectablePage(url: string | undefined): boolean {
  return canInjectContentScript(url);
}
