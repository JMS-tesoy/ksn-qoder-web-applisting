import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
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
import { useListings } from '../context/ListingsContext';
import { offerTermsLabel } from '../lib/offers';
import { usePageTitle } from '../lib/usePageTitle';
import { formatDate, formatPeso, cn, listingLocation } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { offerErrorMessage, useOffers } from '../context/OffersContext';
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
  const { listings } = useListings();
  const { reference } = useParams();
  const {
    offerByReference,
    withdrawOffer,
    simulateAdvisorReview,
    respondToCounter,
    loading,
  } = useOffers();
  const { reservations, loading: reservationsLoading } = useReservations();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [busy, setBusy] = useState<'simulate' | 'respond' | 'withdraw' | null>(null);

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

  useEffect(() => {
    if (!offer || !listing || !user || searchParams.get('reserve') !== '1') return;
    if (reservationsLoading) return;
    if (!reservation) setCheckoutOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('reserve');
    setSearchParams(next, { replace: true });
  }, [listing, offer, reservation, reservationsLoading, searchParams, setSearchParams, user]);

  if (!offer || !listing) {
    if (loading) {
      return (
        <div className="container-wide py-16 sm:py-24">
          <p className="text-body-md text-on-surface-variant ">Loading your offer...</p>
        </div>
      );
    }
    return (
      <div className="container-wide py-16 sm:py-24">
        <EmptyState
          action={
            <Link className={buttonStyles('primary', 'md')} to="/offers">
              View your offers
              <ArrowUpRight className="size-4" strokeWidth={1.8} />
            </Link>
          }
          description="This offer may not belong to your account, or it may have been removed."
          eyebrow="Offer unavailable"
          title="We could not find that offer."
        />
      </div>
    );
  }

  const active = offer.status === 'submitted' || offer.status === 'countered';
  const askingPercent = listing.price ? Math.round((offer.amount / listing.price) * 100) : 0;
  const counter = offer.status === 'countered' ? (offer.counterAmount ?? 0) : null;

  const handleSimulate = async () => {
    if (busy) return;
    setBusy('simulate');
    try {
      const countered = await simulateAdvisorReview(offer.reference);
      if (countered.counterAmount) {
        showToast(`Simulated seller counter at ${formatPeso(countered.counterAmount)}.`);
      }
    } catch (error) {
      showToast(offerErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const handleRespond = async (accept: boolean) => {
    if (busy) return;
    setBusy('respond');
    try {
      await respondToCounter(offer.reference, accept);
      showToast(
        accept
          ? 'Counteroffer accepted. Your offer is now accepted.'
          : 'Counteroffer declined. The offer is closed.',
      );
    } catch (error) {
      showToast(offerErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const handleWithdraw = async () => {
    if (busy) return;
    setBusy('withdraw');
    try {
      await withdrawOffer(offer.reference);
      setWithdrawOpen(false);
      showToast('Offer withdrawn. The parcel is open to other buyers.', 'info');
    } catch (error) {
      showToast(offerErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="container-wide pb-20 pt-4 sm:pt-9">
      <Link
        className="group mb-6 hidden items-center gap-2 text-body-md font-semibold text-on-surface-variant transition hover:text-primary   lg:inline-flex"
        to="/offers"
      >
        <ArrowLeft className="size-3.5 transition-transform " strokeWidth={2} />
        All offers
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-on-surface-variant ">{offer.reference}</p>
          <h1 className="mt-3 text-balance font-display text-headline-lg   text-on-surface  sm:text-headline-lg">
            {listing.title}
          </h1>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-body-md font-medium text-on-surface-variant ">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 text-tertiary " strokeWidth={1.9} />
              {listingLocation(listing)}
            </span>
            <span className="size-1 rounded-full bg-surface-container " />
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
            <div className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary-container px-4 py-3.5 ">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-primary " strokeWidth={2} />
              <div>
                <p className="text-body-md font-bold text-primary ">
                  Offer accepted.
                </p>
                <p className="mt-1 text-label-md leading-relaxed text-on-surface-variant ">
                  The negotiation is saved to your account. You can reserve the lot next, or
                  message your advisor to arrange next steps.
                </p>
              </div>
            </div>
          )}

          <section className="surface overflow-hidden rounded-2xl">
            <div className="border-b border-outline-variant px-5 py-4 ">
              <p className="eyebrow text-on-surface-variant ">Your figure</p>
              <h2 className="mt-1.5 font-display text-headline-md leading-none  text-on-surface ">
                {formatPeso(offer.amount)}
              </h2>
              <p className="mt-2 text-label-md font-medium text-on-surface-variant ">
                Asking {formatPeso(listing.price)}
                {listing.price !== null && ` · your offer is ${askingPercent}% of asking`} ·{' '}
                {offerTermsLabel(offer.terms)}
              </p>
            </div>

            <div className="grid gap-px bg-surface-container  sm:grid-cols-3">
              {[
                ['Asking price', formatPeso(listing.price)],
                ['Your offer', formatPeso(offer.amount)],
                [
                  'Difference',
                  listing.price === null
                    ? '—'
                    : `${Math.round(((offer.amount - listing.price) / listing.price) * 100)}%`,
                ],
              ].map(([label, value]) => (
                <div className="bg-surface-low px-5 py-3.5 " key={label}>
                  <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                    {label}
                  </p>
                  <p className="mt-1.5 font-display text-headline-sm leading-none  text-on-surface ">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            {counter !== null && (
              <div className="border-t border-warm-sand/60 bg-secondary-container px-5 py-4 ">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-label-sm font-bold uppercase  text-secondary ">
                      Seller&apos;s counter
                    </p>
                    <p className="mt-1 font-display text-headline-sm leading-none  text-on-surface ">
                      {formatPeso(counter)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button disabled={busy !== null} onClick={() => void handleRespond(true)} size="md">
                      Accept counter
                    </Button>
                    <Button
                      disabled={busy !== null}
                      onClick={() => void handleRespond(false)}
                      size="md"
                      variant="outline"
                    >
                      Decline
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {offer.message && (
              <div className="border-t border-outline-variant px-5 py-4 ">
                <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Your note to the seller
                </p>
                <p className="mt-1.5 text-body-md leading-relaxed text-on-surface-variant ">
                  “{offer.message}”
                </p>
              </div>
            )}
          </section>

          <section className="surface overflow-hidden rounded-2xl">
            <div className="border-b border-outline-variant px-5 py-4 ">
              <p className="eyebrow text-on-surface-variant ">Negotiation trail</p>
              <h2 className="mt-1.5 font-display text-headline-sm leading-none  text-on-surface ">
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
                          ? 'size-2 rounded-full bg-primary '
                          : 'size-2 rounded-full bg-surface-container '
                      }
                    />
                    {index < offer.history.length - 1 && (
                      <span className="mt-1 w-px flex-1 bg-surface-container " />
                    )}
                  </span>
                  <div className="min-w-0 pb-2">
                    <p className="text-body-md font-bold text-on-surface ">{event.label}</p>
                    {event.note && (
                      <p className="mt-0.5 text-label-md leading-relaxed text-on-surface-variant ">
                        {event.note}
                      </p>
                    )}
                    <p className="mt-1 text-label-sm font-medium uppercase  text-on-surface-variant ">
                      {formatDate(event.at.slice(0, 10))}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            {offer.status === 'submitted' && (
              <div className="flex flex-col gap-2 border-t border-outline-variant px-5 py-3.5  sm:flex-row sm:items-center sm:justify-between">
                <p className="text-label-sm leading-relaxed text-on-surface-variant ">
                  Prototype control — record the seller&apos;s simulated response to this offer.
                </p>
                <Button
                  disabled={busy !== null}
                  onClick={() => void handleSimulate()}
                  size="sm"
                  variant="outline"
                >
                  {busy === 'simulate' ? 'Recording...' : 'Simulate seller response'}
                </Button>
              </div>
            )}
          </section>

          <Link
            className="group flex items-center gap-4 rounded-2xl border border-outline-variant bg-surface-low p-3.5  transition hover: "
            to={`/listings/${listing.slug}`}
          >
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl">
              <PropertyImage alt={listing.title} sizes="64px" src={listing.images[0]} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                The parcel
              </p>
              <p className="mt-0.5 truncate text-body-md font-bold text-on-surface ">
                {listing.title}
              </p>
              <p className="mt-0.5 text-label-md text-on-surface-variant ">
                {formatPeso(listing.price)} · {listing.areaSqm.toLocaleString('en-PH')} m²
              </p>
            </div>
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition group-hover:border-primary/30 group-hover:text-primary ">
              <ArrowUpRight className="size-4" strokeWidth={1.9} />
            </span>
          </Link>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <section className="surface rounded-2xl p-5">
            <p className="eyebrow text-on-surface-variant ">Your advisor</p>
            <div className="mt-3 flex items-center gap-3">
              {listing.agent ? (
                <>
                  <img
                    alt={listing.agent.name}
                    className="size-12 rounded-full border border-outline-variant object-cover "
                    src={listing.agent.avatar}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-body-md font-bold text-on-surface ">
                      {listing.agent.name}
                    </p>
                    <p className="mt-0.5 text-label-md text-on-surface-variant ">
                      {listing.agent.role}
                    </p>
                    <p className="text-label-sm text-on-surface-variant ">
                      {listing.agent.responseTime}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <span className="grid size-12 shrink-0 place-items-center rounded-full border border-outline-variant bg-primary-container text-primary ">
                    <ShieldCheck className="size-5" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-body-md font-bold text-on-surface ">KSN advisory desk</p>
                    <p className="mt-0.5 text-label-md text-on-surface-variant ">
                      KSN advisory desk
                    </p>
                    <p className="text-label-sm text-on-surface-variant ">
                      Replies are simulated
                    </p>
                  </div>
                </>
              )}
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
                Message {listing.agent ? 'advisor' : 'the KSN desk'}
              </Button>
              {listing.agent && (
                <div className="grid grid-cols-2 gap-2">
                  <a
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-surface-container text-label-md font-semibold text-on-surface-variant transition hover:bg-primary-container/40 hover:text-primary "
                    href={`tel:${listing.agent.phone.replace(/\s/g, '')}`}
                  >
                    <Phone className="size-3" strokeWidth={1.9} />
                    Call
                  </a>
                  <a
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-surface-container text-label-md font-semibold text-on-surface-variant transition hover:bg-primary-container/40 hover:text-primary "
                    href={`mailto:${listing.agent.email}`}
                  >
                    <Mail className="size-3" strokeWidth={1.9} />
                    Email
                  </a>
                </div>
              )}
              {active && (
                <button
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-label-md font-semibold text-on-surface-variant transition hover:text-tertiary "
                  onClick={() => setWithdrawOpen(true)}
                  type="button"
                >
                  Withdraw this offer
                </button>
              )}
            </div>
          </section>

          <p className="px-1 text-label-sm leading-relaxed text-on-surface-variant ">
            Offers are saved to your account. In this prototype, seller responses are simulated
            and no real seller is notified.
          </p>
        </aside>
      </div>

      <Modal className="sm:max-w-md" label="Withdraw offer" onClose={() => setWithdrawOpen(false)} open={withdrawOpen}>
        <div className="p-6 sm:p-7">
          <p className="eyebrow text-tertiary">Withdraw offer</p>
          <h2 className="mt-2 font-display text-headline-md   text-on-surface ">
            Take {offer.reference} off the table?
          </h2>
          <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant ">
            Your offer is withdrawn and the parcel stays open to other buyers. This cannot be
            undone.
          </p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button className="w-full sm:w-auto" onClick={() => setWithdrawOpen(false)} variant="outline">
              Keep offer
            </Button>
            <Button
              className="w-full sm:w-auto"
              disabled={busy !== null}
              onClick={() => void handleWithdraw()}
              variant="clay"
            >
              {busy === 'withdraw' ? 'Withdrawing...' : 'Withdraw offer'}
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
