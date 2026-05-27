import { extractPalette } from '../src/content/extractor';
import { pickColor } from '../src/content/eyedropper';
import {
  startInspector,
  stopInspector,
  bindHover,
  isInspectorActive,
} from '../src/content/inspector';
import { mountOverlay, type OverlayHandle } from '../src/content/overlay/mount';
import { showPageToast } from '../src/content/toast';
import { startSampler } from '../src/content/sampler/mount';
import type {
  InspectStatus,
  RuntimeMsg,
  RuntimeReply,
} from '../src/shared/messaging';
import { INSPECT_PORT } from '../src/shared/messaging';

export default defineContentScript({
  // Programmatic-only: not declared under content_scripts in the manifest.
  // The popup (via ensureContentScript) and the background command handler
  // both inject this on-demand using chrome.scripting.executeScript with the
  // activeTab grant. This avoids the "broad host permissions" delay during
  // Chrome Web Store review, while keeping the same end-user experience.
  matches: ['<all_urls>'],
  registration: 'runtime',
  runAt: 'document_idle',
  cssInjectionMode: 'manual',
  main() {
    /**
     * Inspector lifecycle is OWNED BY THE CONTENT SCRIPT, not the popup.
     *
     * The popup may open a live port to mirror hover data into its tooltip,
     * but the inspector survives popup-close. The port's role is purely
     * cosmetic — disconnecting it does not stop the inspector.
     */
    let overlay: OverlayHandle | null = null;
    let livePort: chrome.runtime.Port | null = null;

    function enableInspect(): void {
      if (isInspectorActive()) return;
      if (!overlay) overlay = mountOverlay();
      startInspector(
        (data) => {
          overlay?.update(data);
          if (livePort) {
            try {
              livePort.postMessage({ type: 'HOVER', payload: data });
            } catch {
              /* port closed */
            }
          }
        },
        () => disableInspect(),
      );
      broadcastStatus();
    }

    function disableInspect(): void {
      if (!isInspectorActive()) return;
      stopInspector();
      overlay?.destroy();
      overlay = null;
      broadcastStatus();
    }

    function status(): InspectStatus {
      return { active: isInspectorActive() };
    }

    function broadcastStatus(): void {
      if (!livePort) return;
      try {
        livePort.postMessage({ type: 'INSPECT_STATUS', payload: status() });
      } catch {
        /* port closed */
      }
    }

    chrome.runtime.onMessage.addListener(
      (msg: RuntimeMsg, _sender, sendResponse) => {
        if (msg.type === 'PING') {
          const reply: RuntimeReply = { type: 'PONG', supported: true };
          sendResponse(reply);
          return false;
        }
        if (msg.type === 'SHOW_TOAST') {
          showPageToast(msg.payload.message, {
            tone: msg.payload.tone,
            swatchHex: msg.payload.swatchHex,
            value: msg.payload.value,
          });
          const reply: RuntimeReply = { type: 'TOAST_ACK' };
          sendResponse(reply);
          return false;
        }
        if (msg.type === 'PICK_COLOR') {
          // Legacy native-EyeDropper path. Kept for back-compat; the popup
          // uses START_SAMPLER now.
          pickColor().then((payload) => {
            const reply: RuntimeReply = { type: 'PICK_COLOR_RESULT', payload };
            sendResponse(reply);
          });
          return true;
        }
        if (msg.type === 'START_SAMPLER') {
          startSampler().catch((err) => {
            showPageToast(
              err instanceof Error ? err.message : 'Could not start sampler',
              { tone: 'error' },
            );
          });
          const reply: RuntimeReply = { type: 'SAMPLER_STARTED' };
          sendResponse(reply);
          return false;
        }
        if (msg.type === 'INSPECT_START') {
          enableInspect();
          const reply: RuntimeReply = { type: 'INSPECT_ACK' };
          sendResponse(reply);
          return false;
        }
        if (msg.type === 'INSPECT_STOP') {
          disableInspect();
          const reply: RuntimeReply = { type: 'INSPECT_ACK' };
          sendResponse(reply);
          return false;
        }
        if (msg.type === 'INSPECT_STATUS_QUERY') {
          const reply: RuntimeReply = {
            type: 'INSPECT_STATUS',
            payload: status(),
          };
          sendResponse(reply);
          return false;
        }
        if (msg.type === 'EXTRACT_PALETTE') {
          extractPalette(msg.options ?? {})
            .then((result) => {
              const reply: RuntimeReply = {
                type: 'EXTRACT_PALETTE_RESULT',
                payload: { ok: true, result },
              };
              sendResponse(reply);
            })
            .catch((err: unknown) => {
              const reply: RuntimeReply = {
                type: 'EXTRACT_PALETTE_RESULT',
                payload: {
                  ok: false,
                  reason: 'error',
                  message: err instanceof Error ? err.message : String(err),
                },
              };
              sendResponse(reply);
            });
          return true;
        }
        return false;
      },
    );

    chrome.runtime.onConnect.addListener((port) => {
      if (port.name !== INSPECT_PORT) return;
      livePort = port;

      // If the inspector is already running (e.g. popup reopened), rebind
      // the hover callback so live data flows to the (new) port.
      if (isInspectorActive()) {
        bindHover((data) => {
          overlay?.update(data);
          try {
            port.postMessage({ type: 'HOVER', payload: data });
          } catch {
            /* port closed */
          }
        });
      }

      // Push current status immediately so the popup can sync its toggle.
      try {
        port.postMessage({ type: 'INSPECT_STATUS', payload: status() });
      } catch {
        /* port closed */
      }

      port.onDisconnect.addListener(() => {
        // CRITICAL: do NOT stop the inspector on port disconnect — only
        // unwire the live mirror. The popup closes routinely.
        if (livePort === port) livePort = null;
        bindHover((data) => overlay?.update(data));
      });
    });
  },
});
