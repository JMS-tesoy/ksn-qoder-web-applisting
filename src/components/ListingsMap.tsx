import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Compass,
  Heart,
  MapPin,
  Tag,
  type LucideIcon,
} from 'lucide-react';
import type { Listing } from '../types';
import { resolveListingPoint } from '../lib/geo';
import { MAP_TONES, type MapStyle } from '../lib/mapPalette';
import { styleKeyFor } from '../lib/mapStyles';
import { cn, formatArea, formatPeso, listingLocation } from '../lib/utils';
import { PROPERTY_DOT } from '../lib/property';
import { useFavorites } from '../context/FavoritesContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { PropertyImage } from './PropertyImage';
import { ListingsMapFallback } from './map/MapStaticFallback';

const MapCanvas = lazy(() =>
  import('./map/MapCanvas').then((module) => ({ default: module.MapCanvas })),
);

interface ListingsMapProps {
  listings: Listing[];
}

const MAP_STYLES: Array<{ value: MapStyle; label: string }> = [
  { value: 'terrain', label: 'Terrain' },
  { value: 'minimal', label: 'Minimal' },
];

function MapToggle({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-label-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        active
          ? 'border-primary/30 bg-primary-container text-primary'
          : 'border-outline-variant bg-surface-low/50 text-on-surface-variant hover:border-outline-variant hover:text-on-surface',
      )}
      onClick={onClick}
      type="button"
    >
      <Icon className="size-3" strokeWidth={1.9} />
      {label}
    </button>
  );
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

