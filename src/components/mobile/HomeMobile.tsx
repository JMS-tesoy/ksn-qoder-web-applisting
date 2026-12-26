import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  BadgeCheck,
  ChevronRight,
  LandPlot,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  UserRound,
  ArrowUpRight,
} from 'lucide-react';
import type { Listing, PropertyType } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useListings } from '../../context/ListingsContext';
import { useNotifications } from '../../context/NotificationsContext';
import { useTheme } from '../../context/ThemeContext';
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
import { HomeFeaturedCard } from './HomeFeaturedCard';
import { HomeLocationPill } from './HomeLocationPill';

const HOME_CATEGORIES: Array<{ id: string; label: string; types: PropertyType[] }> = [
  { id: 'all', label: 'All Land', types: [] },
  { id: 'beachside', label: 'Beachside', types: ['Coastal Land', 'Beachfront'] },
  { id: 'farmland', label: 'Farmland', types: ['Agricultural Land', 'Farm Lot'] },
  { id: 'commercial', label: 'Commercial', types: ['Commercial Lot'] },
];

const iconButtonClass =
  'relative grid size-10 shrink-0 place-items-center rounded-full text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

export function HomeMobile() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const { theme, toggleTheme } = useTheme();
  const { listings, cityCounts } = useListings();
  const [city, setCity] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [query, setQuery] = useState('');

  const activeCategory =
    HOME_CATEGORIES.find((category) => category.id === categoryId) ?? HOME_CATEGORIES[0];

  const matches = useMemo(
    () =>
      listings.filter(
        (listing) =>
          (!city || listing.city === city) &&
          (!activeCategory.types.length || activeCategory.types.includes(listing.propertyType)),
      ),
    [activeCategory, city, listings],
  );

  const { rail, more } = useMemo(() => {
    const featured = matches.filter((listing) => listing.featured);
    const railItems = (featured.length ? featured : matches).slice(0, 6);
    const railSet = new Set(railItems.map((listing) => listing.id));
    return {
      rail: railItems,
      more: matches.filter((listing) => !railSet.has(listing.id)).slice(0, 6),
    };
  }, [matches]);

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

  const seeAllHref = useMemo(() => {
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (activeCategory.types.length) params.set('type', activeCategory.types.join(','));
    return `/listings${params.size ? `?${params.toString()}` : ''}`;
  }, [activeCategory, city]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(`/listings${trimmed ? `?q=${encodeURIComponent(trimmed)}` : ''}`);
  };

  return (
    <div className="overflow-hidden lg:hidden">
      <section className="container-wide pt-safe">
        <h1 className="sr-only">Land for sale on Negros Island</h1>

        <div className="flex items-center justify-between gap-3 pt-3">
          <HomeLocationPill city={city} onChange={setCity} />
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
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search Dauin, Bacong, or KSN ID"
              type="search"
              value={query}
            />
          </label>
          <Link
            aria-label="Open filters"
            className="grid size-12 shrink-0 place-items-center rounded-xl border border-outline-variant bg-surface text-on-surface transition-colors duration-tap ease-stitch hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            to="/listings?filters=1"
          >
            <SlidersHorizontal className="size-5" strokeWidth={1.8} />
          </Link>
        </form>

        <div
          aria-label="Browse land by category"
          className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar"
          role="tablist"
        >
          {HOME_CATEGORIES.map((category) => (
            <button
              aria-selected={categoryId === category.id}
              className={ksnChip(categoryId === category.id, 'shrink-0')}
              key={category.id}
              onClick={() => setCategoryId(category.id)}
              role="tab"
              type="button"
            >
              {category.label}
            </button>
          ))}
        </div>
      </section>

      {matches.length === 0 ? (
        <section className="container-wide mt-6">
          <div className={ksnEmptyView}>
            <LandPlot className="size-9 text-outline" strokeWidth={1.5} />
            <p className="text-body-md font-semibold text-on-surface">
              No parcels match this combination yet.
            </p>
            <p className="text-body-md leading-relaxed text-on-surface-variant">
              Try another category or location, or browse every listing.
            </p>
            <Link
              className="mt-1 inline-flex items-center gap-1 text-label-md font-semibold text-primary"
              to="/listings"
            >
              Browse listings
              <ArrowUpRight className="size-3.5" strokeWidth={2} />
            </Link>
          </div>
        </section>
      ) : (
        <>
          <section className="container-wide mt-6">
            <div className={ksnSectionHeader}>
              <h2 className="text-headline-sm text-on-surface">Featured KSN lots</h2>
              <Link
                className="inline-flex shrink-0 items-center pb-0.5 text-label-md font-semibold text-primary"
                to={seeAllHref}
              >
                See all ({matches.length})
              </Link>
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
                  const selected = city === label;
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
                      onClick={() => setCity(selected ? '' : label)}
                      type="button"
                    >
                      {label} ({count})
                    </button>
                  );
                })}
                {areas.barangays.map((barangay) => (
                  <Link
                    className="inline-flex shrink-0 items-center rounded-full border border-outline-variant bg-surface px-3.5 py-2 text-label-md font-semibold text-on-surface-variant transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    key={barangay}
                    to={`/listings?q=${encodeURIComponent(barangay)}`}
                  >
                    {barangay}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {more.length > 0 && (
            <section className="container-wide mt-6">
              <div className={ksnSectionHeader}>
                <h2 className="text-headline-sm text-on-surface">More KSN listings</h2>
                <Link
                  className="inline-flex shrink-0 items-center pb-0.5 text-label-md font-semibold text-primary"
                  to={seeAllHref}
                >
                  View all {matches.length}
                </Link>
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
        <Link
          aria-label="Browse listings from KSN Property Finder"
          className="mt-3 flex items-center gap-3 rounded-2xl border border-outline-variant bg-surface p-3.5 transition-colors duration-tap ease-stitch hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          to="/listings"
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
        </Link>
      </section>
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
