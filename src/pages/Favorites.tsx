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
import { featuredListings, listings } from '../data';
import { formatArea, formatNumber, pluralize } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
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
  const { favoriteIds, clearFavorites } = useFavorites();
  const { showToast } = useToast();
  const [clearOpen, setClearOpen] = useState(false);

  usePageTitle('Your shortlist');

  const savedListings = useMemo(
    () =>
      favoriteIds
        .map((id) => listings.find((listing) => listing.id === id))
        .filter((listing): listing is Listing => Boolean(listing)),
    [favoriteIds],
  );

  const summary = useMemo(() => {
    const area = savedListings.reduce((total, listing) => total + listing.areaSqm, 0);
    const value = savedListings.reduce((total, listing) => total + listing.price, 0);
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
  }, [favoriteIds]);

  const handleClear = () => {
    clearFavorites();
    setClearOpen(false);
    showToast('Your shortlist has been cleared.');
  };

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink/[0.06] bg-canvas dark:border-white/[0.06] dark:bg-night">
        <TopographicLines className="absolute -right-52 -top-64 h-[720px] w-[720px] text-forest/[0.045] dark:text-white/[0.03]" />
        <div className="container-wide relative pb-6 pt-4 sm:pb-12 sm:pt-9">
          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-2 text-[10px] font-medium text-ink/35 dark:text-canvas/35 lg:flex"
          >
            <Link className="transition hover:text-ink dark:hover:text-canvas" to="/">
              Home
            </Link>
            <span aria-hidden="true" className="text-ink/20 dark:text-canvas/20">
              /
            </span>
            <span aria-current="page" className="text-ink/60 dark:text-canvas/55">
              Shortlist
            </span>
          </nav>

          <div className="mt-0 flex flex-col gap-4 sm:mt-6 sm:flex-row sm:items-end sm:justify-between sm:gap-7">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <p className="eyebrow text-moss dark:text-sage">Your private shortlist</p>
                {savedListings.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-clay/20 bg-clay/[0.07] px-2.5 py-1 text-[9.5px] font-bold text-clay dark:border-clay/25 dark:bg-clay/10 dark:text-[#E7A88D]">
                    <Heart className="size-2.5 fill-current" strokeWidth={2} />
                    {savedListings.length} saved
                  </span>
                )}
              </div>
              <h1 className="mt-3 font-display text-[2rem] font-normal leading-[0.95] tracking-[-0.05em] text-ink dark:text-canvas sm:text-[clamp(2.7rem,5.5vw,4.6rem)] sm:leading-[0.94]">
                Saved for <span className="italic">later.</span>
              </h1>
              <p className="mt-2.5 hidden max-w-xl text-[12.5px] leading-relaxed text-ink/50 dark:text-canvas/45 sm:mt-4 sm:block sm:text-sm">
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
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-ink/12 bg-transparent px-4 text-[12px] font-semibold text-ink/55 transition hover:border-clay/30 hover:text-clay dark:border-white/12 dark:text-canvas/50 dark:hover:text-[#E7A88D]"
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
            <div className="mt-8 grid max-w-3xl grid-cols-3 divide-x divide-ink/[0.08] overflow-hidden rounded-[1.3rem] border border-ink/[0.07] bg-white/70 backdrop-blur-sm dark:divide-white/[0.08] dark:border-white/[0.07] dark:bg-white/[0.025]">
              <div className="px-4 py-4 sm:px-5">
                <Heart className="size-3.5 text-clay" strokeWidth={1.9} />
                <p className="mt-2 font-display text-[1.55rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas">
                  {savedListings.length}
                </p>
                <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-ink/35 dark:text-canvas/30">
                  {pluralize(savedListings.length, 'Parcel')} saved
                </p>
              </div>
              <div className="px-4 py-4 sm:px-5">
                <Maximize2 className="size-3.5 text-moss dark:text-sage" strokeWidth={1.9} />
                <p className="mt-2 font-display text-[1.55rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas">
                  {(summary.area / 10_000).toFixed(2)} ha
                </p>
                <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-ink/35 dark:text-canvas/30">
                  Combined land
                </p>
              </div>
              <div className="px-4 py-4 sm:px-5">
                <TrendingUp className="size-3.5 text-clay" strokeWidth={1.9} />
                <p className="mt-2 truncate font-display text-[1.55rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas">
                  {summary.average ? `₱${formatNumber(summary.average)}` : '—'}
                </p>
                <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-ink/35 dark:text-canvas/30">
                  Average per m²
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="container-wide py-5 sm:py-12 lg:py-14">
        {savedListings.length === 0 ? (
          <EmptyState
            action={
              <Link className={buttonStyles('primary', 'lg')} to="/listings">
                Explore the collection
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            }
            description="Tap the heart on any parcel to keep it here. Your shortlist is a quiet corner to compare the land you love — no account, no pressure."
            eyebrow="Nothing held yet"
            title="Your shortlist is waiting."
            variant="favorites"
          />
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/[0.07] pb-4 dark:border-white/[0.07]">
              <div>
                <p className="text-[12.5px] font-bold tracking-[-0.01em] text-ink dark:text-canvas">
                  Your saved parcels
                </p>
                <p className="mt-1 text-[10px] font-medium text-ink/35 dark:text-canvas/30">
                  Across {summary.cities} {pluralize(summary.cities, 'city', 'cities')} · {formatArea(summary.area)} of Negros Island
                </p>
              </div>
              <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-ink/35 dark:text-canvas/30">
                <Sparkles className="size-3 text-clay" strokeWidth={1.9} />
                Saved in this session
              </p>
            </div>

            <div className="mt-7 grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
              {savedListings.map((listing, index) => (
                <Reveal delay={index * 70} key={listing.id}>
                  <ListingCard listing={listing} />
                </Reveal>
              ))}
            </div>
          </>
        )}

        {suggestions.length > 0 && (
          <div className="mt-16 border-t border-ink/[0.08] pt-12 dark:border-white/[0.08] sm:mt-20">
            <SectionHeading
              action={
                <Link className={buttonStyles('outline', 'md')} to="/listings">
                  Browse all parcels
                  <ArrowUpRight className="size-4" strokeWidth={1.8} />
                </Link>
              }
              description="A few fresh parcels that might belong on the list."
              eyebrow={savedListings.length ? 'While you are here' : 'Start somewhere'}
              title={
                savedListings.length ? (
                  <>
                    More worth <span className="italic text-moss dark:text-sage">a look.</span>
                  </>
                ) : (
                  <>
                    Land to <span className="italic text-moss dark:text-sage">begin with.</span>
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
        label="Clear your shortlist"
        onClose={() => setClearOpen(false)}
        open={clearOpen}
      >
        <div className="p-6 sm:p-8">
          <div className="pr-9">
            <p className="eyebrow text-clay dark:text-[#E7A88D]">Clear shortlist</p>
            <h2 className="mt-3 font-display text-[2rem] leading-[1.02] tracking-[-0.04em] text-ink dark:text-canvas">
              Let all {savedListings.length} go?
            </h2>
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-ink/50 dark:text-canvas/45">
            This removes every saved parcel from your shortlist. You can always find and save them
            again from the listings collection.
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button onClick={() => setClearOpen(false)} variant="outline">
              Keep them
            </Button>
            <Button onClick={handleClear} variant="clay">
              <Trash2 className="size-3.5" strokeWidth={1.9} />
              Clear shortlist
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
