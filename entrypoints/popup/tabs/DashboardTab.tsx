import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ColorCard, ColorChip } from '../components/ColorCard';
import { EyedropperButton } from '../components/EyedropperButton';
import { Kbd } from '../components/Kbd';
import {
  getRecentColors,
  clearRecentColors,
} from '../../../src/shared/storage';
import type { ColorFormat } from '../../../src/shared/types';
import { pageToast } from '../App';
import { copyText } from '../../../src/shared/clipboard';

interface Props {
  current: string | null;
  setCurrent(hex: string | null): void;
  format: ColorFormat;
  setFormat(f: ColorFormat): void;
}

export function DashboardTab({
  current,
  setCurrent,
  format,
  setFormat,
}: Props) {
  const [recents, setRecents] = useState<string[]>([]);

  // Re-fetch recents on mount. The content script writes new picks directly
  // to storage; the popup picks them up next time it opens.
  useEffect(() => {
    getRecentColors().then(setRecents);
  }, []);

  const handleRecentClick = async (hex: string) => {
    setCurrent(hex);
    const ok = await copyText(hex);
    if (ok) {
      pageToast({
        message: 'Copied',
        tone: 'success',
        swatchHex: hex,
        value: hex,
      });
    } else {
      pageToast({ message: "Couldn't copy", tone: 'error' });
    }
  };

  const handleClear = async () => {
    await clearRecentColors();
    setRecents([]);
  };

  return (
    <div className="flex flex-col gap-3">
      <EyedropperButton />

      <ColorCard hex={current} format={format} onFormatChange={setFormat} />

      <section className="panel">
        <header className="mb-2 flex items-center justify-between">
          <h2 className="section-label flex items-center gap-1.5">
            Recent
            <span className="text-[10px] font-normal normal-case tracking-normal text-ink-dim">
              · click to copy
            </span>
          </h2>
          <div className="flex items-center gap-1.5">
            {current && (
              <span className="hidden items-center gap-1 text-[10px] text-ink-dim sm:inline-flex">
                <Kbd>C</Kbd> copy
              </span>
            )}
            {recents.length > 0 && (
              <button
                onClick={handleClear}
                className="btn-ghost btn btn-icon !text-[10px]"
              >
                <Trash2 size={11} strokeWidth={2.2} />
                Clear
              </button>
            )}
          </div>
        </header>
        {recents.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line bg-bg-subtle px-3 py-3 text-center text-[11px] text-ink-dim">
            Picked colors will appear here. They persist across sessions.
          </p>
        ) : (
          <div className="grid grid-cols-9 gap-1.5">
            {recents.slice(0, 27).map((hex) => (
              <ColorChip key={hex} hex={hex} onClick={handleRecentClick} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
