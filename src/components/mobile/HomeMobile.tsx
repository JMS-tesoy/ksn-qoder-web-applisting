import { useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bell,
  BadgeCheck,
  ChevronRight,
  LandPlot,
  Moon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  UserRound,
} from 'lucide-react';
import type { Filters, Listing, PropertyType } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useListings } from '../../context/ListingsContext';
import { useNotifications } from '../../context/NotificationsContext';
import { useTheme } from '../../context/ThemeContext';
import { DEFAULT_FILTERS, MAX_PRICE, applyFilters, parseFilters } from '../../lib/filters';
import {
  cn,
  formatArea,
  formatListingRate,
  formatPeso,
  pluralize,
} from '../../lib/utils';
import { ksnChip, ksnEmptyView, ksnSectionHeader } from '../../lib/ksnMobile';
import { BrandMark } from '../Logo';
import { PropertyImage } from '../PropertyImage';
import { Dialog } from '../Dialog';
import { FilterSidebar } from '../FilterSidebar';
import { HomeFeaturedCard } from './HomeFeaturedCard';
import { HomeLocationPill } from './HomeLocationPill';

const HOME_CATEGORIES: Array<{ id: string; label: string; types: PropertyType[] }> = [
  { id: 'all', label: 'All Land', types: [] },
  { id: 'beachside', label: 'Beachside', types: ['Coastal Land'] },
  { id: 'farmland', label: 'Farmland', types: ['Agricultural Land'] },
  { id: 'commercial', label: 'Commercial', types: ['Commercial Lot'] },
];

const iconButtonClass =
  'relative grid size-10 shrink-0 place-items-center rounded-full text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

function sameTypes(a: PropertyType[], b: PropertyType[]) {
  if (a.length !== b.length) return false;
  const left = [...a].sort();
  const right = [...b].sort();
  return left.every((type, index) => type === right[index]);
}

function filtersToSearchParams(filters: Filters) {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.cities.length) params.set('city', filters.cities.join(','));
  if (filters.types.length) params.set('type', filters.types.join(','));
  if (filters.maxPrice < MAX_PRICE) params.set('maxPrice', String(filters.maxPrice));
  if (filters.minArea > 0) params.set('area', String(filters.minArea));
  return params;
}

