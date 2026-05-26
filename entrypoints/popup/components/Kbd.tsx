interface Props {
  children: React.ReactNode;
  className?: string;
}

export function Kbd({ children, className = '' }: Props) {
  return (
    <kbd
      className={`inline-flex items-center justify-center rounded-md border border-line bg-bg-subtle px-1.5 py-px font-mono text-[10px] font-medium text-ink-muted shadow-soft ${className}`}
    >
      {children}
    </kbd>
  );
}
