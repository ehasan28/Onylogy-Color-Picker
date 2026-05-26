import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { pageToast } from '../App';
import { copyText } from '../../../src/shared/clipboard';

interface Props {
  value: string;
  label?: string;
  className?: string;
  variant?: 'ghost' | 'outlined';
}

const HEX_RE = /^#[0-9a-f]{3,8}$/i;

export function CopyButton({ value, label, className = '', variant = 'ghost' }: Props) {
  const [copied, setCopied] = useState(false);

  const handleClick = async () => {
    const ok = await copyText(value);
    if (!ok) {
      pageToast({ message: "Couldn't copy", tone: 'error' });
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1100);

    const isColor = HEX_RE.test(value);
    if (isColor) {
      pageToast({
        message: 'Copied',
        tone: 'success',
        swatchHex: value,
        value,
      });
    } else {
      pageToast({
        message: 'Copied',
        tone: 'success',
        value: label ?? 'to clipboard',
      });
    }
  };

  const base =
    variant === 'outlined'
      ? 'btn btn-icon !text-[11px]'
      : 'btn-ghost btn btn-icon !text-[11px]';

  return (
    <button
      className={`${base} ${className}`}
      onClick={handleClick}
      aria-label={`Copy ${label ?? 'value'}`}
      title={`Copy ${label ?? value}`}
    >
      {copied ? (
        <Check size={12} strokeWidth={2.5} className="text-ok" />
      ) : (
        <Copy size={12} strokeWidth={2.2} />
      )}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}
