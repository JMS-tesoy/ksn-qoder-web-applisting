import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  BookOpen,
  Briefcase,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  CreditCard,
  FileCheck2,
  Handshake,
  Heart,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Plus,
  Rocket,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { hasActiveAgentAccess } from '../lib/account';
import { avatarPublicUrl } from '../lib/avatars';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useLeads } from '../context/LeadsContext';
import { useMessages } from '../context/MessagesContext';
import { useNotifications } from '../context/NotificationsContext';
import { useOffers } from '../context/OffersContext';
import { useReservations } from '../context/ReservationsContext';
import { useSellerModal } from '../context/SellerModalContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useViewings } from '../context/ViewingsContext';
import { buttonStyles } from './Button';
import { Logo } from './Logo';
import { UserAvatar } from './UserAvatar';

const NAV_LINKS: Array<{ label: string; to: string; end: boolean; xlOnly?: boolean }> = [
  { label: 'Home', to: '/', end: true },
  { label: 'Listings', to: '/listings', end: false },
  { label: 'My visits', to: '/visits', end: false },
  { label: 'Reservations', to: '/reservations', end: false, xlOnly: true },
  { label: 'Saved', to: '/favorites', end: false },
  { label: 'Messages', to: '/messages', end: false },
];

const PUBLIC_NAV_PATHS = new Set(['/', '/listings']);

