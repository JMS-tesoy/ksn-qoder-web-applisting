import { Link, useLocation, useNavigate } from 'react-router-dom';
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
  const navigate = useNavigate();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const { theme, toggleTheme } = useTheme();
  const meta = mobileHeaderMeta(pathname);

  if (shouldHideAppHeader(pathname)) return null;

  const goBack = () => {
    const historyState = window.history.state as { idx?: number } | null;
    if ((historyState?.idx ?? 0) > 0) navigate(-1);
    else navigate(meta.backTo ?? '/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-outline-variant bg-surface pt-safe lg:hidden">
      <div className="container-wide flex h-[52px] items-center gap-3">
        {meta.backTo ? (
          <button
            aria-label="Go back"
            className={cn(iconLinkClass, '-ml-1.5')}
            onClick={goBack}
            type="button"
          >
            <ChevronLeft className="size-5" strokeWidth={1.8} />
          </button>
        ) : (
          <Link aria-label="KSN Property Finder home" className="shrink-0" to="/">
            <BrandMark />
          </Link>
        )}

        <p className="min-w-0 flex-1 truncate text-headline-sm text-on-surface">
          {meta.title}
        </p>

        {user && (
          <Link
            aria-label={`Notifications (${unreadCount})`}
            className={iconLinkClass}
            to="/notifications"
          >
            <Bell className="size-5" strokeWidth={1.8} />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-1.5 top-1.5 size-2 rounded-full bg-error ring-2 ring-surface"
              />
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
              'absolute size-5 transition-opacity duration-tap',
              theme === 'dark' ? 'opacity-100' : 'opacity-0',
            )}
            strokeWidth={1.8}
          />
          <Moon
            className={cn(
              'absolute size-5 transition-opacity duration-tap',
              theme === 'dark' ? 'opacity-0' : 'opacity-100',
            )}
            strokeWidth={1.8}
          />
        </button>

        {!user && (
          <Link aria-label="Sign in" className={iconLinkClass} to="/login">
            <UserRound className="size-5" strokeWidth={1.8} />
          </Link>
        )}
      </div>
    </header>
  );
}
