import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Handshake, MapPin } from 'lucide-react';
import type { Listing, Offer } from '../types';
import { useListings } from '../context/ListingsContext';
import { offerTermsLabel } from '../lib/offers';
import { formatDate, formatPeso, listingLocation, pluralize } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useOffers } from '../context/OffersContext';
import { buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { OfferStatusBadge } from '../components/OfferStatusBadge';
import { PropertyImage } from '../components/PropertyImage';
import { SessionNote } from '../components/SessionNote';

function OfferCard({ offer, listing }: { offer: Offer; listing: Listing }) {
  const percent = listing.price ? Math.round((offer.amount / listing.price) * 100) : 0;
  const isActive = offer.status === 'submitted' || offer.status === 'countered';

  return (
    <Link
      className="group block overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface transition hover: "
      to={`/offers/${offer.reference}`}
    >
      <div className="relative h-36 overflow-hidden max-lg:h-auto max-lg:aspect-[16/9]">
        <PropertyImage alt={listing.title} sizes="(min-width: 1024px) 400px, (min-width: 640px) 45vw, 50vw" src={listing.images[0]} />
        <div className="absolute inset-0 bg-deep/40" />
        <OfferStatusBadge className="absolute left-3 top-3 bg-surface/90 " status={offer.status} />
        <span className="absolute bottom-3 left-3 text-label-sm font-bold uppercase  text-white/80">
          {offer.reference}
        </span>
      </div>
      <div className="p-4">
        <h3 className="font-display text-headline-sm   text-on-surface ">
          {listing.title}
        </h3>
        <p className="mt-1.5 flex items-center gap-1 text-label-md font-medium text-on-surface-variant ">
          <MapPin className="size-3 text-tertiary " strokeWidth={1.9} />
          {listingLocation(listing)}
        </p>

        <div className="mt-3 flex items-end justify-between gap-3 border-t border-outline-variant pt-3 ">
          <div>
            <p className="font-display text-headline-sm leading-none text-on-surface max-lg:text-primary ">
              {formatPeso(offer.amount)}
            </p>
            <p className="mt-1.5 text-label-sm font-semibold uppercase  text-on-surface-variant ">
              {percent}% of asking · {offerTermsLabel(offer.terms)}
            </p>
          </div>
          <span className="grid size-8 shrink-0 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition group-hover:border-primary/30 group-hover:text-primary ">
            <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
          </span>
        </div>

        <p className="mt-2.5 text-label-sm text-on-surface-variant ">
          {isActive && offer.status === 'countered'
            ? `Seller countered at ${formatPeso(offer.counterAmount ?? 0)}`
            : offer.status === 'submitted'
              ? `Submitted ${formatDate(offer.createdAt.slice(0, 10))} · awaiting seller`
              : `${formatDate((offer.respondedAt ?? offer.createdAt).slice(0, 10))} · no action needed`}
        </p>
      </div>
    </Link>
  );
}

export function Offers() {
  const { listings } = useListings();
  usePageTitle('Your offers');
  const { offers, loading } = useOffers();

  const rows = offers
    .map((offer) => ({
      offer,
      listing: listings.find((listing) => listing.id === offer.listingId),
    }))
    .filter((row): row is { offer: Offer; listing: Listing } => Boolean(row.listing));

  const active = rows
    .filter(({ offer }) => offer.status === 'submitted' || offer.status === 'countered')
    .sort((first, second) => second.offer.createdAt.localeCompare(first.offer.createdAt));
  const closed = rows
    .filter(({ offer }) => !(offer.status === 'submitted' || offer.status === 'countered'))
    .sort((first, second) => second.offer.createdAt.localeCompare(first.offer.createdAt));

  return (
    <div className="container-wide pb-20 pt-4 sm:pt-9">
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
          Offers
        </span>
      </nav>

      <div className="mt-0 flex flex-col justify-between gap-4 sm:mt-6 sm:flex-row sm:items-end sm:gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-on-surface-variant ">Your negotiations</p>
          <h1 className="mt-3 text-balance font-display text-headline-lg   text-on-surface  sm:text-display-lg">
            Offers <span className="italic text-on-surface-variant ">on the table.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant  sm:mt-3 sm:block">
            Every price you have put forward, the seller&apos;s counter, and the final handshake —
            kept together in your account.
          </p>
        </div>
        <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-3.5 text-body-md font-bold text-on-surface-variant max-lg:h-[52px] max-lg:bg-surface ">
            <Handshake className="size-3.5 text-primary " strokeWidth={1.9} />
            {active.length} active
          </span>
          <Link className={buttonStyles('outline', 'md', 'max-lg:flex-1')} to="/listings">
            Browse listings
            <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
          </Link>
        </div>
      </div>

      {loading && rows.length === 0 ? (
        <p className="mt-8 text-body-md text-on-surface-variant ">Loading your offers...</p>
      ) : rows.length === 0 ? (
        <div className="mt-6 sm:mt-10">
          <EmptyState
            action={
              <Link className={buttonStyles('primary', 'md')} to="/listings">
                Browse listings
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            }
            description="Open any parcel and choose Make an offer. Your figure, the seller's counter, and the final answer will all land here."
            eyebrow="No offers yet"
            title="Your first offer starts here."
            variant="favorites"
          />
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <section className="mt-6 sm:mt-8">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-body-md font-bold uppercase  text-on-surface-variant ">
                  In negotiation
                </h2>
                <span className="text-label-md text-on-surface-variant ">
                  {active.length} {pluralize(active.length, 'parcel')} with a live figure
                </span>
              </div>
              <div className="mt-4 grid gap-5 max-lg:gap-4 md:grid-cols-2 xl:grid-cols-3">
                {active.map(({ offer, listing }) => (
                  <OfferCard key={offer.reference} listing={listing} offer={offer} />
                ))}
              </div>
            </section>
          )}

          {closed.length > 0 && (
            <section className="mt-8 sm:mt-10">
              <h2 className="text-body-md font-bold uppercase  text-on-surface-variant ">
                Settled
              </h2>
              <div className="mt-4 grid gap-5 max-lg:gap-4 md:grid-cols-2 xl:grid-cols-3">
                {closed.map(({ offer, listing }) => (
                  <OfferCard key={offer.reference} listing={listing} offer={offer} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <SessionNote className="mt-6" />
    </div>
  );
}
