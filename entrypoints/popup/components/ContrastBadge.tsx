interface Props {
  ratio: number;
  aa: boolean;
  aaa: boolean;
  size?: 'normal' | 'large';
}

export function ContrastBadge({ ratio, aa, aaa, size = 'normal' }: Props) {
  const status = aaa ? 'AAA' : aa ? 'AA' : 'Fail';
  const tone = aaa
    ? 'border-ok/40 bg-ok/10 text-ok'
    : aa
      ? 'border-warn/40 bg-warn/10 text-warn'
      : 'border-bad/40 bg-bad/10 text-bad';
  return (
    <div className="flex items-center gap-1.5 text-[10px]">
      <span className="font-mono font-semibold text-ink-muted">
        {ratio.toFixed(2)}:1
      </span>
      <span
        className={`rounded-md border px-1.5 py-px font-semibold uppercase tracking-wider ${tone}`}
      >
        {status}
        {size === 'large' ? ' L' : ''}
      </span>
    </div>
  );
}
