import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { Listing } from '../types';
import { listings } from '../data';
import { cn, formatPeso, pluralize } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useMessages } from '../context/MessagesContext';
import { buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { TopographicLines } from '../components/TopographicLines';

const timeFormatter = new Intl.DateTimeFormat('en-PH', { hour: 'numeric', minute: '2-digit' });
const shortDateFormatter = new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' });

function messageStamp(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return timeFormatter.format(date);
  return `${shortDateFormatter.format(date)}, ${timeFormatter.format(date)}`;
}

function threadStamp(iso: string) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'Now';
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h`;
  if (minutes < 60 * 24 * 7) return `${Math.round(minutes / (60 * 24))}d`;
  return shortDateFormatter.format(new Date(iso));
}

export function Messages() {
  usePageTitle('Your messages');
  const { threads, unreadCount, sendMessage, markRead } = useMessages();
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = useState('');
  const messagesRef = useRef<HTMLDivElement>(null);

  const rows = useMemo(
    () =>
      threads
        .map((thread) => {
          const listing = listings.find((item) => item.id === thread.listingId);
          const last = thread.messages[thread.messages.length - 1];
          return listing && last ? { thread, listing, last } : null;
        })
        .filter((row): row is { thread: (typeof threads)[number]; listing: Listing; last: (typeof threads)[number]['messages'][number] } => Boolean(row))
        .sort((a, b) => b.last.sentAt.localeCompare(a.last.sentAt)),
    [threads],
  );

  const selected = rows.find((row) => row.thread.id === searchParams.get('thread')) ?? null;
  const selectedId = selected?.thread.id;
  const messageCount = selected?.thread.messages.length ?? 0;
  const agentFirstName = selected?.listing.agent.name.trim().split(/\s+/)[0] ?? '';

  useEffect(() => {
    if (selectedId) markRead(selectedId);
  }, [selectedId, markRead]);

  useEffect(() => {
    setDraft('');
  }, [selectedId]);

  useEffect(() => {
    const node = messagesRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [selectedId, messageCount]);

  const handleSend = () => {
    if (!selected || !draft.trim()) return;
    sendMessage(selected.thread.id, draft.trim());
    setDraft('');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleSend();
  };

  return (
    <>
      <section
        className={cn(
          'relative overflow-hidden border-b border-ink/[0.06] bg-canvas dark:border-white/[0.06] dark:bg-night',
          selected && 'hidden lg:block',
        )}
      >
        <TopographicLines className="absolute -right-52 -top-64 h-[720px] w-[720px] text-forest/[0.045] dark:text-white/[0.03]" />
        <div className="container-wide relative pb-6 pt-4 sm:pb-12 sm:pt-9">
          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-2 text-[10px] font-medium text-ink/35 dark:text-canvas/35 lg:flex"
          >
            <Link className="transition hover:text-ink dark:hover:text-canvas" to="/">
              Home
            </Link>
            <span aria-hidden="true" className="text-ink/20 dark:text-canvas/20">
              /
            </span>
            <span aria-current="page" className="text-ink/60 dark:text-canvas/55">
              Messages
            </span>
          </nav>

          <div className="mt-0 flex flex-col gap-7 sm:mt-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <p className="eyebrow text-moss dark:text-sage">Advisor conversations</p>
                {unreadCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-clay/20 bg-clay/[0.07] px-2.5 py-1 text-[9.5px] font-bold text-clay dark:border-clay/25 dark:bg-clay/10 dark:text-[#E7A88D]">
                    <span className="size-1.5 rounded-full bg-clay" />
                    {unreadCount} new
                  </span>
                )}
              </div>
              <h1 className="mt-2 font-display text-[2rem] font-normal leading-[0.95] tracking-[-0.05em] text-ink dark:text-canvas sm:mt-3 sm:text-[clamp(2.7rem,5.5vw,4.6rem)] sm:leading-[0.94]">
                Your inquiries, <span className="italic">in one place.</span>
              </h1>
              <p className="mt-2.5 hidden max-w-xl text-[13.5px] leading-relaxed text-ink/50 dark:text-canvas/45 sm:mt-4 sm:block sm:text-sm">
                Ask advisors about access, paperwork, or timing. Every conversation stays tied to its
                parcel so nothing gets lost between visits.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 pb-1">
              <Link className={cn(buttonStyles('primary', 'md'), 'w-full sm:w-auto')} to="/listings">
                Browse listings
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-wide py-4 sm:py-12">
        {rows.length === 0 ? (
          <EmptyState
            action={
              <Link className={buttonStyles('primary', 'lg')} to="/listings">
                Find a parcel
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            }
            description="Open any listing and choose Message your advisor. Your thread will appear here. Replies are simulated in this prototype."
            eyebrow="No conversations yet"
            title="Start with a question."
          />
        ) : (
          <>
            <div
              className={cn(
                'mb-4 flex-wrap items-end justify-between gap-3 border-b border-ink/[0.07] pb-4 dark:border-white/[0.07] sm:flex',
                selected ? 'hidden lg:flex' : 'flex',
              )}
            >
              <div>
                <p className="text-[12.5px] font-bold tracking-[-0.01em] text-ink dark:text-canvas">
                  {rows.length} {pluralize(rows.length, 'conversation')}
                </p>
                <p className="mt-1 text-[10px] font-medium text-ink/35 dark:text-canvas/30">
                  {unreadCount > 0 ? `${unreadCount} unread advisor ${pluralize(unreadCount, 'reply', 'replies')}` : 'All caught up'}
                </p>
              </div>
              <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-ink/35 dark:text-canvas/30">
                <MessageCircle className="size-3 text-clay" strokeWidth={1.9} />
                Session-only inbox
              </p>
            </div>

            <div className="overflow-hidden rounded-[1.7rem] border border-ink/[0.08] bg-white shadow-card dark:border-white/[0.08] dark:bg-night-card max-lg:flex max-lg:min-h-[calc(100dvh-5.5rem)] max-lg:flex-col lg:grid lg:min-h-[460px] lg:grid-cols-[330px_minmax(0,1fr)]">
              <div
                className={cn(
                  'border-ink/[0.07] dark:border-white/[0.07]',
                  selected ? 'hidden lg:block lg:border-r' : 'block lg:border-r',
                )}
              >
                <div className="hidden items-center justify-between border-b border-ink/[0.07] px-4 py-3.5 dark:border-white/[0.07] lg:flex">
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink/40 dark:text-canvas/35">
                    Conversations
                  </p>
                  <span className="grid min-w-[20px] place-items-center rounded-full bg-forest/[0.07] px-1.5 py-0.5 text-[9px] font-bold text-forest dark:bg-sun/10 dark:text-sun">
                    {rows.length}
                  </span>
                </div>
                <div className="divide-y divide-ink/[0.06] dark:divide-white/[0.06]">
                  {rows.map(({ thread, listing, last }) => {
                    const active = selected?.thread.id === thread.id;
                    return (
                      <Link
                        aria-label={`Conversation with ${listing.agent.name} about ${listing.title}`}
                        className={cn(
                          'flex w-full gap-3 px-4 py-4 text-left transition-colors',
                          active
                            ? 'bg-canvas dark:bg-white/[0.05]'
                            : 'hover:bg-canvas/60 dark:hover:bg-white/[0.03]',
                        )}
                        key={thread.id}
                        to={`/messages?thread=${thread.id}`}
                      >
                        <img
                          alt=""
                          className="size-10 shrink-0 rounded-full border-2 border-white object-cover shadow-sm dark:border-white/10"
                          src={listing.agent.avatar}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="truncate text-[11.5px] font-bold text-ink dark:text-canvas">
                              {listing.agent.name}
                            </p>
                            <span className="shrink-0 text-[8.5px] font-semibold text-ink/30 dark:text-canvas/25">
                              {threadStamp(last.sentAt)}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[9px] font-semibold uppercase tracking-[0.09em] text-moss dark:text-sage">
                            {listing.title}
                          </p>
                          <p
                            className={cn(
                              'mt-1 line-clamp-2 text-[10.5px] leading-relaxed',
                              thread.unread > 0
                                ? 'font-medium text-ink/65 dark:text-canvas/60'
                                : 'text-ink/40 dark:text-canvas/35',
                            )}
                          >
                            {last.author === 'advisor' ? '' : 'You: '}
                            {last.body}
                          </p>
                        </div>
                        {thread.unread > 0 && (
                          <span
                            aria-label={`${thread.unread} unread`}
                            className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-clay text-[8.5px] font-bold text-white"
                          >
                            {thread.unread}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className={cn('min-w-0 flex-col max-lg:flex-1', selected ? 'flex' : 'hidden lg:flex')}>
                {selected ? (
                  <>
                    <div className="flex items-center gap-3 border-b border-ink/[0.07] px-4 py-3.5 dark:border-white/[0.07] sm:px-5">
                      <button
                        aria-label="Back to all conversations"
                        className="grid size-8 shrink-0 place-items-center rounded-full border border-ink/10 text-ink/55 transition hover:border-forest/30 hover:text-forest dark:border-white/10 dark:text-canvas/50 dark:hover:border-sun/30 dark:hover:text-sun lg:hidden"
                        onClick={() => setSearchParams({})}
                        type="button"
                      >
                        <ArrowLeft className="size-3.5" strokeWidth={2} />
                      </button>
                      <img
                        alt={selected.listing.agent.name}
                        className="size-10 shrink-0 rounded-full border-2 border-white object-cover shadow-sm dark:border-white/10"
                        src={selected.listing.agent.avatar}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1 text-[12px] font-bold text-ink dark:text-canvas">
                          {selected.listing.agent.name}
                          <ShieldCheck className="size-3 text-forest dark:text-sun" strokeWidth={2} />
                        </p>
                        <p className="mt-0.5 truncate text-[9.5px] text-ink/45 dark:text-canvas/40">
                          {selected.listing.agent.role} · {selected.listing.agent.responseTime}
                        </p>
                      </div>
                      <Link
                        className={cn(buttonStyles('outline', 'sm'), 'shrink-0')}
                        to={`/listings/${selected.listing.slug}`}
                      >
                        <span className="hidden sm:inline">View parcel</span>
                        <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
                      </Link>
                    </div>

                    <Link
                      className="flex items-center gap-3 border-b border-ink/[0.06] bg-canvas/50 px-4 py-2.5 transition-colors hover:bg-canvas dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:bg-white/[0.04] sm:px-5"
                      to={`/listings/${selected.listing.slug}`}
                    >
                      <img
                        alt=""
                        className="h-11 w-14 shrink-0 rounded-xl object-cover"
                        loading="lazy"
                        src={selected.listing.images[0]}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-bold text-ink dark:text-canvas">
                          {selected.listing.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[9px] text-ink/40 dark:text-canvas/35">
                          <MapPin className="size-2.5" strokeWidth={1.9} />
                          {selected.listing.city}, {selected.listing.province}
                          <span className="size-0.5 rounded-full bg-ink/25 dark:bg-canvas/25" />
                          {formatPeso(selected.listing.price)}
                        </p>
                      </div>
                      <span className="shrink-0 text-[9px] font-semibold text-forest dark:text-sun">
                        {selected.listing.id}
                      </span>
                    </Link>

                    <div
                      aria-live="polite"
                      className="max-h-[380px] min-h-[220px] flex-1 space-y-4 overflow-y-auto px-4 py-5 max-lg:max-h-none sm:px-5"
                      ref={messagesRef}
                      role="log"
                    >
                      {selected.thread.messages.map((message) => {
                        const mine = message.author === 'buyer';
                        return (
                          <div
                            className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}
                            key={message.id}
                          >
                            <div
                              className={cn(
                                'max-w-[86%] px-3.5 py-2.5 text-[12px] leading-relaxed',
                                mine
                                  ? 'rounded-2xl rounded-br-md bg-forest text-canvas dark:bg-sun dark:text-forest-950'
                                  : 'rounded-2xl rounded-bl-md bg-canvas text-ink/70 dark:bg-white/[0.06] dark:text-canvas/70',
                              )}
                            >
                              {message.body}
                            </div>
                            <p className="mt-1 px-1 text-[8.5px] font-medium text-ink/30 dark:text-canvas/25">
                              {mine ? 'You' : agentFirstName} · {messageStamp(message.sentAt)}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <form
                      className="border-t border-ink/[0.07] px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 dark:border-white/[0.07] max-lg:mt-auto sm:p-4"
                      onSubmit={handleSubmit}
                    >
                      <div className="flex items-end gap-2">
                        <textarea
                          aria-label="Your reply"
                          className="min-h-[52px] flex-1 resize-none rounded-2xl border border-ink/10 bg-canvas/60 px-3.5 py-3 text-[12.5px] leading-relaxed text-ink placeholder:text-ink/30 focus:border-forest/40 focus:outline-none focus:ring-2 focus:ring-forest/15 dark:border-white/10 dark:bg-white/[0.04] dark:text-canvas dark:placeholder:text-canvas/25 dark:focus:border-sun/40 dark:focus:ring-sun/15"
                          maxLength={600}
                          onChange={(event) => setDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' && !event.shiftKey) {
                              event.preventDefault();
                              handleSend();
                            }
                          }}
                          placeholder={`Reply to ${agentFirstName}…`}
                          rows={2}
                          value={draft}
                        />
                        <button
                          aria-label="Send message"
                          className={cn(buttonStyles('primary', 'md'), 'shrink-0')}
                          disabled={!draft.trim()}
                          type="submit"
                        >
                          <Send className="size-3.5" strokeWidth={1.9} />
                          <span className="hidden sm:inline">Send</span>
                        </button>
                      </div>
                      <p className="mt-2 text-[8.5px] leading-relaxed text-ink/30 dark:text-canvas/25">
                        Simulated conversation — replies and messages stay inside this prototype.
                      </p>
                    </form>
                  </>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
                    <span className="grid size-14 place-items-center rounded-full bg-forest/[0.06] text-forest dark:bg-sun/10 dark:text-sun">
                      <MessageCircle className="size-6" strokeWidth={1.7} />
                    </span>
                    <h2 className="mt-4 font-display text-[1.9rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
                      Choose a conversation.
                    </h2>
                    <p className="mt-2.5 max-w-xs text-[11.5px] leading-relaxed text-ink/45 dark:text-canvas/40">
                      Pick a thread on the left to read the full exchange with your land advisor.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </section>
    </>
  );
}
