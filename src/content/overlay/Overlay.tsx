import { useEffect, useMemo, useRef, useState } from 'react';
import type { ElementColors } from '../../shared/types';
import { copyText } from '../../shared/clipboard';

interface OverlayProps {
  data: ElementColors | null;
}

interface Row {
  label: string;
  hex: string;
}

export function Overlay({ data }: OverlayProps) {
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const rows = useMemo<Row[]>(() => {
    if (!data) return [];
    const out: Row[] = [];
    if (data.background) out.push({ label: 'Background', hex: data.background });
    if (data.backgroundEffective && data.backgroundEffective !== data.background)
      out.push({ label: 'Background (effective)', hex: data.backgroundEffective });
    if (data.text) out.push({ label: 'Text', hex: data.text });
    const borders = uniqueBorders(data);
    if (borders.length === 1) out.push({ label: 'Border', hex: borders[0] });
    else
      borders.forEach((hex, i) => out.push({ label: `Border ${i + 1}`, hex }));
    if (data.boxShadow) out.push({ label: 'Shadow', hex: data.boxShadow });
    return out;
  }, [data]);

  const placement = useMemo(() => {
    if (!data) return { left: 0, top: 0 };
    const padding = 12;
    const tooltipWidth = 260;
    const tooltipHeight = 60 + rows.length * 22;
    let left = data.rect.x;
    let top = data.rect.y + data.rect.height + padding;
    if (top + tooltipHeight > window.innerHeight)
      top = Math.max(8, data.rect.y - tooltipHeight - padding);
    if (left + tooltipWidth > window.innerWidth)
      left = Math.max(8, window.innerWidth - tooltipWidth - 8);
    if (left < 0) left = 8;
    if (top < 0) top = 8;
    return { left, top };
  }, [data, rows.length]);

  const copy = (text: string, label: string) => {
    copyText(text).then((ok) => showToast(ok ? `${label} → ${text}` : 'Copy failed'));
  };

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1400);
  };

  useEffect(() => () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  if (!data) {
    return (
      <div className="onylogy-host">
        <div className={`onylogy-toast ${toast ? 'visible' : ''}`}>{toast}</div>
      </div>
    );
  }

  return (
    <div className="onylogy-host">
      <div
        className="onylogy-outline"
        style={{
          left: data.rect.x,
          top: data.rect.y,
          width: data.rect.width,
          height: data.rect.height,
        }}
      />
      <div
        className="onylogy-tooltip"
        style={{ left: placement.left, top: placement.top }}
      >
        <div className="onylogy-tag">
          {data.tag}
          {data.opacity < 1 ? ` · opacity ${data.opacity.toFixed(2)}` : ''}
        </div>
        {rows.length === 0 && (
          <div className="onylogy-empty">No visible colors</div>
        )}
        {rows.map((r, i) => (
          <div className="onylogy-row" key={`${r.label}-${i}`}>
            <span className="onylogy-swatch" style={{ background: r.hex }} />
            <span className="onylogy-label">{r.label}</span>
            <span className="onylogy-value">{r.hex}</span>
            <button
              className="onylogy-copy"
              onClick={() => copy(r.hex, r.label)}
              aria-label={`Copy ${r.label}`}
            >
              copy
            </button>
          </div>
        ))}
        {data.gradient && (
          <>
            <div className="onylogy-divider" />
            <div className="onylogy-row">
              <span
                className="onylogy-swatch"
                style={{ background: data.gradient }}
              />
              <span className="onylogy-label">Gradient</span>
              <span
                className="onylogy-value"
                style={{ fontSize: 9, textAlign: 'left' }}
              >
                {data.gradient.slice(0, 32)}…
              </span>
              <button
                className="onylogy-copy"
                onClick={() => copy(data.gradient!, 'Gradient')}
              >
                copy
              </button>
            </div>
          </>
        )}
        {Object.keys(data.cssVariables ?? {}).length > 0 && (
          <>
            <div className="onylogy-divider" />
            <div className="onylogy-row" style={{ alignItems: 'flex-start' }}>
              <span className="onylogy-label">CSS vars</span>
              <span className="onylogy-value" style={{ fontSize: 9, textAlign: 'left', whiteSpace: 'normal' }}>
                {Object.entries(data.cssVariables).slice(0, 4).map(([k, v]) => `${k}: ${v}`).join('; ')}
              </span>
            </div>
          </>
        )}
      </div>
      <div className={`onylogy-toast ${toast ? 'visible' : ''}`}>{toast}</div>
    </div>
  );
}

function uniqueBorders(d: ElementColors): string[] {
  const set = new Set<string>();
  for (const v of [d.borderTop, d.borderRight, d.borderBottom, d.borderLeft]) {
    if (v) set.add(v);
  }
  return Array.from(set);
}
