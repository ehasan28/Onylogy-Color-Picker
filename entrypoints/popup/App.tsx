import { useCallback, useEffect, useState } from 'react';
import {
  Pipette,
  Palette,
  ShieldCheck,
  Download,
} from 'lucide-react';
import { DashboardTab } from './tabs/DashboardTab';
import { PaletteTab } from './tabs/PaletteTab';
import { AccessibilityTab } from './tabs/AccessibilityTab';
import { ExportTab } from './tabs/ExportTab';
import { UnsupportedNotice } from './components/UnsupportedNotice';
import { runPick } from './components/EyedropperButton';
import {
  getLastPalette,
  getLastPicked,
  getPrefs,
  setPrefs as savePrefs,
} from '../../src/shared/storage';
import type {
  ColorFormat,
  PaletteEntry,
  PaletteResult,
} from '../../src/shared/types';
import {
  allFormats,
  parseColor,
} from '../../src/shared/color/convert';
import { copyText } from '../../src/shared/clipboard';
import {
  getPageCapability,
  getPageUnsupportedReason,
  sendToActiveTab,
  type PageCapability,
  type ToastPayload,
} from '../../src/shared/messaging';

type TabId = 'dashboard' | 'palette' | 'a11y' | 'export';

interface TabSpec {
  id: TabId;
  label: string;
  Icon: typeof Pipette;
}

const TABS: TabSpec[] = [
  { id: 'dashboard', label: 'Picker', Icon: Pipette },
  { id: 'palette', label: 'Palette', Icon: Palette },
  { id: 'a11y', label: 'A11y', Icon: ShieldCheck },
  { id: 'export', label: 'Export', Icon: Download },
];

/**
 * Fire-and-forget request to the active tab's content script
 * to render a toast at bottom-left of the page.
 * Silently swallows failures (e.g. unsupported page).
 */
function pageToast(payload: ToastPayload): void {
  sendToActiveTab({ type: 'SHOW_TOAST', payload }).catch(() => undefined);
}

