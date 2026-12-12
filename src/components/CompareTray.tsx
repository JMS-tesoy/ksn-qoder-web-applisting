import { Link, useLocation } from 'react-router-dom';
import { Scale, X } from 'lucide-react';
import { listings } from '../data';
import { useCompare } from '../context/CompareContext';
import { cn } from '../lib/utils';
import { buttonStyles } from './Button';

export function CompareTray() {
  const { compareIds, maxCompare, clearCompare } = useCompare();
  const { pathname } = useLocation();
  const selected = compareIds
    .map((id) => listings.find((listing) => listing.id === id))
    .filter((listing): listing is (typeof listings)[number] => Boolean(listing));

  if (selected.length === 0 || pathname === '/compare') return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 lg:bottom-5">
      <div className="pointer-events-auto flex w-full max-w-2xl items-center gap-2.5 rounded-2xl border border-ink/10 bg-white/95 p-2.5 shadow-lift backdrop-blur-xl animate-fade-up dark:border-white/10 dark:bg-night-card/95 sm:gap-3 sm:p-3">
        <div className="flex shrink-0 -space-x-2.5">
          {selected.map((listing) => (
            <img
              alt=""
              className="size-9 rounded-full border-2 border-white object-cover shadow-sm dark:border-night-card"
              key={listing.id}
              src={listing.images[0]}
            />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-bold text-ink dark:text-canvas">
            {selected.length} of {maxCompare} selected
          </p>
          <p className="mt-0.5 hidden truncate text-[9px] text-ink/40 dark:text-canvas/35 sm:block">
            {selected.map((listing) => listing.title).join(' · ')}
          </p>
        </div>
        <button
          aria-label="Clear comparison"
          className="grid size-8 shrink-0 place-items-center rounded-full text-ink/40 transition hover:bg-ink/5 hover:text-ink dark:text-canvas/35 dark:hover:bg-white/5 dark:hover:text-canvas"
          onClick={clearCompare}
          type="button"
        >
          <X className="size-3.5" strokeWidth={1.9} />
        </button>
        <Link className={cn(buttonStyles('primary', 'sm'), 'shrink-0')} to="/compare">
          <Scale className="size-3.5" strokeWidth={1.9} />
          Compare
        </Link>
      </div>
    </div>
  );
}
