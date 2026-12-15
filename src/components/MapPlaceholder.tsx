import { lazy, Suspense, useMemo, useState } from 'react';
import { MapPin, Maximize2, X } from 'lucide-react';
import type { Listing } from '../types';
import { listingLocation } from '../lib/utils';
import { resolveListingPoint } from '../lib/geo';
import { styleKeyFor } from '../lib/mapStyles';
import { useTheme } from '../context/ThemeContext';
import { Dialog } from './Dialog';
import { DetailMapFallback } from './map/MapStaticFallback';

const MapCanvas = lazy(() =>
  import('./map/MapCanvas').then((module) => ({ default: module.MapCanvas })),
);

interface MapPlaceholderProps {
  listing: Listing;
}

function MapLoading() {
  return (
    <div
      aria-label="Loading map"
      className="absolute inset-0 grid place-items-center bg-surface-container"
      role="status"
    >
      <div className="flex items-center gap-2 rounded-full border border-outline-variant bg-surface/90 px-3.5 py-2 text-label-sm font-semibold text-on-surface-variant shadow-soft">
        <span className="size-2 animate-pulse rounded-full bg-primary" />
        Loading map…
      </div>
    </div>
  );
}

export function MapPlaceholder({ listing }: MapPlaceholderProps) {
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);

  const point = useMemo(() => resolveListingPoint(listing), [listing]);
  const points = useMemo(() => new Map([[listing.id, point]]), [listing.id, point]);
  const listings = useMemo(() => [listing], [listing]);
  const styleKey = styleKeyFor(theme, 'terrain');

  return (
    <div>
      <div
        aria-label={`Approximate location of ${listing.title} in ${listingLocation(listing)}`}
        className="relative h-[310px] overflow-hidden rounded-3xl border border-outline-variant bg-surface-container sm:h-[370px]"
      >
        {failed ? (
          <DetailMapFallback listing={listing} />
        ) : (
          <Suspense fallback={<MapLoading />}>
            <MapCanvas
              activeId={listing.id}
              ariaLabel={`Map showing the approximate location of ${listing.title} near ${listingLocation(listing)}`}
              fitInsets={{ top: 56, bottomMobile: 92, bottomDesktop: 76, side: 36 }}
              listings={listings}
              onFail={() => setFailed(true)}
              points={points}
              showLabels
              showTowns
              styleKey={styleKey}
            />
          </Suspense>
        )}

        <div className="pointer-events-none absolute left-3.5 top-3.5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-surface/85 px-2.5 py-1.5 text-label-sm font-semibold text-on-surface-variant">
          <MapPin className="size-3" strokeWidth={1.9} />
          Approximate location
        </div>

        {failed && (
          <div className="pointer-events-none absolute left-3.5 top-12 z-20 inline-flex items-center gap-1.5 rounded-full border border-secondary/40 bg-secondary-container px-2.5 py-1.5 text-label-sm font-semibold text-on-secondary-container">
            Map unavailable — showing illustration
          </div>
        )}

        <div className="absolute inset-x-3.5 bottom-3.5 z-20 flex items-end justify-between gap-3">
          <div className="inline-flex min-w-0 items-center gap-2 rounded-xl border border-white/60 bg-surface-low/90 px-3 py-2">
            <MapPin className="size-3.5 shrink-0 text-tertiary" strokeWidth={1.9} />
            <div className="min-w-0">
              <p className="truncate text-label-sm font-bold text-on-surface">
                {listingLocation(listing)}
              </p>
              <p className="mt-0.5 truncate text-label-sm text-on-surface-variant">
                {listing.province}
              </p>
            </div>
          </div>
          <button
            aria-label="Expand map"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-white/60 bg-surface-low/90 text-on-surface-variant shadow-soft transition hover:bg-surface-low hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            onClick={() => setExpanded(true)}
            type="button"
          >
            <Maximize2 className="size-4" strokeWidth={1.9} />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-label-md text-on-surface-variant">
        <p>{point.label}</p>
        <p className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-secondary" />
          Not parcel boundaries
        </p>
      </div>

      <Dialog
        ariaLabel={`Expanded map for ${listing.title}`}
        onClose={() => setExpanded(false)}
        open={expanded}
        overlayClassName="sm:items-center sm:p-6"
        panelClassName="relative flex h-[100dvh] w-full flex-col overflow-hidden border border-outline-variant bg-surface outline-none sm:h-[85dvh] sm:max-w-4xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-outline-variant px-5 py-4">
          <div className="min-w-0">
            <p className="eyebrow text-on-surface-variant">Location map</p>
            <h2 className="mt-1.5 truncate font-display text-headline-sm leading-tight text-on-surface">
              {listing.title}
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-label-md text-on-surface-variant">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" strokeWidth={1.9} />
                {listingLocation(listing)}, {listing.province}
              </span>
              <span className="hidden sm:inline">·</span>
              <span>{point.label}</span>
            </p>
          </div>
          <button
            aria-label="Close map"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            onClick={() => setExpanded(false)}
            type="button"
          >
            <X className="size-4" strokeWidth={1.9} />
          </button>
        </div>

        <div className="relative min-h-0 flex-1">
          <div className="absolute inset-0">
            {failed ? (
              <>
                <DetailMapFallback listing={listing} />
                <div className="pointer-events-none absolute left-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-secondary/40 bg-secondary-container px-2.5 py-1.5 text-label-sm font-semibold text-on-secondary-container">
                  Map unavailable — showing illustration
                </div>
              </>
            ) : (
              <Suspense fallback={<MapLoading />}>
                <MapCanvas
                  activeId={listing.id}
                  ariaLabel={`Expanded map showing the approximate location of ${listing.title}`}
                  fitInsets={{ top: 56, bottomMobile: 56, bottomDesktop: 56, side: 48 }}
                  listings={listings}
                  onFail={() => setFailed(true)}
                  points={points}
                  showLabels
                  showTowns
                  styleKey={styleKey}
                />
              </Suspense>
            )}
          </div>
        </div>
      </Dialog>
    </div>
  );
}
