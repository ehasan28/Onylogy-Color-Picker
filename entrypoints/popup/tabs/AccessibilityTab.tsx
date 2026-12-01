import { ArrowRight } from 'lucide-react';
import type { PaletteResult } from '../../../src/shared/types';
import { ContrastBadge } from '../components/ContrastBadge';

interface Props {
  result: PaletteResult | null;
  onJumpToPalette?(): void;
}

export function AccessibilityTab({ result, onJumpToPalette }: Props) {
  if (!result || result.a11y.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-brand/30 bg-brand-soft/40 p-5 text-center">
        <p className="text-xs leading-relaxed text-ink-muted">
          Extract a palette first. We'll sample real text/background pairs from
          the page and score their contrast against WCAG 2.1 AA and AAA.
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

  const indeterminate = result.a11y.filter((p) => p.indeterminate);
  const scored = result.a11y.filter((p) => !p.indeterminate);
  const fail = scored.filter((p) => !p.aaNormal && !p.aaLarge);
  const aaOnly = scored.filter((p) => p.aaNormal && !p.aaaNormal);
  const aaa = scored.filter((p) => p.aaaNormal);

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        <SummaryStat label="AAA" count={aaa.length} tone="text-ok" />
        <SummaryStat label="AA only" count={aaOnly.length} tone="text-warn" />
        <SummaryStat label="Fails AA" count={fail.length} tone="text-bad" />
      </div>

      {indeterminate.length > 0 && (
        <section className="rounded-xl border border-dashed border-warn/40 bg-warn/10 p-3">
          <p className="text-xs font-semibold text-ink">Indeterminate contrast</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-ink-muted">
            {indeterminate.length} pair{indeterminate.length === 1 ? '' : 's'} sit on image/gradient
            backgrounds — contrast can't be verified automatically. Check manually.
          </p>
          {indeterminate.map((pair, i) => (
            <article key={`ind-${pair.textHex}-${i}`} className="mt-2 overflow-hidden rounded-lg border border-line bg-white">
              <div className="px-3 py-2 text-sm" style={{ color: pair.textHex }}>
                <span className="block truncate font-medium">{pair.sample || 'Aa Bb Cc 123'}</span>
                <span className="mt-0.5 block font-mono text-[10px] opacity-80">{pair.textHex}</span>
              </div>
            </article>
          ))}
        </section>
      )}
      {scored.map((pair, i) => (
        <article
          key={`${pair.textHex}-${pair.bgHex}-${i}`}
          className="overflow-hidden rounded-xl border border-line shadow-soft"
        >
          <div
            className="px-3 py-2.5 text-sm"
            style={{ color: pair.textHex, background: pair.bgHex }}
          >
            <span className="block truncate font-medium">
              {pair.sample || 'Aa Bb Cc 123'}
            </span>
            <span className="mt-0.5 block font-mono text-[10px] opacity-80">
              {pair.textHex} on {pair.bgHex}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-line bg-white px-3 py-2">
            <ContrastBadge
              ratio={pair.ratio}
              aa={pair.aaNormal}
              aaa={pair.aaaNormal}
            />
            <ContrastBadge
              ratio={pair.ratio}
              aa={pair.aaLarge}
              aaa={pair.aaaLarge}
              size="large"
            />
          </div>
        </article>
      ))}
    </div>
  );
}

function SummaryStat({
  label,
  count,
  tone,
}: {
  label: string;
  count: number;
  tone: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-white p-2.5 text-center shadow-soft">
      <div className={`text-xl font-semibold leading-none ${tone}`}>{count}</div>
      <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-ink-dim">
        {label}
      </div>
    </div>
  );
}
