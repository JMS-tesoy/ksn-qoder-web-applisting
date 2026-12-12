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
    iconClass: 'bg-forest/[0.08] text-forest dark:bg-sun/10 dark:text-sun',
  },
  listing: {
    icon: Tag,
    label: 'Listing',
    iconClass: 'bg-clay/[0.1] text-clay dark:bg-clay/15 dark:text-[#E7A88D]',
  },
  message: {
    icon: MessageCircle,
    label: 'Message',
    iconClass: 'bg-sage/40 text-forest dark:bg-sage/10 dark:text-sage',
  },
  system: {
    icon: ShieldCheck,
    label: 'System',
    iconClass: 'bg-ink/[0.05] text-ink/60 dark:bg-white/[0.06] dark:text-canvas/60',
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
        'Price changes, viewing updates, and advisor replies will gather here as you browse the island.',
    };
  }
  const label = FILTERS.find((item) => item.value === filter)?.label.toLowerCase() ?? 'new';
  return {
    eyebrow: 'A quiet channel',
    title: `No ${label} updates.`,
    description: 'When something happens on this front, it will show up here automatically.',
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
          <p className="eyebrow text-moss dark:text-sage">Your activity</p>
          <h1 className="mt-3 text-balance font-display text-[2rem] leading-[0.96] tracking-[-0.045em] text-ink dark:text-canvas sm:text-[3.2rem] sm:leading-[0.98]">
            Notifications{' '}
            <span className="italic text-moss dark:text-sage">in one place.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-[12.5px] leading-relaxed text-ink/50 dark:text-canvas/45 sm:mt-3 sm:block">
            Price changes on saved parcels, viewing updates, and advisor replies — collected here
            for this browser session.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3.5 text-[11px] font-bold text-ink/55 shadow-sm dark:border-white/10 dark:bg-night-card dark:text-canvas/55">
            <Bell className="size-3.5 text-clay" strokeWidth={1.9} />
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
                'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[10.5px] font-semibold transition-colors',
                active
                  ? 'border-forest bg-forest text-canvas dark:border-sun dark:bg-sun dark:text-forest-950'
                  : 'border-ink/10 bg-white text-ink/55 hover:border-forest/25 hover:text-forest dark:border-white/10 dark:bg-white/[0.04] dark:text-canvas/50 dark:hover:border-sun/30 dark:hover:text-sun',
              )}
              key={value}
              onClick={() => setFilter(value)}
              type="button"
            >
              {label}
              <span
                className={cn(
                  'grid min-w-[16px] place-items-center rounded-full px-1 py-0.5 text-[8.5px] font-bold leading-none',
                  active
                    ? 'bg-white/20 text-white dark:bg-forest-950/15 dark:text-forest-950'
                    : 'bg-ink/[0.06] text-ink/40 dark:bg-white/[0.08] dark:text-canvas/40',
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
                  Explore the collection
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
          <ul className="overflow-hidden rounded-[1.5rem] border border-ink/[0.08] bg-white shadow-card divide-y divide-ink/[0.06] dark:border-white/[0.08] dark:bg-night-card dark:divide-white/[0.06]">
            {visible.map((notification) => {
              const meta = TYPE_META[notification.type];
              const Icon = meta.icon;
              const href = notification.href ?? '/listings';

              return (
                <li
                  className={cn(
                    'group relative transition-colors',
                    !notification.read && 'bg-forest/[0.03] dark:bg-sun/[0.035]',
                  )}
                  key={notification.id}
                >
                  <Link
                    className="flex items-start gap-3.5 py-4 pl-4 pr-12 sm:pl-6 sm:pr-14"
                    onClick={() => markRead(notification.id)}
                    to={href}
                  >
                    <span
                      className={cn(
                        'mt-0.5 grid size-9 shrink-0 place-items-center rounded-full',
                        meta.iconClass,
                      )}
                    >
                      <Icon className="size-4" strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                          className={cn(
                            'text-[12.5px] leading-snug',
                            notification.read
                              ? 'font-semibold text-ink/70 dark:text-canvas/65'
                              : 'font-bold text-ink dark:text-canvas',
                          )}
                        >
                          {notification.title}
                        </span>
                        {!notification.read && (
                          <span className="size-1.5 shrink-0 rounded-full bg-clay" />
                        )}
                      </span>
                      <span className="mt-1 block text-[11.5px] leading-relaxed text-ink/45 dark:text-canvas/40">
                        {notification.body}
                      </span>
                      <span className="mt-1.5 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-ink/30 dark:text-canvas/25">
                        {meta.label}
                        <span className="size-0.5 rounded-full bg-ink/25 dark:bg-canvas/25" />
                        <time dateTime={notification.createdAt}>
                          {formatRelativeTime(notification.createdAt)}
                        </time>
                      </span>
                    </span>
                  </Link>
                  <button
                    aria-label={`Dismiss: ${notification.title}`}
                    className="absolute right-2.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink/25 transition hover:bg-ink/5 hover:text-clay focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest sm:opacity-0 sm:group-hover:opacity-100 dark:text-canvas/25 dark:hover:bg-white/5 dark:hover:text-[#E7A88D] dark:focus-visible:ring-sun"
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

      <p className="mt-4 text-[9.5px] leading-relaxed text-ink/30 dark:text-canvas/25">
        Prototype only — notifications are simulated in this browser session and reset when you
        refresh.
      </p>
    </div>
  );
}
