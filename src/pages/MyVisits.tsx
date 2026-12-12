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
import { listings } from '../data';
import {
  formatDayOfMonth,
  formatMonthShort,
  formatViewingDate,
  formatViewingTime,
  relativeDayLabel,
  todayKey,
} from '../lib/schedule';
import { cn } from '../lib/utils';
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
      'Find a parcel that pulls you in, request a viewing, and your planned walks will gather here.',
  },
  past: {
    eyebrow: 'A quiet record',
    title: 'No past visits yet.',
    description:
      'Once a viewing date passes, it will move here so you can look back or arrange another walk.',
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

    cancelViewing(cancelTarget.id);
    setCancelTarget(null);
    showToast('Viewing cancelled. You can rebook whenever you are ready.');
  };

  const cancelListing = cancelTarget ? listingFor(cancelTarget) : undefined;

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink/[0.06] bg-canvas dark:border-white/[0.06] dark:bg-night">
        <TopographicLines className="absolute -right-52 -top-64 h-[720px] w-[720px] text-forest/[0.045] dark:text-white/[0.03]" />
        <div className="container-wide relative pb-6 pt-4 sm:pb-12 sm:pt-9">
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
              My visits
            </span>
          </nav>

          <div className="mt-0 flex flex-col gap-4 sm:mt-6 sm:flex-row sm:items-end sm:justify-between sm:gap-7">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <p className="eyebrow text-moss dark:text-sage">Your viewing planner</p>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-forest/[0.05] px-2.5 py-1 text-[9.5px] font-bold text-forest dark:border-sun/20 dark:bg-sun/[0.07] dark:text-sun">
                  <Sparkles className="size-2.5" strokeWidth={2} />
                  Saved in this session
                </span>
              </div>
              <h1 className="mt-3 font-display text-[2rem] font-normal leading-[0.95] tracking-[-0.05em] text-ink dark:text-canvas sm:text-[clamp(2.7rem,5.5vw,4.6rem)] sm:leading-[0.94]">
                Visits, <span className="italic">in view.</span>
              </h1>
              <p className="mt-2.5 hidden max-w-xl text-[12.5px] leading-relaxed text-ink/50 dark:text-canvas/45 sm:mt-4 sm:block sm:text-sm">
                A quiet record of the land you plan to walk — times, advisors, and confirmations
                gathered in one place.
              </p>
            </div>

            <div className="grid w-full shrink-0 grid-cols-2 gap-2 pb-1 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
              <Link className={buttonStyles('primary', 'md')} to="/listings">
                Find land to visit
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
              <Link className={buttonStyles('outline', 'md')} to="/favorites">
                Your shortlist
                <ArrowUpRight className="size-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>

          {viewings.length > 0 && (
            <div className="mt-5 grid max-w-3xl grid-cols-3 divide-x divide-ink/[0.08] overflow-hidden rounded-[1.3rem] border border-ink/[0.07] bg-white/70 backdrop-blur-sm dark:divide-white/[0.08] dark:border-white/[0.07] dark:bg-white/[0.025] sm:mt-8">
              <div className="px-4 py-4 sm:px-5">
                <CalendarDays className="size-3.5 text-forest dark:text-sun" strokeWidth={1.9} />
                <p className="mt-2 font-display text-[1.55rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas">
                  {summary.upcoming}
                </p>
                <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-ink/35 dark:text-canvas/30">
                  Viewings ahead
                </p>
              </div>
              <div className="px-4 py-4 sm:px-5">
                <Clock3 className="size-3.5 text-clay" strokeWidth={1.9} />
                <p className="mt-2 font-display text-[1.55rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas">
                  {summary.pending}
                </p>
                <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-ink/35 dark:text-canvas/30">
                  Awaiting reply
                </p>
              </div>
              <div className="px-4 py-4 sm:px-5">
                <CheckCircle2 className="size-3.5 text-forest dark:text-sun" strokeWidth={1.9} />
                <p className="mt-2 font-display text-[1.55rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas">
                  {summary.confirmed}
                </p>
                <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-ink/35 dark:text-canvas/30">
                  Confirmed
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="container-wide py-5 sm:py-12 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/[0.07] pb-4 dark:border-white/[0.07]">
          <div className="flex flex-wrap items-center gap-1">
            {TABS.map(({ value, label }) => {
              const active = tab === value;
              return (
                <button
                  aria-pressed={active}
                  className={cn(
                    'relative -mb-4 flex items-center gap-2 border-b-2 px-3 py-3 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun',
                    active
                      ? 'border-forest text-ink dark:border-sun dark:text-canvas'
                      : 'border-transparent text-ink/40 hover:text-ink dark:text-canvas/35 dark:hover:text-canvas',
                  )}
                  key={value}
                  onClick={() => setTab(value)}
                  type="button"
                >
                  {label}
                  <span
                    className={cn(
                      'grid min-w-[18px] place-items-center rounded-full px-1.5 py-0.5 text-[8.5px] font-bold leading-none',
                      active
                        ? 'bg-forest text-canvas dark:bg-sun dark:text-forest-950'
                        : 'bg-ink/[0.06] text-ink/40 dark:bg-white/[0.06] dark:text-canvas/35',
                    )}
                  >
                    {groups[value].length}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="hidden items-center gap-1.5 pb-1 text-[10px] font-semibold text-ink/35 dark:text-canvas/30 sm:flex">
            <MapPin className="size-3" strokeWidth={1.8} />
            Philippine time · shown in this session
          </p>
        </div>

        {visible.length === 0 ? (
          <div className="mt-8 rounded-[1.6rem] border border-dashed border-ink/15 bg-white/50 px-6 py-14 text-center dark:border-white/10 dark:bg-white/[0.015]">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-forest/[0.06] text-forest dark:bg-sun/10 dark:text-sun">
              <CalendarDays className="size-5" strokeWidth={1.7} />
            </span>
            <p className="eyebrow mt-5 text-moss dark:text-sage">{EMPTY_COPY[tab].eyebrow}</p>
            <h2 className="mx-auto mt-3 max-w-md font-display text-[1.9rem] leading-[1.02] tracking-[-0.04em] text-ink dark:text-canvas sm:text-[2.2rem]">
              {EMPTY_COPY[tab].title}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[12.5px] leading-relaxed text-ink/45 dark:text-canvas/40">
              {EMPTY_COPY[tab].description}
            </p>
            {tab === 'upcoming' && (
              <Link className={cn(buttonStyles('primary', 'md'), 'mt-6')} to="/listings">
                Browse parcels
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
        label="Cancel viewing"
        onClose={() => setCancelTarget(null)}
        open={Boolean(cancelTarget)}
      >
        {cancelTarget && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-clay dark:text-[#E7A88D]">Cancel viewing</p>
              <h2 className="mt-3 font-display text-[2rem] leading-[1.02] tracking-[-0.04em] text-ink dark:text-canvas">
                Release this time?
              </h2>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-ink/50 dark:text-canvas/45">
              {cancelListing ? `${cancelListing.title} · ` : ''}
              {formatViewingDate(cancelTarget.dateKey)} at {formatViewingTime(cancelTarget.time)}.
              You can book another walk whenever you are ready.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button onClick={() => setCancelTarget(null)} variant="outline">
                Keep viewing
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
    <article className="overflow-hidden rounded-[1.5rem] border border-ink/[0.07] bg-white shadow-soft transition-shadow hover:shadow-card dark:border-white/[0.07] dark:bg-night-card">
      <div className="grid sm:grid-cols-[220px_1fr]">
        <Link
          aria-label={`View ${listing.title}`}
          className="group relative block h-48 overflow-hidden sm:h-full sm:min-h-[228px]"
          to={`/listings/${listing.slug}`}
        >
          <PropertyImage
            alt={`${listing.title} in ${listing.city}`}
            imgClassName="duration-[900ms] group-hover:scale-[1.035]"
            src={listing.images[0]}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950/35 to-transparent" />
          <div className="absolute bottom-3 left-3 rounded-xl border border-white/60 bg-white/95 px-2.5 py-2 text-center shadow-sm backdrop-blur dark:border-white/10 dark:bg-night-card/90">
            <p className="text-[7.5px] font-bold uppercase tracking-[0.15em] text-clay dark:text-sun">
              {formatMonthShort(viewing.dateKey)}
            </p>
            <p className="font-display text-[1.35rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas">
              {formatDayOfMonth(viewing.dateKey)}
            </p>
          </div>
        </Link>

        <div className="min-w-0 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ViewingStatusBadge status={viewing.status} />
            <span className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-ink/25 dark:text-canvas/20">
              {viewing.reference}
            </span>
          </div>

          <Link className="mt-3 block" to={`/listings/${listing.slug}`}>
            <h2 className="font-display text-[1.35rem] leading-[1.05] tracking-[-0.03em] text-ink transition-colors hover:text-forest dark:text-canvas dark:hover:text-sun sm:text-[1.55rem]">
              {listing.title}
            </h2>
          </Link>
          <p className="mt-1 flex items-center gap-1 text-[10px] text-ink/40 dark:text-canvas/35">
            <MapPin className="size-3" strokeWidth={1.8} />
            {listing.barangay}, {listing.city}
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-ink/[0.06] bg-canvas/60 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
              <div className="flex items-center gap-1.5">
                <CalendarDays className="size-3.5 text-moss dark:text-sage" strokeWidth={1.8} />
                <p className="text-[8px] font-bold uppercase tracking-[0.13em] text-ink/30 dark:text-canvas/25">
                  When
                </p>
              </div>
              <p className="mt-1.5 text-[12px] font-bold leading-snug text-ink dark:text-canvas/90">
                {formatViewingDate(viewing.dateKey)}
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-ink/45 dark:text-canvas/40">
                {formatViewingTime(viewing.time)} · {relativeDayLabel(viewing.dateKey)}
              </p>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-ink/[0.06] bg-canvas/60 p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
              <img
                alt=""
                className="size-8 shrink-0 rounded-full object-cover"
                src={listing.agent.avatar}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10.5px] font-bold text-ink dark:text-canvas">
                  {listing.agent.name}
                </p>
                <p className="mt-0.5 truncate text-[9px] text-ink/40 dark:text-canvas/35">
                  {listing.agent.role}
                </p>
              </div>
              <a
                aria-label={`Call ${listing.agent.name}`}
                className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-forest shadow-sm transition hover:bg-forest hover:text-white dark:bg-night-raised dark:text-sun dark:hover:bg-sun dark:hover:text-forest-950"
                href={`tel:${listing.agent.phone.replace(/\s/g, '')}`}
              >
                <Phone className="size-3.5" strokeWidth={1.8} />
              </a>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink/[0.06] pt-4 dark:border-white/[0.06]">
            <Link
              className="mr-auto inline-flex items-center gap-1 text-[11px] font-semibold text-ink/45 transition hover:text-forest dark:text-canvas/40 dark:hover:text-sun"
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
