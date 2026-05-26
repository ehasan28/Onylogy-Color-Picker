import { pushRecentColor } from '../src/shared/storage';
import { ensureContentScript, isInjectablePage } from '../src/shared/messaging';

export default defineBackground(() => {
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || typeof msg !== 'object') return false;
    const typed = msg as { type?: string; hex?: string };

    if (typed.type === 'STORE_RECENT' && typeof typed.hex === 'string') {
      pushRecentColor(typed.hex).then((list) => sendResponse({ ok: true, list }));
      return true;
    }

    if (typed.type === 'CAPTURE_TAB') {
      const tabId = sender.tab?.id;
      if (typeof tabId !== 'number') {
        sendResponse({
          type: 'CAPTURE_TAB_RESULT',
          ok: false,
          message: 'No sender tab to capture.',
        });
        return false;
      }
      // captureVisibleTab is keyed to the window containing the tab.
      chrome.tabs.get(tabId, (tab) => {
        if (chrome.runtime.lastError) {
          sendResponse({
            type: 'CAPTURE_TAB_RESULT',
            ok: false,
            message: chrome.runtime.lastError.message ?? 'tab lookup failed',
          });
          return;
        }
        chrome.tabs.captureVisibleTab(
          tab.windowId,
          { format: 'png' },
          (dataUrl) => {
            if (chrome.runtime.lastError || !dataUrl) {
              sendResponse({
                type: 'CAPTURE_TAB_RESULT',
                ok: false,
                message:
                  chrome.runtime.lastError?.message ?? 'capture returned no data',
              });
              return;
            }
            sendResponse({
              type: 'CAPTURE_TAB_RESULT',
              ok: true,
              dataUrl,
            });
          },
        );
      });
      return true; // async response
    }

    return false;
  });

  chrome.runtime.onInstalled.addListener(() => {
    // No-op for now. Reserved for first-run onboarding.
  });

  // Browser-wide keyboard shortcut (Alt+Shift+P by default; user-remappable
  // at chrome://extensions/shortcuts or vivaldi://extensions/shortcuts).
  chrome.commands?.onCommand.addListener(async (command) => {
    if (command !== 'pick-color') return;
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!tab?.id || !isInjectablePage(tab.url)) return;
    const ok = await ensureContentScript(tab.id);
    if (!ok) return;
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'START_SAMPLER' });
    } catch {
      /* fail silently — page-side toast surfaces other errors */
    }
  });
});
