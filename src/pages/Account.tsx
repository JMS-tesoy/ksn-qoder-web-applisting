import { Link, Navigate, useSearchParams } from 'react-router-dom';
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
import { listings } from '../data';
import { INTENT_LABELS, formatMemberSince } from '../lib/account';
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
  usePageTitle('Your account');
  const { user } = useAuth();
  const { favoriteIds } = useFavorites();
  const { viewings } = useViewings();
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedTab = searchParams.get('tab');
  const activeTab: TabValue = isTab(requestedTab) ? requestedTab : 'overview';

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
  const shortlistValue = savedListings.reduce((total, listing) => total + listing.price, 0);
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
      <section className="relative overflow-hidden border-b border-ink/[0.06] bg-canvas dark:border-white/[0.06] dark:bg-night">
        <TopographicLines className="absolute -right-56 -top-64 h-[720px] w-[720px] text-forest/[0.035] dark:text-white/[0.025]" />
        <div className="container-wide relative pb-6 pt-4 sm:pb-10 sm:pt-9">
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
              Your account
            </span>
          </nav>

          <div className="relative mt-0 overflow-hidden rounded-[1.6rem] bg-forest-950 px-4 pb-4 pt-5 text-canvas shadow-card sm:mt-6 sm:rounded-[1.9rem] sm:px-7 sm:pb-6 sm:pt-7 lg:px-9 lg:pb-7 lg:pt-8">
            <div className="absolute inset-0">
              <PropertyImage alt="" priority src={heroListing.images[0]} />
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/88 to-forest-950/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-transparent to-forest-950/20" />
            <TopographicLines className="absolute -right-36 -top-48 h-[560px] w-[560px] text-white/[0.06]" />

            <div className="relative">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <UserAvatar
                    className="border border-white/15 shadow-lift !size-16 !text-[19px] sm:!size-20 sm:!text-[25px] lg:!size-24 lg:!text-[31px]"
                    name={user.name}
                    size="xl"
                    tone={user.avatarTone}
                  />
                  <div className="min-w-0">
                    <p className="eyebrow text-sage">Your KSN account</p>
                    <h1 className="mt-2 font-display text-[1.7rem] font-normal leading-[0.95] tracking-[-0.05em] sm:text-[clamp(2.2rem,4.5vw,3.6rem)]">
                      Good to see you, <span className="italic text-sage">{firstName}.</span>
                    </h1>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-canvas/45">
                      <span className="max-w-[190px] truncate">{user.email}</span>
                      <span className="hidden size-1 rounded-full bg-canvas/25 sm:block" />
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3" strokeWidth={1.8} />
                        {user.location || 'Negros Island'}
                      </span>
                      <span className="hidden size-1 rounded-full bg-canvas/25 sm:block" />
                      <span className="hidden sm:inline">
                        Member since {formatMemberSince(user.memberSince)}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {user.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-sun/25 bg-sun/[0.08] px-2 py-1 text-[8.5px] font-bold uppercase tracking-[0.1em] text-sun">
                          <ShieldCheck className="size-2.5" strokeWidth={2} />
                          Verified
                        </span>
                      )}
                      <span className="rounded-full border border-white/15 bg-white/[0.05] px-2 py-1 text-[8.5px] font-bold uppercase tracking-[0.1em] text-canvas/55">
                        {INTENT_LABELS[user.intent]}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid shrink-0 grid-cols-2 gap-2 pb-1 sm:flex sm:flex-wrap sm:items-center">
                  <Link className={buttonStyles('white', 'md', 'w-full sm:w-auto')} to="/listings">
                    Browse land
                    <ArrowRight className="size-4" strokeWidth={1.8} />
                  </Link>
                  <button
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-canvas/20 px-5 text-[12px] font-semibold text-canvas/80 transition hover:border-canvas/40 hover:bg-white/[0.07] hover:text-canvas sm:w-auto"
                    onClick={() => setTab('profile')}
                    type="button"
                  >
                    Edit profile
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 sm:mt-7">
                <div>
                  <p className="font-display text-[1.35rem] leading-none tracking-[-0.03em] sm:text-[1.55rem]">
                    {favoriteIds.length}
                  </p>
                  <p className="mt-1.5 text-[8px] font-bold uppercase tracking-[0.13em] text-canvas/35">
                    Saved parcels
                  </p>
                </div>
                <div className="border-l border-white/10 pl-3 sm:pl-5">
                  <p className="font-display text-[1.35rem] leading-none tracking-[-0.03em] sm:text-[1.55rem]">
                    {activeViewings.length}
                  </p>
                  <p className="mt-1.5 text-[8px] font-bold uppercase tracking-[0.13em] text-canvas/35">
                    Visits ahead
                  </p>
                </div>
                <div className="border-l border-white/10 pl-3 sm:pl-5">
                  <p className="font-display text-[1.35rem] leading-none tracking-[-0.03em] sm:text-[1.55rem]">
                    {shortlistValue > 0 ? formatCompactPeso(shortlistValue) : '—'}
                  </p>
                  <p className="mt-1.5 text-[8px] font-bold uppercase tracking-[0.13em] text-canvas/35">
                    Shortlist value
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
        <div className="mt-5 flex items-end justify-between gap-4 border-b border-ink/[0.07] dark:border-white/[0.07] sm:mt-0">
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
                    'relative flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-[11.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun',
                    active
                      ? 'border-forest text-ink dark:border-sun dark:text-canvas'
                      : 'border-transparent text-ink/40 hover:text-ink dark:text-canvas/35 dark:hover:text-canvas',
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
          <p className="hidden shrink-0 items-center gap-1.5 pb-3 text-[9.5px] font-semibold text-ink/30 dark:text-canvas/25 sm:flex">
            <LockKeyhole className="size-3" strokeWidth={1.8} />
            Session-only account
          </p>
        </div>

        <div className="mt-5">
          {activeTab === 'overview' && <AccountOverview user={user} />}
          {activeTab === 'profile' && <AccountProfile user={user} />}
          {activeTab === 'preferences' && <AccountPreferences user={user} />}
          {activeTab === 'security' && <AccountSecurity />}
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-dashed border-ink/12 px-4 py-3 text-[9.5px] leading-relaxed text-ink/35 dark:border-white/10 dark:text-canvas/25 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5">
            <CalendarDays className="size-3 shrink-0" strokeWidth={1.8} />
            Looking for a viewing? Your planned walks live in My visits.
          </p>
          <Link
            className="inline-flex shrink-0 items-center gap-1 font-bold text-forest transition hover:text-forest-700 dark:text-sun dark:hover:text-white"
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
