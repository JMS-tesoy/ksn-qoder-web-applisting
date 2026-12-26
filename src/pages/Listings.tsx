import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Map as MapIcon,
  Rows3,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { locations } from '../data';
import { useListings } from '../context/ListingsContext';
import {
  MAX_PRICE,
  applyFilters,
  countActiveFilters,
  parseFilters,
  parseSort,
  parseView,
  SORT_OPTIONS,
  type ViewMode,
} from '../lib/filters';
import { cn, formatCompactPeso, formatNumber } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import type { Filters } from '../types';
import { buttonStyles, Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { FilterSidebar } from '../components/FilterSidebar';
import { ListingCard } from '../components/ListingCard';
import { ListingsMap } from '../components/ListingsMap';
import { ListingsSkeleton, MapViewSkeleton } from '../components/Skeletons';
import { TopographicLines } from '../components/TopographicLines';

export function Listings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { listings, averagePricePerSqm, status, error, retry } = useListings();
  const loading = status === 'loading';
  const [filtersOpen, setFiltersOpen] = useState(() => searchParams.get('filters') === '1');

  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const sort = parseSort(searchParams.get('sort'));
  const view = parseView(searchParams.get('view'));
  const results = useMemo(
    () => applyFilters(listings, filters, sort),
    [listings, filters, sort],
  );
  const filterKey = useMemo(() => JSON.stringify({ filters, sort }), [filters, sort]);

  const [queryDraft, setQueryDraft] = useState(filters.query);

  useEffect(() => {
    setQueryDraft(filters.query);
  }, [filters.query]);

  const updateParams = (mutate: (params: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    setSearchParams(next, { replace: true });
  };

  const closeFilters = () => {
    setFiltersOpen(false);
    if (searchParams.has('filters')) updateParams((params) => params.delete('filters'));
  };

  const commitFilters = (next: Filters) => {
    updateParams((params) => {
      if (next.query) params.set('q', next.query);
      else params.delete('q');

      if (next.cities.length) params.set('city', next.cities.join(','));
      else params.delete('city');

      if (next.types.length) params.set('type', next.types.join(','));
      else params.delete('type');

      if (next.maxPrice < MAX_PRICE) params.set('maxPrice', String(next.maxPrice));
      else params.delete('maxPrice');

      if (next.minArea > 0) params.set('area', String(next.minArea));
      else params.delete('area');
    });
  };

  const resetFilters = () => {
    setQueryDraft('');
    updateParams((params) => {
      ['q', 'city', 'type', 'maxPrice', 'area'].forEach((key) => params.delete(key));
    });
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    commitFilters({ ...filters, query: queryDraft.trim() });
  };

  const setSort = (value: string) => {
    updateParams((params) => {
      if (value === 'newest') params.delete('sort');
      else params.set('sort', value);
    });
  };

  const setView = (mode: ViewMode) => {
    updateParams((params) => {
      if (mode === 'grid') params.delete('view');
      else params.set('view', mode);
    });
  };

  const sideFilterCount =
    filters.cities.length +
    filters.types.length +
    (filters.maxPrice < MAX_PRICE ? 1 : 0) +
    (filters.minArea > 0 ? 1 : 0);

  const activeChips: Array<{ label: string; onRemove: () => void }> = [
    ...(filters.query
      ? [
          {
            label: `“${filters.query}”`,
            onRemove: () => {
              setQueryDraft('');
              commitFilters({ ...filters, query: '' });
            },
          },
        ]
      : []),
    ...filters.cities.map((city) => ({
      label: city,
      onRemove: () =>
        commitFilters({ ...filters, cities: filters.cities.filter((item) => item !== city) }),
    })),
    ...filters.types.map((type) => ({
      label: type,
      onRemove: () => commitFilters({ ...filters, types: filters.types.filter((item) => item !== type) }),
    })),
    ...(filters.maxPrice < MAX_PRICE
      ? [
          {
            label: `Up to ${formatCompactPeso(filters.maxPrice)}`,
            onRemove: () => commitFilters({ ...filters, maxPrice: MAX_PRICE }),
          },
        ]
      : []),
    ...(filters.minArea > 0
      ? [
          {
            label: `${formatNumber(filters.minArea)}+ m²`,
            onRemove: () => commitFilters({ ...filters, minArea: 0 }),
          },
        ]
      : []),
  ];

  const cityLabel = filters.cities.length === 1 ? filters.cities[0].replace(' City', '') : null;

  usePageTitle(cityLabel ? `Land in ${cityLabel}` : 'Land listings');

  return (
    <div>
      <section className="relative overflow-hidden border-b border-outline-variant bg-surface-container ">
        <TopographicLines className="absolute -right-40 -top-56 h-[700px] w-[700px] text-primary/[0.045] " />
        <div className="container-wide relative pb-6 pt-4 sm:pb-11 sm:pt-9">
          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-2 text-label-md font-medium text-on-surface-variant  lg:flex"
          >
            <Link className="transition hover:text-on-surface " to="/">
              Home
            </Link>
            <ChevronRight className="size-3" strokeWidth={1.8} />
            <span aria-current="page" className="text-on-surface-variant ">
              Listings
            </span>
          </nav>

          <div className="mt-0 flex flex-col gap-8 sm:mt-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow text-on-surface-variant ">The land collection · Q4 2026</p>
              <h1 className="mt-2 font-display text-headline-lg font-normal   text-on-surface  sm:mt-3 sm:text-display-lg">
                {cityLabel ? (
                  <>
                    Land in <span className="italic">{cityLabel}.</span>
                  </>
                ) : (
                  <>
                    Land across <span className="italic">Negros.</span>
                  </>
                )}
              </h1>
              <p className="mt-2.5 max-w-xl text-body-md leading-relaxed text-on-surface-variant  sm:mt-4 sm:text-body-md">
                Hand-walked parcels from the highlands to the shore. Filter by place, budget, and the
                kind of life you are imagining.
              </p>

              <form className="relative mt-4 max-w-[560px] sm:mt-6" onSubmit={handleSearch}>
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-on-surface-variant "
                  strokeWidth={1.8}
                />
                <label className="sr-only" htmlFor="listing-search">
                  Search land listings
                </label>
                <input
                  className="h-12 w-full rounded-xl border border-outline-variant bg-surface-low pl-11 pr-[112px] text-body-md font-medium text-on-surface  outline-none transition placeholder:text-on-surface-variant focus:border-primary focus:ring-4 focus:ring-primary/[0.06] "
                  id="listing-search"
                  onChange={(event) => setQueryDraft(event.target.value)}
                  placeholder="Search by title, barangay, or city"
                  type="text"
                  value={queryDraft}
                />
                {queryDraft && (
                  <button
                    aria-label="Clear search"
                    className="absolute right-[82px] top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-on-surface-variant transition after:absolute after:-inset-2 after:content-[''] hover:bg-surface-container hover:text-on-surface "
                    onClick={() => {
                      setQueryDraft('');
                      commitFilters({ ...filters, query: '' });
                    }}
                    type="button"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
                <button
                  className="absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full bg-primary px-4 text-label-md font-semibold text-on-primary transition hover:bg-primary/90 "
                  type="submit"
                >
                  Search
                </button>
              </form>
            </div>

            <div className="hidden shrink-0 items-stretch gap-6 pb-1 lg:flex">
              <div className="border-r border-outline-variant pr-6 ">
                <p className="font-display text-headline-lg leading-none  text-on-surface ">
                  {loading ? '—' : results.length}
                </p>
                <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Matching
                  <br />
                  parcels
                </p>
              </div>
              <div className="border-r border-outline-variant pr-6 ">
                <p className="font-display text-headline-lg leading-none  text-on-surface ">
                  {locations.length}
                </p>
                <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Cities
                  <br />
                  covered
                </p>
              </div>
              <div>
                <p className="font-display text-headline-lg leading-none  text-on-surface ">
                  ₱{formatNumber(averagePricePerSqm)}
                </p>
                <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Average
                  <br />
                  per m²
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-4 sm:py-9 lg:py-11">
        <div className="container-wide">
          <div
            className={cn(
              'grid gap-5 lg:gap-8',
              view === 'map'
                ? 'grid-cols-1'
                : 'lg:grid-cols-[276px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)]',
            )}
          >
            {view !== 'map' && (
              <aside className="hidden lg:block">
                <FilterSidebar
                  filters={filters}
                  onChange={commitFilters}
                  onReset={resetFilters}
                  resultCount={results.length}
                />
              </aside>
            )}

            <div className="min-w-0">
              <div className="sticky top-[calc(52px+env(safe-area-inset-top))] z-30 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-surface/95 px-4 py-2.5 backdrop-blur sm:-mx-8 sm:px-8 lg:static lg:z-auto lg:mx-0 lg:bg-transparent lg:px-0 lg:pb-4 lg:pt-0 lg:backdrop-blur-none">
                <div aria-live="polite">
                  <p className="text-body-md font-bold  text-on-surface ">
                    {loading
                      ? 'Gathering parcels…'
                      : `Showing ${results.length} of ${listings.length} parcels`}
                  </p>
                  <p className="mt-1 hidden text-label-md font-medium text-on-surface-variant  sm:block">
                    {loading ? 'Walking the island as we speak' : 'Verification status shown on every parcel'}
                  </p>
                </div>

                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
                  <button
                    className={cn(
                      buttonStyles('outline', 'sm'),
                      'gap-1.5 max-lg:bg-surface',
                      view === 'map' ? '' : 'lg:hidden',
                    )}
                    onClick={() => setFiltersOpen(true)}
                    type="button"
                  >
                    <SlidersHorizontal className="size-3.5" strokeWidth={1.8} />
                    Filters
                    {sideFilterCount > 0 && (
                      <span className="grid size-4 place-items-center rounded-full bg-primary text-label-sm font-bold text-on-primary ">
                        {sideFilterCount}
                      </span>
                    )}
                  </button>

                  <div className="relative min-w-[118px] flex-1 sm:flex-none">
                    <label className="sr-only" htmlFor="sort-listings">
                      Sort listings
                    </label>
                    <select
                      className="h-9 w-full cursor-pointer appearance-none rounded-full border border-outline-variant bg-surface pl-3.5 pr-8 text-label-md font-semibold text-on-surface-variant outline-none transition hover:border-outline-variant focus:border-primary sm:w-auto lg:bg-transparent "
                      id="sort-listings"
                      onChange={(event) => setSort(event.target.value)}
                      value={sort}
                    >
                      {SORT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3 -translate-y-1/2 text-on-surface-variant " />
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-outline-variant bg-surface p-1 lg:bg-transparent">
                    <button
                      aria-label="Grid view"
                      aria-pressed={view === 'grid'}
                      className={cn(
 'grid size-7 place-items-center rounded-full transition-colors',
                        view === 'grid'
                          ? 'bg-primary text-on-primary '
                          : 'text-on-surface-variant hover:text-on-surface ',
                      )}
                      onClick={() => setView('grid')}
                      type="button"
                    >
                      <LayoutGrid className="size-3.5" strokeWidth={1.8} />
                    </button>
                    <button
                      aria-label="List view"
                      aria-pressed={view === 'list'}
                      className={cn(
 'grid size-7 place-items-center rounded-full transition-colors',
                        view === 'list'
                          ? 'bg-primary text-on-primary '
                          : 'text-on-surface-variant hover:text-on-surface ',
                      )}
                      onClick={() => setView('list')}
                      type="button"
                    >
                      <Rows3 className="size-3.5" strokeWidth={1.8} />
                    </button>
                    <button
                      aria-label="Map view"
                      aria-pressed={view === 'map'}
                      className={cn(
 'grid size-7 place-items-center rounded-full transition-colors',
                        view === 'map'
                          ? 'bg-primary text-on-primary '
                          : 'text-on-surface-variant hover:text-on-surface ',
                      )}
                      onClick={() => setView('map')}
                      type="button"
                    >
                      <MapIcon className="size-3.5" strokeWidth={1.8} />
                    </button>
                  </div>
                </div>
              </div>

              {activeChips.length > 0 && (
                <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                  {activeChips.map((chip) => (
                    <button
                      className="group inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low py-1.5 pl-2.5 pr-2 text-label-md font-semibold text-on-surface-variant transition hover:border-secondary/40 hover:text-tertiary max-lg:border-transparent max-lg:bg-primary-container max-lg:text-on-primary-container"
                      key={chip.label}
                      onClick={chip.onRemove}
                      type="button"
                    >
                      {chip.label}
                      <span className="grid size-4 place-items-center rounded-full bg-surface-container transition group-hover:bg-secondary-container ">
                        <X className="size-2.5" />
                      </span>
                    </button>
                  ))}
                  <button
                    className="ml-1 text-label-md font-semibold text-on-surface-variant underline decoration-outline/40 underline-offset-2 transition hover:text-tertiary "
                    onClick={resetFilters}
                    type="button"
                  >
                    Clear all
                  </button>
                </div>
              )}

              <div className="mt-6" aria-busy={loading}>
                {loading ? (
                  view === 'map' ? (
                    <MapViewSkeleton />
                  ) : (
                    <ListingsSkeleton count={6} variant={view === 'list' ? 'list' : 'grid'} />
                  )
                ) : status === 'error' ? (
                  <div className="rounded-2xl border border-outline-variant bg-surface-low p-8 text-center">
                    <p className="font-display text-headline-sm text-on-surface">
                      We couldn&apos;t load listings.
                    </p>
                    <p className="mt-2 text-body-md text-on-surface-variant">
                      {error ?? 'Please try again.'}
                    </p>
                    <Button className="mt-4" onClick={retry}>
                      Try again
                    </Button>
                  </div>
                ) : results.length === 0 ? (
                  <EmptyState
                    action={
                      <Button onClick={resetFilters}>
                        Clear all filters
                        <X className="size-3.5" />
                      </Button>
                    }
                    description="No parcels at this exact combination of place, budget, and area. Try widening the budget or removing a filter."
                    eyebrow="Nothing in this corner yet"
                    title="No parcels match — yet."
                    variant="search"
                  />
                ) : view === 'map' ? (
                  <ListingsMap filterKey={filterKey} listings={results} />
                ) : view === 'grid' ? (
                  <div
                    className="grid animate-fade-in grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3"
                    key={searchParams.toString()}
                  >
                    {results.map((listing, index) => (
                      <ListingCard key={listing.id} listing={listing} priority={index < 3} />
                    ))}
                  </div>
                ) : (
                  <div
                    className="animate-fade-in space-y-4"
                    key={searchParams.toString()}
                  >
                    {results.map((listing, index) => (
                      <ListingCard key={listing.id} listing={listing} priority={index < 3} variant="list" />
                    ))}
                  </div>
                )}
              </div>

              {!loading && results.length > 0 && (
                <div className="mt-9 flex flex-col items-center justify-between gap-4 rounded-2xl border border-dashed border-outline-variant px-5 py-5 text-center max-lg:bg-surface  sm:flex-row sm:text-left">
                  <p className="max-w-md text-body-md leading-relaxed text-on-surface-variant ">
                    <span className="font-bold text-on-surface ">
                      {countActiveFilters(filters) > 0 ? 'Not quite the one?' : 'See something you like?'}
                    </span>{' '}
                    Save parcels and compare the island at your own pace.
                  </p>
                  <Link className={buttonStyles('outline', 'sm')} to="/favorites">
                    View saved lots
                    <ChevronRight className="size-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <Dialog
        ariaLabel="Property filters"
        onClose={closeFilters}
        open={filtersOpen}
        overlayClassName={cn('z-[80]', view === 'map' ? '' : 'lg:hidden')}
        panelClassName="absolute inset-y-0 right-0 w-[92%] max-w-[390px] overflow-y-auto bg-surface-container no-scrollbar max-lg:inset-x-0 max-lg:top-auto max-lg:bottom-0 max-lg:max-h-[92dvh] max-lg:w-full max-lg:max-w-none max-lg:rounded-t-3xl max-lg:border-t max-lg:border-outline-variant max-lg:bg-surface max-lg:shadow-sheet max-lg:animate-sheet-up lg:animate-slide-in-right"
      >
        <FilterSidebar
          filters={filters}
          mobile
          onApply={closeFilters}
          onChange={commitFilters}
          onClose={closeFilters}
          onReset={resetFilters}
          resultCount={results.length}
        />
      </Dialog>
    </div>
  );
}
