import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

interface LogoProps {
  inverted?: boolean;
  className?: string;
}

const LOGO_SRC = '/images/brand/ksn-property-finder-logo.png';

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-black/10',
        className,
      )}
    >
      <img
        alt=""
        aria-hidden="true"
        className="size-full object-cover"
        decoding="async"
        height={200}
        src={LOGO_SRC}
        width={200}
      />
    </span>
  );
}

export function Logo({ inverted = false, className }: LogoProps) {
  return (
    <Link
      aria-label="KSN Property Finder home"
      className={cn('group inline-flex items-center gap-3', className)}
      to="/"
    >
      <BrandMark />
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
            'mt-1 text-label-sm font-semibold uppercase leading-none',
            inverted ? 'text-white/60' : 'text-on-surface-variant',
          )}
        >
          Property Finder
        </span>
      </span>
    </Link>
  );
}
