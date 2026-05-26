import type { ColorFormat } from '../../../src/shared/types';

const FORMATS: ColorFormat[] = ['hex', 'rgb', 'hsl', 'oklch'];

interface Props {
  value: ColorFormat;
  onChange(next: ColorFormat): void;
}

export function FormatToggle({ value, onChange }: Props) {
  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-lg border border-line bg-bg-subtle p-0.5"
      role="group"
      aria-label="Color format"
    >
      {FORMATS.map((f) => (
        <button
          key={f}
          onClick={() => onChange(f)}
          aria-pressed={value === f}
          className={`rounded-md px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-all ${
            value === f
              ? 'bg-white text-brand shadow-soft'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          {f}
        </button>
      ))}
    </div>
  );
}
