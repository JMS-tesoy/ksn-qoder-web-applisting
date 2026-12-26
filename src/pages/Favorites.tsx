import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Heart,
  Maximize2,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { Listing } from '../types';
import { useListings } from '../context/ListingsContext';
import { formatArea, formatNumber, pluralize } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { ListingCard } from '../components/ListingCard';
import { Modal } from '../components/Modal';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { TopographicLines } from '../components/TopographicLines';

export function Favorites() {
  const { listings, featuredListings } = useListings();
  const { user } = useAuth();
  const { favoriteIds, clearFavorites } = useFavorites();
  const { showToast } = useToast();
  const [clearOpen, setClearOpen] = useState(false);

  usePageTitle('Saved');

  const savedListings = useMemo(
    () =>
      favoriteIds
        .map((id) => listings.find((listing) => listing.id === id))
        .filter((listing): listing is Listing => Boolean(listing)),
    [favoriteIds, listings],
  );

  const summary = useMemo(() => {
    const area = savedListings.reduce((total, listing) => total + listing.areaSqm, 0);
    const value = savedListings.reduce((total, listing) => total + (listing.price ?? 0), 0);
    const cities = new Set(savedListings.map((listing) => listing.city));
    return {
      area,
      average: area ? Math.round(value / area) : 0,
      cities: cities.size,
    };
  }, [savedListings]);

  const suggestions = useMemo(() => {
    const preferred = featuredListings.filter((listing) => !favoriteIds.includes(listing.id));
    const extras = listings.filter(
      (listing) => !favoriteIds.includes(listing.id) && !preferred.includes(listing),
    );
    return [...preferred, ...extras].slice(0, 3);
  }, [favoriteIds, featuredListings, listings]);

  const handleClear = () => {
    clearFavorites();
    setClearOpen(false);
    showToast('Your saved lots have been cleared.');
  };

  return (
    <>
      <section className="relative overflow-hidden border-b border-outline-variant bg-surface-container ">
        <TopographicLines className="absolute -right-52 -top-64 h-[720px] w-[720px] text-primary/[0.045] " />
        <div className="container-wide relative pb-6 pt-4 sm:pb-12 sm:pt-9">
          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-2 text-label-md font-medium text-on-surface-variant  lg:flex"
          >
            <Link className="transition hover:text-on-surface " to="/">
              Home
            </Link>
            <span aria-hidden="true" className="text-outline ">
              /
            </span>
            <span aria-current="page" className="text-on-surface-variant ">
              Saved
            </span>
          </nav>

          <div className="mt-0 flex flex-col gap-4 sm:mt-6 sm:flex-row sm:items-end sm:justify-between sm:gap-7">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <p className="eyebrow text-on-surface-variant ">Your saved lots</p>
                {savedListings.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary/40 bg-secondary-container px-2.5 py-1 text-label-sm font-bold text-tertiary ">
                    <Heart className="size-2.5 fill-current" strokeWidth={2} />
                    {savedListings.length} saved
                  </span>
                )}
              </div>
              <h1 className="mt-3 font-display text-headline-lg font-normal   text-on-surface  sm:text-display-lg">
                Saved for <span className="italic">later.</span>
              </h1>
              <p className="mt-2.5 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant  sm:mt-4 sm:block sm:text-body-md">
                Your held parcels, gathered in one quiet place. Compare them at your own pace, then
                walk the ones that feel right.
              </p>
            </div>

            <div className="grid w-full shrink-0 grid-cols-2 gap-2 pb-1 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
              <Link className={buttonStyles('primary', 'md')} to="/listings">
                Browse listings
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
              {savedListings.length > 0 && (
                <button
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-outline-variant bg-transparent px-4 text-body-md font-semibold text-on-surface-variant transition hover:border-secondary/40 hover:text-tertiary max-lg:h-[52px] "
                  onClick={() => setClearOpen(true)}
                  type="button"
                >
                  <Trash2 className="size-3.5" strokeWidth={1.8} />
                  Clear
                </button>
              )}
            </div>
          </div>

          {savedListings.length > 0 && (
            <div className="mt-6 grid max-w-3xl grid-cols-2 overflow-hidden rounded-2xl border border-outline-variant bg-surface/70 max-lg:bg-surface sm:mt-8 sm:grid-cols-3">
              <div className="px-4 py-4 sm:px-5">
                <Heart className="size-3.5 text-tertiary" strokeWidth={1.9} />
                <p className="mt-2 font-display text-headline-md leading-none  text-on-surface ">
                  {savedListings.length}
                </p>
                <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                  {pluralize(savedListings.length, 'Parcel')} saved
                </p>
              </div>
              <div className="border-l border-outline-variant px-4 py-4  sm:px-5">
                <Maximize2 className="size-3.5 text-on-surface-variant " strokeWidth={1.9} />
                <p className="mt-2 font-display text-headline-md leading-none  text-on-surface ">
                  {(summary.area / 10_000).toFixed(2)} ha
                </p>
                <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Combined land
                </p>
              </div>
              <div className="col-span-2 border-t border-outline-variant px-4 py-4  sm:col-span-1 sm:border-l sm:border-t-0 sm:px-5">
                <TrendingUp className="size-3.5 text-tertiary" strokeWidth={1.9} />
                <p className="mt-2 font-display text-headline-md leading-none  text-on-surface ">
                  {summary.average ? `₱${formatNumber(summary.average)}` : '—'}
                </p>
                <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Average per m²
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="container-wide py-5 sm:py-12 lg:py-14">
        {savedListings.length === 0 ? (
          user ? (
            <EmptyState
              action={
                <Link className={buttonStyles('primary', 'lg')} to="/listings">
                  Browse listings
                  <ArrowRight className="size-4" strokeWidth={1.8} />
                </Link>
              }
              description="Tap the heart on any parcel to keep it here. Your saved lots are a quiet corner to compare the land you love."
              eyebrow="Nothing saved yet"
              title="Your saved lots are waiting."
              variant="favorites"
            />
          ) : (
            <EmptyState
              action={
                <Link
                  className={buttonStyles('primary', 'lg')}
                  state={{ from: '/favorites' }}
                  to="/login"
                >
                  Sign in to save
                  <ArrowRight className="size-4" strokeWidth={1.8} />
                </Link>
              }
              description="Saving parcels needs a signed-in account. Your saved lots follow you across devices."
              eyebrow="Sign in required"
              title="Sign in to view your saved lots."
              variant="favorites"
            />
          )
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-outline-variant pb-4 ">
              <div>
                <p className="text-body-md font-bold  text-on-surface ">
                  Your saved parcels
                </p>
                <p className="mt-1 text-label-md font-medium text-on-surface-variant ">
                  Across {summary.cities} {pluralize(summary.cities, 'city', 'cities')} · {formatArea(summary.area)} of Negros Island
                </p>
              </div>
              <p className="inline-flex items-center gap-1.5 text-label-md font-semibold text-on-surface-variant ">
                <Sparkles className="size-3 text-tertiary" strokeWidth={1.9} />
                Saved to your account
              </p>
            </div>

            <div className="mt-6 grid gap-x-6 gap-y-10 max-lg:gap-x-4 max-lg:gap-y-6 sm:mt-7 sm:grid-cols-2 xl:grid-cols-3">
              {savedListings.map((listing, index) => (
                <Reveal delay={index * 70} key={listing.id}>
                  <ListingCard listing={listing} />
                </Reveal>
              ))}
            </div>
          </>
        )}

        {suggestions.length > 0 && (
          <div className="mt-16 border-t border-outline-variant pt-12 max-lg:mt-10 max-lg:pt-8 sm:mt-20">
            <SectionHeading
              action={
                <Link className={buttonStyles('outline', 'md')} to="/listings">
                  Browse listings
                  <ArrowUpRight className="size-4" strokeWidth={1.8} />
                </Link>
              }
              description="A few fresh parcels that might catch your eye."
              eyebrow={savedListings.length ? 'While you are here' : 'Start somewhere'}
              title={
                savedListings.length ? (
                  <>
                    More worth <span className="italic text-on-surface-variant ">a look.</span>
                  </>
                ) : (
                  <>
                    Land to <span className="italic text-on-surface-variant ">begin with.</span>
                  </>
                )
              }
            />
            <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {suggestions.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </div>
        )}
      </section>

      <Modal
        className="sm:max-w-md"
        label="Clear your saved lots"
        onClose={() => setClearOpen(false)}
        open={clearOpen}
      >
        <div className="p-6 sm:p-8">
          <div className="pr-9">
            <p className="eyebrow text-tertiary ">Clear saved lots</p>
            <h2 className="mt-3 font-display text-headline-lg   text-on-surface ">
              Let all {savedListings.length} go?
            </h2>
          </div>
          <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant ">
            This removes every saved parcel. You can always find and save them again from the
            listings collection.
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button onClick={() => setClearOpen(false)} variant="outline">
              Keep them
            </Button>
            <Button onClick={handleClear} variant="clay">
              <Trash2 className="size-3.5" strokeWidth={1.9} />
              Clear saved lots
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
