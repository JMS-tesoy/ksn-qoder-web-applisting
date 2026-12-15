import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { listings } from '../data';
import type { AppNotification, NotificationType } from '../types';

interface NewNotification {
  type: NotificationType;
  title: string;
  body: string;
  href?: string;
}

interface NotificationsContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
  dismissNotification: (id: string) => void;
  pushNotification: (input: NewNotification) => AppNotification;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

function listingHref(id: string) {
  const listing = listings.find((item) => item.id === id);
  return listing ? `/listings/${listing.slug}` : '/listings';
}

function createSeedNotifications(): AppNotification[] {
  const now = Date.now();
  const at = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();

  return [
    {
      id: 'note-seed-1',
      type: 'message',
      title: 'KSN advisory desk replied to your inquiry',
      body: 'For the overlooking land in Bunga, we can share the tax declaration and walk the boundaries with you.',
      href: '/messages?thread=thread-KSN01',
      read: false,
      createdAt: at(18),
    },
    {
      id: 'note-seed-2',
      type: 'listing',
      title: 'Conflicting prices reported on a coastal listing',
      body: 'Coastal Property Near the Beach shows ₱9,000,000 and ₱7,500,000 negotiable — ask for a written quote.',
      href: listingHref('KSNBSL'),
      read: false,
      createdAt: at(140),
    },
    {
      id: 'note-seed-3',
      type: 'visit',
      title: 'Visit request received',
      body: 'Overlooking Land in Bunga — we will confirm your time slot within one business day.',
      href: '/visits',
      read: false,
      createdAt: at(26 * 60),
    },
    {
      id: 'note-seed-4',
      type: 'system',
      title: 'Verification reminder',
      body: 'Seller-advertised listings are clearly labeled. Confirm title and boundaries before paying a deposit.',
      href: listingHref('KSN01'),
      read: true,
      createdAt: at(2 * 24 * 60),
    },
    {
      id: 'note-seed-5',
      type: 'listing',
      title: 'Ten parcels live in Dauin and Bacong',
      body: 'Seller-advertised farmland, residential, coastal, and commercial lots are now in the collection.',
      href: '/listings?sort=newest',
      read: true,
      createdAt: at(3 * 24 * 60),
    },
    {
      id: 'note-seed-6',
      type: 'system',
      title: 'Welcome to KSN Property Finder.',
      body: 'Your saved lots and visit history are kept for this browser session only.',
      href: '/listings',
      read: true,
      createdAt: at(6 * 24 * 60),
    },
  ];
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>(createSeedNotifications);
  const sequence = useRef(0);

  const markRead = useCallback((id: string) => {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id && !notification.read
          ? { ...notification, read: true }
          : notification,
      ),
    );
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((current) =>
      current.map((notification) =>
        notification.read ? notification : { ...notification, read: true },
      ),
    );
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((current) => current.filter((notification) => notification.id !== id));
  }, []);

  const pushNotification = useCallback((input: NewNotification) => {
    sequence.current += 1;
    const notification: AppNotification = {
      ...input,
      id: `note-${Date.now()}-${sequence.current}`,
      createdAt: new Date().toISOString(),
      read: false,
    };
    setNotifications((current) => [notification, ...current]);
    return notification;
  }, []);

  const unreadCount = useMemo(
    () => notifications.reduce((total, notification) => total + (notification.read ? 0 : 1), 0),
    [notifications],
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      markRead,
      markAllRead,
      dismissNotification,
      pushNotification,
    }),
    [notifications, unreadCount, markRead, markAllRead, dismissNotification, pushNotification],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error('useNotifications must be used within NotificationsProvider');
  return context;
}
