import { TriangleAlert } from 'lucide-react';

interface Props {
  reason?: string;
}

const MESSAGES: Record<string, string> = {
  'file-access-disabled':
    'This is a local file. Enable “Allow access to file URLs” for Onylogy Color Picker, then reopen.',
  'not-injectable':
    "Onylogy Color Picker can't inject into this page (browser-internal page, Web Store, data/blob, or non-HTML). Try a web page, local file, or image.",
  'not-capturable':
    "Onylogy Color Picker can't capture this page. Browser-internal pages (chrome://, about:, Web Store, view-source) can't be sampled.",
  'injection-failed':
    "Couldn't inject the picker into this page. Reload and try again, or use a normal web page / local file.",
  'message-failed': "Couldn't reach this page. Reload and try again.",
  'capture-only':
    'Limited mode: pixel picking works, but DOM font/accessibility inspection isn’t available on this page.',
};

export function UnsupportedNotice({ reason }: Props) {
  const message =
    (reason && MESSAGES[reason]) ??
    "Onylogy Color Picker can't run on browser-internal pages, the Chrome Web Store, or non-rendered files. It works on web pages (http/https), local files (enable “Allow access to file URLs”), and image pages.";
  return (
    <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-line bg-bg-subtle p-6 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-warn/15 text-warn">
        <TriangleAlert size={18} strokeWidth={2.2} />
      </div>
      <h3 className="text-sm font-semibold text-ink">
        {reason === 'file-access-disabled' ? 'Local file access' : 'Page not supported'}
      </h3>
      <p className="text-xs leading-relaxed text-ink-muted">{message}</p>
      {reason === 'file-access-disabled' && (
        <>
          <a
            href={fileAccessUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-brand hover:underline"
          >
            Open extension settings →
          </a>
          <p className="text-[10px] leading-relaxed text-ink-dim">
            chrome://extensions → Details → Allow access to file URLs
          </p>
        </>
      )}
    </div>
  );
}

function fileAccessUrl(): string {
  try {
    return `chrome://extensions?id=${chrome.runtime.id}`;
  } catch {
    return 'chrome://extensions';
  }
}
