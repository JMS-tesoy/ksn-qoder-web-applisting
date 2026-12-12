import { Link, useLocation } from 'react-router-dom';
import { Bell, ChevronLeft, Moon, Sun, UserRound } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import { useTheme } from '../../context/ThemeContext';
import { mobileHeaderMeta } from '../../lib/mobileShell';
import { BrandMark } from '../Logo';

const iconLinkClass =
  'relative grid size-9 shrink-0 place-items-center rounded-full border border-ink/10 text-ink/60 transition-colors hover:border-ink/20 hover:bg-ink/[0.03] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:text-canvas/55 dark:hover:border-white/20 dark:hover:bg-white/[0.04] dark:hover:text-canvas dark:focus-visible:ring-sun';

export function MobileAppHeader() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const { theme, toggleTheme } = useTheme();
  const meta = mobileHeaderMeta(pathname);

  if (pathname === '/login' || pathname === '/signup') return null;

  return (
    <header className="sticky top-0 z-50 border-b border-ink/[0.07] bg-canvas/90 pt-safe backdrop-blur-xl dark:border-white/[0.07] dark:bg-night/85 lg:hidden">
      <div className="container-wide flex h-[52px] items-center gap-3">
        {meta.backTo ? (
          <Link
            aria-label="Go back"
            className="grid size-9 shrink-0 -ml-1.5 place-items-center rounded-full text-ink/70 transition-colors hover:bg-ink/[0.04] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:text-canvas/65 dark:hover:bg-white/[0.05] dark:hover:text-canvas dark:focus-visible:ring-sun"
            to={meta.backTo}
          >
            <ChevronLeft className="size-5" strokeWidth={1.9} />
          </Link>
        ) : (
          <Link aria-label="KSN Land Co. home" className="shrink-0" to="/">
            <BrandMark />
          </Link>
        )}

        <p className="min-w-0 flex-1 truncate text-[13px] font-bold tracking-[-0.01em] text-ink dark:text-canvas">
          {meta.title}
        </p>

        <Link aria-label={`Notifications (${unreadCount})`} className={iconLinkClass} to="/notifications">
          <Bell className="size-4" strokeWidth={1.8} />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid min-w-[15px] place-items-center rounded-full bg-clay px-1 py-0.5 text-[8px] font-bold leading-none text-white">
              {unreadCount}
            </span>
          )}
        </Link>

        <button
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className={iconLinkClass}
          onClick={toggleTheme}
          type="button"
        >
          <Sun
            className={cn(
              'absolute size-4 transition-all duration-500',
              theme === 'dark' ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0',
            )}
            strokeWidth={1.8}
          />
          <Moon
            className={cn(
              'absolute size-4 transition-all duration-500',
              theme === 'dark' ? '-rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100',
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
