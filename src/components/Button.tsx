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
 'inline-flex items-center justify-center gap-2 rounded-xl font-semibold tracking-normal transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50',
    {
 'bg-primary text-on-primary hover:bg-primary/90':
        variant === 'primary',
 'bg-secondary-container text-on-secondary-container hover:bg-secondary-container/90':
        variant === 'clay',
 'border border-outline-variant bg-transparent text-primary hover:bg-surface-container':
        variant === 'outline',
 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface':
        variant === 'ghost',
 'border border-outline-variant bg-surface text-primary hover:bg-surface-container':
        variant === 'white',
 'h-11 px-4 text-label-md': size === 'sm',
 'h-[52px] px-4 text-label-lg': size === 'md',
 'h-[52px] px-6 text-label-lg': size === 'lg',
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
