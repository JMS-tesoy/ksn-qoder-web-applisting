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
import type { InquiryMessage, InquiryThread } from '../types';

interface MessagesContextValue {
  threads: InquiryThread[];
  unreadCount: number;
  startThread: (listingId: string, body: string) => InquiryThread;
  sendMessage: (threadId: string, body: string) => void;
  markRead: (threadId: string) => void;
}

const MessagesContext = createContext<MessagesContextValue | null>(null);

function createSeedThreads(): InquiryThread[] {
  const listingId = listings.some((listing) => listing.id === 'KSN01')
    ? 'KSN01'
    : listings[0].id;
  const now = Date.now();

  const messages: InquiryMessage[] = [
    {
      id: 'msg-seed-1',
      author: 'advisor',
      body: 'Hi there! I saw you were looking at the overlooking land in Bunga. Happy to walk you through the paperwork and access before you visit.',
      sentAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'msg-seed-2',
      author: 'buyer',
      body: 'That would help. The listing says the title is still being processed — what should I review before visiting?',
      sentAt: new Date(now - 110 * 60 * 1000).toISOString(),
    },
    {
      id: 'msg-seed-3',
      author: 'advisor',
      body: 'I can share the tax declaration and walk the boundaries with you this week. Anything beyond that has to come from the owners directly.',
      sentAt: new Date(now - 105 * 60 * 1000).toISOString(),
    },
  ];

  return [
    {
      id: `thread-${listingId}`,
      listingId,
      createdAt: messages[0].sentAt,
      messages,
      unread: 1,
    },
  ];
}

export function MessagesProvider({ children }: { children: ReactNode }) {
  const [threads, setThreads] = useState<InquiryThread[]>(createSeedThreads);
  const sequence = useRef(4);

  const startThread = useCallback(
    (listingId: string, body: string) => {
      const listing = listings.find((item) => item.id === listingId);
      const now = new Date().toISOString();
      const existing = threads.find((thread) => thread.listingId === listingId);

      if (existing) {
        const message: InquiryMessage = {
          id: `msg-${Date.now()}-${sequence.current++}`,
          author: 'buyer',
          body,
          sentAt: now,
        };
        const updated: InquiryThread = {
          ...existing,
          messages: [...existing.messages, message],
        };
        setThreads((current) =>
          current.map((thread) => (thread.id === existing.id ? updated : thread)),
        );
        return updated;
      }

      const buyerMessage: InquiryMessage = {
        id: `msg-${Date.now()}-${sequence.current++}`,
        author: 'buyer',
        body,
        sentAt: now,
      };
      const autoReply: InquiryMessage = {
        id: `msg-${Date.now()}-${sequence.current++}`,
        author: 'advisor',
        body: `Thanks for reaching out about ${listing?.title ?? 'this parcel'}. I'll reply here with more detail shortly — you can also request a visit any time.`,
        sentAt: now,
      };
      const thread: InquiryThread = {
        id: `thread-${listingId}`,
        listingId,
        createdAt: now,
        messages: [buyerMessage, autoReply],
        unread: 1,
      };

      setThreads((current) => [thread, ...current]);
      return thread;
    },
    [threads],
  );

  const sendMessage = useCallback((threadId: string, body: string) => {
    const message: InquiryMessage = {
      id: `msg-${Date.now()}-${sequence.current++}`,
      author: 'buyer',
      body,
      sentAt: new Date().toISOString(),
    };

    setThreads((current) =>
      current.map((thread) =>
        thread.id === threadId
          ? { ...thread, messages: [...thread.messages, message] }
          : thread,
      ),
    );
  }, []);

  const markRead = useCallback((threadId: string) => {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === threadId && thread.unread > 0 ? { ...thread, unread: 0 } : thread,
      ),
    );
  }, []);

  const unreadCount = useMemo(
    () => threads.reduce((total, thread) => total + thread.unread, 0),
    [threads],
  );

  const value = useMemo(
    () => ({ threads, unreadCount, startThread, sendMessage, markRead }),
    [threads, unreadCount, startThread, sendMessage, markRead],
  );

  return <MessagesContext.Provider value={value}>{children}</MessagesContext.Provider>;
}

export function useMessages() {
  const context = useContext(MessagesContext);
  if (!context) throw new Error('useMessages must be used within MessagesProvider');
  return context;
}
