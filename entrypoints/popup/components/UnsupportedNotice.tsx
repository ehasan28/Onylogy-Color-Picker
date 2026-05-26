import { TriangleAlert } from 'lucide-react';

interface Props {
  reason?: string;
}

export function UnsupportedNotice({ reason }: Props) {
  return (
    <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-line bg-bg-subtle p-6 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-warn/15 text-warn">
        <TriangleAlert size={18} strokeWidth={2.2} />
      </div>
      <h3 className="text-sm font-semibold text-ink">Page not supported</h3>
      <p className="text-xs leading-relaxed text-ink-muted">
        {reason ??
          "Onylogy Color Picker can't run on browser-internal pages, the Chrome Web Store, or pages with strict CSP. Open any https page to use the tool."}
      </p>
    </div>
  );
}
