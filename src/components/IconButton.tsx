import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../lib/utils';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  tone?: 'default' | 'onDark';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { className, label, tone = 'default', type = 'button', children, ...props },
  ref,
) {
  return (
    <button
      aria-label={label}
      className={cn(
 'grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40',
        tone === 'onDark'
          ? 'text-white/80 hover:bg-surface-low/10 hover:text-white'
          : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
        className,
      )}
      ref={ref}
      type={type}
      {...props}
    >
      {children}
    </button>
  );
});
