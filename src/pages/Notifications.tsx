import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCheck,
  MessageCircle,
  ShieldCheck,
  Tag,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { AppNotification, NotificationType } from '../types';
import { cn, formatRelativeTime } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useNotifications } from '../context/NotificationsContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { SessionNote } from '../components/SessionNote';

type Filter = 'all' | 'unread' | NotificationType;

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'visit', label: 'Visits' },
  { value: 'listing', label: 'Listings' },
  { value: 'message', label: 'Messages' },
  { value: 'system', label: 'System' },
];

const TYPE_META: Record<
  NotificationType,
  { icon: LucideIcon; label: string; iconClass: string }
> = {
  visit: {
    icon: CalendarDays,
    label: 'Visit',
    iconClass: 'bg-primary-container text-primary ',
  },
  listing: {
    icon: Tag,
    label: 'Listing',
    iconClass: 'bg-secondary/[0.1] text-tertiary ',
  },
  message: {
    icon: MessageCircle,
    label: 'Message',
    iconClass: 'bg-primary-container/40 text-primary ',
  },
  system: {
    icon: ShieldCheck,
    label: 'System',
    iconClass: 'bg-surface-container text-on-surface-variant ',
  },
};

function matchesFilter(notification: AppNotification, filter: Filter) {
  if (filter === 'all') return true;
  if (filter === 'unread') return !notification.read;
  return notification.type === filter;
}

function emptyCopy(filter: Filter) {
  if (filter === 'unread') {
    return {
      eyebrow: 'All caught up',
      title: 'Nothing unread.',
      description: 'You have seen everything here. New activity will land at the top of this list.',
    };
  }
  if (filter === 'all') {
    return {
      eyebrow: 'Inbox zero',
      title: 'No notifications yet.',
      description:
 'Visit updates, advisor replies, and account alerts will gather here as you use KSN.',
    };
  }
  const label = FILTERS.find((item) => item.value === filter)?.label.toLowerCase() ?? 'new';
  return {
    eyebrow: 'A quiet channel',
    title: `No ${label} updates.`,
    description: 'Alerts of this type will appear here as you use KSN.',
  };
}

export function Notifications() {
  usePageTitle('Notifications');
  const { notifications, unreadCount, markRead, markAllRead, dismissNotification } =
    useNotifications();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<Filter>('all');

  const visible = useMemo(
    () => notifications.filter((notification) => matchesFilter(notification, filter)),
    [notifications, filter],
  );

  const counts = useMemo(
    () => ({
      all: notifications.length,
      unread: unreadCount,
      visit: notifications.filter((notification) => notification.type === 'visit').length,
      listing: notifications.filter((notification) => notification.type === 'listing').length,
      message: notifications.filter((notification) => notification.type === 'message').length,
      system: notifications.filter((notification) => notification.type === 'system').length,
    }),
    [notifications, unreadCount],
  );

  const handleMarkAll = () => {
    markAllRead();
    showToast('All notifications marked as read.');
  };

  const empty = emptyCopy(filter);

  return (
    <div className="container-wide pb-20 pt-4 sm:pt-9">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-on-surface-variant ">Your activity</p>
          <h1 className="mt-3 text-balance font-display text-headline-lg   text-on-surface  sm:text-display-lg">
            Notifications{' '}
            <span className="italic text-on-surface-variant ">in one place.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant  sm:mt-3 sm:block">
            Visit updates, advisor replies, and account alerts for your account are collected here.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-3.5 text-body-md font-bold text-on-surface-variant max-lg:h-[52px] max-lg:bg-surface ">
            <Bell className="size-3.5 text-tertiary" strokeWidth={1.9} />
            {unreadCount} unread
          </span>
          <Button disabled={unreadCount === 0} onClick={handleMarkAll} size="md" variant="outline">
            <CheckCheck className="size-3.5" strokeWidth={1.9} />
            Mark all read
          </Button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5 sm:mt-6">
        {FILTERS.map(({ label, value }) => {
          const active = filter === value;
          const count = counts[value];
          return (
            <button
              aria-pressed={active}
              className={cn(
 'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-label-md font-semibold transition-colors max-lg:h-10',
                active
                  ? 'border-primary bg-primary text-on-primary '
                  : 'border-outline-variant bg-surface-low text-on-surface-variant hover:border-primary/30 hover:text-primary max-lg:bg-surface ',
              )}
              key={value}
              onClick={() => setFilter(value)}
              type="button"
            >
              {label}
              <span
                className={cn(
 'grid min-w-[16px] place-items-center rounded-full px-1 py-0.5 text-label-sm font-bold leading-none',
                  active
                    ? 'bg-surface-low/20 text-white '
                    : 'bg-surface-container text-on-surface-variant ',
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        {visible.length === 0 ? (
          <EmptyState
            action={
              filter === 'unread' || filter === 'all' ? (
                <Link className={buttonStyles('primary', 'md')} to="/listings">
                  Browse listings
                  <ArrowRight className="size-4" strokeWidth={1.8} />
                </Link>
              ) : (
                <Button onClick={() => setFilter('all')} variant="outline">
                  Show all notifications
                </Button>
              )
            }
            description={empty.description}
            eyebrow={empty.eyebrow}
            title={empty.title}
          />
        ) : (
          <ul className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface divide-y divide-outline-variant ">
            {visible.map((notification) => {
              const meta = TYPE_META[notification.type];
              const Icon = meta.icon;
              const href = notification.href ?? '/listings';

              return (
                <li
                  className={cn(
 'group relative transition-colors',
                    !notification.read && 'bg-primary-container ',
                  )}
                  key={notification.id}
                >
                  <Link
                    className="flex items-start gap-3.5 py-4 pl-4 pr-12 sm:pl-6 sm:pr-14 max-lg:py-3.5"
                    onClick={() => markRead(notification.id)}
                    to={href}
                  >
                    <span
                      className={cn(
 'mt-0.5 grid size-9 shrink-0 place-items-center rounded-full max-lg:size-10 max-lg:rounded-xl',
                        meta.iconClass,
                      )}
                    >
                      <Icon className="size-4" strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                          className={cn(
 'text-body-md leading-snug',
                            notification.read
                              ? 'font-semibold text-on-surface-variant '
                              : 'font-bold text-on-surface ',
                          )}
                        >
                          {notification.title}
                        </span>
                        {!notification.read && (
                          <span className="size-1.5 shrink-0 rounded-full bg-secondary" />
                        )}
                      </span>
                      <span className="mt-1 block text-body-md leading-relaxed text-on-surface-variant ">
                        {notification.body}
                      </span>
                      <span className="mt-1.5 flex items-center gap-1.5 text-label-sm font-semibold uppercase  text-on-surface-variant ">
                        {meta.label}
                        <span className="size-0.5 rounded-full bg-on-surface/25 " />
                        <time dateTime={notification.createdAt}>
                          {formatRelativeTime(notification.createdAt)}
                        </time>
                      </span>
                    </span>
                  </Link>
                  <button
                    aria-label={`Dismiss: ${notification.title}`}
                    className="absolute right-2.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-on-surface-variant transition after:absolute after:-inset-1.5 after:content-[''] hover:bg-surface-container hover:text-tertiary focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary max-lg:size-9 sm:opacity-0 sm:group-hover:opacity-100 "
                    onClick={() => {
                      dismissNotification(notification.id);
                      showToast('Notification dismissed.', 'info');
                    }}
                    type="button"
                  >
                    <X className="size-4" strokeWidth={1.9} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <SessionNote className="mt-4">
        Saved to your KSN account — visit updates and advisor replies appear here.
      </SessionNote>
    </div>
  );
}
