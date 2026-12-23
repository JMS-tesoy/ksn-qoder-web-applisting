import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from '../lib/supabase';
import { toNotification, type NotificationRow } from '../lib/db';
import type { AppNotification } from '../types';
import { useAuth } from './AuthContext';

interface NotificationsContextValue {
  notifications: AppNotification[];
  loading: boolean;
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
  dismissNotification: (id: string) => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (!error) {
      setNotifications(((data ?? []) as NotificationRow[]).map(toNotification));
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (!error) {
          setNotifications(((data ?? []) as NotificationRow[]).map(toNotification));
        }
        setLoading(false);
      });

    const handleRefresh = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const handleLocalChange = () => void refresh();

    window.addEventListener('focus', handleRefresh);
    window.addEventListener('ksn:notifications-changed', handleLocalChange);
    const timer = window.setInterval(handleRefresh, 30_000);
    const topic = `notifications-${user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const channel = supabase
      .channel(topic)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        handleLocalChange,
      )
      .subscribe();

    return () => {
      cancelled = true;
      window.removeEventListener('focus', handleRefresh);
      window.removeEventListener('ksn:notifications-changed', handleLocalChange);
      window.clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [user, refresh]);

  const markRead = useCallback(
    (id: string) => {
      if (!user) return;
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === id ? { ...notification, read: true } : notification,
        ),
      );
      void supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', id)
        .eq('user_id', user.id)
        .is('read_at', null);
    },
    [user],
  );

  const markAllRead = useCallback(() => {
    if (!user) return;
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, read: true })),
    );
    void supabase
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .is('read_at', null);
  }, [user]);

  const dismissNotification = useCallback(
    (id: string) => {
      if (!user) return;
      setNotifications((current) => current.filter((notification) => notification.id !== id));
      void supabase.from('notifications').delete().eq('id', id).eq('user_id', user.id);
    },
    [user],
  );

  const unreadCount = useMemo(
    () => notifications.reduce((total, notification) => total + (notification.read ? 0 : 1), 0),
    [notifications],
  );

  const value = useMemo(
    () => ({
      notifications,
      loading,
      unreadCount,
      markRead,
      markAllRead,
      dismissNotification,
    }),
    [notifications, loading, unreadCount, markRead, markAllRead, dismissNotification],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error('useNotifications must be used within NotificationsProvider');
  return context;
}
