import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Handshake, MapPin } from 'lucide-react';
import type { Listing, Offer } from '../types';
import { listings } from '../data';
import { offerTermsLabel } from '../lib/offers';
import { formatDate, formatPeso, pluralize } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useOffers } from '../context/OffersContext';
import { buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { OfferStatusBadge } from '../components/OfferStatusBadge';
import { PropertyImage } from '../components/PropertyImage';

function OfferCard({ offer, listing }: { offer: Offer; listing: Listing }) {
  const percent = listing.price ? Math.round((offer.amount / listing.price) * 100) : 0;
  const isActive = offer.status === 'submitted' || offer.status === 'countered';

  return (
    <Link
      className="group block overflow-hidden rounded-[1.5rem] border border-ink/[0.07] bg-white shadow-soft transition hover:-translate-y-0.5 hover:shadow-card dark:border-white/[0.07] dark:bg-night-card"
      to={`/offers/${offer.reference}`}
    >
      <div className="relative h-36 overflow-hidden">
        <PropertyImage alt={listing.title} src={listing.images[0]} />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950/45 via-transparent to-transparent" />
        <OfferStatusBadge className="absolute left-3 top-3 bg-canvas/90 backdrop-blur dark:bg-night/85" status={offer.status} />
        <span className="absolute bottom-3 left-3 text-[9px] font-bold uppercase tracking-[0.13em] text-white/80">
          {offer.reference}
        </span>
      </div>
      <div className="p-4">
        <h3 className="font-display text-[1.3rem] leading-[1.05] tracking-[-0.03em] text-ink dark:text-canvas">
          {listing.title}
        </h3>
        <p className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-ink/40 dark:text-canvas/35">
          <MapPin className="size-3 text-clay dark:text-sun" strokeWidth={1.9} />
          {listing.barangay}, {listing.city}
        </p>

        <div className="mt-3 flex items-end justify-between gap-3 border-t border-ink/[0.07] pt-3 dark:border-white/[0.08]">
          <div>
            <p className="font-display text-[1.35rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas">
              {formatPeso(offer.amount)}
            </p>
            <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink/35 dark:text-canvas/30">
              {percent}% of asking · {offerTermsLabel(offer.terms)}
            </p>
          </div>
          <span className="grid size-8 shrink-0 place-items-center rounded-full border border-ink/10 text-ink/45 transition group-hover:border-forest/30 group-hover:text-forest dark:border-white/10 dark:text-canvas/40 dark:group-hover:text-sun">
            <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
          </span>
        </div>

        <p className="mt-2.5 text-[9.5px] text-ink/35 dark:text-canvas/30">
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
  usePageTitle('Your offers');
  const { offers } = useOffers();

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
        className="hidden items-center gap-2 text-[10px] font-medium text-ink/35 dark:text-canvas/35 lg:flex"
      >
        <Link className="transition hover:text-ink dark:hover:text-canvas" to="/">
          Home
        </Link>
        <span aria-hidden="true" className="text-ink/20 dark:text-canvas/20">
          /
        </span>
        <span aria-current="page" className="text-ink/60 dark:text-canvas/55">
          Offers
        </span>
      </nav>

      <div className="mt-0 flex flex-col justify-between gap-4 sm:mt-6 sm:flex-row sm:items-end sm:gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-moss dark:text-sage">Your negotiations</p>
          <h1 className="mt-3 text-balance font-display text-[2rem] leading-[0.96] tracking-[-0.045em] text-ink dark:text-canvas sm:text-[3.2rem] sm:leading-[0.98]">
            Offers <span className="italic text-moss dark:text-sage">on the table.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-[12.5px] leading-relaxed text-ink/50 dark:text-canvas/45 sm:mt-3 sm:block">
            Every price you have put forward, the seller&apos;s counter, and the final handshake —
            kept together for this session.
          </p>
        </div>
        <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3.5 text-[11px] font-bold text-ink/55 shadow-sm dark:border-white/10 dark:bg-night-card dark:text-canvas/55">
            <Handshake className="size-3.5 text-forest dark:text-sun" strokeWidth={1.9} />
            {active.length} active
          </span>
          <Link className={buttonStyles('outline', 'md')} to="/listings">
            Browse parcels
            <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
          </Link>
        </div>
      </div>

      {rows.length === 0 ? (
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
                <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink/40 dark:text-canvas/35">
                  In negotiation
                </h2>
                <span className="text-[10px] text-ink/35 dark:text-canvas/30">
                  {active.length} {pluralize(active.length, 'parcel')} with a live figure
                </span>
              </div>
              <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {active.map(({ offer, listing }) => (
                  <OfferCard key={offer.reference} listing={listing} offer={offer} />
                ))}
              </div>
            </section>
          )}

          {closed.length > 0 && (
            <section className="mt-8 sm:mt-10">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink/40 dark:text-canvas/35">
                Settled
              </h2>
              <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {closed.map(({ offer, listing }) => (
                  <OfferCard key={offer.reference} listing={listing} offer={offer} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <p className="mt-6 text-[9.5px] leading-relaxed text-ink/30 dark:text-canvas/25">
        Prototype only — offers live in this browser session and reset when you refresh.
      </p>
    </div>
  );
}
