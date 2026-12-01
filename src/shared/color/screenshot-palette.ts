// Screenshot-only palette: captureVisibleTab -> pixels -> clustering.
// No content-script injection required. Works on image-only pages, PDFs,
// local files, and any rendered tab. No network, no DOM reads.

import type { PaletteResult } from '../types';
import { extractPaletteFromPixels } from './palette-from-pixels';

interface CaptureResult {
  type: 'CAPTURE_TAB_RESULT';
  ok: boolean;
  dataUrl?: string;
  message?: string;
}

/**
 * Ask the background worker for a screenshot of `tabId`, decode it, and
 * extract a palette from raw pixels. Pure client-side.
 */
export async function extractPaletteFromScreenshot(
  tabId: number,
): Promise<PaletteResult> {
  const reply = (await chrome.runtime.sendMessage({
    type: 'CAPTURE_TAB_FOR',
    tabId,
  })) as CaptureResult | undefined;

  if (!reply || reply.type !== 'CAPTURE_TAB_RESULT' || !reply.ok || !reply.dataUrl) {
    throw new Error(reply?.message ?? 'capture failed');
  }

  const bitmap = await decodeDataUrl(reply.dataUrl);
  try {
    const { data, width, height } = bitmapToPixels(bitmap);
    return extractPaletteFromPixels({ data, width, height });
  } finally {
    bitmap.close?.();
  }
}

async function decodeDataUrl(dataUrl: string): Promise<ImageBitmap> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('failed to decode capture'));
    img.src = dataUrl;
  });
  return createImageBitmap(img);
}

function bitmapToPixels(bitmap: ImageBitmap): {
  data: Uint8ClampedArray;
  width: number;
  height: number;
} {
  const width = bitmap.width;
  const height = bitmap.height;
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(bitmap, 0, 0);
      const img = ctx.getImageData(0, 0, width, height);
      return { data: img.data, width, height };
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas 2d unavailable');
  ctx.drawImage(bitmap, 0, 0);
  const img = ctx.getImageData(0, 0, width, height);
  return { data: img.data, width, height };
}
