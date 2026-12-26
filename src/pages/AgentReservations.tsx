import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  Phone,
  XCircle,
} from 'lucide-react';
import type { Listing, Reservation, ReservationStatus } from '../types';
import { useListings } from '../context/ListingsContext';
import {
  reservationErrorMessage,
  useReservations,
} from '../context/ReservationsContext';
import {
  methodLabel,
  nextReservationStatus,
  RESERVATION_STAGES,
  reservationHoldDate,
  stageIndex,
} from '../lib/reservations';
import { cn, formatDate, formatPeso, listingLocation, pluralize } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useToast } from '../context/ToastContext';
import { AgentSectionNav } from '../components/AgentSectionNav';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { PropertyImage } from '../components/PropertyImage';
import { ReservationStatusBadge } from '../components/ReservationStatusBadge';

type StatusFilter = 'all' | ReservationStatus;

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'due-diligence', label: 'Due diligence' },
  { value: 'payments', label: 'Payments' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const iconActionClass =
  'grid size-9 shrink-0 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition hover:border-primary/30 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

function stageLabel(status: ReservationStatus) {
  if (status === 'cancelled') return 'Released';
  const stage = RESERVATION_STAGES.find((item) => item.value === status);
  return stage?.label ?? status;
}

type ConfirmTarget =
  | { kind: 'advance' | 'cancel'; reservation: Reservation }
  | null;

export function AgentReservations() {
  const { listings } = useListings();
  const { agentReservations, advanceReservation, cancelReservation, loading, loadError, refresh } =
    useReservations();
  const { showToast } = useToast();
  usePageTitle('Reservations');

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget>(null);

  const listingById = useMemo(
    () => new Map(listings.map((listing) => [listing.id, listing])),
    [listings],
  );

  const counts = useMemo(
    () => ({
      all: agentReservations.length,
      reserved: agentReservations.filter((item) => item.status === 'reserved').length,
      'due-diligence': agentReservations.filter((item) => item.status === 'due-diligence').length,
      payments: agentReservations.filter((item) => item.status === 'payments').length,
      completed: agentReservations.filter((item) => item.status === 'completed').length,
      cancelled: agentReservations.filter((item) => item.status === 'cancelled').length,
    }),
    [agentReservations],
  );

  const activeCount = counts.reserved + counts['due-diligence'] + counts.payments;
  const inProgressCount = counts['due-diligence'] + counts.payments;

  const sorted = useMemo(
    () => [...agentReservations].sort((a, b) => b.reservedAt.localeCompare(a.reservedAt)),
    [agentReservations],
  );
  const visible = useMemo(
    () => (filter === 'all' ? sorted : sorted.filter((item) => item.status === filter)),
    [sorted, filter],
  );

  const handleAdvance = async (reservation: Reservation) => {
    if (busyId) return;
    setBusyId(reservation.id);
    try {
      const advanced = await advanceReservation(reservation.reference);
      showToast(
        `Reservation ${reservation.reference} moved to ${stageLabel(advanced.status)}. The buyer was notified in KSN.`,
      );
      setConfirmTarget(null);
    } catch (error) {
      showToast(reservationErrorMessage(error), 'info');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (reservation: Reservation) => {
    if (busyId) return;
    setBusyId(reservation.id);
    try {
      await cancelReservation(reservation.reference);
      showToast(`Reservation ${reservation.reference} cancelled. The buyer was notified in KSN.`);
      setConfirmTarget(null);
    } catch (error) {
      showToast(reservationErrorMessage(error), 'info');
    } finally {
      setBusyId(null);
    }
  };

  const nextStatus = confirmTarget ? nextReservationStatus(confirmTarget.reservation.status) : null;
  const confirmListing = confirmTarget
    ? listingById.get(confirmTarget.reservation.listingId)
    : undefined;

  return (
    <div className="container-wide pb-12 pt-4 sm:pb-20 sm:pt-9">
      <AgentSectionNav />

      <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-on-surface-variant">Agent workspace · Reservations</p>
          <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
            Holds, <span className="italic text-on-surface-variant">in motion.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant sm:mt-3 sm:block">
            Track every 30-day hold on your listings, move a reservation to its next stage, or
            cancel it. Stage changes notify the buyer in KSN.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-3.5 text-body-md font-bold text-on-surface-variant max-lg:bg-surface">
            <CalendarClock className="size-3.5 text-primary" strokeWidth={1.9} />
            {activeCount} active {activeCount === 1 ? 'hold' : 'holds'}
          </span>
        </div>
      </div>

      <div className="mt-5 grid max-w-3xl grid-cols-3 divide-x divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface sm:mt-7">
        <div className="px-4 py-4 sm:px-5">
          <Clock3 className="size-3.5 text-tertiary" strokeWidth={1.9} />
          <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
            {counts.reserved}
          </p>
          <p className="mt-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
            Reserved
          </p>
        </div>
        <div className="px-4 py-4 sm:px-5">
          <CalendarDays className="size-3.5 text-primary" strokeWidth={1.9} />
          <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
            {inProgressCount}
          </p>
          <p className="mt-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
            In progress
          </p>
        </div>
        <div className="px-4 py-4 sm:px-5">
          <CheckCircle2 className="size-3.5 text-primary" strokeWidth={1.9} />
          <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
            {counts.completed}
          </p>
          <p className="mt-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
            Completed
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
          <h2 className="text-body-md font-bold uppercase text-on-surface-variant">Reservations</h2>
          <span className="text-label-md text-on-surface-variant">
            {visible.length} {pluralize(visible.length, 'reservation')}
          </span>
        </div>

        {loading && agentReservations.length === 0 ? (
          <p className="mt-6 text-body-md text-on-surface-variant">Loading reservations...</p>
        ) : loadError && agentReservations.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              action={
                <Button onClick={() => void refresh()} variant="outline">
                  Try again
                </Button>
              }
              description="We could not load reservations right now. Check your connection and try again."
              eyebrow="Something went wrong"
              title="Reservations are unavailable."
            />
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              action={
                filter !== 'all' ? (
                  <Button onClick={() => setFilter('all')} variant="outline">
                    Show all reservations
                  </Button>
                ) : undefined
              }
              description={
                filter === 'all'
                  ? 'Reservations made on your listings will appear here.'
                  : 'No reservations match this status. Show all reservations to see the rest.'
              }
              eyebrow="Nothing in this view"
              title="No reservations here."
            />
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface">
            {visible.map((reservation) => (
              <ReservationRow
                busy={busyId === reservation.id}
                key={reservation.id}
                listing={listingById.get(reservation.listingId)}
                onAdvance={() => setConfirmTarget({ kind: 'advance', reservation })}
                onCancel={() => setConfirmTarget({ kind: 'cancel', reservation })}
                reservation={reservation}
              />
            ))}
          </ul>
        )}
      </section>

      <p className="mt-6 max-w-2xl text-label-sm leading-relaxed text-on-surface-variant">
        Only reservations on your listings appear here. Holds expire after 30 days and flip to
        cancelled automatically.
      </p>

      <Modal
        className="sm:max-w-md"
        label={confirmTarget?.kind === 'advance' ? 'Advance reservation' : 'Cancel reservation'}
        onClose={() => {
          if (!busyId) setConfirmTarget(null);
        }}
        open={Boolean(confirmTarget)}
      >
        {confirmTarget && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-tertiary">
                {confirmTarget.kind === 'advance' ? 'Advance stage' : 'Cancel reservation'}
              </p>
              <h2 className="mt-3 font-display text-headline-lg text-on-surface">
                {confirmTarget.kind === 'advance' && nextStatus
                  ? `Move to ${stageLabel(nextStatus)}?`
                  : 'Cancel this reservation?'}
              </h2>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              {confirmListing?.title ?? 'Listing unavailable'} ·{' '}
              {confirmTarget.reservation.buyer.name} · {confirmTarget.reservation.reference}.
              {confirmTarget.kind === 'advance' && nextStatus
                ? ` The buyer will see the reservation move from ${stageLabel(confirmTarget.reservation.status)} to ${stageLabel(nextStatus)} and be notified in KSN.`
                : ' The parcel returns to the public listings and the buyer will be notified in KSN.'}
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
                onClick={() =>
                  confirmTarget.kind === 'advance'
                    ? void handleAdvance(confirmTarget.reservation)
                    : void handleCancel(confirmTarget.reservation)
                }
                variant={confirmTarget.kind === 'cancel' ? 'clay' : 'primary'}
              >
                {confirmTarget.kind === 'advance' ? (
                  <Check className="size-3.5" strokeWidth={2} />
                ) : (
                  <XCircle className="size-3.5" strokeWidth={1.9} />
                )}
                {busyId === confirmTarget.reservation.id
                  ? 'Updating...'
                  : confirmTarget.kind === 'advance' && nextStatus
                    ? `Move to ${stageLabel(nextStatus)}`
                    : confirmTarget.kind === 'cancel'
                      ? 'Cancel reservation'
                      : 'Advance'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function ReservationRow({
  reservation,
  listing,
  busy,
  onAdvance,
  onCancel,
}: {
  reservation: Reservation;
  listing?: Listing;
  busy: boolean;
  onAdvance: () => void;
  onCancel: () => void;
}) {
  const closed = reservation.status === 'completed' || reservation.status === 'cancelled';
  const next = nextReservationStatus(reservation.status);
  const nextStage = next ? stageLabel(next) : null;
  const currentIndex = closed ? -1 : stageIndex(reservation.status);
  const holdDate = formatDate(reservationHoldDate(reservation).slice(0, 10));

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
            <ReservationStatusBadge status={reservation.status} />
            <span className="text-label-sm font-bold uppercase text-on-surface-variant">
              {reservation.reference}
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

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-outline-variant bg-surface-container/60 px-3 py-2.5 text-label-md">
            <span className="inline-flex items-center gap-1.5 font-bold text-on-surface">
              <CalendarDays className="size-3.5 text-on-surface-variant" strokeWidth={1.8} />
              {closed ? 'Reserved' : 'Hold expires'} {closed
                ? formatDate(reservation.reservedAt.slice(0, 10))
                : holdDate}
            </span>
            <span className="text-label-sm font-semibold text-on-surface-variant">
              Stage: {stageLabel(reservation.status)}
            </span>
            <span className="text-label-sm font-semibold text-on-surface-variant">
              {methodLabel(reservation.method)} · {formatPeso(reservation.fee)}
            </span>
          </div>

          {!closed && currentIndex >= 0 && (
            <div className="mt-2.5 flex gap-1">
              {RESERVATION_STAGES.map((stage, index) => (
                <span
                  className={cn(
                    'h-1 flex-1 rounded-full',
                    index <= currentIndex ? 'bg-primary' : 'bg-surface-container',
                  )}
                  key={stage.value}
                />
              ))}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-label-md text-on-surface-variant">
            <span className="font-bold text-on-surface">{reservation.buyer.name}</span>
            <a
              className="underline-offset-2 hover:text-primary hover:underline"
              href={`mailto:${reservation.buyer.email}`}
            >
              {reservation.buyer.email}
            </a>
            <a
              className="underline-offset-2 hover:text-primary hover:underline"
              href={`tel:${reservation.buyer.phone.replace(/\s/g, '')}`}
            >
              {reservation.buyer.phone}
            </a>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-outline-variant pt-3 sm:max-w-[230px] sm:border-0 sm:pt-0">
        {next && nextStage ? (
          <Button disabled={busy} onClick={onAdvance} size="sm">
            <Check className="size-3.5" strokeWidth={2} />
            Advance to {nextStage}
          </Button>
        ) : (
          <Button disabled size="sm" variant="outline">
            <Check className="size-3.5" strokeWidth={2} />
            Advance stage
          </Button>
        )}
        <button
          aria-label={`Cancel reservation ${reservation.reference}`}
          className={cn(
            iconActionClass,
            'hover:border-secondary/40 hover:text-tertiary disabled:pointer-events-none disabled:opacity-50',
          )}
          disabled={busy || closed}
          onClick={onCancel}
          type="button"
        >
          <XCircle className="size-3.5" strokeWidth={1.9} />
        </button>
        <a
          aria-label={`Email ${reservation.buyer.name}`}
          className={iconActionClass}
          href={`mailto:${reservation.buyer.email}`}
        >
          <Mail className="size-3.5" strokeWidth={1.9} />
        </a>
        <a
          aria-label={`Call ${reservation.buyer.name}`}
          className={cn(iconActionClass, 'hidden sm:grid')}
          href={`tel:${reservation.buyer.phone.replace(/\s/g, '')}`}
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
