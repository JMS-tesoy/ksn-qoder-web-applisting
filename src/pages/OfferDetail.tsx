import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Handshake,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { listings } from '../data';
import { offerTermsLabel } from '../lib/offers';
import { usePageTitle } from '../lib/usePageTitle';
import { formatDate, formatPeso, cn } from '../lib/utils';
import { useOffers } from '../context/OffersContext';
import { useReservations } from '../context/ReservationsContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { InquiryComposer } from '../components/InquiryComposer';
import { Modal } from '../components/Modal';
import { OfferStatusBadge } from '../components/OfferStatusBadge';
import { PropertyImage } from '../components/PropertyImage';
import { ReservationCheckout } from '../components/ReservationCheckout';

export function OfferDetail() {
  const { reference } = useParams();
  const { offerByReference, withdrawOffer, simulateAdvisorReview, respondToCounter } = useOffers();
  const { reservations } = useReservations();
  const { showToast } = useToast();
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const offer = reference ? offerByReference(reference) : undefined;
  const listing = offer ? listings.find((item) => item.id === offer.listingId) : undefined;
  const reservation = offer
    ? reservations.find(
        (item) =>
          item.listingId === offer.listingId &&
          item.status !== 'cancelled' &&
          item.status !== 'completed',
      )
    : undefined;

  usePageTitle(offer ? `Offer ${offer.reference}` : 'Offer not found');

  if (!offer || !listing) {
    return (
      <div className="container-wide py-16 sm:py-24">
        <EmptyState
          action={
            <Link className={buttonStyles('primary', 'md')} to="/offers">
              View your offers
              <ArrowUpRight className="size-4" strokeWidth={1.8} />
            </Link>
          }
          description="This offer may no longer exist in this browsing session. Offers reset when the tab is refreshed."
          eyebrow="Offer unavailable"
          title="We could not find that offer."
        />
      </div>
    );
  }

  const active = offer.status === 'submitted' || offer.status === 'countered';
  const askingPercent = listing.price ? Math.round((offer.amount / listing.price) * 100) : 0;
  const counter = offer.status === 'countered' ? (offer.counterAmount ?? 0) : null;

  const handleSimulate = () => {
    const countered = simulateAdvisorReview(offer.reference);
    if (countered?.counterAmount) {
      showToast(`Seller countered at ${formatPeso(countered.counterAmount)}.`);
    }
  };

  const handleRespond = (accept: boolean) => {
    const responded = respondToCounter(offer.reference, accept);
    if (responded) {
      showToast(
        accept
          ? 'Counteroffer accepted. Your advisor will confirm next steps.'
          : 'Counteroffer declined. The seller has been notified.',
      );
    }
  };

  const handleWithdraw = () => {
    withdrawOffer(offer.reference);
    setWithdrawOpen(false);
    showToast('Offer withdrawn. The parcel is open to other buyers.', 'info');
  };

  return (
    <div className="container-wide pb-20 pt-4 sm:pt-9">
      <Link
        className="group mb-6 hidden items-center gap-2 text-[11px] font-semibold text-ink/45 transition hover:text-forest dark:text-canvas/40 dark:hover:text-sun lg:inline-flex"
        to="/offers"
      >
        <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" strokeWidth={2} />
        All offers
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-moss dark:text-sage">{offer.reference}</p>
          <h1 className="mt-3 text-balance font-display text-[1.9rem] leading-[0.98] tracking-[-0.045em] text-ink dark:text-canvas sm:text-[3rem] sm:leading-[0.99]">
            {listing.title}
          </h1>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px] font-medium text-ink/50 dark:text-canvas/45">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 text-clay dark:text-sun" strokeWidth={1.9} />
              {listing.barangay}, {listing.city}
            </span>
            <span className="size-1 rounded-full bg-ink/20 dark:bg-canvas/20" />
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5" strokeWidth={1.9} />
              Offered {formatDate(offer.createdAt.slice(0, 10))}
            </span>
          </p>
        </div>
        <OfferStatusBadge className="self-start sm:self-auto" status={offer.status} />
      </div>

      <div className="mt-5 grid gap-8 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-12">
        <div className="min-w-0 space-y-6">
          {offer.status === 'accepted' && (
            <div className="flex items-start gap-3 rounded-2xl border border-forest/20 bg-forest/[0.06] px-4 py-3.5 dark:border-sun/25 dark:bg-sun/[0.07]">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-forest dark:text-sun" strokeWidth={2} />
              <div>
                <p className="text-[12px] font-bold text-forest dark:text-sun">
                  Offer accepted — the price is yours.
                </p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-ink/50 dark:text-canvas/45">
                  Reserve the parcel to hold it while documents are prepared, or message your
                  advisor to schedule the signing.
                </p>
              </div>
            </div>
          )}

          <section className="surface overflow-hidden rounded-[1.6rem]">
            <div className="border-b border-ink/[0.06] px-5 py-4 dark:border-white/[0.06]">
              <p className="eyebrow text-moss dark:text-sage">Your figure</p>
              <h2 className="mt-1.5 font-display text-[1.55rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
                {formatPeso(offer.amount)}
              </h2>
              <p className="mt-2 text-[10.5px] font-medium text-ink/40 dark:text-canvas/35">
                Asking {formatPeso(listing.price)} · your offer is {askingPercent}% of asking ·{' '}
                {offerTermsLabel(offer.terms)}
              </p>
            </div>

            <div className="grid gap-px bg-ink/[0.06] dark:bg-white/[0.06] sm:grid-cols-3">
              {[
                ['Asking price', formatPeso(listing.price)],
                ['Your offer', formatPeso(offer.amount)],
                ['Difference', `${Math.round(((offer.amount - listing.price) / listing.price) * 100)}%`],
              ].map(([label, value]) => (
                <div className="bg-white px-5 py-3.5 dark:bg-night-card" key={label}>
                  <p className="text-[8.5px] font-bold uppercase tracking-[0.13em] text-ink/35 dark:text-canvas/30">
                    {label}
                  </p>
                  <p className="mt-1.5 font-display text-[1.2rem] leading-none tracking-[-0.02em] text-ink dark:text-canvas">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            {counter !== null && (
              <div className="border-t border-sun/25 bg-sun/[0.07] px-5 py-4 dark:border-sun/20 dark:bg-sun/[0.06]">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#8A6218] dark:text-sun">
                      Seller&apos;s counter
                    </p>
                    <p className="mt-1 font-display text-[1.35rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas">
                      {formatPeso(counter)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={() => handleRespond(true)} size="md">
                      Accept counter
                    </Button>
                    <Button onClick={() => handleRespond(false)} size="md" variant="outline">
                      Decline
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {offer.message && (
              <div className="border-t border-ink/[0.06] px-5 py-4 dark:border-white/[0.06]">
                <p className="text-[8.5px] font-bold uppercase tracking-[0.13em] text-ink/35 dark:text-canvas/30">
                  Your note to the seller
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-ink/60 dark:text-canvas/55">
                  “{offer.message}”
                </p>
              </div>
            )}
          </section>

          <section className="surface overflow-hidden rounded-[1.6rem]">
            <div className="border-b border-ink/[0.06] px-5 py-4 dark:border-white/[0.06]">
              <p className="eyebrow text-moss dark:text-sage">Negotiation trail</p>
              <h2 className="mt-1.5 font-display text-[1.4rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
                Every turn of the table
              </h2>
            </div>
            <ol className="px-5 py-4">
              {[...offer.history].reverse().map((event, index) => (
                <li className="relative flex gap-3 pb-4 last:pb-0" key={`${event.at}-${index}`}>
                  <span className="relative mt-1 flex flex-col items-center">
                    <span
                      className={
                        index === 0
                          ? 'size-2 rounded-full bg-forest dark:bg-sun'
                          : 'size-2 rounded-full bg-ink/15 dark:bg-canvas/20'
                      }
                    />
                    {index < offer.history.length - 1 && (
                      <span className="mt-1 w-px flex-1 bg-ink/10 dark:bg-white/10" />
                    )}
                  </span>
                  <div className="min-w-0 pb-2">
                    <p className="text-[11.5px] font-bold text-ink dark:text-canvas">{event.label}</p>
                    {event.note && (
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink/45 dark:text-canvas/40">
                        {event.note}
                      </p>
                    )}
                    <p className="mt-1 text-[9px] font-medium uppercase tracking-[0.1em] text-ink/30 dark:text-canvas/25">
                      {formatDate(event.at.slice(0, 10))}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            {offer.status === 'submitted' && (
              <div className="flex flex-col gap-2 border-t border-ink/[0.06] px-5 py-3.5 dark:border-white/[0.06] sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[9.5px] leading-relaxed text-ink/35 dark:text-canvas/30">
                  Demo control — move this offer forward to see the seller respond.
                </p>
                <Button onClick={handleSimulate} size="sm" variant="outline">
                  Simulate advisor review
                </Button>
              </div>
            )}
          </section>

          <Link
            className="group flex items-center gap-4 rounded-[1.6rem] border border-ink/[0.07] bg-white p-3.5 shadow-soft transition hover:shadow-card dark:border-white/[0.07] dark:bg-night-card"
            to={`/listings/${listing.slug}`}
          >
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl">
              <PropertyImage alt={listing.title} src={listing.images[0]} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink/35 dark:text-canvas/30">
                The parcel
              </p>
              <p className="mt-0.5 truncate text-[13px] font-bold text-ink dark:text-canvas">
                {listing.title}
              </p>
              <p className="mt-0.5 text-[10px] text-ink/40 dark:text-canvas/35">
                {formatPeso(listing.price)} · {listing.areaSqm.toLocaleString('en-PH')} m²
              </p>
            </div>
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-ink/10 text-ink/45 transition group-hover:border-forest/30 group-hover:text-forest dark:border-white/10 dark:text-canvas/40 dark:group-hover:text-sun">
              <ArrowUpRight className="size-4" strokeWidth={1.9} />
            </span>
          </Link>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <section className="surface rounded-[1.6rem] p-5">
            <p className="eyebrow text-moss dark:text-sage">Your advisor</p>
            <div className="mt-3 flex items-center gap-3">
              <img
                alt={listing.agent.name}
                className="size-12 rounded-full border border-ink/10 object-cover dark:border-white/10"
                src={listing.agent.avatar}
              />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-ink dark:text-canvas">
                  {listing.agent.name}
                </p>
                <p className="mt-0.5 text-[10px] text-ink/45 dark:text-canvas/40">
                  {listing.agent.role}
                </p>
                <p className="text-[9.5px] text-ink/35 dark:text-canvas/30">
                  {listing.agent.responseTime}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {offer.status === 'accepted' &&
                (reservation ? (
                  <Link
                    className={cn(buttonStyles('clay', 'lg'), 'w-full')}
                    to={`/reservations/${reservation.reference}`}
                  >
                    <ShieldCheck className="size-4" strokeWidth={1.9} />
                    View reservation
                  </Link>
                ) : (
                  <Button
                    className="w-full"
                    onClick={() => setCheckoutOpen(true)}
                    size="lg"
                    variant="clay"
                  >
                    <Handshake className="size-4" strokeWidth={1.9} />
                    Reserve this lot
                  </Button>
                ))}
              <Button className="w-full" onClick={() => setInquiryOpen(true)} size="lg" variant="outline">
                <MessageCircle className="size-4" strokeWidth={1.9} />
                Message advisor
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <a
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-canvas text-[10.5px] font-semibold text-ink/60 transition hover:bg-sage/40 hover:text-forest dark:bg-white/[0.05] dark:text-canvas/55 dark:hover:bg-white/[0.09]"
                  href={`tel:${listing.agent.phone.replace(/\s/g, '')}`}
                >
                  <Phone className="size-3" strokeWidth={1.9} />
                  Call
                </a>
                <a
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-canvas text-[10.5px] font-semibold text-ink/60 transition hover:bg-sage/40 hover:text-forest dark:bg-white/[0.05] dark:text-canvas/55 dark:hover:bg-white/[0.09]"
                  href={`mailto:${listing.agent.email}`}
                >
                  <Mail className="size-3" strokeWidth={1.9} />
                  Email
                </a>
              </div>
              {active && (
                <button
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full text-[10.5px] font-semibold text-ink/40 transition hover:text-clay dark:text-canvas/35 dark:hover:text-[#E7A88D]"
                  onClick={() => setWithdrawOpen(true)}
                  type="button"
                >
                  Withdraw this offer
                </button>
              )}
            </div>
          </section>

          <p className="px-1 text-[9px] leading-relaxed text-ink/30 dark:text-canvas/25">
            Offers are session-only. Nothing is sent to a real seller and figures reset when the
            tab is refreshed.
          </p>
        </aside>
      </div>

      <Modal className="sm:max-w-md" label="Withdraw offer" onClose={() => setWithdrawOpen(false)} open={withdrawOpen}>
        <div className="p-6 sm:p-7">
          <p className="eyebrow text-clay">Withdraw offer</p>
          <h2 className="mt-2 font-display text-[1.7rem] leading-[1.02] tracking-[-0.04em] text-ink dark:text-canvas">
            Take {offer.reference} off the table?
          </h2>
          <p className="mt-2 text-[11.5px] leading-relaxed text-ink/50 dark:text-canvas/45">
            The seller will be notified and the parcel stays open to other buyers. This cannot be
            undone in this session.
          </p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button className="w-full sm:w-auto" onClick={() => setWithdrawOpen(false)} variant="outline">
              Keep offer
            </Button>
            <Button className="w-full sm:w-auto" onClick={handleWithdraw} variant="clay">
              Withdraw offer
            </Button>
          </div>
        </div>
      </Modal>

      <InquiryComposer listing={listing} onClose={() => setInquiryOpen(false)} open={inquiryOpen} />
      <ReservationCheckout
        listing={listing}
        onClose={() => setCheckoutOpen(false)}
        open={checkoutOpen}
      />
    </div>
  );
}
