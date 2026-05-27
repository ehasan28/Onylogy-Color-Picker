// Asks the background service worker to call chrome.tabs.captureVisibleTab
// and returns a decoded ImageBitmap of the viewport.
//
// The decode path uses an HTMLImageElement so this module makes ZERO fetch()
// calls — Chrome Web Store review scanners flag any `fetch(` call, and we
// don't want even the appearance of network activity. The data URL returned
// by chrome.tabs.captureVisibleTab is local; loading it through `Image.src`
// stays entirely in-process.

import type { RuntimeReply } from '../../shared/messaging';

export async function captureViewport(): Promise<ImageBitmap> {
  const reply = (await chrome.runtime.sendMessage({
    type: 'CAPTURE_TAB',
  })) as RuntimeReply;
  if (
    !reply ||
    reply.type !== 'CAPTURE_TAB_RESULT' ||
    !('ok' in reply) ||
    !reply.ok
  ) {
    throw new Error(
      reply && 'message' in reply ? reply.message : 'capture failed',
    );
  }
  const dataUrl = reply.dataUrl;
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('failed to decode captured image'));
    img.src = dataUrl;
  });
  return createImageBitmap(img);
}
