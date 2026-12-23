import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  Landmark,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  CreditCard,
  X,
} from 'lucide-react';
import { useListings } from '../context/ListingsContext';
import {
  downPayment,
  holdUntil,
  methodLabel,
  RESERVATION_STAGES,
  stageIndex,
} from '../lib/reservations';
import { cn, formatArea, formatDate, formatPeso, listingLocation } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { reservationErrorMessage, useReservations } from '../context/ReservationsContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { PropertyImage } from '../components/PropertyImage';
import { ReservationStatusBadge } from '../components/ReservationStatusBadge';

const METHOD_ICONS = {
  bank: Landmark,
  gcash: Smartphone,
  card: CreditCard,
} as const;

const DOCUMENTS = [
  { label: 'Reservation agreement', note: 'Illustrative — signed and countersigned in a real sale', from: 0 },
  { label: 'Certificate of title', note: 'Illustrative — registry copy would be checked', from: 1 },
  { label: 'Approved survey plan', note: 'Illustrative — boundaries would be checked', from: 1 },
  { label: 'Tax declaration', note: 'Illustrative — assessor records would be updated', from: 2 },
  { label: 'Deed of sale draft', note: 'Illustrative — for your review in a real sale', from: 2 },
  { label: 'Notarized deed & transfer', note: 'Illustrative — signed at turnover in a real sale', from: 3 },
];

