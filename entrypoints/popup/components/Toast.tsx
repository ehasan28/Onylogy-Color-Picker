import { Check, TriangleAlert, X } from 'lucide-react';

export type ToastTone = 'success' | 'error';

interface Props {
  message: string;
  tone: ToastTone;
  onDismiss?(): void;
}

export function Toast({ message, tone, onDismiss }: Props) {
  const Icon = tone === 'success' ? Check : TriangleAlert;
  const styles =
    tone === 'success'
      ? 'border-ok/30 bg-ok/10 text-ok'
      : 'border-bad/30 bg-bad/10 text-bad';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto flex items-center justify-between gap-2 border-t px-4 py-2 text-xs font-medium ${styles}`}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Icon size={14} strokeWidth={2.4} className="shrink-0" />
        <span className="truncate">{message}</span>
      </span>
      {onDismiss && (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="rounded-md p-0.5 opacity-70 transition-opacity hover:opacity-100"
        >
          <X size={12} strokeWidth={2.4} />
        </button>
      )}
    </div>
  );
}

export function ToastKbdHint() {
  return (
    <span className="ml-1 rounded-md border border-current/30 px-1 py-px font-mono text-[9px] opacity-70">
      Esc
    </span>
  );
}
