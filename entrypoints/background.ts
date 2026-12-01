import {
  ensureContentScript,
  canInjectContentScript,
  canCaptureScreenshot,
  isFileUrl,
  isAllowedFileSchemeAccess,
} from '../src/shared/messaging';

function captureTabById(tabId: number, sendResponse: (r: unknown) => void): void {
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
}

export default defineBackground(() => {
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || typeof msg !== 'object') return false;
    const typed = msg as { type?: string; tabId?: number };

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
      captureTabById(tabId, sendResponse);
      return true; // async response
    }

    // Screenshot-only capture that doesn't require an injected content script.
    // Enables pixel sampling on image-only pages, PDFs, local files, etc.
    if (typed.type === 'CAPTURE_TAB_FOR') {
      const tabId =
        typeof typed.tabId === 'number' ? typed.tabId : sender.tab?.id;
      if (typeof tabId !== 'number') {
        sendResponse({
          type: 'CAPTURE_TAB_RESULT',
          ok: false,
          message: 'No tab to capture.',
        });
        return false;
      }
      captureTabById(tabId, sendResponse);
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
    if (!tab?.id) return;

    // Local files need the user-enabled "Allow access to file URLs" toggle.
    if (isFileUrl(tab.url) && !(await isAllowedFileSchemeAccess())) return;

    // Need an injectable page for the in-page sampler.
    if (!canInjectContentScript(tab.url)) return;
    if (!canCaptureScreenshot(tab.url)) return;

    const ok = await ensureContentScript(tab.id);
    if (!ok) return;
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'START_SAMPLER' });
    } catch {
      /* fail silently — page-side toast surfaces other errors */
    }
  });
});
