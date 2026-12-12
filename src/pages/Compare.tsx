import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Listing } from '../types';
import { listings } from '../data';
import {
  cn,
  formatArea,
  formatDate,
  formatPeso,
  formatPricePerSqm,
  pluralize,
} from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { PROPERTY_DOT } from '../lib/property';
import { useCompare } from '../context/CompareContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { TopographicLines } from '../components/TopographicLines';
import { ViewingSchedulerModal } from '../components/ViewingScheduler';

export function Compare() {
  usePageTitle('Compare lots');
  const { compareIds, maxCompare, removeCompare, clearCompare } = useCompare();
  const { showToast } = useToast();
  const [viewingListing, setViewingListing] = useState<Listing | null>(null);

  const items = useMemo(
    () =>
      compareIds
        .map((id) => listings.find((listing) => listing.id === id))
        .filter((listing): listing is Listing => Boolean(listing)),
    [compareIds],
  );

  const showBests = items.length > 1;
  const perSqm = (listing: Listing) =>
    listing.areaSqm ? Math.round(listing.price / listing.areaSqm) : 0;
  const lowestPrice = showBests ? Math.min(...items.map((item) => item.price)) : null;
  const lowestPerSqm = showBests ? Math.min(...items.map(perSqm)) : null;
  const largestArea = showBests ? Math.max(...items.map((item) => item.areaSqm)) : null;

  const rows: Array<{
    label: string;
    value: (listing: Listing) => string;
    best?: (listing: Listing) => boolean;
    flag?: string;
  }> = [
    {
      label: 'Asking price',
      value: (listing) => formatPeso(listing.price),
      best: (listing) => listing.price === lowestPrice,
      flag: 'Lowest price',
    },
    {
      label: 'Price per m²',
      value: (listing) => formatPricePerSqm(listing.price, listing.areaSqm),
      best: (listing) => perSqm(listing) === lowestPerSqm,
      flag: 'Best per m²',
    },
    {
      label: 'Lot area',
      value: (listing) => formatArea(listing.areaSqm),
      best: (listing) => listing.areaSqm === largestArea,
      flag: 'Largest',
    },
    { label: 'Property type', value: (listing) => listing.propertyType },
    { label: 'Title status', value: (listing) => listing.titleStatus },
    { label: 'Zoning', value: (listing) => listing.zoning },
    { label: 'Terrain', value: (listing) => listing.terrain },
    { label: 'Road access', value: (listing) => listing.roadAccess },
    { label: 'Utilities', value: (listing) => listing.utilities },
    { label: 'Outlook', value: (listing) => listing.view },
    { label: 'Listed on', value: (listing) => formatDate(listing.listedAt) },
    { label: 'Advisor', value: (listing) => listing.agent.name },
  ];

  const template = `minmax(148px, 176px) repeat(${items.length}, minmax(216px, 1fr))`;
  const minWidth = 176 + items.length * 216;

  const handleRemove = (listing: Listing) => {
    removeCompare(listing.id);
    showToast(`${listing.title} removed from compare.`);
  };

  const handleClear = () => {
    clearCompare();
    showToast('Comparison cleared.');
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
              Compare
            </span>
          </nav>

          <div className="mt-0 flex flex-col gap-4 sm:mt-6 sm:flex-row sm:items-end sm:justify-between sm:gap-7">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <p className="eyebrow text-moss dark:text-sage">Side by side</p>
                {items.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-forest/[0.06] px-2.5 py-1 text-[9.5px] font-bold text-forest dark:border-sun/25 dark:bg-sun/10 dark:text-sun">
                    <Scale className="size-2.5" strokeWidth={2} />
                    {items.length} of {maxCompare} parcels
                  </span>
                )}
              </div>
              <h1 className="mt-3 font-display text-[2rem] font-normal leading-[0.95] tracking-[-0.05em] text-ink dark:text-canvas sm:text-[clamp(2.7rem,5.5vw,4.6rem)] sm:leading-[0.94]">
                Weigh them <span className="italic">side by side.</span>
              </h1>
              <p className="mt-2.5 hidden max-w-xl text-[12.5px] leading-relaxed text-ink/50 dark:text-canvas/45 sm:mt-4 sm:block sm:text-sm">
                Line up parcels and compare price, area, access, and paperwork in one view — then
                visit the ones that still feel right.
              </p>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2 pb-1 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              {items.length > 0 && (
                <Button onClick={handleClear} variant="outline">
                  <X className="size-3.5" strokeWidth={1.9} />
                  Clear all
                </Button>
              )}
              <Link className={buttonStyles('primary', 'md')} to="/listings">
                Browse listings
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-wide py-5 sm:py-12">
        {items.length === 0 ? (
          <EmptyState
            action={
              <Link className={buttonStyles('primary', 'lg')} to="/listings">
                Explore the collection
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            }
            description="Tap the scales icon on any listing to add it here. Compare up to four parcels at a time — your selection lasts for this session."
            eyebrow="Nothing to compare yet"
            title="Put lots side by side."
          />
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-ink/[0.07] pb-4 dark:border-white/[0.07]">
              <div>
                <p className="text-[12.5px] font-bold tracking-[-0.01em] text-ink dark:text-canvas">
                  {items.length} {pluralize(items.length, 'parcel')} compared
                </p>
                <p className="mt-1 text-[10px] font-medium text-ink/35 dark:text-canvas/30">
                  Best values are highlighted when two or more lots are selected.
                </p>
              </div>
              <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-ink/35 dark:text-canvas/30">
                <Scale className="size-3 text-clay" strokeWidth={1.9} />
                Session-only selection
              </p>
            </div>

            {items.length === 1 && (
              <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-dashed border-ink/12 px-4 py-3 text-[10px] leading-relaxed text-ink/45 dark:border-white/10 dark:text-canvas/40 sm:flex-row sm:items-center sm:justify-between">
                <p>Add at least one more parcel to see them side by side.</p>
                <Link
                  className="inline-flex shrink-0 items-center gap-1 font-bold text-forest transition hover:text-forest-700 dark:text-sun dark:hover:text-white"
                  to="/listings"
                >
                  Add parcel
                  <ArrowRight className="size-3" strokeWidth={2} />
                </Link>
              </div>
            )}

            <p className="mb-3 text-[9.5px] font-medium text-ink/30 dark:text-canvas/25 sm:hidden">
              Swipe the table sideways to see every parcel.
            </p>

            <div className="overflow-hidden rounded-[1.7rem] border border-ink/[0.08] bg-white shadow-card dark:border-white/[0.08] dark:bg-night-card">
              <div className="overflow-x-auto">
                <div style={{ minWidth }}>
                  <div
                    className="grid bg-canvas/50 dark:bg-white/[0.03]"
                    style={{ gridTemplateColumns: template }}
                  >
                    <div className="sticky left-0 z-10 flex flex-col justify-end bg-canvas px-4 py-4 dark:bg-night-card">
                      <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ink/35 dark:text-canvas/30">
                        Parcel
                      </p>
                      <p className="mt-1 text-[9px] text-ink/25 dark:text-canvas/20">Details</p>
                    </div>
                    {items.map((item) => (
                      <div
                        className="border-l border-ink/[0.07] p-4 dark:border-white/[0.07]"
                        key={item.id}
                      >
                        <div className="relative overflow-hidden rounded-xl">
                          <img
                            alt={`${item.title} in ${item.city}`}
                            className="aspect-[4/3] w-full object-cover"
                            src={item.images[0]}
                          />
                          <button
                            aria-label={`Remove ${item.title} from compare`}
                            className="absolute right-2 top-2 grid size-7 place-items-center rounded-full border border-white/60 bg-white/90 text-ink/55 shadow-sm backdrop-blur transition hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/15 dark:bg-night-card/85 dark:text-canvas/55 dark:hover:text-[#E7A88D]"
                            onClick={() => handleRemove(item)}
                            type="button"
                          >
                            <X className="size-3.5" strokeWidth={2} />
                          </button>
                        </div>
                        <p className="mt-3 inline-flex items-center gap-1.5 text-[8.5px] font-bold uppercase tracking-[0.1em] text-moss dark:text-sage">
                          <span className={cn('size-1.5 rounded-full', PROPERTY_DOT[item.propertyType])} />
                          {item.propertyType}
                        </p>
                        <Link
                          className="mt-1.5 block font-display text-[1.1rem] font-medium leading-[1.1] tracking-[-0.02em] text-ink transition hover:text-forest dark:text-canvas dark:hover:text-sun"
                          to={`/listings/${item.slug}`}
                        >
                          {item.title}
                        </Link>
                        <p className="mt-1 text-[9.5px] text-ink/40 dark:text-canvas/35">
                          {item.city}, {item.province}
                        </p>
                        <div className="mt-3 grid gap-1.5">
                          <Button onClick={() => setViewingListing(item)} size="sm">
                            Request viewing
                          </Button>
                          <Link
                            className={cn(buttonStyles('outline', 'sm'), 'w-full')}
                            to={`/listings/${item.slug}`}
                          >
                            View listing
                            <ArrowUpRight className="size-3" strokeWidth={1.9} />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>

                  {rows.map((row) => (
                    <div
                      className="grid border-t border-ink/[0.06] dark:border-white/[0.06]"
                      key={row.label}
                      style={{ gridTemplateColumns: template }}
                    >
                      <div className="sticky left-0 z-10 bg-white px-4 py-3.5 dark:bg-night-card">
                        <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink/35 dark:text-canvas/30">
                          {row.label}
                        </p>
                      </div>
                      {items.map((item) => {
                        const highlighted = showBests && row.best?.(item);
                        return (
                          <div
                            className={cn(
                              'border-l border-ink/[0.06] px-4 py-3.5 dark:border-white/[0.06]',
                              highlighted && 'bg-forest/[0.035] dark:bg-sun/[0.05]',
                            )}
                            key={item.id}
                          >
                            <p className="text-[11.5px] font-semibold leading-relaxed text-ink dark:text-canvas/85">
                              {row.value(item)}
                            </p>
                            {highlighted && row.flag && (
                              <span className="mt-1.5 inline-flex rounded-full bg-forest/[0.08] px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-forest dark:bg-sun/10 dark:text-sun">
                                {row.flag}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 rounded-2xl border border-dashed border-ink/12 px-4 py-3 text-[9.5px] leading-relaxed text-ink/35 dark:border-white/10 dark:text-canvas/25 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.8} />
                Comparison reflects listing data only. Visit in person and verify title documents
                with your advisor before making an offer.
              </p>
              {items.length < maxCompare && (
                <Link
                  className="inline-flex shrink-0 items-center gap-1 font-bold text-forest transition hover:text-forest-700 dark:text-sun dark:hover:text-white"
                  to="/listings"
                >
                  Add another parcel
                  <ArrowRight className="size-3" strokeWidth={2} />
                </Link>
              )}
            </div>
          </>
        )}
      </section>

      {viewingListing && (
        <ViewingSchedulerModal
          listing={viewingListing}
          onClose={() => setViewingListing(null)}
          open
        />
      )}
    </>
  );
}
