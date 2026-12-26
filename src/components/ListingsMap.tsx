import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  LocateFixed,
  Search,
  Tag,
  X,
  MapPin,
  type LucideIcon,
} from 'lucide-react';
import type { Listing } from '../types';
import {
  filterListingsByBounds,
  resolveListingPoint,
  type Bounds,
} from '../lib/geo';
import type { MapStyle } from '../lib/mapPalette';
import { styleKeyFor } from '../lib/mapStyles';
import { cn, formatPeso, listingLocation } from '../lib/utils';
import { useTheme } from '../context/ThemeContext';
import { MapParcelCard, MapParcelPanel } from './map/MapListPanel';
import { ListingsMapFallback } from './map/MapStaticFallback';

const MapCanvas = lazy(() =>
  import('./map/MapCanvas').then((module) => ({ default: module.MapCanvas })),
);

interface ListingsMapProps {
  listings: Listing[];
  filterKey?: string;
}

const MAP_STYLES: Array<{ value: MapStyle; label: string }> = [
  { value: 'terrain', label: 'Terrain' },
  { value: 'minimal', label: 'Minimal' },
];

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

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
          ? 'border-primary/30 bg-primary-container text-primary max-lg:border-primary max-lg:bg-primary max-lg:text-on-primary'
          : 'border-outline-variant bg-surface-low/50 text-on-surface-variant hover:border-outline-variant hover:text-on-surface max-lg:bg-surface',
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

function parcelCountLabel(count: number) {
  return `${count} ${count === 1 ? 'parcel' : 'parcels'}`;
}

