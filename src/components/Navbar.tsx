import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Briefcase,
  CalendarDays,
  ChevronDown,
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
  Settings2,
  Sparkles,
  Sun,
  UserRound,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';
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
  { label: 'Favorites', to: '/favorites', end: false },
  { label: 'Messages', to: '/messages', end: false },
];

export function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const { count } = useFavorites();
  const { activeCount } = useViewings();
  const { activeCount: reservationCount } = useReservations();
  const { activeCount: offerCount } = useOffers();
  const { newCount: leadCount } = useLeads();
  const { unreadCount } = useMessages();
  const { unreadCount: notificationCount } = useNotifications();
  const { openSellerModal } = useSellerModal();
  const { showToast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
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

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 6);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSignOut = () => {
    setAccountOpen(false);
    setMenuOpen(false);
    signOut();
    showToast('Signed out. Your session activity remains in this browser tab.');
    navigate('/');
  };

  const firstName = user?.name.trim().split(/\s+/)[0] || 'there';
  const accountLinks: Array<{ label: string; to: string; icon: LucideIcon; count?: number }> = [
    { label: 'Account overview', to: '/account', icon: LayoutDashboard },
    { label: 'Agent workspace', to: '/agent', icon: Briefcase },
    { label: 'Leads inbox', to: '/agent/leads', icon: Inbox, count: leadCount },
    { label: 'My visits', to: '/visits', icon: CalendarDays, count: activeCount },
    { label: 'Reservations', to: '/reservations', icon: FileCheck2, count: reservationCount },
    { label: 'Offers', to: '/offers', icon: Handshake, count: offerCount },
    { label: 'Messages', to: '/messages', icon: MessageCircle, count: unreadCount },
    { label: 'Notifications', to: '/notifications', icon: Bell, count: notificationCount },
    { label: 'Saved parcels', to: '/favorites', icon: Heart, count },
    { label: 'Buying guide', to: '/guide', icon: BookOpen },
    { label: 'Preferences', to: '/account?tab=preferences', icon: Settings2 },
  ];

  const themeToggle = (
    <button
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      className="relative grid size-10 place-items-center rounded-full border border-ink/10 text-ink/65 transition-colors hover:border-ink/20 hover:bg-ink/[0.03] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:text-canvas/60 dark:hover:border-white/20 dark:hover:bg-white/[0.04] dark:hover:text-canvas dark:focus-visible:ring-sun"
      onClick={toggleTheme}
      type="button"
    >
      <Sun
        className={cn(
          'absolute size-[17px] transition-all duration-500',
          theme === 'dark' ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0',
        )}
        strokeWidth={1.7}
      />
      <Moon
        className={cn(
          'absolute size-[17px] transition-all duration-500',
          theme === 'dark' ? '-rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100',
        )}
        strokeWidth={1.7}
      />
    </button>
  );

  const badgeFor = (to: string) => {
    if (to === '/favorites') {
      return count > 0 ? { count, className: 'bg-clay text-white' } : null;
    }
    if (to === '/visits') {
      return activeCount > 0
        ? { count: activeCount, className: 'bg-forest text-canvas dark:bg-sun dark:text-forest-950' }
        : null;
    }
    if (to === '/reservations') {
      return reservationCount > 0
        ? {
            count: reservationCount,
            className: 'bg-forest text-canvas dark:bg-sun dark:text-forest-950',
          }
        : null;
    }
    if (to === '/messages') {
      return unreadCount > 0 ? { count: unreadCount, className: 'bg-clay text-white' } : null;
    }
    return null;
  };

  return (
    <div className="hidden lg:contents">
      <div className="relative z-40 bg-forest-950 text-canvas">
        <div className="container-wide flex h-9 items-center justify-between gap-4 text-[10px] font-medium tracking-[0.02em]">
          <p className="flex min-w-0 items-center gap-2 text-canvas/70">
            <Sparkles className="size-3 shrink-0 text-sun" strokeWidth={1.8} />
            <span className="truncate">8 new land parcels just listed across Negros</span>
          </p>
          <Link
            className="group hidden shrink-0 items-center gap-1.5 font-semibold text-canvas/80 transition hover:text-white sm:flex"
            to="/listings?sort=newest"
          >
            See what&apos;s new
            <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" strokeWidth={1.8} />
          </Link>
        </div>
      </div>

      <nav
        aria-label="Main navigation"
        className={cn(
          'sticky top-0 z-50 border-b bg-canvas/90 backdrop-blur-xl transition-[box-shadow,border-color,background-color] duration-300 dark:bg-night/85',
          scrolled
            ? 'border-ink/[0.07] shadow-[0_8px_30px_-18px_rgba(24,34,27,0.3)] dark:border-white/[0.07]'
            : 'border-transparent',
        )}
      >
        <div className="container-wide flex h-[72px] items-center justify-between gap-6">
          <Logo />

          <div className="hidden items-center gap-6 lg:flex xl:gap-8">
            {NAV_LINKS.map((link) => {
              const badge = badgeFor(link.to);

              return (
                <NavLink
                  className={({ isActive }) =>
                    cn(
                      'group relative items-center gap-1.5 py-2 text-[12.5px] font-semibold transition-colors',
                      link.xlOnly ? 'hidden xl:flex' : 'flex',
                      isActive
                        ? 'text-ink dark:text-canvas'
                        : 'text-ink/50 hover:text-ink dark:text-canvas/50 dark:hover:text-canvas',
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
                            'grid min-w-[17px] place-items-center rounded-full px-1 py-0.5 text-[8.5px] font-bold leading-none',
                            badge.className,
                          )}
                        >
                          {badge.count}
                        </span>
                      )}
                      <span
                        className={cn(
                          'absolute -bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-clay transition-all duration-300',
                          isActive ? 'scale-100 opacity-100' : 'scale-0 opacity-0',
                        )}
                      />
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              aria-label={`Notifications (${notificationCount})`}
              className="relative grid size-10 place-items-center rounded-full border border-ink/10 text-ink/65 transition-colors hover:border-ink/20 hover:bg-ink/[0.03] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:text-canvas/60 dark:hover:border-white/20 dark:hover:bg-white/[0.04] dark:hover:text-canvas dark:focus-visible:ring-sun"
              to="/notifications"
            >
              <Bell className="size-[17px]" strokeWidth={1.7} />
              {notificationCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid min-w-[16px] place-items-center rounded-full bg-clay px-1 py-0.5 text-[8px] font-bold leading-none text-white">
                  {notificationCount}
                </span>
              )}
            </Link>
            {themeToggle}
            <Link
              aria-label={`Favorites (${count})`}
              className="relative grid size-10 place-items-center rounded-full border border-ink/10 text-ink/65 transition-colors hover:border-ink/20 hover:bg-ink/[0.03] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:text-canvas/60 dark:hover:border-white/20 dark:hover:bg-white/[0.04] dark:hover:text-canvas lg:hidden dark:focus-visible:ring-sun"
              to="/favorites"
            >
              <Heart className="size-[17px]" strokeWidth={1.7} />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid min-w-[16px] place-items-center rounded-full bg-clay px-1 py-0.5 text-[8px] font-bold leading-none text-white">
                  {count}
                </span>
              )}
            </Link>

            {user ? (
              <>
                <div className="relative hidden lg:block" ref={accountRef}>
                  <button
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    className="flex h-10 items-center gap-2 rounded-full border border-ink/10 py-1 pl-1 pr-2 text-ink/65 transition-colors hover:border-ink/20 hover:bg-ink/[0.03] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:text-canvas/65 dark:hover:border-white/20 dark:hover:bg-white/[0.04] dark:hover:text-canvas dark:focus-visible:ring-sun"
                    onClick={() => setAccountOpen((open) => !open)}
                    type="button"
                  >
                    <UserAvatar name={user.name} size="xs" tone={user.avatarTone} />
                    <span className="hidden max-w-[76px] truncate text-[11.5px] font-semibold xl:block">
                      {firstName}
                    </span>
                    <ChevronDown
                      className={cn(
                        'size-3.5 text-ink/35 transition-transform duration-200 dark:text-canvas/30',
                        accountOpen && 'rotate-180',
                      )}
                      strokeWidth={1.9}
                    />
                  </button>

                  {accountOpen && (
                    <div
                      className="absolute right-0 top-[calc(100%+10px)] w-[278px] overflow-hidden rounded-[1.25rem] border border-ink/[0.08] bg-white shadow-lift animate-scale-in dark:border-white/[0.09] dark:bg-night-raised"
                      role="menu"
                    >
                      <div className="flex items-center gap-3 border-b border-ink/[0.06] p-4 dark:border-white/[0.06]">
                        <UserAvatar name={user.name} size="sm" tone={user.avatarTone} />
                        <div className="min-w-0">
                          <p className="truncate text-[11.5px] font-bold text-ink dark:text-canvas">
                            {user.name}
                          </p>
                          <p className="mt-0.5 truncate text-[9.5px] text-ink/40 dark:text-canvas/35">
                            {user.email}
                          </p>
                        </div>
                      </div>
                      <div className="p-1.5">
                        {accountLinks.map(({ label, to, icon: Icon, count: badgeCount }) => (
                          <Link
                            className="group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[11.5px] font-semibold text-ink/60 transition-colors hover:bg-canvas hover:text-ink dark:text-canvas/55 dark:hover:bg-white/[0.05] dark:hover:text-canvas"
                            key={label}
                            onClick={() => setAccountOpen(false)}
                            role="menuitem"
                            to={to}
                          >
                            <Icon
                              className="size-3.5 text-ink/35 transition-colors group-hover:text-forest dark:text-canvas/30 dark:group-hover:text-sun"
                              strokeWidth={1.8}
                            />
                            <span className="flex-1">{label}</span>
                            {Boolean(badgeCount) && (
                              <span className="grid min-w-[18px] place-items-center rounded-full bg-forest/[0.07] px-1.5 py-0.5 text-[8.5px] font-bold text-forest dark:bg-sun/10 dark:text-sun">
                                {badgeCount}
                              </span>
                            )}
                          </Link>
                        ))}
                      </div>
                      <div className="border-t border-ink/[0.06] p-1.5 dark:border-white/[0.06]">
                        <button
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[11.5px] font-semibold text-ink/50 transition-colors hover:bg-clay/[0.06] hover:text-clay dark:text-canvas/45 dark:hover:bg-clay/10 dark:hover:text-[#E7A88D]"
                          onClick={handleSignOut}
                          role="menuitem"
                          type="button"
                        >
                          <LogOut className="size-3.5" strokeWidth={1.8} />
                          Sign out
                        </button>
                      </div>
                      <p className="border-t border-ink/[0.06] bg-canvas/50 px-4 py-2 text-[8.5px] text-ink/30 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-canvas/25">
                        Signed in for this browser session only.
                      </p>
                    </div>
                  )}
                </div>

                <Link
                  aria-label="Your account"
                  className="rounded-full transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun lg:hidden"
                  to="/account"
                >
                  <UserAvatar name={user.name} size="xs" tone={user.avatarTone} />
                </Link>
              </>
            ) : (
              <>
                <Link
                  className="hidden h-10 items-center gap-1.5 rounded-full border border-ink/10 px-3.5 text-[11.5px] font-semibold text-ink/65 transition-colors hover:border-ink/20 hover:bg-ink/[0.03] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:text-canvas/60 dark:hover:border-white/20 dark:hover:bg-white/[0.04] dark:hover:text-canvas lg:inline-flex dark:focus-visible:ring-sun"
                  to="/login"
                >
                  <UserRound className="size-3.5" strokeWidth={1.8} />
                  Sign in
                </Link>
                <Link
                  aria-label="Sign in"
                  className="grid size-10 place-items-center rounded-full border border-ink/10 text-ink/65 transition-colors hover:border-ink/20 hover:bg-ink/[0.03] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:text-canvas/60 dark:hover:border-white/20 dark:hover:bg-white/[0.04] dark:hover:text-canvas lg:hidden dark:focus-visible:ring-sun"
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
              className="grid size-10 place-items-center rounded-full border border-ink/10 text-ink transition-colors hover:bg-ink/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:text-canvas dark:hover:bg-white/[0.04] lg:hidden dark:focus-visible:ring-sun"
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
            'border-t border-ink/[0.06] bg-canvas transition-[max-height,opacity] duration-500 ease-out dark:border-white/[0.06] dark:bg-night lg:hidden',
            menuOpen
              ? 'max-h-[calc(100dvh-108px)] overflow-y-auto overflow-x-hidden opacity-100'
              : 'pointer-events-none max-h-0 overflow-hidden opacity-0',
          )}
          id="mobile-menu"
        >
          <div className="container-wide py-5">
            {user ? (
              <div className="mb-2 flex items-center gap-3 rounded-2xl border border-forest/10 bg-forest/[0.04] p-3 dark:border-sun/15 dark:bg-sun/[0.05]">
                <UserAvatar name={user.name} size="sm" tone={user.avatarTone} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-bold text-ink dark:text-canvas">
                    {user.name}
                  </p>
                  <p className="mt-0.5 truncate text-[9.5px] text-ink/40 dark:text-canvas/35">
                    {user.email}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Link
                    className="inline-flex items-center gap-1 rounded-full border border-forest/20 bg-white px-3 py-1.5 text-[9.5px] font-bold text-forest transition hover:border-forest/35 hover:bg-forest hover:text-canvas dark:border-sun/25 dark:bg-white/[0.04] dark:text-sun dark:hover:bg-sun dark:hover:text-forest-950"
                    onClick={() => setMenuOpen(false)}
                    to="/account"
                  >
                    Profile
                    <ArrowUpRight className="size-3" strokeWidth={2} />
                  </Link>
                  <Link
                    className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.08em] text-forest/70 transition hover:text-forest dark:text-sun/70 dark:hover:text-sun"
                    onClick={() => setMenuOpen(false)}
                    to="/agent"
                  >
                    Agent workspace
                    <ArrowUpRight className="size-2.5" strokeWidth={2.2} />
                  </Link>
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
              {NAV_LINKS.map((link) => {
                const badge = badgeFor(link.to);

                return (
                  <NavLink
                    className={({ isActive }) =>
                      cn(
                        'flex items-center justify-between border-b border-ink/[0.06] py-4 text-[15px] font-semibold transition-colors dark:border-white/[0.06]',
                        isActive ? 'text-forest dark:text-sun' : 'text-ink/65 dark:text-canvas/60',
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
                          'grid min-w-[22px] place-items-center rounded-full px-1.5 py-1 text-[9px] font-bold',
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
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[11px] font-semibold text-ink/40 transition hover:bg-ink/[0.03] hover:text-clay dark:text-canvas/35 dark:hover:bg-white/[0.04] dark:hover:text-[#E7A88D]"
                onClick={handleSignOut}
                type="button"
              >
                <LogOut className="size-3.5" strokeWidth={1.8} />
                Sign out
              </button>
            )}
            <p className="mt-4 text-center text-[11px] text-ink/40 dark:text-canvas/35">
              Local land advisors · Bacolod to Sipalay
            </p>
          </div>
        </div>
      </nav>
    </div>
  );
}
