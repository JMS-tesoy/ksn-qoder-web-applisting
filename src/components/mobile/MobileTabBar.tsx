import { Link, NavLink, useLocation } from 'react-router-dom';
import { BookOpen, CalendarDays, Compass, Heart, House, UserRound } from 'lucide-react';
import { cn } from '../../lib/utils';
import { avatarPublicUrl } from '../../lib/avatars';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useMessages } from '../../context/MessagesContext';
import { useReservations } from '../../context/ReservationsContext';
import { useViewings } from '../../context/ViewingsContext';
import { UserAvatar } from '../UserAvatar';

const ACCOUNT_AREA = [
  '/account',
  '/become-agent',
  '/agent',
  '/admin',
  '/reservations',
  '/offers',
  '/messages',
  '/notifications',
  '/compare',
];

const tabClass = (isActive: boolean) =>
  cn(
    'relative flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
    isActive
      ? 'bg-primary text-on-primary'
      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
  );

function TabDot() {
  return (
    <span
      aria-hidden="true"
      className="absolute -right-1.5 -top-1 size-2 rounded-full bg-error ring-2 ring-surface"
    />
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
      className="fixed inset-x-4 bottom-[calc(12px+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-md rounded-[24px] border border-outline-variant bg-surface p-1 shadow-dock lg:hidden"
    >
      <div className={cn('grid gap-0.5', user ? 'grid-cols-5' : 'grid-cols-4')}>
        <NavLink
          aria-label="Home"
          className={({ isActive }) => tabClass(isActive)}
          end
          to="/"
        >
          <House className="size-5" strokeWidth={1.8} />
          <span className="text-label-sm font-medium">Home</span>
        </NavLink>

        <NavLink
          aria-label="Explore land"
          className={({ isActive }) => tabClass(isActive)}
          to="/listings"
        >
          <Compass className="size-5" strokeWidth={1.8} />
          <span className="text-label-sm font-medium">Explore</span>
        </NavLink>

        {user ? (
          <>
            <NavLink
              aria-label={`Saved parcels (${favoriteCount})`}
              className={({ isActive }) => tabClass(isActive)}
              to="/favorites"
            >
              <span className="relative">
                <Heart className="size-5" strokeWidth={1.8} />
                {favoriteCount > 0 && <TabDot />}
              </span>
              <span className="text-label-sm font-medium">Saved</span>
            </NavLink>

            <NavLink
              aria-label={
                visitBadge > 0
                  ? `Visits, ${visitBadge} active reservation${visitBadge === 1 ? '' : 's'}`
                  : 'Visits'
              }
              className={({ isActive }) => tabClass(isActive)}
              to="/visits"
            >
              <span className="relative">
                <CalendarDays className="size-5" strokeWidth={1.8} />
                {visitBadge > 0 && <TabDot />}
              </span>
              <span className="text-label-sm font-medium">Visits</span>
            </NavLink>
          </>
        ) : (
          <NavLink
            aria-label="Buying guide"
            className={({ isActive }) => tabClass(isActive)}
            to="/guide"
          >
            <BookOpen className="size-5" strokeWidth={1.8} />
            <span className="text-label-sm font-medium">Guide</span>
          </NavLink>
        )}

        <Link
          aria-current={accountActive ? 'page' : undefined}
          aria-label={user ? 'Account' : 'Account — sign in'}
          className={tabClass(accountActive)}
          state={user ? undefined : { from: '/account' }}
          to={user ? '/account' : '/login'}
        >
          {user ? (
            <span className="relative grid size-6 place-items-center">
              <UserAvatar
                name={user.name}
                size="xxs"
                src={avatarPublicUrl(user.avatarPath)}
                tone={user.avatarTone}
              />
              {unreadCount > 0 && <TabDot />}
            </span>
          ) : (
            <span className="relative">
              <UserRound className="size-5" strokeWidth={1.8} />
            </span>
          )}
          <span className="text-label-sm font-medium">Account</span>
        </Link>
      </div>
    </nav>
  );
}
