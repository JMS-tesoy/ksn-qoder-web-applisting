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
import { errorMessage, toInquiryThread, type MessageRow, type ThreadRow } from '../lib/db';
import type { ConversationSide } from '../lib/messages';
import type { InquiryThread } from '../types';
import { useAuth } from './AuthContext';

interface MessagesContextValue {
  threads: InquiryThread[];
  loading: boolean;
  unreadCount: number;
  advisorUnreadCount: number;
  startThread: (listingId: string, body: string) => Promise<InquiryThread>;
  sendMessage: (threadId: string, body: string, side?: ConversationSide) => Promise<void>;
  markRead: (threadId: string, side?: ConversationSide) => Promise<void>;
}

const MessagesContext = createContext<MessagesContextValue | null>(null);

function notifyNotificationsChanged() {
  window.dispatchEvent(new Event('ksn:notifications-changed'));
}

export function messageErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/INVALID_BODY/.test(message)) return 'Write a message before sending.';
  if (/LISTING_NOT_FOUND/.test(message)) return 'This listing is no longer available.';
  if (/THREAD_NOT_FOUND/.test(message)) return 'We could not find that conversation.';
  if (/UNAUTHENTICATED/.test(message)) return 'Please sign in to send messages.';
  return message || 'Unable to send your message. Please try again.';
}

type ThreadWithMessagesRow = ThreadRow & { inquiry_messages: MessageRow[] };

async function fetchThreads(): Promise<InquiryThread[]> {
  const { data, error } = await supabase
    .from('inquiry_threads')
    .select('*, inquiry_messages(*)')
    .order('last_message_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as ThreadWithMessagesRow[]).map((row) =>
    toInquiryThread(row, row.inquiry_messages ?? []),
  );
}

export function MessagesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [threads, setThreads] = useState<InquiryThread[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    const next = await fetchThreads();
    setThreads(next);
    return next;
  }, []);

  useEffect(() => {
    if (!user) {
      setThreads([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchThreads()
      .then((next) => {
        if (!cancelled) setThreads(next);
      })
      .catch(() => {
        if (!cancelled) setThreads([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    const topic = `messages-${user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const channel = supabase
      .channel(topic)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inquiry_messages' },
        () => {
          if (!cancelled) void refresh().catch(() => {});
        },
      )
      .subscribe();
    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [user, refresh]);

  const startThread = useCallback(
    async (listingId: string, body: string) => {
      if (!user) throw new Error('Please sign in to send an inquiry.');
      const { error } = await supabase.rpc('send_inquiry', {
        p_listing_id: listingId,
        p_body: body,
      });
      if (error) throw new Error(messageErrorMessage(error));
      notifyNotificationsChanged();
      const next = await refresh();
      const thread = next.find((item) => item.listingId === listingId && item.messages.length > 0);
      if (!thread) throw new Error('Unable to open that conversation.');
      return thread;
    },
    [user, refresh],
  );

  const sendMessage = useCallback(
    async (threadId: string, body: string, _side: ConversationSide = 'buyer') => {
      if (!user) throw new Error('Please sign in to send messages.');
      const { error } = await supabase.rpc('send_message', {
        p_thread_id: threadId,
        p_body: body,
      });
      if (error) throw new Error(messageErrorMessage(error));
      notifyNotificationsChanged();
      await refresh();
    },
    [user, refresh],
  );

  const markRead = useCallback(
    async (threadId: string, side: ConversationSide = 'buyer') => {
      if (!user) return;
      const target = threads.find((thread) => thread.id === threadId);
      if (!target) return;
      if (side === 'advisor' ? target.advisorUnread === 0 : target.unread === 0) return;

      setThreads((current) =>
        current.map((thread) =>
          thread.id === threadId
            ? side === 'advisor'
              ? { ...thread, advisorUnread: 0 }
              : { ...thread, unread: 0 }
            : thread,
        ),
      );

      const { error } = await supabase.rpc('mark_thread_read', { p_thread_id: threadId });
      if (error) {
        try {
          await refresh();
        } catch {
          // Keep the optimistic read state if a refresh fails.
        }
      }
    },
    [user, threads, refresh],
  );

  const unreadCount = useMemo(
    () => threads.reduce((total, thread) => total + thread.unread, 0),
    [threads],
  );
  const advisorUnreadCount = useMemo(
    () => threads.reduce((total, thread) => total + thread.advisorUnread, 0),
    [threads],
  );

  const value = useMemo(
    () => ({
      threads,
      loading,
      unreadCount,
      advisorUnreadCount,
      startThread,
      sendMessage,
      markRead,
    }),
    [threads, loading, unreadCount, advisorUnreadCount, startThread, sendMessage, markRead],
  );

  return <MessagesContext.Provider value={value}>{children}</MessagesContext.Provider>;
}

export function useMessages() {
  const context = useContext(MessagesContext);
  if (!context) throw new Error('useMessages must be used within MessagesProvider');
  return context;
}
