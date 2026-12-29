import { useEffect, useRef } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Heart,
  LayoutDashboard,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useViewings } from '../context/ViewingsContext';
import { useListings } from '../context/ListingsContext';
import { INTENT_LABELS, formatMemberSince, hasActiveAgentAccess } from '../lib/account';
import { ksnPill } from '../lib/ksnMobile';
import { avatarPublicUrl } from '../lib/avatars';
import { todayKey } from '../lib/schedule';
import { formatCompactPeso } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { cn } from '../lib/utils';
import { buttonStyles } from '../components/Button';
import { PropertyImage } from '../components/PropertyImage';
import { TopographicLines } from '../components/TopographicLines';
import { UserAvatar } from '../components/UserAvatar';
import { AccountOverview } from '../components/account/AccountOverview';
import { AccountPreferences } from '../components/account/AccountPreferences';
import { AccountProfile } from '../components/account/AccountProfile';
import { AccountSecurity } from '../components/account/AccountSecurity';
import { MobileAccountMenu } from '../components/mobile/MobileAccountMenu';

const TABS = [
  { value: 'overview', label: 'Overview', icon: LayoutDashboard },
  { value: 'profile', label: 'Profile', icon: UserRound },
  { value: 'preferences', label: 'Preferences', icon: SlidersHorizontal },
  { value: 'security', label: 'Security', icon: ShieldCheck },
] as const;

type TabValue = (typeof TABS)[number]['value'];

function isTab(value: string | null): value is TabValue {
  return TABS.some((tab) => tab.value === value);
}

