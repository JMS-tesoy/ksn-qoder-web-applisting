import { NavLink, useLocation } from 'react-router-dom';
import { CalendarDays, Compass, Heart, House, UserRound } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useMessages } from '../../context/MessagesContext';
import { useReservations } from '../../context/ReservationsContext';
import { useViewings } from '../../context/ViewingsContext';
import { UserAvatar } from '../UserAvatar';

const ACCOUNT_AREA = [
  '/account',
  '/agent',
  '/reservations',
  '/offers',
  '/messages',
  '/notifications',
  '/compare',
];

const tabClass = (isActive: boolean) =>
  cn(
    'relative flex min-h-[56px] flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-forest dark:focus-visible:ring-sun',
    isActive
      ? 'text-forest dark:text-sun'
      : 'text-ink/40 hover:text-ink/70 dark:text-canvas/35 dark:hover:text-canvas/60',
  );

function TabBadge({ count, tone = 'clay' }: { count: number; tone?: 'clay' | 'forest' }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        'absolute -right-2.5 -top-1.5 grid min-w-[15px] place-items-center rounded-full px-1 py-0.5 text-[8px] font-bold leading-none',
        tone === 'clay' ? 'bg-clay text-white' : 'bg-forest text-canvas dark:bg-sun dark:text-forest-950',
      )}
    >
      {count}
    </span>
  );
}

export function MobileTabBar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { count: favoriteCount } = useFavorites();
  const { unreadCount } = useMessages();
  const { activeCount: visitCount } = useViewings();
  const { activeCount: reservationCount } = useReservations();

  const visitBadge = visitCount > 0 ? visitCount : reservationCount;
  const accountActive = ACCOUNT_AREA.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-ink/[0.08] bg-canvas/95 backdrop-blur-xl dark:border-white/[0.08] dark:bg-night/95 lg:hidden"
    >
      <div className="grid grid-cols-5 pb-safe">
        <NavLink
          aria-label="Home"
          className={({ isActive }) => tabClass(isActive)}
          end
          to="/"
        >
          <House className="size-[21px]" strokeWidth={1.8} />
          <span className="text-[9.5px] font-semibold tracking-[0.01em]">Home</span>
        </NavLink>

        <NavLink
          aria-label="Explore land"
          className={({ isActive }) => tabClass(isActive)}
          to="/listings"
        >
          <Compass className="size-[21px]" strokeWidth={1.8} />
          <span className="text-[9.5px] font-semibold tracking-[0.01em]">Explore</span>
        </NavLink>

        <NavLink
          aria-label={`Saved parcels (${favoriteCount})`}
          className={({ isActive }) => tabClass(isActive)}
          to="/favorites"
        >
          <span className="relative">
            <Heart className="size-[21px]" strokeWidth={1.8} />
            <TabBadge count={favoriteCount} />
          </span>
          <span className="text-[9.5px] font-semibold tracking-[0.01em]">Saved</span>
        </NavLink>

        <NavLink
          aria-label={
            reservationCount > 0
              ? `Visits, ${reservationCount} active reservation${reservationCount === 1 ? '' : 's'}`
              : 'Visits'
          }
          className={({ isActive }) => tabClass(isActive)}
          to="/visits"
        >
          <span className="relative">
            <CalendarDays className="size-[21px]" strokeWidth={1.8} />
            <TabBadge count={visitBadge} tone={visitCount > 0 ? 'forest' : 'clay'} />
          </span>
          <span className="text-[9.5px] font-semibold tracking-[0.01em]">Visits</span>
        </NavLink>

        <NavLink
          aria-label={user ? 'Account' : 'Account — sign in'}
          className={({ isActive }) => tabClass(isActive || accountActive)}
          state={user ? undefined : { from: '/account' }}
          to={user ? '/account' : '/login'}
        >
          {user ? (
            <span className="relative grid size-[22px] place-items-center">
              <UserAvatar name={user.name} size="xxs" tone={user.avatarTone} />
              <TabBadge count={unreadCount} />
            </span>
          ) : (
            <span className="relative">
              <UserRound className="size-[21px]" strokeWidth={1.8} />
            </span>
          )}
          <span className="text-[9.5px] font-semibold tracking-[0.01em]">Account</span>
        </NavLink>
      </div>
    </nav>
  );
}
