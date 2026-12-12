import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../lib/utils';

type Variant = 'primary' | 'clay' | 'outline' | 'ghost' | 'white';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function buttonStyles(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 active:scale-[0.985] dark:focus-visible:ring-sun dark:focus-visible:ring-offset-night',
    {
      'bg-forest text-canvas shadow-sm hover:bg-forest-700 hover:shadow-md dark:bg-forest-100 dark:text-forest-950 dark:hover:bg-white':
        variant === 'primary',
      'bg-clay text-white shadow-sm hover:bg-clay-dark hover:shadow-md': variant === 'clay',
      'border border-ink/15 bg-transparent text-ink hover:border-forest hover:bg-forest/[0.04] dark:border-white/15 dark:text-canvas dark:hover:border-sun/40 dark:hover:bg-white/5':
        variant === 'outline',
      'text-ink hover:bg-ink/[0.05] dark:text-canvas dark:hover:bg-white/[0.06]': variant === 'ghost',
      'border border-ink/5 bg-white text-forest shadow-sm hover:bg-canvas dark:border-white/10 dark:bg-night-raised dark:text-canvas dark:hover:bg-white/[0.07]':
        variant === 'white',
      'h-9 px-4 text-xs': size === 'sm',
      'h-11 px-5 text-[13px]': size === 'md',
      'h-[52px] px-7 text-sm': size === 'lg',
    },
    className,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', type = 'button', ...props },
  ref,
) {
  return (
    <button
      className={buttonStyles(variant, size, className)}
      ref={ref}
      type={type}
      {...props}
    />
  );
});