export function Account() {
  const { listings } = useListings();
  usePageTitle('Your account');
  const { user } = useAuth();
  const { favoriteIds } = useFavorites();
  const { viewings } = useViewings();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const tabsRef = useRef<HTMLDivElement>(null);
  const lastLocationKey = useRef(location.key);

  const requestedTab = searchParams.get('tab');
  const activeTab: TabValue = isTab(requestedTab) ? requestedTab : 'overview';

  useEffect(() => {
    const changed = lastLocationKey.current !== location.key;
    lastLocationKey.current = location.key;
    if (!changed && !isTab(requestedTab)) return;
    if (!window.matchMedia('(max-width: 1023px)').matches) return;
    const target = tabsRef.current;
    if (!target) return;
    const top = target.getBoundingClientRect().top;
    if (top <= window.innerHeight * 0.5 && top >= 0) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, [location.key, requestedTab]);

  if (!user) {
    return <Navigate replace state={{ from: '/account' }} to="/login" />;
  }

  const currentDateKey = todayKey();
  const activeViewings = viewings.filter(
    (viewing) =>
      (viewing.status === 'requested' || viewing.status === 'confirmed') &&
      viewing.dateKey >= currentDateKey,
  );
  const savedListings = favoriteIds
    .map((id) => listings.find((listing) => listing.id === id))
    .filter((listing): listing is (typeof listings)[number] => Boolean(listing));
  const shortlistValue = savedListings.reduce(
    (total, listing) => total + (listing.price ?? 0),
    0,
  );
  const heroListing = savedListings[0] ?? listings[0];
  const firstName = user.name.trim().split(/\s+/)[0] || 'there';

  const setTab = (tab: TabValue) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'overview') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <section className="border-b border-outline-variant bg-surface lg:hidden">
        <div className="px-4 pb-4 pt-4">
          <div className="flex flex-col items-center text-center">
            <UserAvatar
              className="!size-[72px]"
              name={user.name}
              size="xl"
              src={avatarPublicUrl(user.avatarPath)}
              tone={user.avatarTone}
            />
            <h1 className="mt-3 font-display text-headline-md leading-tight text-on-surface">
              Good to see you, <span className="italic text-primary">{firstName}.</span>
            </h1>
            <p className="mt-1 max-w-[260px] truncate text-label-md text-on-surface-variant">
              {user.email}
            </p>
            <p className="mt-1 flex flex-wrap items-center justify-center gap-x-1.5 text-label-sm text-on-surface-variant">
              <MapPin className="size-3" strokeWidth={1.9} />
              {user.location || 'Negros Island'}
              <span aria-hidden="true">·</span>
              Member since {formatMemberSince(user.memberSince)}
            </p>
            <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
              {hasActiveAgentAccess(user) && <span className={ksnPill('sand')}>KSN agent</span>}
              <span className={ksnPill('sand')}>{INTENT_LABELS[user.intent]}</span>
              {user.verified && (
                <span className={ksnPill('green')}>
                  <ShieldCheck className="size-3" strokeWidth={2.2} />
                  Verified
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-outline-variant bg-surface-low px-2 py-2.5 text-center">
              <p className="font-display text-headline-sm leading-none text-primary">
                {favoriteIds.length}
              </p>
              <p className="mt-1.5 text-label-sm font-semibold text-on-surface-variant">Saved</p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-low px-2 py-2.5 text-center">
              <p className="font-display text-headline-sm leading-none text-primary">
                {activeViewings.length}
              </p>
              <p className="mt-1.5 text-label-sm font-semibold text-on-surface-variant">Visits ahead</p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-low px-2 py-2.5 text-center">
              <p className="font-display text-headline-sm leading-none text-primary">
                {shortlistValue > 0 ? formatCompactPeso(shortlistValue) : '—'}
              </p>
              <p className="mt-1.5 text-label-sm font-semibold text-on-surface-variant">Saved value</p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link className={buttonStyles('primary', 'md', 'w-full')} to="/listings">
              Browse listings
              <ArrowRight className="size-4" strokeWidth={1.8} />
            </Link>
            <button
              className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface px-4 text-body-md font-semibold text-on-surface transition-colors duration-tap ease-stitch hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              onClick={() => setTab('profile')}
              type="button"
            >
              Edit profile
            </button>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden border-b border-outline-variant bg-surface-container max-lg:hidden">
        <TopographicLines className="absolute -right-56 -top-64 h-[720px] w-[720px] text-primary/[0.035] " />
        <div className="container-wide relative pb-6 pt-4 sm:pb-10 sm:pt-9">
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
              Your account
            </span>
          </nav>

          <div className="relative mt-0 overflow-hidden rounded-2xl bg-deep px-4 pb-4 pt-5 text-white  sm:mt-6 sm:rounded-3xl sm:px-7 sm:pb-6 sm:pt-7 lg:px-9 lg:pb-7 lg:pt-8">
            <div className="absolute inset-0">
              <PropertyImage alt="" priority src={heroListing?.images[0]} />
            </div>
            <div className="absolute inset-0 bg-deep/65" />
            <TopographicLines className="absolute -right-36 -top-48 h-[560px] w-[560px] text-white/[0.06]" />

            <div className="relative">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <UserAvatar
                    className="border border-white/15  !size-16 !text-headline-sm sm:!size-20 sm:!text-title-md lg:!size-24 lg:!text-headline-md"
                    name={user.name}
                    size="xl"
                    src={avatarPublicUrl(user.avatarPath)}
                    tone={user.avatarTone}
                  />
                  <div className="min-w-0">
                    <p className="eyebrow text-warm-sand">Your KSN account</p>
                    <h1 className="mt-2 font-display text-headline-md font-normal   sm:text-display-lg">
                      Good to see you, <span className="italic text-warm-sand">{firstName}.</span>
                    </h1>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-label-md text-white/60">
                      <span className="max-w-[190px] truncate">{user.email}</span>
                      <span className="hidden size-1 rounded-full bg-surface-container/25 sm:block" />
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3" strokeWidth={1.8} />
                        {user.location || 'Negros Island'}
                      </span>
                      <span className="hidden size-1 rounded-full bg-surface-container/25 sm:block" />
                      <span className="hidden sm:inline">
                        Member since {formatMemberSince(user.memberSince)}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {user.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-warm-sand/60 bg-secondary-container px-2 py-1 text-label-sm font-bold uppercase  text-on-secondary-container">
                          <ShieldCheck className="size-2.5" strokeWidth={2} />
                          Verified
                        </span>
                      )}
                      <span className="rounded-full border border-white/15 bg-surface-low/[0.05] px-2 py-1 text-label-sm font-bold uppercase  text-white/60">
                        {INTENT_LABELS[user.intent]}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid shrink-0 grid-cols-2 gap-2 pb-1 sm:flex sm:flex-wrap sm:items-center">
                  <Link className={buttonStyles('white', 'md', 'w-full sm:w-auto')} to="/listings">
                    Browse listings
                    <ArrowRight className="size-4" strokeWidth={1.8} />
                  </Link>
                  <button
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/20 px-5 text-body-md font-semibold text-white/80 transition hover:border-white/40 hover:bg-surface-low/[0.07] hover:text-white sm:w-auto"
                    onClick={() => setTab('profile')}
                    type="button"
                  >
                    Edit profile
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 sm:mt-7">
                <div>
                  <p className="font-display text-headline-sm leading-none  sm:text-headline-md">
                    {favoriteIds.length}
                  </p>
                  <p className="mt-1.5 text-label-sm font-bold uppercase  text-white/60">
                    Saved parcels
                  </p>
                </div>
                <div className="border-l border-white/10 pl-3 sm:pl-5">
                  <p className="font-display text-headline-sm leading-none  sm:text-headline-md">
                    {activeViewings.length}
                  </p>
                  <p className="mt-1.5 text-label-sm font-bold uppercase  text-white/60">
                    Visits ahead
                  </p>
                </div>
                <div className="border-l border-white/10 pl-3 sm:pl-5">
                  <p className="font-display text-headline-sm leading-none  sm:text-headline-md">
                    {shortlistValue > 0 ? formatCompactPeso(shortlistValue) : '—'}
                  </p>
                  <p className="mt-1.5 text-label-sm font-bold uppercase  text-white/60">
                    Saved value
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-wide py-5 sm:py-10 lg:py-12">
        <div className="lg:hidden">
          <MobileAccountMenu />
        </div>
        <div
          className="mt-5 flex scroll-mt-[68px] items-end justify-between gap-4 border-b border-outline-variant sm:mt-0"
          ref={tabsRef}
        >
          <div
            aria-label="Account sections"
            className="no-scrollbar -mb-px flex w-full gap-1 overflow-x-auto sm:w-auto"
            role="tablist"
          >
            {TABS.map(({ value, label, icon: Icon }) => {
              const active = activeTab === value;
              return (
                <button
                  aria-selected={active}
                  className={cn(
 'relative flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-body-md font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ',
                    active
                      ? 'border-primary text-on-surface '
                      : 'border-transparent text-on-surface-variant hover:text-on-surface ',
                  )}
                  key={value}
                  onClick={() => setTab(value)}
                  role="tab"
                  type="button"
                >
                  <Icon className="hidden size-3.5 sm:block" strokeWidth={1.8} />
                  {label}
                </button>
              );
            })}
          </div>
          <p className="hidden shrink-0 items-center gap-1.5 pb-3 text-label-sm font-semibold text-on-surface-variant  sm:flex">
            <LockKeyhole className="size-3" strokeWidth={1.8} />
            Stored in your KSN account
          </p>
        </div>

        <div className="mt-5">
          {activeTab === 'overview' && <AccountOverview user={user} />}
          {activeTab === 'profile' && <AccountProfile user={user} />}
          {activeTab === 'preferences' && <AccountPreferences user={user} />}
          {activeTab === 'security' && <AccountSecurity />}
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-dashed border-outline-variant px-4 py-3 text-label-sm leading-relaxed text-on-surface-variant   sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5">
            <CalendarDays className="size-3 shrink-0" strokeWidth={1.8} />
            Looking for a visit? Your planned walks live in My visits.
          </p>
          <Link
            className="inline-flex shrink-0 items-center gap-1 font-bold text-primary transition hover:text-primary "
            to="/visits"
          >
            <Heart className="size-3" strokeWidth={1.8} />
            Open My visits
            <ArrowRight className="size-3" strokeWidth={2} />
          </Link>
        </div>
      </section>
    </>
  );
}
