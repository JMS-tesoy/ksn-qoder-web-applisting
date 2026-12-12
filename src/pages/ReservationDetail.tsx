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
import { listings } from '../data';
import {
  downPayment,
  holdUntil,
  methodLabel,
  RESERVATION_STAGES,
  stageIndex,
} from '../lib/reservations';
import { cn, formatArea, formatDate, formatPeso } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useReservations } from '../context/ReservationsContext';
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
  { label: 'Reservation agreement', note: 'Signed and countersigned', from: 0 },
  { label: 'Certificate of title', note: 'Registry copy verified', from: 1 },
  { label: 'Approved survey plan', note: 'Lot boundaries checked', from: 1 },
  { label: 'Tax declaration', note: 'Assessor records updated', from: 2 },
  { label: 'Deed of sale draft', note: 'For your review', from: 2 },
  { label: 'Notarized deed & transfer', note: 'Signed at turnover', from: 3 },
];

export function ReservationDetail() {
  const { reference } = useParams();
  const { reservationByReference, advanceReservation, cancelReservation } = useReservations();
  const { showToast } = useToast();
  const [cancelOpen, setCancelOpen] = useState(false);

  const reservation = reference ? reservationByReference(reference) : undefined;
  const listing = reservation
    ? listings.find((item) => item.id === reservation.listingId)
    : undefined;

  usePageTitle(reservation ? `Reservation ${reservation.reference}` : 'Reservation not found');

  if (!reservation || !listing) {
    return (
      <div className="container-wide py-16 sm:py-24">
        <EmptyState
          action={
            <Link className={buttonStyles('primary', 'md')} to="/reservations">
              View your reservations
              <ArrowUpRight className="size-4" strokeWidth={1.8} />
            </Link>
          }
          description="This reservation may no longer exist in this browsing session. Reservations reset when the tab is refreshed."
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

  const down = downPayment(listing.price);
  const balance = listing.price - down;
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

  const handleAdvance = () => {
    const advanced = advanceReservation(reservation.reference);
    if (!advanced) return;
    const label =
      RESERVATION_STAGES.find((stage) => stage.value === advanced.status)?.label ?? 'next stage';
    showToast(`Tracker updated — now at ${label}.`);
  };

  const handleCancel = () => {
    cancelReservation(reservation.reference);
    setCancelOpen(false);
    showToast('Reservation released. The fee is refunded within 7 business days.', 'info');
  };

  return (
    <div className="container-wide pb-20 pt-4 sm:pt-9">
      <Link
        className="group mb-6 hidden items-center gap-2 text-[11px] font-semibold text-ink/45 transition hover:text-forest dark:text-canvas/40 dark:hover:text-sun lg:inline-flex"
        to="/reservations"
      >
        <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" strokeWidth={2} />
        All reservations
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-moss dark:text-sage">{reservation.reference}</p>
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
              Reserved {formatDate(reservation.reservedAt.slice(0, 10))}
            </span>
          </p>
        </div>
        <ReservationStatusBadge className="self-start sm:self-auto" status={reservation.status} />
      </div>

      <div className="mt-5 grid gap-8 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-12">
        <div className="min-w-0 space-y-6">
          {cancelled && (
            <div className="flex items-start gap-3 rounded-2xl border border-clay/20 bg-clay/[0.06] px-4 py-3.5 dark:border-clay/25 dark:bg-clay/10">
              <X className="mt-0.5 size-4 shrink-0 text-clay dark:text-[#E7A88D]" strokeWidth={2} />
              <div>
                <p className="text-[12px] font-bold text-clay dark:text-[#E7A88D]">
                  This reservation was released.
                </p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-ink/50 dark:text-canvas/45">
                  The {formatPeso(reservation.fee)} fee is refunded to your original payment
                  method within 7 business days. The parcel is back on the market.
                </p>
              </div>
            </div>
          )}

          <section className="rounded-[1.5rem] border border-ink/[0.08] bg-white p-5 shadow-card dark:border-white/[0.08] dark:bg-night-card sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[1.35rem] tracking-[-0.02em] text-ink dark:text-canvas">
                Purchase tracker
              </h2>
              <span className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-ink/35 dark:text-canvas/30">
                Step {currentIndex + 1} of {RESERVATION_STAGES.length}
              </span>
            </div>
            <p className="mt-1 text-[10.5px] text-ink/40 dark:text-canvas/35">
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
                            ? 'bg-forest/25 dark:bg-sun/25'
                            : 'bg-ink/[0.1] dark:bg-white/[0.1]',
                        )}
                      />
                    )}
                    <span
                      className={cn(
                        'relative z-10 grid size-[27px] shrink-0 place-items-center rounded-full border text-[9px] font-bold',
                        state === 'done' &&
                          'border-forest bg-forest text-canvas dark:border-sun dark:bg-sun dark:text-forest-950',
                        state === 'current' &&
                          'border-forest bg-white text-forest ring-4 ring-forest/[0.08] dark:border-sun dark:bg-night-card dark:text-sun dark:ring-sun/[0.08]',
                        state === 'released' && 'border-clay/40 bg-clay/[0.08] text-clay',
                        state === 'pending' &&
                          'border-ink/15 bg-transparent text-ink/30 dark:border-white/15 dark:text-canvas/30',
                      )}
                    >
                      {state === 'done' ? (
                        <Check className="size-3.5" strokeWidth={3} />
                      ) : state === 'released' ? (
                        <X className="size-3.5" strokeWidth={2.2} />
                      ) : state === 'current' ? (
                        <span className="size-2 rounded-full bg-forest dark:bg-sun" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] font-bold text-ink dark:text-canvas">
                        {stage.label}
                        <span
                          className={cn(
                            'rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em]',
                            state === 'done' && 'bg-forest/[0.07] text-forest dark:bg-sun/10 dark:text-sun',
                            state === 'current' && 'bg-sun/30 text-forest dark:bg-sun/15 dark:text-sun',
                            state === 'released' && 'bg-clay/10 text-clay dark:text-[#E7A88D]',
                            state === 'pending' && 'bg-ink/[0.04] text-ink/35 dark:bg-white/[0.05] dark:text-canvas/30',
                          )}
                        >
                          {chip}
                        </span>
                      </p>
                      <p className="mt-1 text-[10.5px] leading-relaxed text-ink/45 dark:text-canvas/40">
                        {stage.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-[1.5rem] border border-ink/[0.08] bg-white p-5 shadow-card dark:border-white/[0.08] dark:bg-night-card">
              <h2 className="text-[10.5px] font-bold uppercase tracking-[0.13em] text-ink/40 dark:text-canvas/35">
                Payment schedule
              </h2>
              <ul className="mt-4 space-y-3">
                <li className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11.5px] font-semibold text-ink dark:text-canvas">
                      Reservation fee
                    </p>
                    <p className="mt-0.5 text-[9px] text-ink/40 dark:text-canvas/35">
                      {cancelled ? 'Refund processing' : 'Paid · credited to purchase'}
                    </p>
                  </div>
                  <p className="text-right text-[11.5px] font-bold text-ink dark:text-canvas">
                    {formatPeso(reservation.fee)}
                  </p>
                </li>
                <li className="flex items-start justify-between gap-3 border-t border-ink/[0.06] pt-3 dark:border-white/[0.06]">
                  <div>
                    <p className="text-[11.5px] font-semibold text-ink dark:text-canvas">
                      Down payment (10%)
                    </p>
                    <p className="mt-0.5 text-[9px] text-ink/40 dark:text-canvas/35">
                      {cancelled
                        ? 'Released'
                        : completed
                          ? 'Settled'
                          : currentIndex >= 2
                            ? 'Processing'
                            : `Due by ${holdDate}`}
                    </p>
                  </div>
                  <p className="text-right text-[11.5px] font-bold text-ink dark:text-canvas">
                    {formatPeso(down)}
                  </p>
                </li>
                <li className="flex items-start justify-between gap-3 border-t border-ink/[0.06] pt-3 dark:border-white/[0.06]">
                  <div>
                    <p className="text-[11.5px] font-semibold text-ink dark:text-canvas">Balance</p>
                    <p className="mt-0.5 text-[9px] text-ink/40 dark:text-canvas/35">
                      {completed ? 'Settled' : 'Due at turnover'}
                    </p>
                  </div>
                  <p className="text-right text-[11.5px] font-bold text-ink dark:text-canvas">
                    {formatPeso(balance)}
                  </p>
                </li>
              </ul>
              <p className="mt-4 border-t border-ink/[0.06] pt-3 text-[8.5px] leading-relaxed text-ink/30 dark:border-white/[0.06] dark:text-canvas/25">
                Simplified illustrative schedule — no real payments are processed.
              </p>
            </section>

            <section className="rounded-[1.5rem] border border-ink/[0.08] bg-white p-5 shadow-card dark:border-white/[0.08] dark:bg-night-card">
              <h2 className="text-[10.5px] font-bold uppercase tracking-[0.13em] text-ink/40 dark:text-canvas/35">
                Documents
              </h2>
              <ul className="mt-3 space-y-2.5">
                {DOCUMENTS.map((document) => {
                  const done = documentDone(document.from);
                  return (
                    <li className="flex items-start gap-2.5" key={document.label}>
                      <span
                        className={cn(
                          'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border',
                          done
                            ? 'border-forest bg-forest text-canvas dark:border-sun dark:bg-sun dark:text-forest-950'
                            : 'border-ink/15 text-transparent dark:border-white/15',
                        )}
                      >
                        <Check className="size-2.5" strokeWidth={3.4} />
                      </span>
                      <div className="min-w-0">
                        <p
                          className={cn(
                            'text-[11px] font-semibold',
                            done
                              ? 'text-ink dark:text-canvas'
                              : 'text-ink/40 dark:text-canvas/35',
                          )}
                        >
                          {document.label}
                        </p>
                        <p className="text-[9px] text-ink/35 dark:text-canvas/30">{document.note}</p>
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
            <div className="overflow-hidden rounded-[1.5rem] border border-ink/[0.08] bg-white shadow-card dark:border-white/[0.08] dark:bg-night-card">
              <div className="relative aspect-[16/10] overflow-hidden bg-canvas dark:bg-night">
                <PropertyImage alt={listing.title} src={listing.images[0]} />
                <div className="absolute left-3 top-3 rounded-full bg-white/85 p-0.5 shadow-sm backdrop-blur-sm dark:bg-night-raised/85">
                  <ReservationStatusBadge status={reservation.status} />
                </div>
              </div>
              <div className="p-5 sm:p-6">
                <p className="eyebrow text-moss dark:text-sage">Held parcel</p>
                <p className="mt-2 font-display text-[1.7rem] leading-none tracking-[-0.04em] text-forest dark:text-canvas">
                  {formatPeso(listing.price)}
                </p>
                <p className="mt-1.5 text-[10.5px] font-medium text-ink/40 dark:text-canvas/35">
                  {formatArea(listing.areaSqm)} · {listing.propertyType}
                </p>

                <div className="my-4 grid grid-cols-2 gap-3 border-y border-ink/[0.07] py-3.5 dark:border-white/[0.07]">
                  <div>
                    <p className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink/35 dark:text-canvas/30">
                      Reference
                    </p>
                    <p className="mt-1 text-[11.5px] font-semibold text-ink dark:text-canvas">
                      {reservation.reference}
                    </p>
                  </div>
                  <div>
                    <p className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink/35 dark:text-canvas/30">
                      {closed ? 'Reserved on' : 'Held until'}
                    </p>
                    <p className="mt-1 text-[11.5px] font-semibold text-ink dark:text-canvas">
                      {closed ? formatDate(reservation.reservedAt.slice(0, 10)) : holdDate}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 text-[11px] text-ink/55 dark:text-canvas/50">
                  <MethodIcon className="size-3.5 text-forest dark:text-sun" strokeWidth={1.9} />
                  {methodLabel(reservation.method)} · {formatPeso(reservation.fee)} fee
                </div>

                <div className="mt-4 flex items-center gap-3 border-t border-ink/[0.07] pt-4 dark:border-white/[0.07]">
                  <img
                    alt={listing.agent.name}
                    className="size-10 rounded-full border-2 border-white object-cover shadow-sm dark:border-white/10"
                    src={listing.agent.avatar}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 truncate text-[11.5px] font-bold text-ink dark:text-canvas">
                      {listing.agent.name}
                      <ShieldCheck className="size-3 text-forest dark:text-sun" strokeWidth={2} />
                    </p>
                    <p className="mt-0.5 truncate text-[9.5px] text-ink/45 dark:text-canvas/40">
                      {listing.agent.role}
                    </p>
                  </div>
                  <a
                    aria-label={`Call ${listing.agent.name}`}
                    className="grid size-8 place-items-center rounded-full border border-ink/10 text-ink/50 transition hover:border-forest/30 hover:text-forest dark:border-white/10 dark:text-canvas/50 dark:hover:border-sun/30 dark:hover:text-sun"
                    href={`tel:${listing.agent.phone.replace(/\s/g, '')}`}
                  >
                    <Phone className="size-3.5" strokeWidth={1.9} />
                  </a>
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
                      <Button className="w-full" onClick={handleAdvance} variant="ghost">
                        <Sparkles className="size-3.5" strokeWidth={1.9} />
                        Simulate advisor update
                      </Button>
                      <Button
                        className="w-full border-clay/25 text-clay hover:bg-clay hover:text-white dark:border-clay/30 dark:text-[#E7A88D] dark:hover:bg-clay dark:hover:text-white"
                        onClick={() => setCancelOpen(true)}
                        variant="outline"
                      >
                        Cancel reservation
                      </Button>
                    </>
                  )}
                </div>

                <p className="mt-3 text-center text-[8.5px] leading-relaxed text-ink/30 dark:text-canvas/25">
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
          <p className="eyebrow text-clay dark:text-[#E7A88D]">Release this parcel</p>
          <h2 className="mt-3 font-display text-[1.8rem] leading-[1.03] tracking-[-0.04em] text-ink dark:text-canvas">
            Cancel reservation?
          </h2>
          <p className="mt-2.5 text-[12px] leading-relaxed text-ink/50 dark:text-canvas/45">
            {listing.title} will return to the public listings. The {formatPeso(reservation.fee)}{' '}
            fee is refunded to your original payment method within 7 business days.
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button onClick={() => setCancelOpen(false)} type="button" variant="outline">
              Keep reservation
            </Button>
            <Button onClick={handleCancel} type="button" variant="clay">
              Yes, cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