export function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { user, isAdmin, signOut } = useAuth();
  const { count } = useFavorites();
  const { activeCount, agentViewings } = useViewings();
  const { activeCount: reservationCount } = useReservations();
  const { activeCount: offerCount } = useOffers();
  const { newCount: leadCount } = useLeads();
  const { unreadCount, advisorUnreadCount } = useMessages();
  const { unreadCount: notificationCount } = useNotifications();
  const { openSellerModal } = useSellerModal();
  const { showToast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!accountOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountOpen]);

  const handleSignOut = async () => {
    setAccountOpen(false);
    setMenuOpen(false);
    try {
      await signOut();
      showToast('Signed out.');
      navigate('/');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to sign out.', 'info');
    }
  };

  const firstName = user?.name.trim().split(/\s+/)[0] || 'there';
  const isAgent = hasActiveAgentAccess(user);
  const requestedVisitCount = agentViewings.filter(
    (viewing) => viewing.status === 'requested',
  ).length;
  const navLinks = user
    ? NAV_LINKS
    : NAV_LINKS.filter((link) => PUBLIC_NAV_PATHS.has(link.to));
  const accountLinks: Array<{
    label: string;
    to: string;
    icon: LucideIcon;
    count?: number;
    hiddenBelowXl?: boolean;
  }> = [
    { label: 'Account overview', to: '/account', icon: LayoutDashboard },
    ...(isAgent
      ? [
          { label: 'Agent workspace', to: '/agent', icon: Briefcase },
          { label: 'Leads inbox', to: '/agent/leads', icon: Inbox, count: leadCount },
          { label: 'Inquiries', to: '/agent/messages', icon: MessageCircle, count: advisorUnreadCount },
          { label: 'Visit requests', to: '/agent/visits', icon: CalendarDays, count: requestedVisitCount },
          { label: 'Verification', to: '/agent/verification', icon: ShieldCheck },
          { label: 'Billing', to: '/agent/billing', icon: CreditCard },
          { label: 'Boosts', to: '/agent/boosts', icon: Rocket },
        ]
      : []),
    ...(isAdmin
      ? [{ label: 'Admin review', to: '/admin/agents', icon: BadgeCheck }]
      : []),
    ...(user && !isAgent
      ? [
          {
            label:
              user.agentStatus === 'none'
                ? 'Become an agent'
                : user.agentStatus === 'rejected'
                  ? 'Update agent application'
                  : 'Agent application',
            to: '/become-agent',
            icon: user.agentStatus === 'none' ? Briefcase : ClipboardList,
          },
        ]
      : []),
    {
      label: 'Reservations',
      to: '/reservations',
      icon: FileCheck2,
      count: reservationCount,
      hiddenBelowXl: true,
    },
    { label: 'Offers', to: '/offers', icon: Handshake, count: offerCount },
    { label: 'Notifications', to: '/notifications', icon: Bell, count: notificationCount },
    { label: 'Buying guide', to: '/guide', icon: BookOpen },
    { label: 'Preferences', to: '/account?tab=preferences', icon: Settings2 },
  ];

  const themeToggle = (
    <button
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      className="relative grid size-10 place-items-center rounded-full text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      onClick={toggleTheme}
      type="button"
    >
      <Sun
        className={cn(
 'absolute size-[17px] transition-colors duration-sheet',
          theme === 'dark' ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0',
        )}
        strokeWidth={1.7}
      />
      <Moon
        className={cn(
 'absolute size-[17px] transition-colors duration-sheet',
          theme === 'dark' ? '-rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100',
        )}
        strokeWidth={1.7}
      />
    </button>
  );

  const badgeFor = (to: string) => {
    if (to === '/favorites') {
      return count > 0 ? { count, className: 'bg-primary text-on-primary' } : null;
    }
    if (to === '/visits') {
      return activeCount > 0 ? { count: activeCount, className: 'bg-primary text-on-primary' } : null;
    }
    if (to === '/reservations') {
      return reservationCount > 0
        ? { count: reservationCount, className: 'bg-primary text-on-primary' }
        : null;
    }
    if (to === '/messages') {
      return unreadCount > 0 ? { count: unreadCount, className: 'bg-primary text-on-primary' } : null;
    }
    return null;
  };

  return (
    <div className="hidden lg:contents">
      <div className="relative z-40 bg-primary text-on-primary">
        <div className="container-wide flex h-9 items-center justify-between gap-4 text-label-sm font-medium">
          <p className="flex min-w-0 items-center gap-2 text-on-primary/75">
            <Sparkles className="size-3 shrink-0 text-on-primary/80" strokeWidth={1.8} />
            <span className="truncate">10 seller-advertised parcels across Dauin and Bacong</span>
          </p>
          <Link
            className="group hidden shrink-0 items-center gap-1.5 font-semibold text-on-primary/85 transition-colors duration-tap hover:text-on-primary sm:flex"
            to="/listings?sort=newest"
          >
            See what&apos;s new
            <ArrowRight className="size-3 transition-transform " strokeWidth={1.8} />
          </Link>
        </div>
      </div>

      <nav
        aria-label="Main navigation"
        className="sticky top-0 z-50 border-b border-outline-variant bg-surface"
      >
        <div className="container-wide flex h-[72px] items-center justify-between gap-6">
          <Logo />

          <div className="hidden items-center gap-6 lg:flex xl:gap-8">
            {navLinks.map((link) => {
              const badge = badgeFor(link.to);

              return (
                <NavLink
                  className={({ isActive }) =>
                    cn(
 'group relative items-center gap-1.5 py-2 text-label-lg font-semibold transition-colors duration-tap ease-stitch',
                      link.xlOnly ? 'hidden xl:flex' : 'flex',
                      isActive
                        ? 'text-primary'
                        : 'text-on-surface-variant hover:text-on-surface',
                    )
                  }
                  end={link.end}
                  key={link.to}
                  to={link.to}
                >
                  {({ isActive }) => (
                    <>
                      {link.label}
                      {badge && (
                        <span
                          className={cn(
 'grid min-w-[17px] place-items-center rounded-full px-1 py-0.5 text-label-sm font-semibold leading-none',
                            badge.className,
                          )}
                        >
                          {badge.count}
                        </span>
                      )}
                      <span
                        className={cn(
 'absolute -bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-primary transition-opacity duration-tap',
                          isActive ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {user && (
              <Link
                aria-label={`Notifications (${notificationCount})`}
                className="relative grid size-10 place-items-center rounded-full text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                to="/notifications"
              >
                <Bell className="size-[17px]" strokeWidth={1.7} />
                {notificationCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 grid min-w-[16px] place-items-center rounded-full bg-primary px-1 py-0.5 text-label-sm font-semibold leading-none text-on-primary">
                    {notificationCount}
                  </span>
                )}
              </Link>
            )}
            {themeToggle}
            {user && (
              <Link
                aria-label={`Saved parcels (${count})`}
                className="relative grid size-10 place-items-center rounded-full text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
                to="/favorites"
              >
                <Heart className="size-[17px]" strokeWidth={1.7} />
                {count > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 grid min-w-[16px] place-items-center rounded-full bg-primary px-1 py-0.5 text-label-sm font-semibold leading-none text-on-primary">
                    {count}
                  </span>
                )}
              </Link>
            )}

            {user ? (
              <>
                <div className="relative hidden lg:block" ref={accountRef}>
                  <button
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    className="flex h-10 items-center gap-2 rounded-full border border-outline-variant py-1 pl-1 pr-2 text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    onClick={() => setAccountOpen((open) => !open)}
                    type="button"
                  >
                    <UserAvatar
                      name={user.name}
                      size="xs"
                      src={avatarPublicUrl(user.avatarPath)}
                      tone={user.avatarTone}
                    />
                    <span className="hidden max-w-[76px] truncate text-label-lg font-semibold xl:block">
                      {firstName}
                    </span>
                    <ChevronDown
                      className={cn(
 'size-3.5 text-on-surface-variant transition-transform duration-tap',
                        accountOpen && 'rotate-180',
                      )}
                      strokeWidth={1.9}
                    />
                  </button>

                  {accountOpen && (
                    <div
                      className="absolute right-0 top-[calc(100%+10px)] w-[278px] overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-dock animate-fade-in"
                      role="menu"
                    >
                      <div className="flex items-center gap-3 border-b border-outline-variant p-4">
                        <UserAvatar
                          name={user.name}
                          size="sm"
                          src={avatarPublicUrl(user.avatarPath)}
                          tone={user.avatarTone}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-label-lg font-semibold text-on-surface">
                            {user.name}
                          </p>
                          <p className="mt-0.5 truncate text-label-sm text-on-surface-variant">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      <div className="p-1.5">
                        {accountLinks.map(({ label, to, icon: Icon, count: badgeCount, hiddenBelowXl }) => (
                          <Link
                            className={cn(
 'group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-label-lg font-semibold text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-surface-container hover:text-on-surface',
                              hiddenBelowXl && 'xl:hidden',
                            )}
                            key={label}
                            onClick={() => setAccountOpen(false)}
                            role="menuitem"
                            to={to}
                          >
                            <Icon
                              className="size-3.5 text-on-surface-variant transition-colors group-hover:text-primary"
                              strokeWidth={1.8}
                            />
                            <span className="flex-1">{label}</span>
                            {Boolean(badgeCount) && (
                              <span className="grid min-w-[18px] place-items-center rounded-full bg-primary-container px-1.5 py-0.5 text-label-sm font-semibold text-on-primary-container">
                                {badgeCount}
                              </span>
                            )}
                          </Link>
                        ))}
                      </div>
                      <div className="border-t border-outline-variant p-1.5">
                        <button
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-label-lg font-semibold text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-error-container hover:text-on-error-container"
                          onClick={handleSignOut}
                          role="menuitem"
                          type="button"
                        >
                          <LogOut className="size-3.5" strokeWidth={1.8} />
                          Sign out
                        </button>
                      </div>
                      <p className="border-t border-outline-variant bg-surface-low px-4 py-2 text-label-sm text-on-surface-variant">
                        Signed in to your KSN account.
                      </p>
                    </div>
                  )}
                </div>

                <Link
                  aria-label="Your account"
                  className="rounded-full transition-opacity duration-tap hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
                  to="/account"
                >
                  <UserAvatar
                    name={user.name}
                    size="xs"
                    src={avatarPublicUrl(user.avatarPath)}
                    tone={user.avatarTone}
                  />
                </Link>
              </>
            ) : (
              <>
                <Link
                  className="hidden h-10 items-center gap-1.5 rounded-full border border-outline-variant px-3.5 text-label-lg font-semibold text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:inline-flex"
                  to="/login"
                >
                  <UserRound className="size-3.5" strokeWidth={1.8} />
                  Sign in
                </Link>
                <Link
                  aria-label="Sign in"
                  className="grid size-10 place-items-center rounded-full text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
                  to="/login"
                >
                  <UserRound className="size-[17px]" strokeWidth={1.7} />
                </Link>
              </>
            )}

            <button
              className={cn(buttonStyles('primary', 'md'), 'hidden sm:inline-flex')}
              onClick={openSellerModal}
              type="button"
            >
              <Plus className="size-3.5" strokeWidth={2} />
              List your land
            </button>
            <button
              aria-controls="mobile-menu"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="grid size-10 place-items-center rounded-full text-on-surface transition-colors duration-tap ease-stitch hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              type="button"
            >
              {menuOpen ? (
                <X className="size-[18px]" strokeWidth={1.8} />
              ) : (
                <Menu className="size-[18px]" strokeWidth={1.8} />
              )}
            </button>
          </div>
        </div>

        <div
          className={cn(
 'border-t border-outline-variant bg-surface transition-[max-height,opacity] duration-sheet ease-stitch lg:hidden',
            menuOpen
              ? 'max-h-[calc(100dvh-108px)] overflow-y-auto overflow-x-hidden opacity-100'
              : 'pointer-events-none max-h-0 overflow-hidden opacity-0',
          )}
          id="mobile-menu"
        >
          <div className="container-wide py-5">
            {user ? (
              <div className="mb-2 flex items-center gap-3 rounded-2xl border border-outline-variant bg-surface-low p-3">
                <UserAvatar
                  name={user.name}
                  size="sm"
                  src={avatarPublicUrl(user.avatarPath)}
                  tone={user.avatarTone}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-label-lg font-semibold text-on-surface">
                    {user.name}
                  </p>
                  <p className="mt-0.5 truncate text-label-sm text-on-surface-variant">
                    {user.email}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Link
                    className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface px-3 py-1.5 text-label-sm font-semibold text-primary transition-colors duration-tap hover:bg-primary hover:text-on-primary"
                    onClick={() => setMenuOpen(false)}
                    to="/account"
                  >
                    Profile
                    <ArrowUpRight className="size-3" strokeWidth={2} />
                  </Link>
                  {isAgent ? (
                    <Link
                      className="inline-flex items-center gap-1 text-label-sm font-semibold uppercase text-primary/80 transition-colors duration-tap hover:text-primary"
                      onClick={() => setMenuOpen(false)}
                      to="/agent"
                    >
                      Agent workspace
                      <ArrowUpRight className="size-2.5" strokeWidth={2.2} />
                    </Link>
                  ) : (
                    <Link
                      className="inline-flex items-center gap-1 text-label-sm font-semibold uppercase text-primary/80 transition-colors duration-tap hover:text-primary"
                      onClick={() => setMenuOpen(false)}
                      to="/become-agent"
                    >
                      {user.agentStatus === 'none' ? 'Become an agent' : 'Application status'}
                      <ArrowUpRight className="size-2.5" strokeWidth={2.2} />
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="mb-2 grid grid-cols-2 gap-2">
                <Link
                  className={buttonStyles('outline', 'md', 'w-full')}
                  onClick={() => setMenuOpen(false)}
                  to="/login"
                >
                  Sign in
                </Link>
                <Link
                  className={buttonStyles('primary', 'md', 'w-full')}
                  onClick={() => setMenuOpen(false)}
                  to="/signup"
                >
                  Create account
                </Link>
              </div>
            )}

            <div className="flex flex-col">
              {navLinks.map((link) => {
                const badge = badgeFor(link.to);

                return (
                  <NavLink
                    className={({ isActive }) =>
                      cn(
 'flex items-center justify-between border-b border-outline-variant py-4 text-label-lg font-semibold transition-colors duration-tap',
                        isActive ? 'text-primary' : 'text-on-surface-variant',
                      )
                    }
                    end={link.end}
                    key={link.to}
                    onClick={() => setMenuOpen(false)}
                    to={link.to}
                  >
                    {link.label}
                    {badge ? (
                      <span
                        className={cn(
 'grid min-w-[22px] place-items-center rounded-full px-1.5 py-1 text-label-sm font-semibold',
                          badge.className,
                        )}
                      >
                        {badge.count}
                      </span>
                    ) : (
                      <ArrowUpRight className="size-4 opacity-35" />
                    )}
                  </NavLink>
                );
              })}
            </div>
            <button
              className={cn(buttonStyles('primary', 'lg'), 'mt-5 w-full')}
              onClick={() => {
                setMenuOpen(false);
                openSellerModal();
              }}
              type="button"
            >
              <Plus className="size-4" strokeWidth={2} />
              List your land
            </button>
            {user && (
              <button
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-label-lg font-semibold text-on-surface-variant transition-colors duration-tap hover:bg-surface-container hover:text-on-surface"
                onClick={handleSignOut}
                type="button"
              >
                <LogOut className="size-3.5" strokeWidth={1.8} />
                Sign out
              </button>
            )}
            <p className="mt-4 text-center text-label-md text-on-surface-variant">
              Prototype catalogue · Negros Island
            </p>
          </div>
        </div>
      </nav>
    </div>
  );
}
