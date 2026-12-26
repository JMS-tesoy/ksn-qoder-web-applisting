import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  Clock3,
  Handshake,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { Listing, Offer, OfferStatus } from '../types';
import { useListings } from '../context/ListingsContext';
import { offerErrorMessage, useOffers } from '../context/OffersContext';
import { useReservations } from '../context/ReservationsContext';
import { offerTermsLabel } from '../lib/offers';
import { cn, formatDate, formatPeso, listingLocation, pluralize } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useToast } from '../context/ToastContext';
import { AgentSectionNav } from '../components/AgentSectionNav';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { OfferStatusBadge } from '../components/OfferStatusBadge';
import { PropertyImage } from '../components/PropertyImage';
import { fieldClass, labelClass } from '../components/FormStyles';

type StatusFilter = 'all' | OfferStatus;

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'countered', label: 'Countered' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'declined', label: 'Declined' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

const iconActionClass =
  'grid size-9 shrink-0 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition hover:border-primary/30 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

const NOTE_MAX = 400;

function suggestedCounter(offer: Offer, listing?: Listing) {
  const price = listing?.price ?? null;
  const cap = price === null ? null : Math.floor(price * 1.2);
  const target =
    price === null ? offer.amount : Math.round((offer.amount + price) / 2 / 10000) * 10000;
  let value = Math.max(offer.amount, target);
  if (cap !== null) value = Math.min(value, cap);
  return Math.max(100000, value);
}

type ConfirmTarget =
  | { kind: 'accept' | 'decline' | 'release'; offer: Offer }
  | null;

