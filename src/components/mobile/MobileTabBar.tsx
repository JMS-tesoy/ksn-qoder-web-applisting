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
 'relative flex min-h-[56px] min-w-0 flex-col items-center justify-center gap-1 transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
    isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface',
  );

function TabBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-2.5 -top-1.5 grid min-w-[15px] place-items-center rounded-full bg-primary px-1 py-0.5 text-label-sm font-semibold leading-none text-on-primary">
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
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-outline-variant bg-surface lg:hidden"
    >
      <div className={cn('grid pb-safe', user ? 'grid-cols-5' : 'grid-cols-4')}>
        <NavLink
          aria-label="Home"
          className={({ isActive }) => tabClass(isActive)}
          end
          to="/"
        >
          <House className="size-[21px]" strokeWidth={1.8} />
          <span className="text-label-sm font-medium">Home</span>
        </NavLink>

        <NavLink
          aria-label="Explore land"
          className={({ isActive }) => tabClass(isActive)}
          to="/listings"
        >
          <Compass className="size-[21px]" strokeWidth={1.8} />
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
                <Heart className="size-[21px]" strokeWidth={1.8} />
                <TabBadge count={favoriteCount} />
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
                <CalendarDays className="size-[21px]" strokeWidth={1.8} />
                <TabBadge count={visitBadge} />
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
            <BookOpen className="size-[21px]" strokeWidth={1.8} />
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
            <span className="relative grid size-[22px] place-items-center">
              <UserAvatar
                name={user.name}
                size="xxs"
                src={avatarPublicUrl(user.avatarPath)}
                tone={user.avatarTone}
              />
              <TabBadge count={unreadCount} />
            </span>
          ) : (
            <span className="relative">
              <UserRound className="size-[21px]" strokeWidth={1.8} />
            </span>
          )}
          <span className="text-label-sm font-medium">Account</span>
        </Link>
      </div>
    </nav>
  );
}
