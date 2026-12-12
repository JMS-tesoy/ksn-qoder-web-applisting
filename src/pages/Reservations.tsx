import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarDays, FileCheck2, MapPin } from 'lucide-react';
import type { Listing, Reservation } from '../types';
import { listings } from '../data';
import { RESERVATION_STAGES, stageIndex } from '../lib/reservations';
import { cn, formatDate, formatPeso } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useReservations } from '../context/ReservationsContext';
import { buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { PropertyImage } from '../components/PropertyImage';
import { ReservationStatusBadge } from '../components/ReservationStatusBadge';
import { Reveal } from '../components/Reveal';

interface ReservationRow {
  reservation: Reservation;
  listing: Listing;
}

export function Reservations() {
  usePageTitle('Reservations');
  const { reservations } = useReservations();

  const rows = useMemo<ReservationRow[]>(
    () =>
      reservations.flatMap((reservation) => {
        const listing = listings.find((item) => item.id === reservation.listingId);
        return listing ? [{ reservation, listing }] : [];
      }),
    [reservations],
  );

  const active = rows
    .filter(
      ({ reservation }) =>
        reservation.status !== 'cancelled' && reservation.status !== 'completed',
    )
    .sort((a, b) => b.reservation.reservedAt.localeCompare(a.reservation.reservedAt));
  const history = rows
    .filter(
      ({ reservation }) =>
        reservation.status === 'cancelled' || reservation.status === 'completed',
    )
    .sort((a, b) => b.reservation.reservedAt.localeCompare(a.reservation.reservedAt));

  if (!rows.length) {
    return (
      <div className="container-wide py-16 sm:py-24">
        <EmptyState
          action={
            <Link className={buttonStyles('primary', 'md')} to="/listings">
              Explore the collection
              <ArrowRight className="size-4" strokeWidth={1.8} />
            </Link>
          }
          description="When you reserve a parcel, its documents, payments, and turnover steps will be tracked here."
          eyebrow="Nothing reserved yet"
          title="No reservations on the horizon."
        />
      </div>
    );
  }

  return (
    <div className="container-wide pb-20 pt-4 sm:pt-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-moss dark:text-sage">Your purchases</p>
          <h1 className="mt-3 text-balance font-display text-[2rem] leading-[0.96] tracking-[-0.045em] text-ink dark:text-canvas sm:text-[3.2rem] sm:leading-[0.98]">
            Reservations{' '}
            <span className="italic text-moss dark:text-sage">&amp; trackers.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-[12.5px] leading-relaxed text-ink/50 dark:text-canvas/45 sm:mt-3 sm:block">
            Every held parcel, from reservation fee to turnover — documents, payments, and next
            steps in one place.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3.5 text-[11px] font-bold text-ink/55 shadow-sm dark:border-white/10 dark:bg-night-card dark:text-canvas/55">
            <FileCheck2 className="size-3.5 text-forest dark:text-sun" strokeWidth={1.9} />
            {active.length} active
          </span>
          <Link className={buttonStyles('outline', 'md')} to="/listings">
            Browse parcels
            <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
          </Link>
        </div>
      </div>

      {active.length > 0 && (
        <section className="mt-6 sm:mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink/40 dark:text-canvas/35">
              In progress
            </h2>
            <span className="text-[10px] text-ink/35 dark:text-canvas/30">
              {active.length} {active.length === 1 ? 'parcel' : 'parcels'} held for you
            </span>
          </div>
          <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {active.map((row, index) => (
              <Reveal delay={index * 70} key={row.reservation.id}>
                <ReservationCard row={row} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className="mt-8 sm:mt-10">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink/40 dark:text-canvas/35">
            History
          </h2>
          <div className="mt-4 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {history.map((row, index) => (
              <Reveal delay={index * 70} key={row.reservation.id}>
                <ReservationCard row={row} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <p className="mt-6 text-[9.5px] leading-relaxed text-ink/30 dark:text-canvas/25">
        Prototype only — reservations live in this browser session and reset when you refresh.
      </p>
    </div>
  );
}

function ReservationCard({ row }: { row: ReservationRow }) {
  const { reservation, listing } = row;
  const closed = reservation.status === 'completed' || reservation.status === 'cancelled';
  const currentIndex = stageIndex(reservation.status);

  return (
    <Link
      className="group flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-ink/[0.08] bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift dark:border-white/[0.08] dark:bg-night-card"
      to={`/reservations/${reservation.reference}`}
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-canvas dark:bg-night">
        <PropertyImage alt={listing.title} src={listing.images[0]} />
        <div className="absolute left-3 top-3 rounded-full bg-white/85 p-0.5 shadow-sm backdrop-blur-sm dark:bg-night-raised/85">
          <ReservationStatusBadge status={reservation.status} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ink/35 dark:text-canvas/30">
          {reservation.reference}
        </p>
        <h3 className="mt-1 truncate font-display text-[1.25rem] leading-tight tracking-[-0.02em] text-ink dark:text-canvas">
          {listing.title}
        </h3>
        <p className="mt-1 flex items-center gap-1 truncate text-[10px] text-ink/40 dark:text-canvas/35">
          <MapPin className="size-2.5 shrink-0 text-clay dark:text-sun" strokeWidth={1.9} />
          {listing.barangay}, {listing.city}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-ink/[0.06] pt-3 text-[10px] dark:border-white/[0.06]">
          <span className="flex items-center gap-1.5 text-ink/45 dark:text-canvas/40">
            <CalendarDays className="size-3" strokeWidth={1.8} />
            {formatDate(reservation.reservedAt.slice(0, 10))}
          </span>
          <span className="font-bold text-forest dark:text-sun">
            {formatPeso(reservation.fee)}
          </span>
        </div>

        {!closed && currentIndex >= 0 && (
          <>
            <div className="mt-3 flex gap-1">
              {RESERVATION_STAGES.map((stage, index) => (
                <span
                  className={cn(
                    'h-1 flex-1 rounded-full',
                    index <= currentIndex
                      ? 'bg-forest dark:bg-sun'
                      : 'bg-ink/[0.08] dark:bg-white/[0.08]',
                  )}
                  key={stage.value}
                />
              ))}
            </div>
            <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink/35 dark:text-canvas/30">
              Step {currentIndex + 1} of {RESERVATION_STAGES.length} ·{' '}
              {RESERVATION_STAGES[currentIndex].label}
            </p>
          </>
        )}

        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[10px] font-bold text-forest transition group-hover:gap-1.5 dark:text-sun">
          Open tracker
          <ArrowUpRight className="size-3" strokeWidth={2} />
        </span>
      </div>
    </Link>
  );
}
