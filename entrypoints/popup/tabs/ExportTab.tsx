import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CopyButton } from '../components/CopyButton';
import type { ExportFormat, PaletteEntry } from '../../../src/shared/types';
import { exportPalette } from '../../../src/shared/exporters';

const TABS: { id: ExportFormat; label: string; experimental?: boolean }[] = [
  { id: 'css-vars', label: 'CSS Vars' },
  { id: 'tailwind', label: 'Tailwind' },
  { id: 'scss', label: 'SCSS' },
  { id: 'json', label: 'JSON' },
  { id: 'kadence', label: 'Kadence', experimental: true },
];

interface Props {
  palette: PaletteEntry[];
  onJumpToPalette?(): void;
}

export function ExportTab({ palette, onJumpToPalette }: Props) {
  const [format, setFormat] = useState<ExportFormat>('css-vars');
  const output = useMemo(() => {
    if (palette.length === 0) return '';
    return exportPalette(format, palette);
  }, [palette, format]);

  if (palette.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-brand/30 bg-brand-soft/40 p-5 text-center">
        <p className="text-xs leading-relaxed text-ink-muted">
          Extract a palette first. Then come back here to copy
          production-ready snippets for your codebase.
        </p>
        {onJumpToPalette && (
          <button
            type="button"
            onClick={onJumpToPalette}
            className="btn btn-primary !py-1.5 active:scale-[0.98]"
          >
            Go to Palette
            <ArrowRight size={13} strokeWidth={2.4} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        className="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Export format"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setFormat(t.id)}
            aria-pressed={format === t.id}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-all active:scale-[0.98] ${
              format === t.id
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-line bg-white text-ink-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            {t.label}
            {t.experimental && (
              <span className="rounded-sm bg-warn/15 px-1 text-[8px] font-semibold uppercase tracking-wider text-warn">
                Beta
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-white shadow-soft">
        <div className="flex items-center justify-between border-b border-line bg-bg-subtle px-3 py-1.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-dim">
            {format}
          </span>
          <CopyButton value={output} label={format} variant="outlined" />
        </div>
        <pre className="max-h-[280px] overflow-auto p-3 font-mono text-[11px] leading-relaxed text-ink">
          <code>{output}</code>
        </pre>
      </div>
    </div>
  );
}