export function AgentOffers() {
  const { listings } = useListings();
  const { agentOffers, agentRespondToOffer, loading, loadError, refresh } = useOffers();
  const { agentReservations } = useReservations();
  const { showToast } = useToast();
  usePageTitle('Offer review');

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget>(null);
  const [counterTarget, setCounterTarget] = useState<Offer | null>(null);
  const [counterAmount, setCounterAmount] = useState('');
  const [counterNote, setCounterNote] = useState('');

  const listingById = useMemo(
    () => new Map(listings.map((listing) => [listing.id, listing])),
    [listings],
  );

  const activeReservationByListing = useMemo(() => {
    const map = new Map<string, string>();
    for (const reservation of agentReservations) {
      if (reservation.status !== 'cancelled' && reservation.status !== 'completed') {
        map.set(reservation.listingId, reservation.reference);
      }
    }
    return map;
  }, [agentReservations]);

  const counts = useMemo(
    () => ({
      all: agentOffers.length,
      submitted: agentOffers.filter((offer) => offer.status === 'submitted').length,
      countered: agentOffers.filter((offer) => offer.status === 'countered').length,
      accepted: agentOffers.filter((offer) => offer.status === 'accepted').length,
      declined: agentOffers.filter((offer) => offer.status === 'declined').length,
      withdrawn: agentOffers.filter((offer) => offer.status === 'withdrawn').length,
    }),
    [agentOffers],
  );

  const sorted = useMemo(
    () => [...agentOffers].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [agentOffers],
  );
  const visible = useMemo(
    () => (filter === 'all' ? sorted : sorted.filter((offer) => offer.status === filter)),
    [sorted, filter],
  );

  const counterListing = counterTarget ? listingById.get(counterTarget.listingId) : undefined;
  const counterValue = Number(counterAmount.replace(/[^\d]/g, ''));
  const counterCap =
    counterListing?.price != null ? Math.floor(counterListing.price * 1.2) : null;
  const counterError =
    !counterTarget || !counterAmount
      ? 'Enter a counter amount.'
      : counterValue < 100000
        ? 'Enter at least ₱100,000.'
        : counterValue < counterTarget.amount
          ? `Counter must be at least the buyer’s offer of ${formatPeso(counterTarget.amount)}.`
          : counterCap !== null && counterValue > counterCap
            ? `Counter cannot exceed ${formatPeso(counterCap)} (120% of asking).`
            : counterNote.trim().length > NOTE_MAX
              ? 'Keep your note under 400 characters.'
              : null;

  const openCounter = (offer: Offer) => {
    const listing = listingById.get(offer.listingId);
    setCounterTarget(offer);
    setCounterAmount(String(suggestedCounter(offer, listing)));
    setCounterNote('');
  };

  const respond = async (
    offer: Offer,
    action: 'accept' | 'counter' | 'decline',
    options?: { counterAmount?: number; note?: string },
  ) => {
    if (busyId) return false;
    setBusyId(offer.id);
    try {
      const updated = await agentRespondToOffer(offer.reference, action, options);
      if (action === 'accept') {
        showToast(`Offer ${offer.reference} accepted. ${offer.buyer.name} was notified in KSN.`);
      } else if (action === 'counter') {
        showToast(
          `Counteroffer of ${formatPeso(updated.counterAmount ?? options?.counterAmount ?? 0)} sent to ${offer.buyer.name}.`,
        );
      } else if (offer.status === 'accepted') {
        showToast(`Offer ${offer.reference} released. The buyer was notified in KSN.`);
      } else {
        showToast(`Offer ${offer.reference} declined. ${offer.buyer.name} was notified in KSN.`);
      }
      return true;
    } catch (error) {
      showToast(offerErrorMessage(error), 'info');
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirm = async () => {
    if (!confirmTarget) return;
    const { kind, offer } = confirmTarget;
    const action = kind === 'accept' ? 'accept' : 'decline';
    const ok = await respond(offer, action);
    if (ok) setConfirmTarget(null);
  };

  const handleCounterSubmit = async () => {
    if (!counterTarget || counterError || busyId) return;
    const ok = await respond(counterTarget, 'counter', {
      counterAmount: counterValue,
      note: counterNote.trim() || undefined,
    });
    if (ok) setCounterTarget(null);
  };

  const confirmCopy = (() => {
    if (!confirmTarget) return null;
    const { kind, offer } = confirmTarget;
    const listing = listingById.get(offer.listingId);
    if (kind === 'accept') {
      return {
        eyebrow: 'Accept offer',
        title: 'Accept this offer?',
        body: `${offer.buyer.name} offered ${formatPeso(offer.amount)} (${offerTermsLabel(offer.terms)}) for ${listing?.title ?? 'your listing'}. Accepting notifies the buyer so they can reserve the lot.`,
        button: 'Accept offer',
      };
    }
    if (kind === 'release') {
      return {
        eyebrow: 'Release offer',
        title: 'Release this accepted offer?',
        body: `${offer.buyer.name} has not reserved ${listing?.title ?? 'this listing'} yet. Releasing clears the accepted offer and opens the parcel to new offers. The buyer will be notified in KSN.`,
        button: 'Release offer',
      };
    }
    return {
      eyebrow: 'Decline offer',
      title: 'Decline this offer?',
      body: `${offer.buyer.name} offered ${formatPeso(offer.amount)} (${offerTermsLabel(offer.terms)}) for ${listing?.title ?? 'your listing'}. The buyer will be notified in KSN and the parcel stays open to other offers.`,
      button: 'Decline offer',
    };
  })();

  return (
    <div className="container-wide pb-12 pt-4 sm:pb-20 sm:pt-9">
      <AgentSectionNav />

      <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-on-surface-variant">Agent workspace · Offer review</p>
          <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
            Offers, <span className="italic text-on-surface-variant">reviewed.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant sm:mt-3 sm:block">
            Accept, counter, or decline buyer offers on your listings. Responses are saved and
            notify the buyer in KSN.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-3.5 text-body-md font-bold text-on-surface-variant max-lg:bg-surface">
            <Handshake className="size-3.5 text-primary" strokeWidth={1.9} />
            {counts.submitted} awaiting review
          </span>
        </div>
      </div>

      <div className="mt-5 grid max-w-3xl grid-cols-3 divide-x divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface sm:mt-7">
        <div className="px-4 py-4 sm:px-5">
          <Clock3 className="size-3.5 text-tertiary" strokeWidth={1.9} />
          <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
            {counts.submitted}
          </p>
          <p className="mt-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
            Awaiting review
          </p>
        </div>
        <div className="px-4 py-4 sm:px-5">
          <RotateCcw className="size-3.5 text-primary" strokeWidth={1.9} />
          <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
            {counts.countered}
          </p>
          <p className="mt-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
            Countered
          </p>
        </div>
        <div className="px-4 py-4 sm:px-5">
          <Check className="size-3.5 text-primary" strokeWidth={1.9} />
          <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
            {counts.accepted}
          </p>
          <p className="mt-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
            Accepted
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-1.5">
        {FILTERS.map((option) => {
          const active = filter === option.value;
          return (
            <button
              aria-pressed={active}
              className={cn(
                'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-label-md font-bold transition',
                active
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant text-on-surface-variant hover:border-primary/30 hover:text-primary',
              )}
              key={option.value}
              onClick={() => setFilter(option.value)}
              type="button"
            >
              {option.label}
              <span
                className={cn(
                  'grid min-w-[16px] place-items-center rounded-full px-1 text-label-sm leading-none',
                  active
                    ? 'bg-surface-low/20 text-white'
                    : 'bg-surface-container text-on-surface-variant',
                )}
              >
                {counts[option.value]}
              </span>
            </button>
          );
        })}
      </div>

      <section className="mt-5 sm:mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-body-md font-bold uppercase text-on-surface-variant">Offers</h2>
          <span className="text-label-md text-on-surface-variant">
            {visible.length} {pluralize(visible.length, 'offer')}
          </span>
        </div>

        {loading && agentOffers.length === 0 ? (
          <p className="mt-6 text-body-md text-on-surface-variant">Loading offers...</p>
        ) : loadError && agentOffers.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              action={
                <Button onClick={() => void refresh()} variant="outline">
                  Try again
                </Button>
              }
              description="We could not load offers right now. Check your connection and try again."
              eyebrow="Something went wrong"
              title="Offers are unavailable."
            />
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              action={
                filter !== 'all' ? (
                  <Button onClick={() => setFilter('all')} variant="outline">
                    Show all offers
                  </Button>
                ) : undefined
              }
              description={
                filter === 'all'
                  ? 'Offers made on your listings will appear here for review.'
                  : 'No offers match this status. Show all offers to see the rest.'
              }
              eyebrow="Nothing in this view"
              title="No offers here."
            />
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface">
            {visible.map((offer) => (
              <OfferRow
                activeReservationReference={activeReservationByListing.get(offer.listingId)}
                busy={busyId === offer.id}
                key={offer.id}
                listing={listingById.get(offer.listingId)}
                offer={offer}
                onAccept={() => setConfirmTarget({ kind: 'accept', offer })}
                onCounter={() => openCounter(offer)}
                onDecline={() => setConfirmTarget({ kind: 'decline', offer })}
                onRelease={() => setConfirmTarget({ kind: 'release', offer })}
              />
            ))}
          </ul>
        )}
      </section>

      <p className="mt-6 max-w-2xl text-label-sm leading-relaxed text-on-surface-variant">
        Only offers on your listings appear here. Accepting notifies the buyer so they can reserve;
        releasing is only possible when no reservation is active.
      </p>

      <Modal
        className="sm:max-w-md"
        label={
          confirmTarget?.kind === 'accept'
            ? 'Accept offer'
            : confirmTarget?.kind === 'release'
              ? 'Release offer'
              : 'Decline offer'
        }
        onClose={() => {
          if (!busyId) setConfirmTarget(null);
        }}
        open={Boolean(confirmTarget)}
      >
        {confirmCopy && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-tertiary">{confirmCopy.eyebrow}</p>
              <h2 className="mt-3 font-display text-headline-lg text-on-surface">
                {confirmCopy.title}
              </h2>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              {confirmCopy.body}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button
                disabled={Boolean(busyId)}
                onClick={() => setConfirmTarget(null)}
                variant="outline"
              >
                Keep as is
              </Button>
              <Button
                disabled={Boolean(busyId)}
                onClick={() => void handleConfirm()}
                variant={confirmTarget?.kind === 'decline' ? 'clay' : 'primary'}
              >
                {confirmTarget?.kind === 'accept' ? (
                  <Check className="size-3.5" strokeWidth={2} />
                ) : (
                  <XCircle className="size-3.5" strokeWidth={1.9} />
                )}
                {confirmCopy.button}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        className="sm:max-w-lg"
        label="Send counteroffer"
        onClose={() => {
          if (!busyId) setCounterTarget(null);
        }}
        open={Boolean(counterTarget)}
      >
        {counterTarget && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-tertiary">Counter offer</p>
              <h2 className="mt-3 font-display text-headline-lg text-on-surface">
                Send a counteroffer.
              </h2>
              <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant">
                {counterTarget.buyer.name} offered {formatPeso(counterTarget.amount)} ·{' '}
                {offerTermsLabel(counterTarget.terms)}
                {counterListing?.price != null && (
                  <> · asking {formatPeso(counterListing.price)}</>
                )}
              </p>
            </div>

            <label className={cn(labelClass, 'mt-5')} htmlFor="counter-amount">
              Counter amount
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-lg text-on-surface-variant">
                ₱
              </span>
              <input
                className={cn(fieldClass, 'pl-9 font-display text-title-md')}
                disabled={Boolean(busyId)}
                id="counter-amount"
                inputMode="numeric"
                onChange={(event) => setCounterAmount(event.target.value.replace(/[^\d]/g, ''))}
                value={counterAmount}
              />
            </div>
            <p className="mt-1.5 text-label-sm text-on-surface-variant">
              Minimum {formatPeso(Math.max(100000, counterTarget.amount))}
              {counterCap !== null && ` · maximum ${formatPeso(counterCap)} (120% of asking)`}
            </p>
            {counterAmount && counterError && (
              <p className="mt-1.5 text-label-sm font-semibold text-error" role="alert">
                {counterError}
              </p>
            )}

            <label className={cn(labelClass, 'mt-4')} htmlFor="counter-note">
              Note to the buyer{' '}
              <span className="font-medium normal-case text-on-surface-variant">(optional)</span>
            </label>
            <textarea
              className={cn(fieldClass, 'mt-1.5 min-h-[74px] resize-none leading-relaxed')}
              disabled={Boolean(busyId)}
              id="counter-note"
              maxLength={NOTE_MAX}
              onChange={(event) => setCounterNote(event.target.value)}
              placeholder="Why this figure works, or the terms you can offer."
              value={counterNote}
            />

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                disabled={Boolean(busyId)}
                onClick={() => setCounterTarget(null)}
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                disabled={Boolean(busyId) || Boolean(counterError)}
                onClick={() => void handleCounterSubmit()}
              >
                <RotateCcw className="size-3.5" strokeWidth={1.9} />
                {busyId === counterTarget.id ? 'Sending...' : 'Send counteroffer'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function OfferRow({
  offer,
  listing,
  activeReservationReference,
  busy,
  onAccept,
  onCounter,
  onDecline,
  onRelease,
}: {
  offer: Offer;
  listing?: Listing;
  activeReservationReference?: string;
  busy: boolean;
  onAccept: () => void;
  onCounter: () => void;
  onDecline: () => void;
  onRelease: () => void;
}) {
  return (
    <li className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:gap-5 sm:p-5">
      <div className="flex min-w-0 flex-1 gap-3 sm:gap-4">
        {listing ? (
          <Link
            aria-label={`View ${listing.title}`}
            className="relative hidden h-20 w-24 shrink-0 overflow-hidden rounded-xl sm:block"
            to={`/listings/${listing.slug}`}
          >
            <PropertyImage alt={listing.title} sizes="96px" src={listing.images[0]} />
          </Link>
        ) : null}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <OfferStatusBadge status={offer.status} />
            <span className="text-label-sm font-bold uppercase text-on-surface-variant">
              {offer.reference}
            </span>
            <span className="ml-auto text-label-sm text-on-surface-variant">
              {formatDate(offer.createdAt.slice(0, 10))}
            </span>
          </div>

          <p className="mt-1.5 font-display text-body-md font-semibold leading-tight text-on-surface">
            {listing?.title ?? 'Listing unavailable'}
          </p>
          {listing && (
            <Link
              className="mt-0.5 flex items-center gap-1 text-label-sm text-on-surface-variant transition hover:text-primary"
              to={`/listings/${listing.slug}`}
            >
              <MapPin className="size-2.5 shrink-0" strokeWidth={1.9} />
              <span className="truncate">{listingLocation(listing)}</span>
            </Link>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-outline-variant bg-surface-container/60 px-3 py-2.5">
            <span className="font-display text-headline-sm leading-none text-on-surface">
              {formatPeso(offer.amount)}
            </span>
            <span className="text-label-md font-semibold text-on-surface-variant">
              {offerTermsLabel(offer.terms)}
              {listing?.price != null &&
                ` · ${Math.round((offer.amount / listing.price) * 100)}% of asking ${formatPeso(listing.price)}`}
            </span>
          </div>

          {offer.status === 'countered' && offer.counterAmount && (
            <p className="mt-2 text-label-md font-semibold text-on-surface">
              Countered at {formatPeso(offer.counterAmount)} — awaiting buyer response
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-label-md text-on-surface-variant">
            <span className="font-bold text-on-surface">{offer.buyer.name}</span>
            <a
              className="underline-offset-2 hover:text-primary hover:underline"
              href={`mailto:${offer.buyer.email}`}
            >
              {offer.buyer.email}
            </a>
            <a
              className="underline-offset-2 hover:text-primary hover:underline"
              href={`tel:${offer.buyer.phone.replace(/\s/g, '')}`}
            >
              {offer.buyer.phone}
            </a>
          </div>

          {offer.message && (
            <p className="mt-2 text-label-md leading-relaxed text-on-surface-variant">
              “{offer.message}”
            </p>
          )}

          {offer.history.length > 0 && (
            <ol className="mt-3 space-y-1.5 border-t border-outline-variant pt-2.5">
              {[...offer.history].reverse().map((event, index) => (
                <li
                  className="text-label-sm leading-relaxed text-on-surface-variant"
                  key={`${event.at}-${index}`}
                >
                  <span className="font-bold text-on-surface">{event.label}</span>
                  <span className="text-on-surface-variant">
                    {' '}
                    · {formatDate(event.at.slice(0, 10))}
                  </span>
                  {event.note && (
                    <span className="block text-label-sm text-on-surface-variant">
                      “{event.note}”
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-outline-variant pt-3 sm:max-w-[230px] sm:border-0 sm:pt-0">
        {offer.status === 'submitted' && (
          <>
            <Button disabled={busy} onClick={onAccept} size="sm">
              <Check className="size-3.5" strokeWidth={2} />
              Accept
            </Button>
            <Button disabled={busy} onClick={onCounter} size="sm" variant="outline">
              <RotateCcw className="size-3.5" strokeWidth={1.9} />
              Counter
            </Button>
            <Button disabled={busy} onClick={onDecline} size="sm" variant="outline">
              <XCircle className="size-3.5" strokeWidth={1.9} />
              Decline
            </Button>
          </>
        )}
        {offer.status === 'accepted' &&
          (activeReservationReference ? (
            <Link
              className="text-label-sm font-bold text-primary underline-offset-2 hover:underline"
              to="/agent/reservations"
            >
              Reservation active · {activeReservationReference}
            </Link>
          ) : (
            <Button disabled={busy} onClick={onRelease} size="sm" variant="outline">
              <RotateCcw className="size-3.5" strokeWidth={1.9} />
              Release offer
            </Button>
          ))}
        <a
          aria-label={`Email ${offer.buyer.name}`}
          className={iconActionClass}
          href={`mailto:${offer.buyer.email}`}
        >
          <Mail className="size-3.5" strokeWidth={1.9} />
        </a>
        <a
          aria-label={`Call ${offer.buyer.name}`}
          className={cn(iconActionClass, 'hidden sm:grid')}
          href={`tel:${offer.buyer.phone.replace(/\s/g, '')}`}
        >
          <Phone className="size-3.5" strokeWidth={1.9} />
        </a>
        {listing && (
          <Link
            aria-label={`View ${listing.title}`}
            className={iconActionClass}
            to={`/listings/${listing.slug}`}
          >
            <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
          </Link>
        )}
      </div>
    </li>
  );
}
