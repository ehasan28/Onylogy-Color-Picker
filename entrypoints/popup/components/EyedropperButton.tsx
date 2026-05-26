import { useState } from 'react';
import { Pipette } from 'lucide-react';
import { sendToActiveTab } from '../../../src/shared/messaging';

/**
 * Starts the in-page color sampler (top control bar + zoom lens).
 * Fire-and-forget: the content script handles capture, sampling, clipboard,
 * recents, and the success toast on the page itself.
 *
 * The popup typically closes the moment the user interacts with the page
 * (focus loss); on next open, the popup reads `lastPicked` from storage
 * and shows the captured color.
 */
export async function runPick(): Promise<void> {
  const reply = await sendToActiveTab({ type: 'START_SAMPLER' });
  if ('type' in reply && reply.type === 'PAGE_UNSUPPORTED') {
    sendToActiveTab({
      type: 'SHOW_TOAST',
      payload: {
        message: 'This page does not allow color picking.',
        tone: 'error',
      },
    }).catch(() => undefined);
  }
  // Close the popup so the sampler UI on the page has full focus.
  try {
    window.close();
  } catch {
    /* noop */
  }
}

export function EyedropperButton() {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    setBusy(true);
    await runPick();
    setBusy(false);
  };

  return (
    <button
      className="btn btn-primary h-11 w-full text-[13px] font-semibold active:scale-[0.98]"
      onClick={handleClick}
      disabled={busy}
    >
      <Pipette size={15} strokeWidth={2.2} />
      <span>{busy ? 'Opening…' : 'Pick a color'}</span>
    </button>
  );
}
