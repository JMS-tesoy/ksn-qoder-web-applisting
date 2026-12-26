import { Link, useLocation } from 'react-router-dom';
import { Bell, ChevronLeft, Moon, Sun, UserRound } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import { useTheme } from '../../context/ThemeContext';
import { mobileHeaderMeta, shouldHideAppHeader } from '../../lib/mobileShell';
import { BrandMark } from '../Logo';

const iconLinkClass =
 'relative grid size-10 shrink-0 place-items-center rounded-full text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

export function MobileAppHeader() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const { theme, toggleTheme } = useTheme();
  const meta = mobileHeaderMeta(pathname);

  if (shouldHideAppHeader(pathname)) return null;

  return (
    <header className="sticky top-0 z-50 border-b border-outline-variant bg-surface pt-safe lg:hidden">
      <div className="container-wide flex h-[52px] items-center gap-3">
        {meta.backTo ? (
          <Link
            aria-label="Go back"
            className="grid size-10 shrink-0 -ml-1.5 place-items-center rounded-full text-on-surface-variant transition-colors duration-tap ease-stitch hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            to={meta.backTo}
          >
            <ChevronLeft className="size-5" strokeWidth={1.9} />
          </Link>
        ) : (
          <Link aria-label="KSN Property Finder home" className="shrink-0" to="/">
            <BrandMark />
          </Link>
        )}

        <p className="min-w-0 flex-1 truncate text-title-md text-on-surface">
          {meta.title}
        </p>

        {user && (
          <Link aria-label={`Notifications (${unreadCount})`} className={iconLinkClass} to="/notifications">
            <Bell className="size-4" strokeWidth={1.8} />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid min-w-[15px] place-items-center rounded-full bg-primary px-1 py-0.5 text-label-sm font-semibold leading-none text-on-primary">
                {unreadCount}
              </span>
            )}
          </Link>
        )}

        <button
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className={iconLinkClass}
          onClick={toggleTheme}
          type="button"
        >
          <Sun
            className={cn(
 'absolute size-4 transition-opacity duration-tap',
              theme === 'dark' ? 'opacity-100' : 'opacity-0',
            )}
            strokeWidth={1.8}
          />
          <Moon
            className={cn(
 'absolute size-4 transition-opacity duration-tap',
              theme === 'dark' ? 'opacity-0' : 'opacity-100',
            )}
            strokeWidth={1.8}
          />
        </button>

        {!user && (
          <Link aria-label="Sign in" className={iconLinkClass} to="/login">
            <UserRound className="size-4" strokeWidth={1.8} />
          </Link>
        )}
      </div>
    </header>
  );
}
