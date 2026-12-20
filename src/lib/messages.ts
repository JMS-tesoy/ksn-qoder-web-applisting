import type { InquiryMessage, InquiryThread } from '../types';

export type ConversationSide = 'buyer' | 'advisor';

const timeFormatter = new Intl.DateTimeFormat('en-PH', { hour: 'numeric', minute: '2-digit' });
const shortDateFormatter = new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' });

export function messageStamp(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return timeFormatter.format(date);
  return `${shortDateFormatter.format(date)}, ${timeFormatter.format(date)}`;
}

export function threadStamp(iso: string) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'Now';
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h`;
  if (minutes < 60 * 24 * 7) return `${Math.round(minutes / (60 * 24))}d`;
  return shortDateFormatter.format(new Date(iso));
}

export function lastMessage(thread: InquiryThread): InquiryMessage | undefined {
  const visible = [...thread.messages].reverse().find((message) => message.author !== 'system');
  return visible ?? thread.messages[thread.messages.length - 1];
}

export function sortThreadsByActivity(threads: InquiryThread[]) {
  return [...threads].sort((first, second) => {
    const firstAt = lastMessage(first)?.sentAt ?? first.createdAt;
    const secondAt = lastMessage(second)?.sentAt ?? second.createdAt;
    return secondAt.localeCompare(firstAt);
  });
}

export function unreadFor(thread: InquiryThread, side: ConversationSide) {
  return side === 'advisor' ? thread.advisorUnread : thread.unread;
}
