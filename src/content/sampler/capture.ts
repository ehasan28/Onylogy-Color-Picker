// Asks the background service worker to call chrome.tabs.captureVisibleTab
// and returns a decoded ImageBitmap of the viewport.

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
  const blob = await (await fetch(dataUrl)).blob();
  return createImageBitmap(blob);
}
