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
import { averagePricePerSqm, listings, locations } from '../data';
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
import { EmptyState } from '../components/EmptyState';
import { FilterSidebar } from '../components/FilterSidebar';
import { ListingCard } from '../components/ListingCard';
import { ListingsMap } from '../components/ListingsMap';
import { ListingsSkeleton, MapViewSkeleton } from '../components/Skeletons';
import { TopographicLines } from '../components/TopographicLines';

export function Listings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const sort = parseSort(searchParams.get('sort'));
  const view = parseView(searchParams.get('view'));
  const results = useMemo(() => applyFilters(listings, filters, sort), [filters, sort]);

  const [queryDraft, setQueryDraft] = useState(filters.query);

  useEffect(() => {
    setQueryDraft(filters.query);
  }, [filters.query]);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 560);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!filtersOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFiltersOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [filtersOpen]);

  const updateParams = (mutate: (params: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    setSearchParams(next, { replace: true });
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
      <section className="relative overflow-hidden border-b border-ink/[0.06] bg-canvas dark:border-white/[0.06] dark:bg-night">
        <TopographicLines className="absolute -right-40 -top-56 h-[700px] w-[700px] text-forest/[0.045] dark:text-white/[0.03]" />
        <div className="container-wide relative pb-6 pt-4 sm:pb-11 sm:pt-9">
          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-2 text-[10px] font-medium text-ink/35 dark:text-canvas/35 lg:flex"
          >
            <Link className="transition hover:text-ink dark:hover:text-canvas" to="/">
              Home
            </Link>
            <ChevronRight className="size-3" strokeWidth={1.8} />
            <span aria-current="page" className="text-ink/60 dark:text-canvas/55">
              Listings
            </span>
          </nav>

          <div className="mt-0 flex flex-col gap-8 sm:mt-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow text-moss dark:text-sage">The land collection · Q4 2026</p>
              <h1 className="mt-2 font-display text-[2rem] font-normal leading-[0.95] tracking-[-0.05em] text-ink dark:text-canvas sm:mt-3 sm:text-[clamp(2.7rem,5.5vw,4.6rem)] sm:leading-[0.94]">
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
              <p className="mt-2.5 max-w-xl text-[12.5px] leading-relaxed text-ink/50 dark:text-canvas/45 sm:mt-4 sm:text-sm">
                Hand-walked parcels from the highlands to the shore. Filter by place, budget, and the
                kind of life you are imagining.
              </p>

              <form className="relative mt-4 max-w-[560px] sm:mt-6" onSubmit={handleSearch}>
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink/30 dark:text-canvas/30"
                  strokeWidth={1.8}
                />
                <label className="sr-only" htmlFor="listing-search">
                  Search land listings
                </label>
                <input
                  className="h-12 w-full rounded-full border border-ink/10 bg-white pl-11 pr-[112px] text-[12px] font-medium text-ink shadow-sm outline-none transition placeholder:text-ink/30 focus:border-forest focus:ring-4 focus:ring-forest/[0.06] dark:border-white/10 dark:bg-night-card dark:text-canvas dark:placeholder:text-canvas/25 dark:focus:border-sun/50"
                  id="listing-search"
                  onChange={(event) => setQueryDraft(event.target.value)}
                  placeholder="Search by title, barangay, or city"
                  type="text"
                  value={queryDraft}
                />
                {queryDraft && (
                  <button
                    aria-label="Clear search"
                    className="absolute right-[82px] top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink/30 transition hover:bg-ink/5 hover:text-ink dark:text-canvas/30 dark:hover:bg-white/5 dark:hover:text-canvas"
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
                  className="absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full bg-forest px-4 text-[10.5px] font-semibold text-canvas transition hover:bg-forest-700 dark:bg-forest-100 dark:text-forest-950 dark:hover:bg-white"
                  type="submit"
                >
                  Search
                </button>
              </form>
            </div>

            <div className="hidden shrink-0 items-stretch gap-6 pb-1 lg:flex">
              <div className="border-r border-ink/[0.08] pr-6 dark:border-white/[0.08]">
                <p className="font-display text-[2rem] leading-none tracking-[-0.04em] text-ink dark:text-canvas">
                  {loading ? '—' : results.length}
                </p>
                <p className="mt-1.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink/35 dark:text-canvas/30">
                  Matching
                  <br />
                  parcels
                </p>
              </div>
              <div className="border-r border-ink/[0.08] pr-6 dark:border-white/[0.08]">
                <p className="font-display text-[2rem] leading-none tracking-[-0.04em] text-ink dark:text-canvas">
                  {locations.length}
                </p>
                <p className="mt-1.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink/35 dark:text-canvas/30">
                  Cities
                  <br />
                  covered
                </p>
              </div>
              <div>
                <p className="font-display text-[2rem] leading-none tracking-[-0.04em] text-ink dark:text-canvas">
                  ₱{formatNumber(averagePricePerSqm)}
                </p>
                <p className="mt-1.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink/35 dark:text-canvas/30">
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
          <div className="grid gap-5 lg:grid-cols-[276px_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[290px_minmax(0,1fr)]">
            <aside className="hidden lg:block">
              <FilterSidebar
                filters={filters}
                onChange={commitFilters}
                onReset={resetFilters}
                resultCount={results.length}
              />
            </aside>

            <div>
              <div className="sticky top-[calc(52px+env(safe-area-inset-top))] z-30 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-ink/[0.07] bg-canvas/95 px-4 py-2.5 backdrop-blur-lg dark:border-white/[0.07] dark:bg-night/95 lg:static lg:z-auto lg:mx-0 lg:bg-transparent lg:px-0 lg:pb-4 lg:pt-0 lg:backdrop-blur-none">
                <div aria-live="polite">
                  <p className="text-[12.5px] font-bold tracking-[-0.01em] text-ink dark:text-canvas">
                    {loading
                      ? 'Gathering parcels…'
                      : `Showing ${results.length} of ${listings.length} parcels`}
                  </p>
                  <p className="mt-1 hidden text-[10px] font-medium text-ink/35 dark:text-canvas/30 sm:block">
                    {loading ? 'Walking the island as we speak' : 'Every listing pre-screened for title status'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    className={cn(buttonStyles('outline', 'sm'), 'gap-1.5 lg:hidden')}
                    onClick={() => setFiltersOpen(true)}
                    type="button"
                  >
                    <SlidersHorizontal className="size-3.5" strokeWidth={1.8} />
                    Filters
                    {sideFilterCount > 0 && (
                      <span className="grid size-4 place-items-center rounded-full bg-forest text-[8px] font-bold text-canvas dark:bg-sun dark:text-forest-950">
                        {sideFilterCount}
                      </span>
                    )}
                  </button>

                  <div className="relative">
                    <label className="sr-only" htmlFor="sort-listings">
                      Sort listings
                    </label>
                    <select
                      className="h-9 cursor-pointer appearance-none rounded-full border border-ink/10 bg-transparent pl-3.5 pr-8 text-[10.5px] font-semibold text-ink/60 outline-none transition hover:border-ink/20 focus:border-forest dark:border-white/10 dark:text-canvas/55 dark:hover:border-white/20 dark:focus:border-sun dark:[&>option]:bg-night-card"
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
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3 -translate-y-1/2 text-ink/30 dark:text-canvas/30" />
                  </div>

                  <div className="flex items-center gap-0.5 rounded-full border border-ink/10 p-1 dark:border-white/10">
                    <button
                      aria-label="Grid view"
                      aria-pressed={view === 'grid'}
                      className={cn(
                        'grid size-7 place-items-center rounded-full transition-colors',
                        view === 'grid'
                          ? 'bg-forest text-canvas dark:bg-forest-100 dark:text-forest-950'
                          : 'text-ink/35 hover:text-ink dark:text-canvas/35 dark:hover:text-canvas',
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
                          ? 'bg-forest text-canvas dark:bg-forest-100 dark:text-forest-950'
                          : 'text-ink/35 hover:text-ink dark:text-canvas/35 dark:hover:text-canvas',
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
                          ? 'bg-forest text-canvas dark:bg-forest-100 dark:text-forest-950'
                          : 'text-ink/35 hover:text-ink dark:text-canvas/35 dark:hover:text-canvas',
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
                      className="group inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white py-1.5 pl-2.5 pr-2 text-[10px] font-semibold text-ink/55 transition hover:border-clay/30 hover:text-clay dark:border-white/10 dark:bg-white/[0.04] dark:text-canvas/55 dark:hover:border-clay/40 dark:hover:text-clay-light"
                      key={chip.label}
                      onClick={chip.onRemove}
                      type="button"
                    >
                      {chip.label}
                      <span className="grid size-4 place-items-center rounded-full bg-ink/[0.04] transition group-hover:bg-clay/10 dark:bg-white/[0.06]">
                        <X className="size-2.5" />
                      </span>
                    </button>
                  ))}
                  <button
                    className="ml-1 text-[10px] font-semibold text-ink/35 underline decoration-ink/20 underline-offset-2 transition hover:text-clay dark:text-canvas/30 dark:hover:text-clay-light"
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
                  <ListingsMap listings={results} />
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
                <div className="mt-9 flex flex-col items-center justify-between gap-4 rounded-[1.5rem] border border-dashed border-ink/10 px-5 py-5 text-center dark:border-white/10 sm:flex-row sm:text-left">
                  <p className="max-w-md text-[11.5px] leading-relaxed text-ink/45 dark:text-canvas/40">
                    <span className="font-bold text-ink dark:text-canvas">
                      {countActiveFilters(filters) > 0 ? 'Not quite the one?' : 'See something you like?'}
                    </span>{' '}
                    Save parcels to your shortlist and compare the island at your own pace.
                  </p>
                  <Link className={buttonStyles('outline', 'sm')} to="/favorites">
                    View your shortlist
                    <ChevronRight className="size-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {filtersOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button
            aria-label="Close filters"
            className="absolute inset-0 bg-forest-950/60 backdrop-blur-[3px] animate-fade-in"
            onClick={() => setFiltersOpen(false)}
            type="button"
          />
          <div
            aria-label="Property filters"
            aria-modal="true"
            className="absolute inset-y-0 right-0 w-[92%] max-w-[390px] overflow-y-auto bg-canvas shadow-2xl animate-slide-in-right no-scrollbar dark:bg-night"
            role="dialog"
          >
            <FilterSidebar
              filters={filters}
              mobile
              onApply={() => setFiltersOpen(false)}
              onChange={commitFilters}
              onClose={() => setFiltersOpen(false)}
              onReset={resetFilters}
              resultCount={results.length}
            />
          </div>
        </div>
      )}
    </div>
  );
}
