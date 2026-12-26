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
import { useListings } from '../context/ListingsContext';
import {
  cn,
  formatArea,
  formatDate,
  formatListingRate,
  formatPeso,
  pluralize,
} from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { PROPERTY_DOT } from '../lib/property';
import { useCompare } from '../context/CompareContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { PropertyImage } from '../components/PropertyImage';
import { TopographicLines } from '../components/TopographicLines';
import { ViewingSchedulerModal } from '../components/ViewingScheduler';

export function Compare() {
  const { listings } = useListings();
  usePageTitle('Compare lots');
  const { compareIds, maxCompare, removeCompare, clearCompare } = useCompare();
  const { showToast } = useToast();
  const [viewingListing, setViewingListing] = useState<Listing | null>(null);

  const items = useMemo(
    () =>
      compareIds
        .map((id) => listings.find((listing) => listing.id === id))
        .filter((listing): listing is Listing => Boolean(listing)),
    [compareIds, listings],
  );

  const showBests = items.length > 1;
  const perSqm = (listing: Listing) =>
    listing.pricePerSqm ?? (listing.price !== null && listing.areaSqm
      ? Math.round(listing.price / listing.areaSqm)
      : null);
  const pricedItems = items.filter(
    (item): item is Listing & { price: number } => item.price !== null,
  );
  const perSqmValues = items
    .map(perSqm)
    .filter((value): value is number => value !== null);
  const lowestPrice = showBests && pricedItems.length
    ? Math.min(...pricedItems.map((item) => item.price))
    : null;
  const lowestPerSqm = showBests && perSqmValues.length ? Math.min(...perSqmValues) : null;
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
      best: (listing) => listing.price !== null && listing.price === lowestPrice,
      flag: 'Lowest price',
    },
    {
      label: 'Price per m²',
      value: (listing) => formatListingRate(listing),
      best: (listing) => perSqm(listing) !== null && perSqm(listing) === lowestPerSqm,
      flag: 'Best per m²',
    },
    {
      label: 'Lot area',
      value: (listing) => formatArea(listing.areaSqm),
      best: (listing) => listing.areaSqm === largestArea,
      flag: 'Largest',
    },
    { label: 'Property type', value: (listing) => listing.propertyType },
    {
      label: 'Verification',
      value: (listing) =>
        listing.titleStatus ??
        (listing.verificationStatus === 'needs_verification'
          ? 'Needs verification'
          : 'Verification not shown'),
    },
    {
      label: 'Access',
      value: (listing) => listing.accessibility.join(' · ') || 'Not provided',
    },
    {
      label: 'Legal details',
      value: (listing) =>
        listing.legalDetails.length
          ? `${listing.legalDetails[0]}${
              listing.legalDetails.length > 1 ? ` (+${listing.legalDetails.length - 1} more)` : ''
            }`
          : 'Not provided',
    },
    {
      label: 'Payment terms',
      value: (listing) => listing.paymentTerms.join(' · ') || 'Not provided',
    },
    { label: 'Listed on', value: (listing) => formatDate(listing.listedAt) },
    { label: 'Advisor', value: (listing) => listing.agent?.name ?? 'KSN advisory desk' },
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
              Compare
            </span>
          </nav>

          <div className="mt-0 flex flex-col gap-4 sm:mt-6 sm:flex-row sm:items-end sm:justify-between sm:gap-7">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <p className="eyebrow text-on-surface-variant ">Side by side</p>
                {items.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-container px-2.5 py-1 text-label-sm font-bold text-primary ">
                    <Scale className="size-2.5" strokeWidth={2} />
                    {items.length} of {maxCompare} parcels
                  </span>
                )}
              </div>
              <h1 className="mt-3 font-display text-headline-lg font-normal   text-on-surface  sm:text-display-lg">
                Weigh them <span className="italic">side by side.</span>
              </h1>
              <p className="mt-2.5 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant  sm:mt-4 sm:block sm:text-body-md">
                Line up parcels and compare price, area, access, and paperwork in one view — then
                visit the ones that still feel right.
              </p>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2 pb-1 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              {items.length > 0 && (
                <Button className="max-lg:w-full" onClick={handleClear} variant="outline">
                  <X className="size-3.5" strokeWidth={1.9} />
                  Clear all
                </Button>
              )}
              <Link className={buttonStyles('primary', 'md', 'max-lg:w-full')} to="/listings">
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
                Browse listings
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            }
            description="Tap the scales icon on any listing to add it here. Compare up to four parcels at a time — your selection lasts for this session."
            eyebrow="Nothing to compare yet"
            title="Put lots side by side."
          />
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-outline-variant pb-4 ">
              <div>
                <p className="text-body-md font-bold  text-on-surface ">
                  {items.length} {pluralize(items.length, 'parcel')} compared
                </p>
                <p className="mt-1 text-label-md font-medium text-on-surface-variant ">
                  Best values are highlighted when two or more lots are selected.
                </p>
              </div>
              <p className="inline-flex items-center gap-1.5 text-label-md font-semibold text-on-surface-variant ">
                <Scale className="size-3 text-tertiary" strokeWidth={1.9} />
                Session-only selection
              </p>
            </div>

            {items.length === 1 && (
              <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-dashed border-outline-variant px-4 py-3 text-label-md leading-relaxed text-on-surface-variant   sm:flex-row sm:items-center sm:justify-between">
                <p>Add at least one more parcel to see them side by side.</p>
                <Link
                  className="inline-flex shrink-0 items-center gap-1 font-bold text-primary transition hover:text-primary "
                  to="/listings"
                >
                  Add parcel
                  <ArrowRight className="size-3" strokeWidth={2} />
                </Link>
              </div>
            )}

            <p className="mb-3 text-label-sm font-medium text-on-surface-variant  sm:hidden">
              Swipe the table sideways to see every parcel.
            </p>

            <div className="overflow-hidden rounded-3xl border border-outline-variant bg-surface-low max-lg:rounded-2xl max-lg:bg-surface ">
              <div className="overflow-x-auto">
                <div style={{ minWidth }}>
                  <div
                    className="grid bg-surface-low max-lg:bg-surface "
                    style={{ gridTemplateColumns: template }}
                  >
                    <div className="sticky left-0 z-10 flex flex-col justify-end bg-surface-container px-4 py-4 max-lg:bg-surface ">
                      <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                        Parcel
                      </p>
                      <p className="mt-1 text-label-sm text-on-surface-variant ">Details</p>
                    </div>
                    {items.map((item) => (
                      <div
                        className="border-l border-outline-variant p-4 "
                        key={item.id}
                      >
                        <div className="relative overflow-hidden rounded-xl">
                          <div className="relative aspect-[4/3] w-full">
                            <PropertyImage
                              alt={`${item.title} in ${item.city}`}
                              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 70vw"
                              src={item.images[0]}
                            />
                          </div>
                          <button
                            aria-label={`Remove ${item.title} from compare`}
                            className="absolute right-2 top-2 grid size-7 place-items-center rounded-full border border-white/60 bg-surface/90 text-on-surface-variant   transition after:absolute after:-inset-2 after:content-[''] hover:text-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary "
                            onClick={() => handleRemove(item)}
                            type="button"
                          >
                            <X className="size-3.5" strokeWidth={2} />
                          </button>
                        </div>
                        <p className="mt-3 inline-flex items-center gap-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                          <span className={cn('size-1.5 rounded-full', PROPERTY_DOT[item.propertyType])} />
                          {item.propertyType}
                        </p>
                        <Link
                          className="mt-1.5 block font-display text-title-md font-medium   text-on-surface transition hover:text-primary "
                          to={`/listings/${item.slug}`}
                        >
                          {item.title}
                        </Link>
                        <p className="mt-1 text-label-sm text-on-surface-variant ">
                          {item.city}, {item.province}
                        </p>
                        <div className="mt-3 grid gap-1.5">
                          <Button onClick={() => setViewingListing(item)} size="sm">
                            Request a visit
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
                      className="grid border-t border-outline-variant "
                      key={row.label}
                      style={{ gridTemplateColumns: template }}
                    >
                      <div className="sticky left-0 z-10 bg-surface-low px-4 py-3.5 max-lg:bg-surface ">
                        <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                          {row.label}
                        </p>
                      </div>
                      {items.map((item) => {
                        const highlighted = showBests && row.best?.(item);
                        return (
                          <div
                            className={cn(
 'border-l border-outline-variant px-4 py-3.5 ',
                              highlighted && 'bg-primary-container ',
                            )}
                            key={item.id}
                          >
                            <p className="text-body-md font-semibold leading-relaxed text-on-surface ">
                              {row.value(item)}
                            </p>
                            {highlighted && row.flag && (
                              <span className="mt-1.5 inline-flex rounded-full bg-primary-container px-2 py-0.5 text-label-sm font-bold uppercase  text-primary ">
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

            <div className="mt-4 flex flex-col gap-2.5 rounded-2xl border border-dashed border-outline-variant px-4 py-3 text-label-sm leading-relaxed text-on-surface-variant   sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.8} />
                Comparison reflects listing data only. Visit in person and verify title documents
                with your KSN advisor before making an offer.
              </p>
              {items.length < maxCompare && (
                <Link
                  className="inline-flex shrink-0 items-center gap-1 font-bold text-primary transition hover:text-primary "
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
