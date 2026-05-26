import type { PickColorResult } from '../shared/messaging';
import { pushRecentColor, setLastPicked } from '../shared/storage';
import { showPageToast } from './toast';
import { copyText } from '../shared/clipboard';

interface EyeDropperResult {
  sRGBHex: string;
}

interface EyeDropperConstructor {
  new (): { open(options?: { signal?: AbortSignal }): Promise<EyeDropperResult> };
}

/**
 * Legacy native-EyeDropper path. Kept for back-compat with the PICK_COLOR
 * message; the popup itself now sends START_SAMPLER and uses the in-page
 * sampler instead.
 */
export async function pickColor(): Promise<PickColorResult> {
  const W = window as unknown as { EyeDropper?: EyeDropperConstructor };
  if (!W.EyeDropper) {
    showPageToast('EyeDropper API not available in this browser.', {
      tone: 'error',
    });
    return {
      ok: false,
      reason: 'unsupported',
      message: 'EyeDropper API not available in this browser.',
    };
  }
  try {
    const ed = new W.EyeDropper();
    const { sRGBHex } = await ed.open();
    const hex = sRGBHex.toLowerCase();

    try {
      await pushRecentColor(hex);
      await setLastPicked(hex);
    } catch {
      /* non-fatal */
    }

    const copied = await copyText(hex);

    if (copied) {
      showPageToast('Copied', { tone: 'success', swatchHex: hex, value: hex });
    } else {
      showPageToast('Picked — copy manually', {
        tone: 'error',
        swatchHex: hex,
        value: hex,
      });
    }

    return { ok: true, hex };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (/abort/i.test(message)) return { ok: false, reason: 'cancelled' };
    return { ok: false, reason: 'error', message };
  }
}
