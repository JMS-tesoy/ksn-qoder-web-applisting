import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Compass,
  Heart,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { UserProfile } from '../../types';
import { listings } from '../../data';
import { INTENT_LABELS, getProfileCompletion } from '../../lib/account';
import {
  formatDayOfMonth,
  formatMonthShort,
  formatViewingDate,
  formatViewingTime,
  relativeDayLabel,
  todayKey,
} from '../../lib/schedule';
import { formatCompactPeso, formatPeso } from '../../lib/utils';
import { useFavorites } from '../../context/FavoritesContext';
import { useViewings } from '../../context/ViewingsContext';
import { buttonStyles } from '../Button';
import { PropertyImage } from '../PropertyImage';
import { TopographicLines } from '../TopographicLines';
import { ViewingStatusBadge } from '../ViewingStatusBadge';

export function AccountOverview({ user }: { user: UserProfile }) {
  const { favoriteIds } = useFavorites();
  const { viewings } = useViewings();
  const currentDateKey = todayKey();

  const savedListings = favoriteIds
    .map((id) => listings.find((listing) => listing.id === id))
    .filter((listing): listing is (typeof listings)[number] => Boolean(listing));

  const upcoming = [...viewings]
    .filter(
      (viewing) =>
        (viewing.status === 'requested' || viewing.status === 'confirmed') &&
        viewing.dateKey >= currentDateKey,
    )
    .sort((first, second) =>
      `${first.dateKey}T${first.time}`.localeCompare(`${second.dateKey}T${second.time}`),
    );

  const nextViewing = upcoming[0];
  const nextListing = nextViewing
    ? listings.find((listing) => listing.id === nextViewing.listingId)
    : undefined;
  const agent = savedListings[0]?.agent ?? nextListing?.agent ?? listings[0].agent;
  const shortlistValue = savedListings.reduce((total, listing) => total + listing.price, 0);
  const completion = getProfileCompletion(user);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.42fr)_minmax(300px,0.58fr)]">
      <div className="space-y-5">
        <section className="surface overflow-hidden rounded-[1.6rem]">
          <div className="flex items-end justify-between gap-4 border-b border-ink/[0.06] px-5 py-4 dark:border-white/[0.06]">
            <div>
              <p className="eyebrow text-moss dark:text-sage">Next on the land</p>
              <h2 className="mt-1.5 font-display text-[1.55rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
                Your next walk
              </h2>
            </div>
            <Link
              className="flex shrink-0 items-center gap-1 text-[10px] font-bold text-forest transition hover:text-forest-700 dark:text-sun dark:hover:text-white"
              to="/visits"
            >
              My visits
              <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
            </Link>
          </div>

          {nextViewing && nextListing ? (
            <div className="p-4 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row">
                <Link
                  className="relative h-[154px] shrink-0 overflow-hidden rounded-[1.15rem] sm:h-[150px] sm:w-[190px]"
                  to={`/listings/${nextListing.slug}`}
                >
                  <PropertyImage alt={nextListing.title} src={nextListing.images[0]} />
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-forest-950/80 px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.13em] text-canvas backdrop-blur">
                      {relativeDayLabel(nextViewing.dateKey)}
                    </span>
                    <span className="rounded-lg bg-canvas/95 px-2 py-1 text-center text-forest dark:bg-night-raised dark:text-sun">
                      <span className="block text-[7.5px] font-bold uppercase tracking-[0.12em] opacity-50">
                        {formatMonthShort(nextViewing.dateKey)}
                      </span>
                      <span className="mt-0.5 block font-display text-[1.1rem] leading-none">
                        {formatDayOfMonth(nextViewing.dateKey)}
                      </span>
                    </span>
                  </div>
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <ViewingStatusBadge status={nextViewing.status} />
                  <Link
                    className="mt-2.5 font-display text-[1.35rem] leading-[1.05] tracking-[-0.03em] text-ink transition hover:text-forest dark:text-canvas dark:hover:text-sun"
                    to={`/listings/${nextListing.slug}`}
                  >
                    {nextListing.title}
                  </Link>
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-ink/40 dark:text-canvas/35">
                    <MapPin className="size-3" strokeWidth={1.8} />
                    {nextListing.barangay}, {nextListing.city}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-canvas/80 px-3 py-2.5 dark:bg-white/[0.035]">
                      <CalendarDays className="size-3.5 text-moss dark:text-sage" strokeWidth={1.8} />
                      <p className="mt-1.5 text-[8px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
                        Date
                      </p>
                      <p className="mt-0.5 text-[10.5px] font-semibold leading-snug text-ink dark:text-canvas">
                        {formatViewingDate(nextViewing.dateKey)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-canvas/80 px-3 py-2.5 dark:bg-white/[0.035]">
                      <Clock3 className="size-3.5 text-moss dark:text-sage" strokeWidth={1.8} />
                      <p className="mt-1.5 text-[8px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
                        Time
                      </p>
                      <p className="mt-0.5 text-[10.5px] font-semibold leading-snug text-ink dark:text-canvas">
                        {formatViewingTime(nextViewing.time)} PHT
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <img
                        alt=""
                        className="size-7 rounded-full object-cover"
                        src={nextListing.agent.avatar}
                      />
                      <div>
                        <p className="text-[9.5px] font-bold text-ink dark:text-canvas">
                          {nextListing.agent.name}
                        </p>
                        <p className="text-[8.5px] text-ink/35 dark:text-canvas/30">
                          {nextListing.agent.role}
                        </p>
                      </div>
                    </div>
                    <Link
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-forest transition hover:text-forest-700 dark:text-sun dark:hover:text-white"
                      to="/visits"
                    >
                      View visit
                      <ArrowRight className="size-3" strokeWidth={1.9} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-forest/[0.06] text-forest dark:bg-sun/10 dark:text-sun">
                <CalendarDays className="size-5" strokeWidth={1.7} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-[1.3rem] leading-tight tracking-[-0.025em] text-ink dark:text-canvas">
                  No walk planned yet.
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-ink/40 dark:text-canvas/35">
                  Pick a parcel you like and request a private viewing.
                </p>
              </div>
              <Link className={buttonStyles('primary', 'sm', 'shrink-0')} to="/listings">
                Browse land
                <ArrowRight className="size-3.5" strokeWidth={1.8} />
              </Link>
            </div>
          )}
        </section>

        <section className="surface overflow-hidden rounded-[1.6rem]">
          <div className="flex items-end justify-between gap-4 border-b border-ink/[0.06] px-5 py-4 dark:border-white/[0.06]">
            <div>
              <p className="eyebrow text-moss dark:text-sage">Saved for later</p>
              <h2 className="mt-1.5 font-display text-[1.55rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
                Your shortlist
              </h2>
            </div>
            <div className="text-right">
              {shortlistValue > 0 && (
                <p className="font-display text-[1.1rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas">
                  {formatCompactPeso(shortlistValue)}
                </p>
              )}
              <Link
                className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-forest transition hover:text-forest-700 dark:text-sun dark:hover:text-white"
                to="/favorites"
              >
                Manage shortlist
                <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
              </Link>
            </div>
          </div>

          {savedListings.length > 0 ? (
            <div className="divide-y divide-ink/[0.06] dark:divide-white/[0.06]">
              {savedListings.slice(0, 3).map((listing) => (
                <Link
                  className="group flex items-center gap-3 p-3.5 transition-colors hover:bg-canvas/70 dark:hover:bg-white/[0.025] sm:px-5"
                  key={listing.id}
                  to={`/listings/${listing.slug}`}
                >
                  <div className="h-14 w-[70px] shrink-0 overflow-hidden rounded-xl">
                    <PropertyImage alt="" src={listing.images[0]} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[13.5px] font-medium tracking-[-0.015em] text-ink dark:text-canvas">
                      {listing.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[9px] text-ink/35 dark:text-canvas/30">
                      <MapPin className="size-2.5" strokeWidth={1.8} />
                      {listing.city} · {listing.propertyType}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10.5px] font-bold text-forest dark:text-sun">
                      {formatPeso(listing.price)}
                    </p>
                    <span className="mt-1 inline-flex items-center gap-0.5 text-[8.5px] font-semibold text-ink/25 transition group-hover:text-forest dark:text-canvas/20 dark:group-hover:text-sun">
                      View parcel
                      <ArrowUpRight className="size-2.5" strokeWidth={2} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="p-5">
              <p className="text-[11.5px] leading-relaxed text-ink/40 dark:text-canvas/35">
                Nothing saved yet. Tap the heart on any parcel to start a shortlist.
              </p>
              <Link className={buttonStyles('outline', 'sm', 'mt-3')} to="/listings">
                Find a parcel
                <ArrowRight className="size-3.5" strokeWidth={1.8} />
              </Link>
            </div>
          )}
        </section>
      </div>

      <aside className="space-y-5">
        <section className="relative overflow-hidden rounded-[1.6rem] bg-forest-950 p-5 text-canvas shadow-card">
          <TopographicLines className="absolute -right-28 -top-32 h-[420px] w-[420px] text-white/[0.055]" />
          <div className="relative">
            <p className="eyebrow text-sage">Your land advisor</p>
            <div className="mt-4 flex items-center gap-3">
              <img
                alt={agent.name}
                className="size-14 rounded-full border-2 border-white/20 object-cover"
                src={agent.avatar}
              />
              <div className="min-w-0">
                <p className="font-display text-[1.25rem] leading-tight tracking-[-0.025em]">
                  {agent.name}
                </p>
                <p className="mt-0.5 text-[9.5px] text-canvas/45">{agent.role}</p>
                <p className="mt-1 flex items-center gap-1 text-[8.5px] text-sun/80">
                  <ShieldCheck className="size-2.5" strokeWidth={2} />
                  {agent.license}
                </p>
              </div>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-canvas/50">
              “I can walk you through title, access, and the boundaries that matter before you
              decide.”
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <a
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-canvas text-[10px] font-bold text-forest transition hover:bg-sun hover:text-forest-950"
                href={`tel:${agent.phone.replace(/\s/g, '')}`}
              >
                <Phone className="size-3" strokeWidth={1.9} />
                Call
              </a>
              <a
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-white/15 text-[10px] font-bold text-canvas/75 transition hover:border-white/30 hover:bg-white/[0.06] hover:text-canvas"
                href={`mailto:${agent.email}`}
              >
                <Mail className="size-3" strokeWidth={1.9} />
                Email
              </a>
            </div>
            <p className="mt-3 text-center text-[8px] text-canvas/25">
              {agent.responseTime} · Mon–Sat
            </p>
          </div>
        </section>

        <section className="surface rounded-[1.6rem] p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow text-moss dark:text-sage">Account details</p>
              <h2 className="mt-1.5 font-display text-[1.35rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas">
                Your snapshot
              </h2>
            </div>
            <Link
              className="text-[9.5px] font-bold text-forest transition hover:text-forest-700 dark:text-sun dark:hover:text-white"
              to="/account?tab=profile"
            >
              Edit
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Mail className="mt-0.5 size-3.5 shrink-0 text-moss dark:text-sage" strokeWidth={1.8} />
              <div className="min-w-0">
                <p className="text-[8px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
                  Email
                </p>
                <p className="mt-0.5 truncate text-[10.5px] font-semibold text-ink dark:text-canvas">
                  {user.email}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="mt-0.5 size-3.5 shrink-0 text-moss dark:text-sage" strokeWidth={1.8} />
              <div className="min-w-0">
                <p className="text-[8px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
                  Mobile
                </p>
                <p className="mt-0.5 truncate text-[10.5px] font-semibold text-ink dark:text-canvas">
                  {user.phone || <span className="font-medium text-ink/35 dark:text-canvas/30">Add a number</span>}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-3.5 shrink-0 text-moss dark:text-sage" strokeWidth={1.8} />
              <div className="min-w-0">
                <p className="text-[8px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
                  Based in
                </p>
                <p className="mt-0.5 truncate text-[10.5px] font-semibold text-ink dark:text-canvas">
                  {user.location || <span className="font-medium text-ink/35 dark:text-canvas/30">Add a location</span>}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Compass className="mt-0.5 size-3.5 shrink-0 text-moss dark:text-sage" strokeWidth={1.8} />
              <div className="min-w-0">
                <p className="text-[8px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
                  Here for
                </p>
                <p className="mt-0.5 truncate text-[10.5px] font-semibold text-ink dark:text-canvas">
                  {INTENT_LABELS[user.intent]}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-ink/[0.06] pt-4 dark:border-white/[0.06]">
            <div className="flex items-center justify-between text-[9px] font-bold text-ink/40 dark:text-canvas/35">
              <span>Profile complete</span>
              <span className="text-forest dark:text-sun">{completion.percent}%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/[0.06] dark:bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-forest transition-[width] duration-500 dark:bg-sun"
                style={{ width: `${completion.percent}%` }}
              />
            </div>
            {completion.percent < 100 && (
              <Link
                className="mt-2 flex items-center gap-1 text-[9px] font-semibold text-forest/70 transition hover:text-forest dark:text-sun/70 dark:hover:text-sun"
                to="/account?tab=profile"
              >
                <Sparkles className="size-2.5" strokeWidth={2} />
                Add the missing details
              </Link>
            )}
          </div>
        </section>

        <div className="flex items-center gap-2 rounded-2xl border border-dashed border-ink/12 px-4 py-3 text-[9px] leading-relaxed text-ink/35 dark:border-white/10 dark:text-canvas/25">
          <Heart className="size-3 shrink-0" strokeWidth={1.8} />
          Your shortlist, visits, and profile changes live only in this session.
        </div>
      </aside>
    </div>
  );
}