export function ListingsMap({ listings: allListings, filterKey = '' }: ListingsMapProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mapStyle, setMapStyle] = useState<MapStyle>('terrain');
  const [showPrices, setShowPrices] = useState(true);
  const [showTowns, setShowTowns] = useState(true);
  const [failed, setFailed] = useState(false);
  const [areaBounds, setAreaBounds] = useState<Bounds | null>(null);
  const [viewportBounds, setViewportBounds] = useState<Bounds | null>(null);
  const [movedSinceFit, setMovedSinceFit] = useState(false);
  const [fitNonce, setFitNonce] = useState(0);
  const [focusTarget, setFocusTarget] = useState<{ id: string; nonce: number } | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const { theme } = useTheme();

  const listRef = useRef<HTMLDivElement>(null);
  const sheetListRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const focusNonceRef = useRef(0);
  const lastFilterKeyRef = useRef(filterKey);
  const programmaticScrollRef = useRef(false);
  const programmaticScrollTimerRef = useRef(0);
  const carouselTimerRef = useRef(0);
  const activeIdRef = useRef<string | null>(null);

  const listings = allListings;
  const points = useMemo(() => {
    const next = new Map<string, ReturnType<typeof resolveListingPoint>>();
    listings.forEach((listing) => next.set(listing.id, resolveListingPoint(listing)));
    return next;
  }, [listings]);

  const visible = useMemo(
    () => (areaBounds ? filterListingsByBounds(listings, points, areaBounds) : listings),
    [areaBounds, listings, points],
  );

  const active = visible.find((listing) => listing.id === activeId) ?? visible[0] ?? null;
  const activeResolvedId = active?.id ?? null;
  activeIdRef.current = activeResolvedId;

  useEffect(() => {
    if (activeId && !visible.some((listing) => listing.id === activeId)) {
      setActiveId(null);
    }
  }, [activeId, visible]);

  useEffect(() => {
    if (lastFilterKeyRef.current === filterKey) return;
    lastFilterKeyRef.current = filterKey;
    setAreaBounds(null);
    setMovedSinceFit(false);
    setViewportBounds(null);
    setSheetExpanded(false);
  }, [filterKey]);

  useEffect(
    () => () => {
      window.clearTimeout(programmaticScrollTimerRef.current);
      window.clearTimeout(carouselTimerRef.current);
    },
    [],
  );

  const handleCardSelect = useCallback((id: string) => {
    setActiveId(id);
    focusNonceRef.current += 1;
    setFocusTarget({ id, nonce: focusNonceRef.current });
    setSheetExpanded(false);
  }, []);

  const handleMapSelect = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const scrollCardIntoView = useCallback(
    (id: string) => {
      const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
      const selector = `[data-parcel-id="${id}"]`;
      const desktop = window.matchMedia('(min-width: 1024px)').matches;

      const scrollRows = (container: HTMLDivElement | null) => {
        const row = container?.querySelector<HTMLElement>(selector);
        if (!container || !row) return;
        const top = row.offsetTop;
        if (
          top < container.scrollTop ||
          top + row.offsetHeight > container.scrollTop + container.clientHeight
        ) {
          container.scrollTo({
            top: top - (container.clientHeight - row.offsetHeight) / 2,
            behavior,
          });
        }
      };

      if (desktop) {
        scrollRows(listRef.current);
        return;
      }
      if (sheetExpanded) {
        scrollRows(sheetListRef.current);
        return;
      }
      const container = carouselRef.current;
      const card = container?.querySelector<HTMLElement>(selector);
      if (!container || !card) return;
      programmaticScrollRef.current = true;
      window.clearTimeout(programmaticScrollTimerRef.current);
      programmaticScrollTimerRef.current = window.setTimeout(() => {
        programmaticScrollRef.current = false;
      }, 500);
      container.scrollTo({
        left: card.offsetLeft - (container.clientWidth - card.offsetWidth) / 2,
        behavior,
      });
    },
    [sheetExpanded],
  );

  useEffect(() => {
    if (!activeResolvedId) return;
    const raf = requestAnimationFrame(() => scrollCardIntoView(activeResolvedId));
    return () => cancelAnimationFrame(raf);
  }, [activeResolvedId, sheetExpanded, scrollCardIntoView]);

  const handleCarouselScroll = () => {
    if (programmaticScrollRef.current) return;
    window.clearTimeout(carouselTimerRef.current);
    carouselTimerRef.current = window.setTimeout(() => {
      const container = carouselRef.current;
      if (!container) return;
      const cards = Array.from(container.querySelectorAll<HTMLElement>('[data-parcel-id]'));
      if (cards.length === 0) return;
      const center = container.scrollLeft + container.clientWidth / 2;
      let bestId: string | null = null;
      let bestDistance = Infinity;
      cards.forEach((card) => {
        const distance = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestId = card.dataset.parcelId ?? null;
        }
      });
      if (bestId && bestId !== activeIdRef.current) handleCardSelect(bestId);
    }, 140);
  };

  const handleViewportChange = (bounds: Bounds, source: 'user' | 'auto') => {
    setViewportBounds(bounds);
    if (source === 'user') setMovedSinceFit(true);
  };

  const handleSearchArea = () => {
    if (!viewportBounds) return;
    setAreaBounds(viewportBounds);
    setMovedSinceFit(false);
  };

  const handleClearArea = () => {
    setAreaBounds(null);
    setViewportBounds(null);
    setMovedSinceFit(false);
    if (!failed) setFitNonce((value) => value + 1);
  };

  const handleFit = () => {
    setMovedSinceFit(false);
    if (!failed) setFitNonce((value) => value + 1);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    if (sheetExpanded) {
      setSheetExpanded(false);
      return;
    }
    if (activeId) setActiveId(null);
  };

  if (listings.length === 0) {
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

  const styleKey = styleKeyFor(theme, mapStyle);
  const areaEmpty = areaBounds !== null && visible.length === 0;
  const listEmptyMessage = areaEmpty
    ? 'No parcels in this map area. Clear the area search to see all parcels.'
    : 'No parcels match these filters.';

  return (
    <div className="animate-fade-in" onKeyDown={handleKeyDown}>
      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low lg:flex lg:h-[calc(100dvh-112px)] lg:max-h-[860px] lg:min-h-[560px] lg:flex-col">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-outline-variant bg-surface px-3.5 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-container text-primary max-lg:size-10 max-lg:rounded-xl max-lg:text-on-primary-container">
              <Compass className="size-3.5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <p className="text-body-md font-bold text-on-surface max-lg:text-headline-sm max-lg:font-semibold">Island map</p>
              <p className="truncate text-label-sm text-on-surface-variant max-lg:text-label-md max-lg:font-medium">
                {areaBounds
                  ? 'Filtered to the area you searched'
                  : `${parcelCountLabel(listings.length)} plotted across Negros`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div
              aria-label="Map style"
              className="flex items-center gap-0.5 rounded-full border border-outline-variant p-1 max-lg:bg-surface"
              role="group"
            >
              {MAP_STYLES.map((option) => (
                <button
                  aria-pressed={mapStyle === option.value}
                  className={cn(
                    'h-8 rounded-full px-3 text-label-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                    mapStyle === option.value
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface',
                  )}
                  key={option.value}
                  onClick={() => setMapStyle(option.value)}
                  type="button"
                >
                  {option.label}
                </button>
              ))}
            </div>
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
            <button
              aria-label="Fit map to parcels"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low/50 px-2.5 text-label-sm font-bold text-on-surface-variant transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 max-lg:bg-surface"
              disabled={failed}
              onClick={handleFit}
              type="button"
            >
              <LocateFixed className="size-3" strokeWidth={1.9} />
              <span className="hidden sm:inline">Fit</span>
            </button>
          </div>
        </div>

        {areaBounds && (
          <div className="flex items-center justify-between gap-2 border-b border-outline-variant bg-primary-container/40 px-3.5 py-2 sm:px-4">
            <p className="text-label-sm font-bold text-primary">
              In this map area · {parcelCountLabel(visible.length)}
            </p>
            <button
              className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-label-sm font-bold text-primary transition hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              onClick={handleClearArea}
              type="button"
            >
              Clear area
              <X className="size-3" strokeWidth={2.2} />
            </button>
          </div>
        )}

        <div className="relative lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(300px,340px)_minmax(0,1fr)]">
          <aside
            aria-label="Parcels on the map"
            className="hidden min-h-0 flex-col border-r border-outline-variant bg-surface lg:flex"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-outline-variant px-4 py-2.5">
              <p className="text-label-sm font-bold uppercase tracking-wide text-on-surface-variant">
                {areaBounds ? 'Parcels in this area' : 'Matching parcels'}
              </p>
              <span className="text-label-sm font-semibold text-on-surface-variant">
                {visible.length}
              </span>
            </div>
            <MapParcelPanel
              activeId={activeResolvedId}
              className="min-h-0 flex-1"
              emptyMessage={listEmptyMessage}
              listings={visible}
              onSelect={handleCardSelect}
              ref={listRef}
            />
          </aside>

          <div className="relative h-[calc(100dvh-350px)] min-h-[300px] lg:h-auto lg:min-h-0">
            {failed ? (
              <ListingsMapFallback
                activeId={activeResolvedId}
                listings={visible}
                onSelect={handleMapSelect}
                showLabels={showPrices}
                showTowns={showTowns}
              />
            ) : (
              <Suspense fallback={<MapLoading />}>
                <MapCanvas
                  activeId={activeResolvedId}
                  ariaLabel="Map of Negros Oriental showing approximate parcel locations"
                  autoFitKey={filterKey || undefined}
                  fitInsets={{ top: 56, bottomMobile: 236, bottomDesktop: 96, side: 40 }}
                  fitSignal={fitNonce}
                  focusTarget={focusTarget}
                  listings={visible}
                  onFail={() => setFailed(true)}
                  onSelect={handleMapSelect}
                  onViewportChange={handleViewportChange}
                  points={points}
                  showLabels={showPrices}
                  showTowns={showTowns}
                  styleKey={styleKey}
                />
              </Suspense>
            )}

            <div className="pointer-events-none absolute left-3 top-3 z-20 hidden items-center gap-1.5 rounded-full border border-white/60 bg-surface-low/85 px-2.5 py-1.5 text-label-sm font-bold uppercase text-primary sm:inline-flex">
              <span className="size-1.5 rounded-full bg-secondary" />
              Negros Island
            </div>

            {failed && (
              <div className="pointer-events-none absolute left-3 top-12 z-20 inline-flex items-center gap-1.5 rounded-full border border-secondary/40 bg-secondary-container px-2.5 py-1.5 text-label-sm font-semibold text-on-secondary-container">
                Map unavailable — showing illustration
              </div>
            )}

            {!failed && !areaBounds && movedSinceFit && viewportBounds && (
              <button
                className="absolute left-1/2 top-3 z-30 inline-flex min-h-9 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-primary/20 bg-surface px-3.5 text-label-md font-bold text-primary shadow-card transition hover:bg-surface-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                onClick={handleSearchArea}
                type="button"
              >
                <Search className="size-3.5" strokeWidth={2} />
                Search this area
              </button>
            )}

            {areaEmpty && (
              <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center p-4">
                <div className="pointer-events-auto max-w-xs rounded-2xl border border-outline-variant bg-surface/95 p-5 text-center shadow-soft">
                  <p className="font-display text-label-lg font-medium text-on-surface">
                    No parcels in this map area
                  </p>
                  <p className="mt-1 text-label-sm text-on-surface-variant">
                    Widen the map or clear the area search to see all{' '}
                    {parcelCountLabel(listings.length)}.
                  </p>
                  <div className="mt-3 flex justify-center gap-2">
                    <button
                      className="inline-flex min-h-9 items-center rounded-full bg-primary px-3.5 text-label-sm font-bold text-on-primary transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      onClick={handleClearArea}
                      type="button"
                    >
                      Clear area &amp; fit
                    </button>
                  </div>
                </div>
              </div>
            )}

            <p className="pointer-events-none absolute bottom-3 right-3 z-10 hidden text-label-sm font-medium text-on-surface-variant lg:block">
              Approximate locations · not parcel boundaries
            </p>

            <div
              className={cn(
                'absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-3xl border-t border-outline-variant bg-surface/95 shadow-card backdrop-blur lg:hidden',
                sheetExpanded ? 'h-[calc(100%-56px)]' : '',
              )}
            >
              <button
                aria-controls="map-parcel-sheet"
                aria-expanded={sheetExpanded}
                className="relative flex min-h-11 w-full shrink-0 items-center justify-between gap-3 px-4 pb-1.5 pt-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                onClick={() => setSheetExpanded((value) => !value)}
                type="button"
              >
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 top-1.5 h-1 w-9 -translate-x-1/2 rounded-full bg-outline-variant"
                />
                <span className="truncate text-label-sm font-bold text-on-surface">
                  {visible.length === 0 ? 'No parcels here' : parcelCountLabel(visible.length)}
                  {active && (
                    <span className="font-medium text-on-surface-variant">
                      {' '}
                      · {active.city}
                    </span>
                  )}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-label-sm font-bold text-primary">
                  {sheetExpanded ? 'Map' : 'All parcels'}
                  {sheetExpanded ? (
                    <ChevronDown className="size-3.5" strokeWidth={2} />
                  ) : (
                    <ChevronUp className="size-3.5" strokeWidth={2} />
                  )}
                </span>
              </button>

              {sheetExpanded ? (
                <div className="flex min-h-0 flex-1 flex-col pb-[env(safe-area-inset-bottom)]" id="map-parcel-sheet">
                  <MapParcelPanel
                    activeId={activeResolvedId}
                    className="min-h-0 flex-1"
                    emptyMessage={listEmptyMessage}
                    listings={visible}
                    onSelect={handleCardSelect}
                    ref={sheetListRef}
                  />
                </div>
              ) : (
                <div
                  className="no-scrollbar relative flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-1"
                  id="map-parcel-sheet"
                  onScroll={handleCarouselScroll}
                  ref={carouselRef}
                >
                  {visible.length === 0 ? (
                    <p className="w-full py-3 text-center text-label-md text-on-surface-variant">
                      {listEmptyMessage}
                    </p>
                  ) : (
                    visible.map((listing) => (
                      <MapParcelCard
                        active={listing.id === activeResolvedId}
                        className="w-[82%] shrink-0 snap-center"
                        key={listing.id}
                        listing={listing}
                        onSelect={handleCardSelect}
                      />
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-label-md text-on-surface-variant">
        <p>Approximate locations only · pins mark town or barangay centers, not parcel boundaries.</p>
        <p className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-secondary" />
          No exact boundaries are shown
        </p>
      </div>

      <p aria-live="polite" className="sr-only">
        Showing {visible.length} of {listings.length} parcels on the map.
        {active ? ` Selected ${active.title}, ${listingLocation(active)}, ${formatPeso(active.price)}.` : ''}
      </p>

      <ul aria-label="Parcels on the map" className="sr-only">
        {visible.map((listing) => (
          <li key={listing.id}>
            <Link to={`/listings/${listing.slug}`}>
              {listing.title}, {listingLocation(listing)}, {formatPeso(listing.price)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
