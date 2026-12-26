import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Phone,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { Listing, Viewing } from '../types';
import { useListings } from '../context/ListingsContext';
import {
  formatDayOfMonth,
  formatMonthShort,
  formatViewingDate,
  formatViewingTime,
  relativeDayLabel,
  todayKey,
} from '../lib/schedule';
import { cn, listingLocation } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useToast } from '../context/ToastContext';
import { useViewings } from '../context/ViewingsContext';
import { Button, buttonStyles } from '../components/Button';
import { Modal } from '../components/Modal';
import { PropertyImage } from '../components/PropertyImage';
import { Reveal } from '../components/Reveal';
import { TopographicLines } from '../components/TopographicLines';
import { ViewingSchedulerModal } from '../components/ViewingScheduler';
import { ViewingStatusBadge } from '../components/ViewingStatusBadge';
import { viewingStatusLabel } from '../lib/visits';

type Tab = 'upcoming' | 'past' | 'cancelled';

const TABS: Array<{ value: Tab; label: string }> = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'cancelled', label: 'Cancelled' },
];

const EMPTY_COPY: Record<Tab, { eyebrow: string; title: string; description: string }> = {
  upcoming: {
    eyebrow: 'Nothing scheduled',
    title: 'No visits on the horizon.',
    description:
 'Find a parcel that pulls you in, request a visit, and your planned walks will gather here.',
  },
  past: {
    eyebrow: 'A quiet record',
    title: 'No past visits yet.',
    description:
 'Once a visit date passes, it will move here so you can look back or arrange another walk.',
  },
  cancelled: {
    eyebrow: 'All clear',
    title: 'No cancelled visits.',
    description: 'If you release a time, it will appear here — out of the way, but easy to revisit.',
  },
};

interface SchedulerState {
  listing: Listing;
  viewing?: Viewing;
}