export function ListingsMap({ listings: allListings }: ListingsMapProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mapStyle, setMapStyle] = useState<MapStyle>('terrain');
  const [showPrices, setShowPrices] = useState(true);
  const [showTowns, setShowTowns] = useState(true);
  const [failed, setFailed] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { theme } = useTheme();
  const { showToast } = useToast();

  const listings = allListings;
  const points = useMemo(() => {
    const next = new Map<string, ReturnType<typeof resolveListingPoint>>();
    listings.forEach((listing) => next.set(listing.id, resolveListingPoint(listing)));
    return next;
  }, [listings]);

  const active = listings.find((listing) => listing.id === activeId) ?? listings[0];
  const tones = MAP_TONES[theme][mapStyle];
  if (!active) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-2xl border border-dashed border-outline-variant bg-surface-low p-8 text-center">
        <div>
          <p className="eyebrow text-on-surface-variant">No parcels to map</p>
          <p className="mt-2 text-body-md text-on-surface-variant">
            Adjust or clear your filters to see parcels on the map.
          </p>
        </div>
      </div>
    );
  }

  const saved = isFavorite(active.id);
  const styleKey = styleKeyFor(theme, mapStyle);

  const handleSave = () => {
    if (!toggleFavorite(active.id)) return;
    showToast(saved ? `${active.title} removed from Saved.` : `${active.title} saved.`);
  };

  return (
    <div className="animate-fade-in">
      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant px-3.5 py-3 sm:px-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-full bg-primary-container text-primary">
              <Compass className="size-3.5" strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-body-md font-bold text-on-surface">Island map</p>
              <p className="text-label-sm text-on-surface-variant">
                {listings.length} parcels plotted across Negros
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <label className="sr-only" htmlFor="map-style">
              Map style
            </label>
            <select
              className="h-8 cursor-pointer rounded-full border border-outline-variant bg-surface-low/50 pl-3 pr-7 text-label-sm font-bold text-on-surface-variant outline-none transition hover:border-outline-variant focus:border-primary"
              id="map-style"
              onChange={(event) => setMapStyle(event.target.value as MapStyle)}
              value={mapStyle}
            >
              {MAP_STYLES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <MapToggle
              active={showPrices}
              icon={Tag}
              label="Prices"
              onClick={() => setShowPrices((value) => !value)}
            />
            <MapToggle
              active={showTowns}
              icon={MapPin}
              label="Towns"
              onClick={() => setShowTowns((value) => !value)}
            />
          </div>
        </div>

        <div className="relative h-[540px] overflow-hidden sm:h-[600px] lg:h-[650px]">
          {failed ? (
            <ListingsMapFallback
              activeId={active.id}
              listings={listings}
              onSelect={setActiveId}
              showLabels={showPrices}
              showTowns={showTowns}
            />
          ) : (
            <Suspense fallback={<MapLoading />}>
              <MapCanvas
                activeId={active.id}
                ariaLabel="Map of Negros Oriental showing approximate parcel locations"
                fitInsets={{ top: 56, bottomMobile: 190, bottomDesktop: 96, side: 40 }}
                listings={listings}
                onFail={() => setFailed(true)}
                onSelect={setActiveId}
                points={points}
                showLabels={showPrices}
                showTowns={showTowns}
                styleKey={styleKey}
              />
            </Suspense>
          )}

          <div className="pointer-events-none absolute left-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-surface-low/85 px-2.5 py-1.5 text-label-sm font-bold uppercase text-primary">
            <span className="size-1.5 rounded-full bg-secondary" />
            Negros Island
          </div>

          {failed && (
            <div className="pointer-events-none absolute left-3 top-12 z-20 inline-flex items-center gap-1.5 rounded-full border border-secondary/40 bg-secondary-container px-2.5 py-1.5 text-label-sm font-semibold text-on-secondary-container">
              Map unavailable — showing illustration
            </div>
          )}

          <p className="pointer-events-none absolute bottom-3 right-3 z-10 hidden text-label-sm font-medium text-on-surface-variant sm:block">
            Approximate locations · not parcel boundaries
          </p>

          <section
            aria-live="polite"
            className="absolute inset-x-3 bottom-3 z-30 overflow-hidden rounded-2xl border border-white/70 bg-surface/95 p-2.5 sm:bottom-4 sm:left-4 sm:right-auto sm:w-[360px] sm:p-3"
          >
            <div className="flex gap-3">
              <Link
                className="relative h-[84px] w-[98px] shrink-0 overflow-hidden rounded-xl sm:h-[92px] sm:w-[112px]"
                to={`/listings/${active.slug}`}
              >
                <PropertyImage alt={active.title} sizes="112px" src={active.images[0]} />
              </Link>
              <div className="min-w-0 flex-1 py-0.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
                      <span className={cn('size-1.5 rounded-full', PROPERTY_DOT[active.propertyType])} />
                      {active.propertyType}
                    </p>
                    <Link
                      className="mt-1 block truncate font-display text-label-lg font-medium leading-tight text-on-surface transition hover:text-primary"
                      to={`/listings/${active.slug}`}
                    >
                      {active.title}
                    </Link>
                    <p className="mt-1 flex items-center gap-1 truncate text-label-sm text-on-surface-variant">
                      <MapPin className="size-2.5 shrink-0" strokeWidth={1.8} />
                      {listingLocation(active)}
                    </p>
                  </div>
                  <button
                    aria-label={saved ? `Remove ${active.title} from saved lots` : `Save ${active.title}`}
                    aria-pressed={saved}
                    className={cn(
                      "relative grid size-7 shrink-0 place-items-center rounded-full border transition-colors after:absolute after:-inset-2 after:content-['']",
                      saved
                        ? 'border-secondary/40 bg-secondary-container text-tertiary'
                        : 'border-outline-variant text-on-surface-variant hover:border-outline-variant hover:text-on-surface',
                    )}
                    onClick={handleSave}
                    type="button"
                  >
                    <Heart
                      className={cn('size-3.5', saved && 'fill-current')}
                      strokeWidth={1.9}
                    />
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-body-md font-bold text-primary">
                      {formatPeso(active.price)}
                    </p>
                    <p className="mt-0.5 text-label-sm font-medium text-on-surface-variant">
                      {formatArea(active.areaSqm)}
                    </p>
                  </div>
                  <Link
                    className="inline-flex items-center gap-1 text-label-sm font-bold text-primary transition hover:text-primary"
                    to={`/listings/${active.slug}`}
                  >
                    View parcel
                    <ChevronRight className="size-3" strokeWidth={2} />
                  </Link>
                </div>
              </div>
            </div>
          </section>

          <ul aria-label="Parcels on the map" className="sr-only">
            {listings.map((listing) => (
              <li key={listing.id}>
                <Link to={`/listings/${listing.slug}`}>
                  {listing.title}, {listingLocation(listing)}, {formatPeso(listing.price)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-label-md text-on-surface-variant">
        <p>Approximate locations only · pins mark town or barangay centers, not parcel boundaries.</p>
        <p className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-secondary" />
          No exact boundaries are shown
        </p>
      </div>
    </div>
  );
}
