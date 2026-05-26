import { useMemo } from 'react';
import { CopyButton } from './CopyButton';
import { FormatToggle } from './FormatToggle';
import type { ColorFormat } from '../../../src/shared/types';
import {
  allFormats,
  parseColor,
  hslString,
  oklchString,
  rgbaString,
} from '../../../src/shared/color/convert';

interface Props {
  hex: string | null;
  format: ColorFormat;
  onFormatChange(next: ColorFormat): void;
  label?: string;
  empty?: string;
}

export function ColorCard({
  hex,
  format,
  onFormatChange,
  label = 'Picked color',
  empty = 'Click the eyedropper to capture a color from the page.',
}: Props) {
  const formats = useMemo(() => {
    if (!hex) return null;
    const rgba = parseColor(hex);
    if (!rgba) return null;
    return allFormats(rgba);
  }, [hex]);

  const display = useMemo(() => {
    if (!hex || !formats) return '';
    if (format === 'hex') return formats.hex;
    if (format === 'rgb') return formats.rgb;
    if (format === 'hsl') return formats.hsl;
    return formats.oklch;
  }, [hex, format, formats]);

  return (
    <section className="panel">
      <header className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="section-label">{label}</h2>
        <FormatToggle value={format} onChange={onFormatChange} />
      </header>
      {hex && formats ? (
        <>
          <div
            className="swatch mb-3 h-24 w-full"
            style={{ background: hex }}
            aria-label={`Color swatch ${hex}`}
          />
          <div className="flex items-center gap-2">
            <code className="input-mono flex-1 break-all rounded-md border border-line bg-bg-subtle px-2.5 py-2 text-ink">
              {display}
            </code>
            <CopyButton
              value={display}
              label={format.toUpperCase()}
              variant="outlined"
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            <FormatRow
              tag="HEX"
              value={formats.hex}
              active={format === 'hex'}
              onClick={() => onFormatChange('hex')}
            />
            <FormatRow
              tag="RGB"
              value={formats.rgb}
              active={format === 'rgb'}
              onClick={() => onFormatChange('rgb')}
            />
            <FormatRow
              tag="HSL"
              value={formats.hsl}
              active={format === 'hsl'}
              onClick={() => onFormatChange('hsl')}
            />
            <FormatRow
              tag="OKLCH"
              value={formats.oklch}
              active={format === 'oklch'}
              onClick={() => onFormatChange('oklch')}
            />
          </div>
        </>
      ) : (
        <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-line bg-bg-subtle px-4 text-center text-xs text-ink-dim">
          {empty}
        </div>
      )}
    </section>
  );
}

function FormatRow({
  tag,
  value,
  active,
  onClick,
}: {
  tag: string;
  value: string;
  active: boolean;
  onClick(): void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={`Switch to ${tag}`}
      className={`flex min-w-0 items-baseline gap-1.5 rounded-md border px-2 py-1 text-left text-[10px] transition-all active:scale-[0.98] ${
        active
          ? 'border-brand bg-brand-soft text-brand'
          : 'border-transparent bg-bg-subtle text-ink-muted hover:border-line hover:bg-white'
      }`}
    >
      <span className="font-semibold tracking-wide">{tag}</span>
      <span
        className={`truncate font-mono ${active ? 'text-brand' : 'text-ink-muted'}`}
        title={value}
      >
        {value}
      </span>
    </button>
  );
}

interface ColorChipProps {
  hex: string;
  onClick?(hex: string): void;
}

export function ColorChip({ hex, onClick }: ColorChipProps) {
  const rgba = parseColor(hex);
  const tooltip = rgba
    ? `${hex}\n${rgbaString(rgba)}\n${hslString(rgba)}\n${oklchString(rgba)}`
    : hex;
  return (
    <button
      title={tooltip}
      onClick={() => onClick?.(hex)}
      className="swatch h-8 w-8 transition-transform hover:scale-110 hover:shadow-pop active:scale-95"
      style={{ background: hex }}
      aria-label={`Recent color ${hex} — click to copy`}
    />
  );
}