export function MyVisits() {
  const { listings } = useListings();
  usePageTitle('Your visits');
  const { viewings, cancelViewing } = useViewings();
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [scheduler, setScheduler] = useState<SchedulerState | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Viewing | null>(null);

  const currentDateKey = todayKey();

  const groups = useMemo(() => {
    const sorted = [...viewings].sort((first, second) =>
 `${first.dateKey}T${first.time}`.localeCompare(`${second.dateKey}T${second.time}`),
    );

    const upcoming = sorted.filter(
      (viewing) =>
        (viewing.status === 'requested' || viewing.status === 'confirmed') &&
        viewing.dateKey >= currentDateKey,
    );
    const past = sorted
      .filter(
        (viewing) =>
          viewing.status === 'completed' ||
          ((viewing.status === 'requested' || viewing.status === 'confirmed') &&
            viewing.dateKey < currentDateKey),
      )
      .reverse();
    const cancelled = sorted.filter((viewing) => viewing.status === 'cancelled').reverse();

    return { upcoming, past, cancelled };
  }, [viewings, currentDateKey]);

  const summary = useMemo(
    () => ({
      upcoming: groups.upcoming.length,
      pending: viewings.filter((viewing) => viewing.status === 'requested').length,
      confirmed: viewings.filter((viewing) => viewing.status === 'confirmed').length,
    }),
    [groups.upcoming.length, viewings],
  );

  const visible = groups[tab];

  const listingFor = (viewing: Viewing) =>
    listings.find((listing) => listing.id === viewing.listingId);

  const openReschedule = (listing: Listing, viewing: Viewing) => {
    setScheduler({ listing, viewing });
  };

  const openRebook = (listing: Listing) => {
    setScheduler({ listing });
  };

  const handleCancel = () => {
    if (!cancelTarget) return;

    void cancelViewing(cancelTarget.id).catch((error) => {
      showToast(error instanceof Error ? error.message : 'Unable to cancel this visit.', 'info');
    });
    setCancelTarget(null);
    showToast('Visit cancelled. You can rebook whenever you are ready.');
  };

  const cancelListing = cancelTarget ? listingFor(cancelTarget) : undefined;

  return (
    <>
      <section className="relative overflow-hidden border-b border-outline-variant bg-surface-container ">
        <TopographicLines className="absolute -right-52 -top-64 h-[720px] w-[720px] text-primary/[0.045] " />
        <div className="container-wide relative pb-6 pt-4 sm:pb-12 sm:pt-9">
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
              My visits
            </span>
          </nav>

          <div className="mt-0 flex flex-col gap-4 sm:mt-6 sm:flex-row sm:items-end sm:justify-between sm:gap-7">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <p className="eyebrow text-on-surface-variant ">Your visit planner</p>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-primary-container px-2.5 py-1 text-label-sm font-bold text-primary ">
                  <Sparkles className="size-2.5" strokeWidth={2} />
                  Saved to your account
                </span>
              </div>
              <h1 className="mt-3 font-display text-headline-lg font-normal   text-on-surface  sm:text-display-lg">
                Visits, <span className="italic">in view.</span>
              </h1>
              <p className="mt-2.5 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant  sm:mt-4 sm:block sm:text-body-md">
                A quiet record of the land you plan to walk — times, KSN advisors, and
                confirmations gathered in one place. Your advisor confirms, reschedules, or
                completes requests, and you&apos;ll see updates here.
              </p>
            </div>

            <div className="grid w-full shrink-0 grid-cols-2 gap-2 pb-1 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
              <Link className={buttonStyles('primary', 'md')} to="/listings">
                Browse listings
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
              <Link className={buttonStyles('outline', 'md')} to="/favorites">
                Saved lots
                <ArrowUpRight className="size-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>

          {viewings.length > 0 && (
            <div className="mt-5 grid max-w-3xl grid-cols-3 divide-x divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface/70 max-lg:bg-surface sm:mt-8">
              <div className="px-4 py-4 sm:px-5">
                <CalendarDays className="size-3.5 text-primary " strokeWidth={1.9} />
                <p className="mt-2 font-display text-headline-md leading-none  text-on-surface ">
                  {summary.upcoming}
                </p>
                <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Visits ahead
                </p>
              </div>
              <div className="px-4 py-4 sm:px-5">
                <Clock3 className="size-3.5 text-tertiary" strokeWidth={1.9} />
                <p className="mt-2 font-display text-headline-md leading-none  text-on-surface ">
                  {summary.pending}
                </p>
                <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Awaiting reply
                </p>
              </div>
              <div className="px-4 py-4 sm:px-5">
                <CheckCircle2 className="size-3.5 text-primary " strokeWidth={1.9} />
                <p className="mt-2 font-display text-headline-md leading-none  text-on-surface ">
                  {summary.confirmed}
                </p>
                <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Confirmed
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="container-wide py-5 sm:py-12 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-outline-variant pb-4 ">
          <div className="flex flex-wrap items-center gap-1">
            {TABS.map(({ value, label }) => {
              const active = tab === value;
              return (
                <button
                  aria-pressed={active}
                  className={cn(
 'relative -mb-4 flex items-center gap-2 border-b-2 px-3 py-3 text-body-md font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ',
                    active
                      ? 'border-primary text-on-surface '
                      : 'border-transparent text-on-surface-variant hover:text-on-surface ',
                  )}
                  key={value}
                  onClick={() => setTab(value)}
                  type="button"
                >
                  {label}
                  <span
                    className={cn(
 'grid min-w-[18px] place-items-center rounded-full px-1.5 py-0.5 text-label-sm font-bold leading-none',
                      active
                        ? 'bg-primary text-on-primary '
                        : 'bg-surface-container text-on-surface-variant ',
                    )}
                  >
                    {groups[value].length}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="hidden items-center gap-1.5 pb-1 text-label-md font-semibold text-on-surface-variant  sm:flex">
            <MapPin className="size-3" strokeWidth={1.8} />
            Philippine time · saved to your account
          </p>
        </div>

        {visible.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-outline-variant bg-surface-low/50 px-6 py-14 text-center max-lg:bg-surface max-lg:py-10 ">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-primary-container text-primary ">
              <CalendarDays className="size-5" strokeWidth={1.7} />
            </span>
            <p className="eyebrow mt-5 text-on-surface-variant ">{EMPTY_COPY[tab].eyebrow}</p>
            <h2 className="mx-auto mt-3 max-w-md font-display text-headline-lg   text-on-surface  sm:text-headline-lg">
              {EMPTY_COPY[tab].title}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-body-md leading-relaxed text-on-surface-variant ">
              {EMPTY_COPY[tab].description}
            </p>
            {tab === 'upcoming' && (
              <Link className={cn(buttonStyles('primary', 'md'), 'mt-6')} to="/listings">
                Browse listings
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            )}
          </div>
        ) : (
          <div className="mt-8 grid gap-4">
            {visible.map((viewing, index) => {
              const listing = listingFor(viewing);
              if (!listing) return null;

              return (
                <Reveal delay={index * 55} key={viewing.id}>
                  <ViewingCard
                    canModify={tab === 'upcoming'}
                    listing={listing}
                    onBookAgain={() => openRebook(listing)}
                    onCancel={() => setCancelTarget(viewing)}
                    onReschedule={() => openReschedule(listing, viewing)}
                    viewing={viewing}
                  />
                </Reveal>
              );
            })}
          </div>
        )}
      </section>

      {scheduler && (
        <ViewingSchedulerModal
          existing={scheduler.viewing}
          listing={scheduler.listing}
          onClose={() => setScheduler(null)}
          open
        />
      )}

      <Modal
        className="sm:max-w-md"
        label="Cancel visit"
        onClose={() => setCancelTarget(null)}
        open={Boolean(cancelTarget)}
      >
        {cancelTarget && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-tertiary ">Cancel visit</p>
              <h2 className="mt-3 font-display text-headline-lg   text-on-surface ">
                Release this time?
              </h2>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant ">
              {cancelListing ? `${cancelListing.title} · ` : ''}
              {formatViewingDate(cancelTarget.dateKey)} at {formatViewingTime(cancelTarget.time)}.
              You can book another walk whenever you are ready.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button onClick={() => setCancelTarget(null)} variant="outline">
                Keep visit
              </Button>
              <Button onClick={handleCancel} variant="clay">
                <XCircle className="size-3.5" strokeWidth={1.9} />
                Cancel visit
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

function ViewingCard({
  viewing,
  listing,
  canModify,
  onReschedule,
  onCancel,
  onBookAgain,
}: {
  viewing: Viewing;
  listing: Listing;
  canModify: boolean;
  onReschedule: () => void;
  onCancel: () => void;
  onBookAgain: () => void;
}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface transition-shadow hover: ">
      <div className="grid sm:grid-cols-[220px_1fr]">
        <Link
          aria-label={`View ${listing.title}`}
          className="group relative block aspect-[16/9] overflow-hidden sm:aspect-auto sm:h-full sm:min-h-[228px]"
          to={`/listings/${listing.slug}`}
        >
          <PropertyImage
            alt={`${listing.title} in ${listing.city}`}
            imgClassName=""
            sizes="(min-width: 640px) 220px, 100vw"
            src={listing.images[0]}
          />
          <div className="absolute inset-0 bg-deep/30" />
          <div className="absolute bottom-3 left-3 rounded-xl border border-white/60 bg-surface/95 px-2.5 py-2 text-center ">
            <p className="text-label-sm font-bold uppercase  text-tertiary ">
              {formatMonthShort(viewing.dateKey)}
            </p>
            <p className="font-display text-headline-sm leading-none  text-on-surface ">
              {formatDayOfMonth(viewing.dateKey)}
            </p>
          </div>
        </Link>

        <div className="min-w-0 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ViewingStatusBadge label={viewingStatusLabel(viewing)} status={viewing.status} />
            <span className="text-label-sm font-bold uppercase  text-on-surface-variant ">
              {viewing.reference}
            </span>
          </div>

          <Link className="mt-3 block" to={`/listings/${listing.slug}`}>
            <h2 className="font-display text-headline-sm   text-on-surface transition-colors hover:text-primary   sm:text-headline-md">
              {listing.title}
            </h2>
          </Link>
          <p className="mt-1 flex items-center gap-1 text-label-md text-on-surface-variant ">
            <MapPin className="size-3" strokeWidth={1.8} />
            {listingLocation(listing)}
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-outline-variant bg-surface-container/60 p-3 max-lg:bg-surface-low ">
              <div className="flex items-center gap-1.5">
                <CalendarDays className="size-3.5 text-on-surface-variant " strokeWidth={1.8} />
                <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                  When
                </p>
              </div>
              <p className="mt-1.5 text-body-md font-bold leading-snug text-on-surface ">
                {formatViewingDate(viewing.dateKey)}
              </p>
              <p className="mt-0.5 text-label-md font-medium text-on-surface-variant ">
                {formatViewingTime(viewing.time)} · {relativeDayLabel(viewing.dateKey)}
              </p>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-outline-variant bg-surface-container/60 p-3 max-lg:bg-surface-low ">
              {listing.agent ? (
                <>
                  <img
                    alt=""
                    className="size-8 shrink-0 rounded-full object-cover"
                    src={listing.agent.avatar}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-label-md font-bold text-on-surface ">
                      {listing.agent.name}
                    </p>
                    <p className="mt-0.5 truncate text-label-sm text-on-surface-variant ">
                      {listing.agent.role}
                    </p>
                  </div>
                  <a
                    aria-label={`Call ${listing.agent.name}`}
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-low text-primary transition hover:bg-primary hover:text-on-primary max-lg:size-10 "
                    href={`tel:${listing.agent.phone.replace(/\s/g, '')}`}
                  >
                    <Phone className="size-3.5" strokeWidth={1.8} />
                  </a>
                </>
              ) : (
                <>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-container text-primary ">
                    <Phone className="size-3.5" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-label-md font-bold text-on-surface ">
                      KSN advisory desk
                    </p>
                    <p className="mt-0.5 truncate text-label-sm text-on-surface-variant ">
                      Assigned after your request
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-outline-variant pt-4 ">
            <Link
              className="mr-auto inline-flex items-center gap-1 text-body-md font-semibold text-on-surface-variant transition hover:text-primary "
              to={`/listings/${listing.slug}`}
            >
              View parcel
              <ArrowUpRight className="size-3" strokeWidth={1.9} />
            </Link>

            {canModify ? (
              <>
                <Button onClick={onCancel} size="sm" variant="ghost">
                  <XCircle className="size-3.5" strokeWidth={1.8} />
                  Cancel
                </Button>
                <Button onClick={onReschedule} size="sm" variant="outline">
                  Reschedule
                </Button>
              </>
            ) : (
              <Button onClick={onBookAgain} size="sm" variant="outline">
                <RotateCcw className="size-3.5" strokeWidth={1.8} />
                Book again
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