export function App() {
  const [tab, setTab] = useState<TabId>('dashboard');
  const [current, setCurrent] = useState<string | null>(null);
  const [format, setFormatState] = useState<ColorFormat>('hex');
  const [palette, setPalette] = useState<PaletteEntry[]>([]);
  const [paletteResult, setPaletteResult] = useState<PaletteResult | null>(null);
  const [capability, setCapability] = useState<PageCapability>('inject');
  const [unsupportedReason, setUnsupportedReason] = useState<string | undefined>(undefined);

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }).then(async ([t]) => {
      const [cap, reason] = await Promise.all([
        getPageCapability(t?.url),
        getPageUnsupportedReason(t?.url),
      ]);
      setCapability(cap);
      setUnsupportedReason(reason);
    });
    getLastPalette().then(setPalette);
    getPrefs().then((p) => setFormatState(p.defaultFormat));
    getLastPicked().then((hex) => {
      if (hex) setCurrent(hex);
    });
  }, []);

  const setFormat = (next: ColorFormat) => {
    setFormatState(next);
    savePrefs({ defaultFormat: next });
  };

  const copyCurrent = useCallback(async () => {
    if (!current) return;
    const rgba = parseColor(current);
    if (!rgba) return;
    const f = allFormats(rgba);
    const value =
      format === 'hex'
        ? f.hex
        : format === 'rgb'
          ? f.rgb
          : format === 'hsl'
            ? f.hsl
            : f.oklch;
    const ok = await copyText(value);
    if (ok) {
      pageToast({
        message: 'Copied',
        tone: 'success',
        swatchHex: current,
        value,
      });
    } else {
      pageToast({ message: "Couldn't copy to clipboard.", tone: 'error' });
    }
  }, [current, format]);

  const runHeaderPick = useCallback(async () => {
    // Fire-and-forget — content script mounts the sampler on the page and
    // handles capture, clipboard, recents, and the success toast. Popup
    // typically closes when the page takes focus.
    await runPick();
  }, []);

  // Keyboard shortcuts (1-4 tabs, c = copy current, p = pick).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      )
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key) {
        case '1':
          setTab('dashboard');
          break;
        case '2':
          setTab('palette');
          break;
        case '3':
          setTab('a11y');
          break;
        case '4':
          setTab('export');
          break;
        case 'c':
        case 'C':
          copyCurrent();
          break;
        case 'p':
        case 'P':
          runHeaderPick();
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [copyCurrent, runHeaderPick]);

  if (capability === 'unsupported') {
    return (
      <div className="flex h-full min-h-[540px] flex-col">
        <Header onQuickPick={runHeaderPick} />
        <main className="flex-1 p-4">
          <UnsupportedNotice reason={unsupportedReason} />
        </main>
      </div>
    );
  }

  const hasContent = palette.length > 0;
  const hasA11y = (paletteResult?.a11y.length ?? 0) > 0;

  return (
    <div className="flex h-full min-h-[540px] flex-col">
      <Header onQuickPick={runHeaderPick} />
      <nav
        className="flex border-b border-line bg-bg-subtle/60 px-2"
        role="tablist"
      >
        {TABS.map(({ id, label, Icon }) => {
          const active = tab === id;
          const showBadge =
            (id === 'palette' && hasContent) ||
            (id === 'a11y' && hasA11y) ||
            (id === 'export' && hasContent);
          return (
            <button
              key={id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={`relative flex flex-1 items-center justify-center gap-2 px-2 py-3 text-xs font-medium transition-colors ${
                active ? 'text-brand' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon size={14} strokeWidth={2.2} />
              {label}
              {showBadge && (
                <span
                  className="absolute right-3 top-2 h-1.5 w-1.5 rounded-full bg-brand"
                  aria-hidden="true"
                />
              )}
              {active && (
                <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-brand" />
              )}
            </button>
          );
        })}
      </nav>
      <main className="flex-1 overflow-y-auto p-3 pb-4">
        {tab === 'dashboard' && (
          <DashboardTab
            current={current}
            setCurrent={setCurrent}
            format={format}
            setFormat={setFormat}
          />
        )}
        {tab === 'palette' && (
          <PaletteTab
            palette={palette}
            setPalette={setPalette}
            result={paletteResult}
            setResult={setPaletteResult}
            format={format}
          />
        )}
        {tab === 'a11y' && (
          <AccessibilityTab
            result={paletteResult}
            onJumpToPalette={() => setTab('palette')}
          />
        )}
        {tab === 'export' && (
          <ExportTab
            palette={palette}
            onJumpToPalette={() => setTab('palette')}
          />
        )}
      </main>
    </div>
  );
}

function Header({ onQuickPick }: { onQuickPick(): void }) {
  return (
    <header className="flex items-center gap-2.5 border-b border-line px-3.5 py-3">
      <div
        className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white shadow-soft"
        aria-hidden="true"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M16.5 3.5a2.121 2.121 0 0 1 3 3L8 18l-4 1 1-4Z"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path d="M13 6.5L17.5 11" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="text-[13px] font-semibold leading-tight text-ink">
          Onylogy Color Picker
        </h1>
        <p className="text-[10px] leading-tight text-ink-dim">
          by{' '}
          <a
            href="https://github.com/ehasan28"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand hover:underline"
          >
            Ehasanul Haque
          </a>
          {' · v' + manifestVersion()}
        </p>
      </div>
      <button
        type="button"
        onClick={onQuickPick}
        title="Pick a color (P)"
        aria-label="Pick a color"
        className="btn btn-icon !h-8 !w-8 !p-0 text-ink-muted hover:text-brand active:scale-95"
      >
        <Pipette size={14} strokeWidth={2.2} />
      </button>
    </header>
  );
}

export { pageToast };

function manifestVersion(): string {
  try {
    return chrome.runtime.getManifest().version;
  } catch {
    return '0.1.1';
  }
}
