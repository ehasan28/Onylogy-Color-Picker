import { useEffect, useState } from 'react';
import { Sparkles, Crosshair, X } from 'lucide-react';
import type {
  ColorFormat,
  PaletteEntry,
  PaletteResult,
} from '../../../src/shared/types';
import { sendToActiveTab } from '../../../src/shared/messaging';
import type { RuntimeReply } from '../../../src/shared/messaging';
import { extractPaletteFromScreenshot } from '../../../src/shared/color/screenshot-palette';
import { CopyButton } from '../components/CopyButton';
import {
  hslString,
  oklchString,
  parseColor,
  rgbaString,
} from '../../../src/shared/color/convert';
import { setLastPalette } from '../../../src/shared/storage';
import { pageToast } from '../App';

interface Props {
  palette: PaletteEntry[];
  setPalette(entries: PaletteEntry[]): void;
  result: PaletteResult | null;
  setResult(r: PaletteResult | null): void;
  format: ColorFormat;
}

export function PaletteTab({
  palette,
  setPalette,
  result,
  setResult,
  format,
}: Props) {
  const [extracting, setExtracting] = useState(false);
  const [inspecting, setInspecting] = useState(false);

  const handleExtract = async () => {
    setExtracting(true);
    const reply = await sendToActiveTab({ type: 'EXTRACT_PALETTE' });
    if (
      'type' in reply &&
      (reply.type === 'PAGE_UNSUPPORTED' || reply.type === 'NO_TAB')
    ) {
      // Screenshot-only fallback: no content script needed (images, PDFs,
      // local files, non-HTML renders). Uses captureVisibleTab + pixels.
      const fallbackOk = await tryScreenshotPalette();
      setExtracting(false);
      if (fallbackOk) return;
      pageToast({
        message: 'This page does not allow palette extraction.',
        tone: 'error',
      });
      return;
    }
    setExtracting(false);
    const typed = reply as RuntimeReply;
    if (typed.type === 'EXTRACT_PALETTE_RESULT') {
      if (typed.payload.ok) {
        setPalette(typed.payload.result.entries);
        setResult(typed.payload.result);
        setLastPalette(typed.payload.result.entries);
      } else {
        pageToast({
          message: typed.payload.message ?? 'Palette extraction failed.',
          tone: 'error',
        });
      }
    }
  };

  const tryScreenshotPalette = async (): Promise<boolean> => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) return false;
      const result = await extractPaletteFromScreenshot(tab.id);
      setPalette(result.entries);
      setResult(result);
      setLastPalette(result.entries);
      return true;
    } catch {
      return false;
    }
  };

  // Mount-time: query the page for current inspect state so our toggle is
  // consistent across popup reopens (inspector is independent of popup now).
  useEffect(() => {
    let cancelled = false;
    sendToActiveTab({ type: 'INSPECT_STATUS_QUERY' }).then((reply) => {
      if (cancelled) return;
      if ('type' in reply && reply.type === 'INSPECT_STATUS') {
        setInspecting(reply.payload.active);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleInspect = async () => {
    if (inspecting) {
      const reply = await sendToActiveTab({ type: 'INSPECT_STOP' });
      if ('type' in reply && reply.type === 'INSPECT_ACK') {
        setInspecting(false);
      }
      return;
    }
    const reply = await sendToActiveTab({ type: 'INSPECT_START' });
    if (
      'type' in reply &&
      (reply.type === 'PAGE_UNSUPPORTED' || reply.type === 'NO_TAB')
    ) {
      pageToast({
        message: 'This page does not allow the inspector.',
        tone: 'error',
      });
      return;
    }
    if ('type' in reply && reply.type === 'INSPECT_ACK') {
      setInspecting(true);
      // Close the popup so the page-side overlay has full focus. The
      // inspector keeps running independently of the popup now.
      window.close();
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <button
          className="btn btn-primary"
          onClick={handleExtract}
          disabled={extracting}
        >
          <Sparkles size={13} strokeWidth={2.2} />
          {extracting ? 'Extracting…' : 'Extract palette'}
        </button>
        <button className="btn" onClick={handleInspect}>
          {inspecting ? (
            <X size={13} strokeWidth={2.2} />
          ) : (
            <Crosshair size={13} strokeWidth={2.2} />
          )}
          {inspecting ? 'Stop inspector' : 'Inspect elements'}
        </button>
      </div>

      {result && (
        <div className="flex flex-wrap gap-1">
          <span className="chip">{result.entries.length} colors</span>
          <span className="chip">{result.scanned} elements</span>
          <span className="chip">{result.elapsedMs} ms</span>
        </div>
      )}

      {palette.length === 0 ? (
        <div className="rounded-xl border border-dashed border-brand/30 bg-brand-soft/40 p-4 text-center text-xs leading-relaxed text-ink-muted">
          Click <strong className="text-brand">Extract palette</strong> above to
          analyze this page. Colors are weighted by visible area and clustered
          in OKLCH space.
        </div>
      ) : (
        <section className="flex flex-col gap-2">
          {palette.map((entry, i) => (
            <PaletteRow
              key={`${entry.hex}-${i}`}
              entry={entry}
              format={format}
            />
          ))}
        </section>
      )}
    </div>
  );
}

function PaletteRow({
  entry,
  format,
}: {
  entry: PaletteEntry;
  format: ColorFormat;
}) {
  const rgba = parseColor(entry.hex);
  const value =
    format === 'hex'
      ? entry.hex
      : format === 'rgb'
        ? rgba
          ? rgbaString({ ...rgba, a: 1 })
          : entry.hex
        : format === 'hsl'
          ? rgba
            ? hslString({ ...rgba, a: 1 })
            : entry.hex
          : rgba
            ? oklchString({ ...rgba, a: 1 })
            : entry.hex;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-2 shadow-soft transition-shadow hover:shadow-pop">
      <div
        className="swatch h-12 w-12 shrink-0"
        style={{ background: entry.hex }}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-brand">
            likely {entry.role}
          </span>
          <span className="chip !text-[9px]">{entry.percentage}%</span>
        </div>
        <code className="input-mono mt-1 block truncate text-ink">{value}</code>
      </div>
      <CopyButton value={value} label={entry.role} />
    </div>
  );
}

