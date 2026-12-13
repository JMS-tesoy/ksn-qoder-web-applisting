import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

interface LogoProps {
  inverted?: boolean;
  className?: string;
}

export function BrandMark({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <span
      className={cn(
 'relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl',
        inverted
          ? 'bg-surface text-primary'
          : 'bg-primary text-on-primary',
        className,
      )}
    >
      <svg aria-hidden="true" className="size-[36px]" fill="none" viewBox="0 0 48 48">
        <g stroke="currentColor" strokeLinecap="butt" strokeLinejoin="miter" strokeWidth="2.4" transform="translate(0 2)">
          <path d="M7.2 27.8 23.1 17.2 39.6 30.2" />
          <path d="M29.2 13.2 37 9l.8 15.7-8.4-2.2z" strokeWidth="2.2" />
        </g>
        <g fill="currentColor" transform="translate(0 2)">
          <rect height="2.3" rx="0.2" width="2.9" x="20.4" y="26" />
          <rect height="2.3" rx="0.2" width="2.9" x="24" y="26" />
          <rect height="3.6" width="0.9" x="23.5" y="28.3" />
          <path d="M6.7 32.3c5.8-1.9 11.4-2.6 17.2-2.6 5.8 0 11.4.7 17.2 2.6l-.5 2.1c-5.8-1.7-11.3-2.3-16.7-2.3-5.4 0-10.9.6-16.7 2.3l-.5-2.1Z" />
        </g>
      </svg>
    </span>
  );
}

export function Logo({ inverted = false, className }: LogoProps) {
  return (
    <Link
      aria-label="KSN Land Co. home"
      className={cn('group inline-flex items-center gap-3', className)}
      to="/"
    >
      <BrandMark
        inverted={inverted}
      />
      <span className="flex flex-col">
        <span
          className={cn(
 'font-display text-headline-md font-semibold leading-none',
            inverted ? 'text-white' : 'text-on-surface',
          )}
        >
          KSN
        </span>
        <span
          className={cn(
 'mt-1 text-label-sm font-semibold uppercase leading-none ',
            inverted ? 'text-white/60' : 'text-on-surface-variant',
          )}
        >
          Land Co.
        </span>
      </span>
    </Link>
  );
}
