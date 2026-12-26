import { Link, useLocation } from 'react-router-dom';
import { Scale, X } from 'lucide-react';
import { useListings } from '../context/ListingsContext';
import { useCompare } from '../context/CompareContext';
import { cn } from '../lib/utils';
import { imageSrcSet } from '../lib/images';
import { buttonStyles } from './Button';
import { IconButton } from './IconButton';

export function CompareTray() {
  const { listings } = useListings();
  const { compareIds, maxCompare, clearCompare } = useCompare();
  const { pathname } = useLocation();
  const selected = compareIds
    .map((id) => listings.find((listing) => listing.id === id))
    .filter((listing): listing is (typeof listings)[number] => Boolean(listing));

  if (selected.length === 0 || pathname === '/compare') return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--mobile-dock-stack)+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 lg:bottom-5">
      <div className="pointer-events-auto flex w-full max-w-2xl items-center gap-2.5 rounded-2xl border border-outline-variant bg-surface p-2.5 shadow-dock animate-fade-in sm:gap-3 sm:p-3">
        <div className="hidden shrink-0 -space-x-2.5 sm:flex">
          {selected.map((listing) => (
            <img
              alt=""
              className="size-9 rounded-full border-2 border-surface object-cover"
              key={listing.id}
              sizes="36px"
              src={listing.images[0]}
              srcSet={imageSrcSet(listing.images[0])}
            />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-label-lg font-semibold text-on-surface">
            {selected.length} of {maxCompare}
            <span className="sr-only sm:not-sr-only sm:inline"> selected</span>
          </p>
          <p className="mt-0.5 hidden truncate text-label-md text-on-surface-variant sm:block">
            {selected.map((listing) => listing.title).join(' · ')}
          </p>
        </div>
        <IconButton label="Clear comparison" onClick={clearCompare}>
          <X className="size-4" strokeWidth={1.9} />
        </IconButton>
        <Link className={cn(buttonStyles('primary', 'sm'), 'shrink-0')} to="/compare">
          <Scale className="size-3.5" strokeWidth={1.9} />
          Compare
        </Link>
      </div>
    </div>
  );
}
