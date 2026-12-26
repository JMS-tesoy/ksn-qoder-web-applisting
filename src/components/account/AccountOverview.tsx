import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Clock3,
  Compass,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { UserProfile } from '../../types';
import { useListings } from '../../context/ListingsContext';
import { INTENT_LABELS, getProfileCompletion, hasActiveAgentAccess } from '../../lib/account';
import { AGENT_APPLICATION_STATUS_META } from '../../lib/agentApplications';
import {
  formatDayOfMonth,
  formatMonthShort,
  formatViewingDate,
  formatViewingTime,
  relativeDayLabel,
  todayKey,
} from '../../lib/schedule';
import { formatCompactPeso, formatPeso, listingLocation } from '../../lib/utils';
import { useFavorites } from '../../context/FavoritesContext';
import { useViewings } from '../../context/ViewingsContext';
import { buttonStyles } from '../Button';
import { PropertyImage } from '../PropertyImage';
import { SessionNote } from '../SessionNote';
import { TopographicLines } from '../TopographicLines';
import { ViewingStatusBadge } from '../ViewingStatusBadge';
import { viewingStatusLabel } from '../../lib/visits';

export function AccountOverview({ user }: { user: UserProfile }) {
  const { listings } = useListings();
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
  const agent = savedListings[0]?.agent ?? nextListing?.agent;
  const shortlistValue = savedListings.reduce(
    (total, listing) => total + (listing.price ?? 0),
    0,
  );
  const completion = getProfileCompletion(user);
  const activeAgent = hasActiveAgentAccess(user);
  const applicationMeta =
    user.agentStatus !== 'none' ? AGENT_APPLICATION_STATUS_META[user.agentStatus] : null;
  const ApplicationIcon =
    user.agentStatus === 'pending'
      ? Clock3
      : activeAgent
        ? BadgeCheck
        : ShieldAlert;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.42fr)_minmax(300px,0.58fr)]">
      <div className="space-y-5">
        <section className="surface overflow-hidden rounded-2xl">
          <div className="flex items-end justify-between gap-4 border-b border-outline-variant px-5 py-4 ">
            <div>
              <p className="eyebrow text-on-surface-variant ">Next on the land</p>
              <h2 className="mt-1.5 font-display text-headline-md leading-none  text-on-surface ">
                Your next walk
              </h2>
            </div>
            <Link
              className="flex shrink-0 items-center gap-1 text-label-md font-bold text-primary transition hover:text-primary "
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
                  className="relative h-[154px] shrink-0 overflow-hidden rounded-xl sm:h-[150px] sm:w-[190px]"
                  to={`/listings/${nextListing.slug}`}
                >
                  <PropertyImage alt={nextListing.title} sizes="(min-width: 640px) 190px, 100vw" src={nextListing.images[0]} />
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-deep/80 px-2.5 py-1 text-label-sm font-bold uppercase  text-white ">
                      {relativeDayLabel(nextViewing.dateKey)}
                    </span>
                    <span className="rounded-lg bg-surface/95 px-2 py-1 text-center text-primary ">
                      <span className="block text-label-sm font-bold uppercase ">
                        {formatMonthShort(nextViewing.dateKey)}
                      </span>
                      <span className="mt-0.5 block font-display text-title-md leading-none">
                        {formatDayOfMonth(nextViewing.dateKey)}
                      </span>
                    </span>
                  </div>
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <ViewingStatusBadge label={viewingStatusLabel(nextViewing)} status={nextViewing.status} />
                  <Link
                    className="mt-2.5 font-display text-headline-sm   text-on-surface transition hover:text-primary "
                    to={`/listings/${nextListing.slug}`}
                  >
                    {nextListing.title}
                  </Link>
                  <p className="mt-1 flex items-center gap-1 text-label-md text-on-surface-variant ">
                    <MapPin className="size-3" strokeWidth={1.8} />
                    {listingLocation(nextListing)}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-surface/80 px-3 py-2.5 ">
                      <CalendarDays className="size-3.5 text-on-surface-variant " strokeWidth={1.8} />
                      <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                        Date
                      </p>
                      <p className="mt-0.5 text-label-md font-semibold leading-snug text-on-surface ">
                        {formatViewingDate(nextViewing.dateKey)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-surface/80 px-3 py-2.5 ">
                      <Clock3 className="size-3.5 text-on-surface-variant " strokeWidth={1.8} />
                      <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                        Time
                      </p>
                      <p className="mt-0.5 text-label-md font-semibold leading-snug text-on-surface ">
                        {formatViewingTime(nextViewing.time)} PHT
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    {nextListing.agent ? (
                      <div className="flex items-center gap-2">
                        <img
                          alt=""
                          className="size-7 rounded-full object-cover"
                          src={nextListing.agent.avatar}
                        />
                        <div>
                          <p className="text-label-sm font-bold text-on-surface ">
                            {nextListing.agent.name}
                          </p>
                          <p className="text-label-sm text-on-surface-variant ">
                            {nextListing.agent.role}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-label-sm font-semibold text-on-surface-variant ">
                        Advisor assigned after your first inquiry
                      </p>
                    )}
                    <Link
                      className="inline-flex items-center gap-1 text-label-md font-bold text-primary transition hover:text-primary "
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
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary-container text-primary ">
                <CalendarDays className="size-5" strokeWidth={1.7} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-headline-sm leading-tight  text-on-surface ">
                  No walk planned yet.
                </p>
                <p className="mt-1 text-body-md leading-relaxed text-on-surface-variant ">
                  Pick a parcel you like and request a private visit.
                </p>
              </div>
              <Link className={buttonStyles('primary', 'sm', 'shrink-0')} to="/listings">
                Browse listings
                <ArrowRight className="size-3.5" strokeWidth={1.8} />
              </Link>
            </div>
          )}
        </section>

        <section className="surface overflow-hidden rounded-2xl">
          <div className="flex items-end justify-between gap-4 border-b border-outline-variant px-5 py-4 ">
            <div>
              <p className="eyebrow text-on-surface-variant ">Saved for later</p>
              <h2 className="mt-1.5 font-display text-headline-md leading-none  text-on-surface ">
                Your saved lots
              </h2>
            </div>
            <div className="text-right">
              {shortlistValue > 0 && (
                <p className="font-display text-title-md leading-none  text-on-surface ">
                  {formatCompactPeso(shortlistValue)}
                </p>
              )}
              <Link
                className="mt-1 inline-flex items-center gap-1 text-label-md font-bold text-primary transition hover:text-primary "
                to="/favorites"
              >
                Manage saved lots
                <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
              </Link>
            </div>
          </div>

          {savedListings.length > 0 ? (
            <div className="divide-y divide-outline-variant ">
              {savedListings.slice(0, 3).map((listing) => (
                <Link
                  className="group flex items-center gap-3 p-3.5 transition-colors hover:bg-surface-container/70  sm:px-5"
                  key={listing.id}
                  to={`/listings/${listing.slug}`}
                >
                  <div className="h-14 w-[70px] shrink-0 overflow-hidden rounded-xl">
                    <PropertyImage alt="" sizes="70px" src={listing.images[0]} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-body-md font-medium  text-on-surface ">
                      {listing.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-label-sm text-on-surface-variant ">
                      <MapPin className="size-2.5" strokeWidth={1.8} />
                      {listing.city} · {listing.propertyType}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-label-md font-bold text-primary ">
                      {formatPeso(listing.price)}
                    </p>
                    <span className="mt-1 inline-flex items-center gap-0.5 text-label-sm font-semibold text-on-surface-variant transition group-hover:text-primary ">
                      View parcel
                      <ArrowUpRight className="size-2.5" strokeWidth={2} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="p-5">
              <p className="text-body-md leading-relaxed text-on-surface-variant ">
                Nothing saved yet. Tap the heart on any parcel to save it.
              </p>
              <Link className={buttonStyles('outline', 'sm', 'mt-3')} to="/listings">
                Browse listings
                <ArrowRight className="size-3.5" strokeWidth={1.8} />
              </Link>
            </div>
          )}
        </section>
      </div>

      <aside className="space-y-5">
        {activeAgent ? (
          <section className="surface rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-container text-primary">
                <BadgeCheck className="size-5" strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <p className="eyebrow text-on-surface-variant">Advisor account</p>
                <h2 className="mt-1 font-display text-headline-sm leading-tight text-on-surface">
                  Agent workspace active
                </h2>
              </div>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              Manage your parcel portfolio, buyer inquiries, and visit requests.
            </p>
            <Link
              className={buttonStyles('primary', 'sm', 'mt-4 w-full')}
              to="/agent"
            >
              Open agent workspace
              <ArrowRight className="size-3.5" strokeWidth={1.9} />
            </Link>
          </section>
        ) : applicationMeta ? (
          <section className="surface rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary-container text-on-secondary-container">
                <ApplicationIcon className="size-5" strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <p className="eyebrow text-on-surface-variant">Advisor application</p>
                <h2 className="mt-1 font-display text-headline-sm leading-tight text-on-surface">
                  {applicationMeta.label}
                </h2>
              </div>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              {applicationMeta.description}
            </p>
            <Link
              className={buttonStyles('outline', 'sm', 'mt-4 w-full')}
              to="/become-agent"
            >
              {user.agentStatus === 'rejected'
                ? 'Review note and reapply'
                : user.agentStatus === 'pending'
                  ? 'View application status'
                  : 'View application record'}
              <ArrowRight className="size-3.5" strokeWidth={1.9} />
            </Link>
          </section>
        ) : (
          <section className="surface rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-container text-primary">
                <BadgeCheck className="size-5" strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <p className="eyebrow text-on-surface-variant">Advisor applications</p>
                <h2 className="mt-1 font-display text-headline-sm leading-tight text-on-surface">
                  Want to advise KSN buyers?
                </h2>
              </div>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              Apply to become a KSN advisor. An administrator reviews every application before
              workspace access is activated.
            </p>
            <Link
              className={buttonStyles('outline', 'sm', 'mt-4 w-full')}
              to="/become-agent"
            >
              Become an agent
              <ArrowRight className="size-3.5" strokeWidth={1.9} />
            </Link>
          </section>
        )}

        {agent ? (
          <section className="relative overflow-hidden rounded-2xl bg-deep p-5 text-white ">
            <TopographicLines className="absolute -right-28 -top-32 h-[420px] w-[420px] text-white/[0.055]" />
            <div className="relative">
              <p className="eyebrow text-warm-sand">Your KSN advisor</p>
              <div className="mt-4 flex items-center gap-3">
                <img
                  alt={agent.name}
                  className="size-14 rounded-full border-2 border-white/20 object-cover"
                  src={agent.avatar}
                />
                <div className="min-w-0">
                  <p className="font-display text-headline-sm leading-tight ">
                    {agent.name}
                  </p>
                  <p className="mt-0.5 text-label-sm text-white/60">{agent.role}</p>
                  <p className="mt-1 flex items-center gap-1 text-label-sm text-warm-sand/80">
                    <ShieldCheck className="size-2.5" strokeWidth={2} />
                    {agent.license}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-body-md leading-relaxed text-white/60">
                “I can walk you through title, access, and the boundaries that matter before you
                decide.”
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2">
                <a
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-surface-container text-label-md font-bold text-primary transition hover:bg-warm-sand hover:text-deep"
                  href={`tel:${agent.phone.replace(/\s/g, '')}`}
                >
                  <Phone className="size-3" strokeWidth={1.9} />
                  Call
                </a>
                <a
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/15 text-label-md font-bold text-white/75 transition hover:border-white/30 hover:bg-surface-low/[0.06] hover:text-white"
                  href={`mailto:${agent.email}`}
                >
                  <Mail className="size-3" strokeWidth={1.9} />
                  Email
                </a>
              </div>
              <p className="mt-3 text-center text-label-sm text-white/60">
                {agent.responseTime} · Mon–Sat
              </p>
            </div>
          </section>
        ) : (
          <section className="relative overflow-hidden rounded-2xl bg-deep p-5 text-white ">
            <TopographicLines className="absolute -right-28 -top-32 h-[420px] w-[420px] text-white/[0.055]" />
            <div className="relative">
              <p className="eyebrow text-warm-sand">Your KSN advisor</p>
              <div className="mt-4 flex items-center gap-3">
                <span className="grid size-14 shrink-0 place-items-center rounded-full bg-surface-low/[0.07] text-warm-sand">
                  <ShieldCheck className="size-5" strokeWidth={1.7} />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-headline-sm leading-tight ">
                    Assigned on inquiry
                  </p>
                  <p className="mt-0.5 text-label-sm text-white/60">
                    We pair you with a local advisor when you ask about a parcel.
                  </p>
                </div>
              </div>
              <p className="mt-4 text-body-md leading-relaxed text-white/60">
                “Ask us to walk the land with you — title, access and boundaries first.”
              </p>
              <Link
                className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-surface-container text-body-md font-bold text-primary transition hover:bg-warm-sand hover:text-deep"
                to="/listings"
              >
                Browse parcels
                <ArrowRight className="size-3.5" strokeWidth={2} />
              </Link>
            </div>
          </section>
        )}

        <section className="surface rounded-2xl p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="eyebrow text-on-surface-variant ">Account details</p>
              <h2 className="mt-1.5 font-display text-headline-sm leading-none  text-on-surface ">
                Your snapshot
              </h2>
            </div>
            <Link
              className="text-label-sm font-bold text-primary transition hover:text-primary "
              to="/account?tab=profile"
            >
              Edit
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Mail className="mt-0.5 size-3.5 shrink-0 text-on-surface-variant " strokeWidth={1.8} />
              <div className="min-w-0">
                <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Email
                </p>
                <p className="mt-0.5 truncate text-label-md font-semibold text-on-surface ">
                  {user.email}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="mt-0.5 size-3.5 shrink-0 text-on-surface-variant " strokeWidth={1.8} />
              <div className="min-w-0">
                <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Mobile
                </p>
                <p className="mt-0.5 truncate text-label-md font-semibold text-on-surface ">
                  {user.phone || <span className="font-medium text-on-surface-variant ">Add a number</span>}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-3.5 shrink-0 text-on-surface-variant " strokeWidth={1.8} />
              <div className="min-w-0">
                <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Based in
                </p>
                <p className="mt-0.5 truncate text-label-md font-semibold text-on-surface ">
                  {user.location || <span className="font-medium text-on-surface-variant ">Add a location</span>}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Compass className="mt-0.5 size-3.5 shrink-0 text-on-surface-variant " strokeWidth={1.8} />
              <div className="min-w-0">
                <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Here for
                </p>
                <p className="mt-0.5 truncate text-label-md font-semibold text-on-surface ">
                  {INTENT_LABELS[user.intent]}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-outline-variant pt-4 ">
            <div className="flex items-center justify-between text-label-sm font-bold text-on-surface-variant ">
              <span>Profile complete</span>
              <span className="text-primary ">{completion.percent}%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-container ">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-sheet "
                style={{ width: `${completion.percent}%` }}
              />
            </div>
            {completion.percent < 100 && (
              <Link
                className="mt-2 flex items-center gap-1 text-label-sm font-semibold text-primary/70 transition hover:text-primary "
                to="/account?tab=profile"
              >
                <Sparkles className="size-2.5" strokeWidth={2} />
                Add the missing details
              </Link>
            )}
          </div>
        </section>

        <SessionNote className="rounded-2xl border border-dashed border-outline-variant px-4 py-3 ">
          Stored in your KSN account — your saved lots, visits, and conversations follow you.
        </SessionNote>
      </aside>
    </div>
  );
}