export function HomeMobile() {
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const { theme, toggleTheme } = useTheme();
  const { listings, cityCounts } = useListings();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() => parseFilters(searchParams));
  const [filtersOpen, setFiltersOpen] = useState(false);

  const city = filters.cities.length === 1 ? filters.cities[0] : '';
  const activeCategoryId =
    HOME_CATEGORIES.find((category) => sameTypes(category.types, filters.types))?.id ?? null;

  const results = useMemo(() => applyFilters(listings, filters, 'newest'), [listings, filters]);

  const { rail, more } = useMemo(() => {
    const featured = results.filter((listing) => listing.featured);
    const railItems = (featured.length ? featured : results).slice(0, 6);
    const railSet = new Set(railItems.map((listing) => listing.id));
    return {
      rail: railItems,
      more: results.filter((listing) => !railSet.has(listing.id)),
    };
  }, [results]);

  const areas = useMemo(() => {
    const cityAreas = Object.entries(cityCounts)
      .filter(([, count]) => count > 0)
      .sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b))
      .map(([name, count]) => ({ label: name, count }));
    const barangays: string[] = [];
    for (const listing of listings) {
      if (listing.barangay && !barangays.includes(listing.barangay)) {
        barangays.push(listing.barangay);
      }
    }
    return { cityAreas, barangays };
  }, [cityCounts, listings]);

  const commitFilters = (next: Filters) => {
    setFilters(next);
    setSearchParams(filtersToSearchParams(next), { replace: true });
  };

  const resetFilters = () => commitFilters({ ...DEFAULT_FILTERS });

  const sheetFilterCount =
    filters.cities.length +
    filters.types.length +
    (filters.maxPrice < MAX_PRICE ? 1 : 0) +
    (filters.minArea > 0 ? 1 : 0);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  const toggleCity = (label: string) => {
    const selected = filters.cities.includes(label);
    commitFilters({
      ...filters,
      cities: selected ? filters.cities.filter((item) => item !== label) : [label],
    });
  };

  const toggleBarangay = (barangay: string) => {
    commitFilters({ ...filters, query: filters.query === barangay ? '' : barangay });
  };

  return (
    <div className="overflow-hidden lg:hidden">
      <section className="container-wide pt-safe">
        <h1 className="sr-only">Explore land for sale on Negros Island</h1>

        <div className="flex items-center justify-between gap-3 pt-3">
          <HomeLocationPill
            city={city}
            onChange={(next) => commitFilters({ ...filters, cities: next ? [next] : [] })}
          />
          <div className="flex items-center gap-0.5">
            <button
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className={iconButtonClass}
              onClick={toggleTheme}
              type="button"
            >
              <Sun
                className={cn(
                  'absolute size-5 transition-opacity duration-tap',
                  theme === 'dark' ? 'opacity-100' : 'opacity-0',
                )}
                strokeWidth={1.8}
              />
              <Moon
                className={cn(
                  'absolute size-5 transition-opacity duration-tap',
                  theme === 'dark' ? 'opacity-0' : 'opacity-100',
                )}
                strokeWidth={1.8}
              />
            </button>
            {user ? (
              <Link
                aria-label={`Notifications (${unreadCount})`}
                className={cn(iconButtonClass, 'bg-surface-container')}
                to="/notifications"
              >
                <Bell className="size-5" strokeWidth={1.8} />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 size-2 rounded-full bg-error ring-2 ring-surface"
                  />
                )}
              </Link>
            ) : (
              <Link
                aria-label="Sign in"
                className={cn(iconButtonClass, 'bg-surface-container')}
                to="/login"
              >
                <UserRound className="size-5" strokeWidth={1.8} />
              </Link>
            )}
          </div>
        </div>

        <form className="mt-4 flex items-center gap-2" onSubmit={handleSearch} role="search">
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-xl border border-outline-variant bg-surface-low px-4 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
            <Search className="size-5 shrink-0 text-on-surface-variant" strokeWidth={1.8} />
            <input
              aria-label="Search listings"
              className="h-full min-w-0 flex-1 bg-transparent text-body-md text-on-surface outline-none placeholder:text-outline"
              onChange={(event) => commitFilters({ ...filters, query: event.target.value })}
              placeholder="Search title, barangay, or city"
              type="search"
              value={filters.query}
            />
          </label>
          <button
            aria-expanded={filtersOpen}
            aria-haspopup="dialog"
            aria-label="Open filters"
            className="relative grid size-12 shrink-0 place-items-center rounded-xl border border-outline-variant bg-surface text-on-surface transition-colors duration-tap ease-stitch hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            onClick={() => setFiltersOpen(true)}
            type="button"
          >
            <SlidersHorizontal className="size-5" strokeWidth={1.8} />
            {sheetFilterCount > 0 && (
              <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-label-sm font-bold text-on-primary">
                {sheetFilterCount}
              </span>
            )}
          </button>
        </form>

        <div
          aria-label="Browse land by category"
          className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar"
          role="tablist"
        >
          {HOME_CATEGORIES.map((category) => {
            const selected = activeCategoryId === category.id;
            return (
              <button
                aria-selected={selected}
                className={ksnChip(selected, 'shrink-0')}
                key={category.id}
                onClick={() => commitFilters({ ...filters, types: category.types })}
                role="tab"
                type="button"
              >
                {category.label}
              </button>
            );
          })}
        </div>
      </section>

      {results.length === 0 ? (
        <section className="container-wide mt-6">
          <div className={ksnEmptyView}>
            <LandPlot className="size-9 text-outline" strokeWidth={1.5} />
            <p className="text-body-md font-semibold text-on-surface">
              No parcels match this combination yet.
            </p>
            <p className="text-body-md leading-relaxed text-on-surface-variant">
              Try another category or location, or reset the filters to see every listing.
            </p>
            <button
              className="mt-1 inline-flex items-center gap-1 text-label-md font-semibold text-primary"
              onClick={resetFilters}
              type="button"
            >
              Reset filters
              <RotateCcw className="size-3.5" strokeWidth={2} />
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="container-wide mt-6">
            <div className={ksnSectionHeader}>
              <h2 className="text-headline-sm text-on-surface">Featured KSN lots</h2>
            </div>
            <div
              aria-label="Featured lots"
              className="-mx-4 mt-3 flex snap-x snap-mandatory scroll-pl-4 gap-3 overflow-x-auto px-4 pb-1 no-scrollbar"
              role="list"
            >
              {rail.map((listing) => (
                <div key={listing.id} role="listitem">
                  <HomeFeaturedCard listing={listing} />
                </div>
              ))}
            </div>
          </section>

          {(areas.cityAreas.length > 0 || areas.barangays.length > 0) && (
            <section className="container-wide mt-6">
              <h2 className="text-headline-sm text-on-surface">Browse by area</h2>
              <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar">
                {areas.cityAreas.map(({ label, count }) => {
                  const selected = filters.cities.includes(label);
                  return (
                    <button
                      aria-pressed={selected}
                      className={cn(
                        'inline-flex shrink-0 items-center rounded-full border px-3.5 py-2 text-label-md font-semibold transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        selected
                          ? 'border-transparent bg-secondary-container text-on-secondary-container'
                          : 'border-outline-variant bg-surface text-on-surface-variant',
                      )}
                      key={label}
                      onClick={() => toggleCity(label)}
                      type="button"
                    >
                      {label} ({count})
                    </button>
                  );
                })}
                {areas.barangays.map((barangay) => {
                  const selected = filters.query === barangay;
                  return (
                    <button
                      aria-pressed={selected}
                      className={cn(
                        'inline-flex shrink-0 items-center rounded-full border px-3.5 py-2 text-label-md font-semibold transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        selected
                          ? 'border-transparent bg-secondary-container text-on-secondary-container'
                          : 'border-outline-variant bg-surface text-on-surface-variant',
                      )}
                      key={barangay}
                      onClick={() => toggleBarangay(barangay)}
                      type="button"
                    >
                      {barangay}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {more.length > 0 && (
            <section className="container-wide mt-6">
              <div className={ksnSectionHeader}>
                <h2 className="text-headline-sm text-on-surface">More KSN listings</h2>
              </div>
              <div className="mt-3 space-y-2.5">
                {more.map((listing) => (
                  <MoreListingRow key={listing.id} listing={listing} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <section className="container-wide mt-6">
        <h2 className="text-headline-sm text-on-surface">Verified listing agency</h2>
        <button
          aria-label="Show all listings from KSN Property Finder"
          className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-outline-variant bg-surface p-3.5 text-left transition-colors duration-tap ease-stitch hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          onClick={resetFilters}
          type="button"
        >
          <span className="relative shrink-0">
            <BrandMark className="size-12" />
            <span className="absolute -bottom-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-primary text-on-primary ring-2 ring-surface">
              <BadgeCheck className="size-3" strokeWidth={2.2} />
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-title-md font-bold text-on-surface">
              KSN Property Finder
            </span>
            <span className="mt-0.5 block text-label-md text-on-surface-variant">
              Bacong, Negros Oriental · {listings.length} active{' '}
              {pluralize(listings.length, 'listing')}
            </span>
            <span className="mt-0.5 block text-label-md text-on-surface-variant">
              Credible. Reliable. Thorough. · Text-only inquiries
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-on-surface-variant" strokeWidth={1.8} />
        </button>
      </section>

      <Dialog
        ariaLabel="Property filters"
        onClose={() => setFiltersOpen(false)}
        open={filtersOpen}
        overlayClassName="z-[80] lg:hidden"
        panelClassName="absolute inset-y-0 right-0 w-[92%] max-w-[390px] overflow-y-auto bg-surface-container no-scrollbar max-lg:inset-x-0 max-lg:top-auto max-lg:bottom-0 max-lg:max-h-[92dvh] max-lg:w-full max-lg:max-w-none max-lg:rounded-t-3xl max-lg:border-t max-lg:border-outline-variant max-lg:bg-surface max-lg:shadow-sheet max-lg:animate-sheet-up lg:animate-slide-in-right"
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
      </Dialog>
    </div>
  );
}

function MoreListingRow({ listing }: { listing: Listing }) {
  const titleLabel = listing.titleStatus ?? listing.propertyType;
  const outlinePill = !listing.titleStatus || /tax|dec/i.test(listing.titleStatus);
  const meta = `${formatArea(listing.areaSqm)} · ${formatListingRate(listing)}`;

  return (
    <Link
      aria-label={`View ${listing.title}`}
      className="flex items-center gap-3 rounded-2xl border border-outline-variant bg-surface p-2.5 transition-colors duration-tap ease-stitch hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      to={`/listings/${listing.slug}`}
    >
      <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-surface-container">
        <PropertyImage alt={listing.title} sizes="80px" src={listing.images[0]} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="tabular min-w-0 truncate text-title-md font-bold text-primary">
            {formatPeso(listing.price)}
          </p>
          <span
            className={cn(
              'max-w-[55%] shrink-0 truncate rounded-full px-2.5 py-1 text-label-sm font-semibold',
              outlinePill
                ? 'border border-outline-variant bg-surface text-on-surface-variant'
                : 'bg-secondary-container text-on-secondary-container',
            )}
          >
            {titleLabel}
          </span>
        </div>
        <p className="mt-0.5 line-clamp-1 text-body-md font-semibold text-on-surface">
          {listing.title}
        </p>
        <p className="mt-0.5 line-clamp-2 text-label-md text-on-surface-variant">{meta}</p>
      </div>
    </Link>
  );
}
