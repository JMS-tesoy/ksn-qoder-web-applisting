import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarDays, FileCheck2, MapPin } from 'lucide-react';
import type { Listing, Reservation } from '../types';
import { useListings } from '../context/ListingsContext';
import { RESERVATION_STAGES, stageIndex } from '../lib/reservations';
import { cn, formatDate, formatPeso, listingLocation } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useReservations } from '../context/ReservationsContext';
import { buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { PropertyImage } from '../components/PropertyImage';
import { ReservationStatusBadge } from '../components/ReservationStatusBadge';
import { Reveal } from '../components/Reveal';
import { SessionNote } from '../components/SessionNote';

interface ReservationRow {
  reservation: Reservation;
  listing: Listing;
}

export function Reservations() {
  const { listings } = useListings();
  usePageTitle('Reservations');
  const { reservations, loading } = useReservations();

  const rows = useMemo<ReservationRow[]>(
    () =>
      reservations.flatMap((reservation) => {
        const listing = listings.find((item) => item.id === reservation.listingId);
        return listing ? [{ reservation, listing }] : [];
      }),
    [reservations, listings],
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

  if (loading && !rows.length) {
    return (
      <div className="container-wide py-16 sm:py-24">
        <p className="text-body-md text-on-surface-variant ">Loading your reservations...</p>
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="container-wide py-16 sm:py-24">
        <EmptyState
          action={
            <Link className={buttonStyles('primary', 'md')} to="/listings">
              Browse listings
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
          <p className="eyebrow text-on-surface-variant ">Your purchases</p>
          <h1 className="mt-3 text-balance font-display text-headline-lg   text-on-surface  sm:text-display-lg">
            Reservations{' '}
            <span className="italic text-on-surface-variant ">&amp; trackers.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant  sm:mt-3 sm:block">
            Every held parcel, from reservation fee to turnover — documents, payments, and next
            steps in one place.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-3.5 text-body-md font-bold text-on-surface-variant max-lg:h-[52px] max-lg:bg-surface ">
            <FileCheck2 className="size-3.5 text-primary " strokeWidth={1.9} />
            {active.length} active
          </span>
          <Link className={buttonStyles('outline', 'md', 'max-lg:flex-1')} to="/listings">
            Browse listings
            <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
          </Link>
        </div>
      </div>

      {active.length > 0 && (
        <section className="mt-6 sm:mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-body-md font-bold uppercase  text-on-surface-variant ">
              In progress
            </h2>
            <span className="text-label-md text-on-surface-variant ">
              {active.length} {active.length === 1 ? 'parcel' : 'parcels'} held for you
            </span>
          </div>
          <div className="mt-4 grid gap-5 max-lg:gap-4 md:grid-cols-2 xl:grid-cols-3">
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
          <h2 className="text-body-md font-bold uppercase  text-on-surface-variant ">
            History
          </h2>
          <div className="mt-4 grid gap-5 max-lg:gap-4 md:grid-cols-2 xl:grid-cols-3">
            {history.map((row, index) => (
              <Reveal delay={index * 70} key={row.reservation.id}>
                <ReservationCard row={row} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <SessionNote className="mt-6" />
    </div>
  );
}

function ReservationCard({ row }: { row: ReservationRow }) {
  const { reservation, listing } = row;
  const closed = reservation.status === 'completed' || reservation.status === 'cancelled';
  const currentIndex = stageIndex(reservation.status);

  return (
    <Link
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface transition duration-tap hover: "
      to={`/reservations/${reservation.reference}`}
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-surface-container ">
        <PropertyImage alt={listing.title} sizes="(min-width: 1024px) 420px, (min-width: 640px) 45vw, 100vw" src={listing.images[0]} />
        <div className="absolute left-3 top-3 rounded-full bg-surface-low/85 p-0.5 ">
          <ReservationStatusBadge status={reservation.status} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5 max-lg:p-4">
        <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
          {reservation.reference}
        </p>
        <h3 className="mt-1 truncate font-display text-headline-sm leading-tight  text-on-surface ">
          {listing.title}
        </h3>
        <p className="mt-1 flex items-center gap-1 truncate text-label-md text-on-surface-variant ">
          <MapPin className="size-2.5 shrink-0 text-tertiary " strokeWidth={1.9} />
          {listingLocation(listing)}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-outline-variant pt-3 text-label-md ">
          <span className="flex items-center gap-1.5 text-on-surface-variant ">
            <CalendarDays className="size-3" strokeWidth={1.8} />
            {formatDate(reservation.reservedAt.slice(0, 10))}
          </span>
          <span className="font-bold text-primary ">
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
                      ? 'bg-primary '
                      : 'bg-surface-container ',
                  )}
                  key={stage.value}
                />
              ))}
            </div>
            <p className="mt-1.5 text-label-sm font-semibold uppercase  text-on-surface-variant ">
              Step {currentIndex + 1} of {RESERVATION_STAGES.length} ·{' '}
              {RESERVATION_STAGES[currentIndex].label}
            </p>
          </>
        )}

        <span className="mt-auto inline-flex items-center gap-1 pt-3 text-label-md font-bold text-primary transition group-hover:gap-1.5 ">
          Open tracker
          <ArrowUpRight className="size-3" strokeWidth={2} />
        </span>
      </div>
    </Link>
  );
}