export function ReservationDetail() {
  const { listings } = useListings();
  const { reference } = useParams();
  const { reservationByReference, advanceReservation, cancelReservation, loading } =
    useReservations();
  const { showToast } = useToast();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState<'advance' | 'cancel' | null>(null);

  const reservation = reference ? reservationByReference(reference) : undefined;
  const listing = reservation
    ? listings.find((item) => item.id === reservation.listingId)
    : undefined;

  usePageTitle(reservation ? `Reservation ${reservation.reference}` : 'Reservation not found');

  if (!reservation || !listing) {
    if (loading) {
      return (
        <div className="container-wide py-16 sm:py-24">
          <p className="text-body-md text-on-surface-variant ">Loading your reservation...</p>
        </div>
      );
    }
    return (
      <div className="container-wide py-16 sm:py-24">
        <EmptyState
          action={
            <Link className={buttonStyles('primary', 'md')} to="/reservations">
              View your reservations
              <ArrowUpRight className="size-4" strokeWidth={1.8} />
            </Link>
          }
          description="This reservation may not belong to your account, or it may have been removed."
          eyebrow="Tracker unavailable"
          title="We could not find that reservation."
        />
      </div>
    );
  }

  const cancelled = reservation.status === 'cancelled';
  const completed = reservation.status === 'completed';
  const closed = cancelled || completed;
  const currentIndex = cancelled ? 0 : stageIndex(reservation.status);

  const down = listing.price === null ? null : downPayment(listing.price);
  const balance = listing.price === null || down === null ? null : listing.price - down;
  const holdDate = formatDate(holdUntil(reservation.reservedAt).toISOString().slice(0, 10));
  const MethodIcon = METHOD_ICONS[reservation.method];

  const stageState = (index: number): 'done' | 'current' | 'pending' | 'released' => {
    if (cancelled) return index === 0 ? 'released' : 'pending';
    if (completed) return 'done';
    if (index < currentIndex) return 'done';
    if (index === currentIndex) return 'current';
    return 'pending';
  };

  const documentDone = (from: number) => !cancelled && currentIndex >= from;

  const handleAdvance = async () => {
    if (busy) return;
    setBusy('advance');
    try {
      const advanced = await advanceReservation(reservation.reference);
      const label =
        RESERVATION_STAGES.find((stage) => stage.value === advanced.status)?.label ?? 'next stage';
      showToast(`Tracker updated — now at ${label}.`);
    } catch (error) {
      showToast(reservationErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const handleCancel = async () => {
    if (busy) return;
    setBusy('cancel');
    try {
      await cancelReservation(reservation.reference);
      setCancelOpen(false);
      showToast('Reservation released. No real refund is processed.', 'info');
    } catch (error) {
      showToast(reservationErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="container-wide pb-20 pt-4 sm:pt-9">
      <Link
        className="group mb-6 hidden items-center gap-2 text-body-md font-semibold text-on-surface-variant transition hover:text-primary   lg:inline-flex"
        to="/reservations"
      >
        <ArrowLeft className="size-3.5 transition-transform " strokeWidth={2} />
        All reservations
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-on-surface-variant ">{reservation.reference}</p>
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
              Reserved {formatDate(reservation.reservedAt.slice(0, 10))}
            </span>
          </p>
        </div>
        <ReservationStatusBadge className="self-start sm:self-auto" status={reservation.status} />
      </div>

      <div className="mt-5 grid gap-8 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-12">
        <div className="min-w-0 space-y-6">
          {cancelled && (
            <div className="flex items-start gap-3 rounded-2xl border border-secondary/40 bg-secondary-container px-4 py-3.5 ">
              <X className="mt-0.5 size-4 shrink-0 text-tertiary " strokeWidth={2} />
              <div>
                <p className="text-body-md font-bold text-tertiary ">
                  This reservation was released.
                </p>
                <p className="mt-0.5 text-label-md leading-relaxed text-on-surface-variant ">
                  The parcel is back on the market. No real payment was processed, so no refund is
                  needed in this prototype.
                </p>
              </div>
            </div>
          )}

          <section className="rounded-2xl border border-outline-variant bg-surface-low p-5    sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-headline-sm  text-on-surface ">
                Purchase tracker
              </h2>
              <span className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                Step {currentIndex + 1} of {RESERVATION_STAGES.length}
              </span>
            </div>
            <p className="mt-1 text-label-md text-on-surface-variant ">
              {cancelled
                ? 'Progress stopped when the reservation was released.'
                : completed
                  ? 'Everything is signed — congratulations on the new lot.'
                  : 'Follow each step as our team verifies, prepares, and turns over the parcel.'}
            </p>

            <ol className="mt-5">
              {RESERVATION_STAGES.map((stage, index) => {
                const state = stageState(index);
                const chip =
                  state === 'done'
                    ? 'Complete'
                    : state === 'current'
                      ? 'In progress'
                      : state === 'released'
                        ? 'Stopped'
                        : 'Waiting';
                return (
                  <li className="relative flex gap-3.5 pb-6 last:pb-0" key={stage.value}>
                    {index < RESERVATION_STAGES.length - 1 && (
                      <span
                        className={cn(
 'absolute left-[13px] top-7 h-[calc(100%-24px)] w-px',
                          state === 'done'
                            ? 'bg-primary/25 '
                            : 'bg-on-surface/[0.1] ',
                        )}
                      />
                    )}
                    <span
                      className={cn(
 'relative z-10 grid size-[27px] shrink-0 place-items-center rounded-full border text-label-sm font-bold',
                        state === 'done' &&
 'border-primary bg-primary text-on-primary ',
                        state === 'current' &&
 'border-primary bg-surface-low text-primary ring-4 ring-primary/[0.08] ',
                        state === 'released' && 'border-secondary/40 bg-secondary-container text-tertiary',
                        state === 'pending' &&
 'border-outline-variant bg-transparent text-on-surface-variant ',
                      )}
                    >
                      {state === 'done' ? (
                        <Check className="size-3.5" strokeWidth={3} />
                      ) : state === 'released' ? (
                        <X className="size-3.5" strokeWidth={2.2} />
                      ) : state === 'current' ? (
                        <span className="size-2 rounded-full bg-primary " />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-md font-bold text-on-surface ">
                        {stage.label}
                        <span
                          className={cn(
 'rounded-full px-1.5 py-0.5 text-label-sm font-bold uppercase ',
                            state === 'done' && 'bg-primary-container text-primary ',
                            state === 'current' && 'bg-warm-sand/30 text-primary ',
                            state === 'released' && 'bg-secondary-container text-tertiary ',
                            state === 'pending' && 'bg-surface-container text-on-surface-variant ',
                          )}
                        >
                          {chip}
                        </span>
                      </p>
                      <p className="mt-1 text-label-md leading-relaxed text-on-surface-variant ">
                        {stage.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-2xl border border-outline-variant bg-surface-low p-5 ">
              <h2 className="text-label-md font-bold uppercase  text-on-surface-variant ">
                Payment schedule
              </h2>
              <ul className="mt-4 space-y-3">
                <li className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-body-md font-semibold text-on-surface ">
                      Reservation fee
                    </p>
                    <p className="mt-0.5 text-label-sm text-on-surface-variant ">
                      {cancelled ? 'Refund processing' : 'Paid · credited to purchase'}
                    </p>
                  </div>
                  <p className="text-right text-body-md font-bold text-on-surface ">
                    {formatPeso(reservation.fee)}
                  </p>
                </li>
                <li className="flex items-start justify-between gap-3 border-t border-outline-variant pt-3 ">
                  <div>
                    <p className="text-body-md font-semibold text-on-surface ">
                      Down payment (10%)
                    </p>
                    <p className="mt-0.5 text-label-sm text-on-surface-variant ">
                      {cancelled
                        ? 'Released'
                        : completed
                          ? 'Settled'
                          : currentIndex >= 2
                            ? 'Processing'
                            : `Due by ${holdDate}`}
                    </p>
                  </div>
                  <p className="text-right text-body-md font-bold text-on-surface ">
                    {formatPeso(down)}
                  </p>
                </li>
                <li className="flex items-start justify-between gap-3 border-t border-outline-variant pt-3 ">
                  <div>
                    <p className="text-body-md font-semibold text-on-surface ">Balance</p>
                    <p className="mt-0.5 text-label-sm text-on-surface-variant ">
                      {completed ? 'Settled' : 'Due at turnover'}
                    </p>
                  </div>
                  <p className="text-right text-body-md font-bold text-on-surface ">
                    {formatPeso(balance)}
                  </p>
                </li>
              </ul>
              <p className="mt-4 border-t border-outline-variant pt-3 text-label-sm leading-relaxed text-on-surface-variant ">
                Simplified illustrative schedule — no real payments are processed.
              </p>
            </section>

            <section className="rounded-2xl border border-outline-variant bg-surface-low p-5 ">
              <h2 className="text-label-md font-bold uppercase  text-on-surface-variant ">
                Documents
              </h2>
              <p className="mt-1 text-label-sm leading-relaxed text-on-surface-variant ">
                Illustrative checklist — no documents are prepared, signed, or verified in this
                prototype.
              </p>
              <ul className="mt-3 space-y-2.5">
                {DOCUMENTS.map((document) => {
                  const done = documentDone(document.from);
                  return (
                    <li className="flex items-start gap-2.5" key={document.label}>
                      <span
                        className={cn(
 'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border',
                          done
                            ? 'border-primary bg-primary text-on-primary '
                            : 'border-outline-variant text-transparent ',
                        )}
                      >
                        <Check className="size-2.5" strokeWidth={3.4} />
                      </span>
                      <div className="min-w-0">
                        <p
                          className={cn(
 'text-body-md font-semibold',
                            done
                              ? 'text-on-surface '
                              : 'text-on-surface-variant ',
                          )}
                        >
                          {document.label}
                        </p>
                        <p className="text-label-sm text-on-surface-variant ">{document.note}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </div>

        <aside className="order-first lg:order-last">
          <div className="lg:sticky lg:top-[92px]">
            <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low ">
              <div className="relative aspect-[16/10] overflow-hidden bg-surface-container ">
                <PropertyImage alt={listing.title} sizes="(min-width: 1024px) 380px, 100vw" src={listing.images[0]} />
                <div className="absolute left-3 top-3 rounded-full bg-surface-low/85 p-0.5 ">
                  <ReservationStatusBadge status={reservation.status} />
                </div>
              </div>
              <div className="p-5 sm:p-6">
                <p className="eyebrow text-on-surface-variant ">Held parcel</p>
                <p className="mt-2 font-display text-headline-md leading-none  text-primary ">
                  {formatPeso(listing.price)}
                </p>
                <p className="mt-1.5 text-label-md font-medium text-on-surface-variant ">
                  {formatArea(listing.areaSqm)} · {listing.propertyType}
                </p>

                <div className="my-4 grid grid-cols-2 gap-3 border-y border-outline-variant py-3.5 ">
                  <div>
                    <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                      Reference
                    </p>
                    <p className="mt-1 text-body-md font-semibold text-on-surface ">
                      {reservation.reference}
                    </p>
                  </div>
                  <div>
                    <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                      {closed ? 'Reserved on' : 'Held until'}
                    </p>
                    <p className="mt-1 text-body-md font-semibold text-on-surface ">
                      {closed ? formatDate(reservation.reservedAt.slice(0, 10)) : holdDate}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 text-body-md text-on-surface-variant ">
                  <MethodIcon className="size-3.5 text-primary " strokeWidth={1.9} />
                  {methodLabel(reservation.method)} · {formatPeso(reservation.fee)} fee
                </div>

                <div className="mt-4 flex items-center gap-3 border-t border-outline-variant pt-4 ">
                  {listing.agent ? (
                    <>
                      <img
                        alt={listing.agent.name}
                        className="size-10 rounded-full border-2 border-white object-cover "
                        src={listing.agent.avatar}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1 truncate text-body-md font-bold text-on-surface ">
                          {listing.agent.name}
                          <ShieldCheck className="size-3 text-primary " strokeWidth={2} />
                        </p>
                        <p className="mt-0.5 truncate text-label-sm text-on-surface-variant ">
                          {listing.agent.role}
                        </p>
                      </div>
                      <a
                        aria-label={`Call ${listing.agent.name}`}
                        className="grid size-8 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition hover:border-primary/30 hover:text-primary "
                        href={`tel:${listing.agent.phone.replace(/\s/g, '')}`}
                      >
                        <Phone className="size-3.5" strokeWidth={1.9} />
                      </a>
                    </>
                  ) : (
                    <>
                      <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-white bg-primary-container text-primary ">
                        <ShieldCheck className="size-4" strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-body-md font-bold text-on-surface ">KSN advisory desk</p>
                        <p className="mt-0.5 truncate text-label-sm text-on-surface-variant ">
                          No advisor assigned
                        </p>
                      </div>
                    </>
                  )}
                </div>

                <div className="mt-5 space-y-2.5">
                  <Link
                    className={buttonStyles('outline', 'md', 'w-full')}
                    to={`/listings/${listing.slug}`}
                  >
                    View parcel
                    <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
                  </Link>
                  {!closed && (
                    <>
                      <Button
                        className="w-full"
                        disabled={busy !== null}
                        onClick={() => void handleAdvance()}
                        variant="ghost"
                      >
                        <Sparkles className="size-3.5" strokeWidth={1.9} />
                        {busy === 'advance' ? 'Updating...' : 'Simulate advisor update'}
                      </Button>
                      <Button
                        className="w-full border-secondary/40 text-tertiary hover:bg-tertiary hover:text-on-tertiary "
                        disabled={busy !== null}
                        onClick={() => setCancelOpen(true)}
                        variant="outline"
                      >
                        Cancel reservation
                      </Button>
                    </>
                  )}
                </div>

                <p className="mt-3 text-center text-label-sm leading-relaxed text-on-surface-variant ">
                  Prototype only — deadlines and documents are illustrative.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <Modal
        className="sm:max-w-md"
        label="Cancel reservation"
        onClose={() => setCancelOpen(false)}
        open={cancelOpen}
      >
        <div className="p-6 sm:p-8">
          <p className="eyebrow text-tertiary ">Release this parcel</p>
          <h2 className="mt-3 font-display text-headline-md   text-on-surface ">
            Cancel reservation?
          </h2>
          <p className="mt-2.5 text-body-md leading-relaxed text-on-surface-variant ">
            {listing.title} will return to the public listings. No real payment was processed,
            so no refund is needed in this prototype.
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button onClick={() => setCancelOpen(false)} type="button" variant="outline">
              Keep reservation
            </Button>
            <Button disabled={busy !== null} onClick={() => void handleCancel()} type="button" variant="clay">
              {busy === 'cancel' ? 'Cancelling...' : 'Yes, cancel'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
