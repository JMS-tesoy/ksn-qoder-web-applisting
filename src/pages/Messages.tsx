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
import { useListings } from '../context/ListingsContext';
import { cn, formatPeso, listingLocation, pluralize } from '../lib/utils';
import { hasActiveAgentAccess } from '../lib/account';
import { usePageTitle } from '../lib/usePageTitle';
import { lastMessage, sortThreadsByActivity, threadStamp } from '../lib/messages';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useMessages } from '../context/MessagesContext';
import { buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { MessageBubble } from '../components/messages/MessageBubble';
import { PropertyImage } from '../components/PropertyImage';
import { TopographicLines } from '../components/TopographicLines';

export function Messages() {
  const { listings } = useListings();
  usePageTitle('Your messages');
  const { user } = useAuth();
  const { showToast } = useToast();
  const { threads, unreadCount, sendMessage, markRead } = useMessages();
  const isAgent = hasActiveAgentAccess(user);
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = useState('');
  const messagesRef = useRef<HTMLDivElement>(null);

  const rows = useMemo(
    () =>
      sortThreadsByActivity(threads)
        .map((thread) => {
          const listing = listings.find((item) => item.id === thread.listingId);
          const last = lastMessage(thread);
          return listing && last ? { thread, listing, last } : null;
        })
        .filter((row): row is { thread: (typeof threads)[number]; listing: Listing; last: (typeof threads)[number]['messages'][number] } => Boolean(row)),
    [threads, listings],
  );

  const selected = rows.find((row) => row.thread.id === searchParams.get('thread')) ?? null;
  const selectedId = selected?.thread.id;
  const messageCount = selected?.thread.messages.length ?? 0;
  const agentFirstName = selected?.listing.agent?.name.trim().split(/\s+/)[0] ?? 'KSN desk';

  useEffect(() => {
    if (selectedId && !isAgent) markRead(selectedId);
  }, [selectedId, isAgent, markRead]);

  useEffect(() => {
    setDraft('');
  }, [selectedId]);

  useEffect(() => {
    const node = messagesRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [selectedId, messageCount]);

  const handleSend = async () => {
    if (!selected || !draft.trim() || isAgent) return;
    try {
      await sendMessage(selected.thread.id, draft.trim());
      setDraft('');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to send your message.', 'info');
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleSend();
  };

  return (
    <>
      <section
        className={cn(
 'relative overflow-hidden border-b border-outline-variant bg-surface-container ',
          selected && 'hidden lg:block',
        )}
      >
        <TopographicLines className="absolute -right-52 -top-64 h-[720px] w-[720px] text-primary/[0.045] " />
        <div
          className={cn(
            'container-wide relative',
            selected ? 'pb-3 pt-3 lg:pb-4' : 'pb-6 pt-4 sm:pb-12 sm:pt-9',
          )}
        >
          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-2 text-label-md font-medium text-on-surface-variant  lg:flex"
          >
            <Link className="transition hover:text-on-surface " to="/">
              Home
            </Link>
            <span aria-hidden="true" className="text-outline ">
              /
            </span>
            <span aria-current="page" className="text-on-surface-variant ">
              Messages
            </span>
          </nav>

          <div
            className={cn(
              'flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between',
              selected ? 'mt-3 sm:mt-2.5' : 'mt-0 sm:mt-6',
            )}
          >
            <div className="max-w-2xl">
              <div className={cn('flex flex-wrap items-center gap-3', selected && 'hidden')}>
                <p className="eyebrow text-on-surface-variant ">Advisor conversations</p>
                {unreadCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary/40 bg-secondary-container px-2.5 py-1 text-label-sm font-bold text-tertiary ">
                    <span className="size-1.5 rounded-full bg-secondary" />
                    {unreadCount} new
                  </span>
                )}
              </div>
              <h1
                className={cn(
                  'font-display font-normal text-on-surface ',
                  selected
                    ? 'mt-2 text-headline-md sm:mt-2 sm:text-headline-md'
                    : 'mt-2 text-headline-lg sm:mt-3 sm:text-display-lg',
                )}
              >
                Your inquiries, <span className="italic">in one place.</span>
              </h1>
              <p
                className={cn(
                  'hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant sm:block',
                  selected ? 'sm:hidden' : 'mt-2.5 sm:mt-4',
                )}
              >
                Ask a KSN advisor about access, paperwork, or timing. Every conversation stays tied to its
                parcel so nothing gets lost between visits.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 pb-1">
              <Link
                className={cn(
                  selected ? buttonStyles('outline', 'sm') : buttonStyles('primary', 'md'),
                  'w-full sm:w-auto',
                )}
                to="/listings"
              >
                Browse listings
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className={cn('container-wide py-4 sm:py-12', selected && 'max-lg:py-0 lg:pt-6')}>
        {rows.length === 0 ? (
          <EmptyState
            action={
              <Link className={buttonStyles('primary', 'lg')} to="/listings">
                Browse listings
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            }
            description="Open any listing and choose Message your KSN advisor. Your thread will appear here, and replies from your advisor will show up here."
            eyebrow="No conversations yet"
            title="Start with a question."
          />
        ) : (
          <>
            <div
              className={cn(
                'mb-4 flex-wrap items-end justify-between gap-3 border-b border-outline-variant pb-4',
                selected ? 'hidden' : 'flex sm:flex',
              )}
            >
              <div>
                <p className="text-body-md font-bold  text-on-surface ">
                  {rows.length} {pluralize(rows.length, 'conversation')}
                </p>
                <p className="mt-1 text-label-md font-medium text-on-surface-variant ">
                  {unreadCount > 0 ? `${unreadCount} unread advisor ${pluralize(unreadCount, 'reply', 'replies')}` : 'All caught up'}
                </p>
              </div>
              <p className="inline-flex items-center gap-1.5 text-label-md font-semibold text-on-surface-variant ">
                <MessageCircle className="size-3 text-tertiary" strokeWidth={1.9} />
                Saved to your account
              </p>
            </div>

            <div
              className={cn(
                'overflow-hidden bg-surface-low',
                selected
                  ? 'max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:top-[calc(3.25rem+env(safe-area-inset-top))] max-lg:z-30 max-lg:flex max-lg:flex-col max-lg:border-t max-lg:border-outline-variant lg:grid lg:h-[calc(100dvh-16rem)] lg:min-h-[520px] lg:grid-cols-[330px_minmax(0,1fr)] lg:rounded-3xl lg:border lg:border-outline-variant'
                  : 'max-lg:flex max-lg:min-h-[calc(100dvh-5.5rem)] max-lg:flex-col rounded-3xl border border-outline-variant lg:grid lg:min-h-[460px] lg:grid-cols-[330px_minmax(0,1fr)]',
              )}
            >
              <div
                className={cn(
 'border-outline-variant ',
                  selected ? 'hidden lg:block lg:border-r' : 'block lg:border-r',
                  'lg:min-h-0 lg:overflow-y-auto',
                )}
              >
                <div className="sticky top-0 hidden items-center justify-between border-b border-outline-variant bg-surface-low px-4 py-3.5 lg:flex">
                  <p className="text-label-md font-bold uppercase  text-on-surface-variant ">
                    Conversations
                  </p>
                  <span className="grid min-w-[20px] place-items-center rounded-full bg-primary-container px-1.5 py-0.5 text-label-sm font-bold text-primary ">
                    {rows.length}
                  </span>
                </div>
                <div className="divide-y divide-outline-variant ">
                  {rows.map(({ thread, listing, last }) => {
                    const active = selected?.thread.id === thread.id;
                    const agentName = listing.agent?.name ?? 'KSN advisory desk';
                    return (
                      <Link
                        aria-label={`Conversation about ${listing.title}`}
                        className={cn(
 'flex w-full gap-3 px-4 py-4 text-left transition-colors',
                          active
                            ? 'bg-surface-container '
                            : 'hover:bg-surface-container/60 ',
                        )}
                        key={thread.id}
                        to={`/messages?thread=${thread.id}`}
                      >
                        {listing.agent ? (
                          <img
                            alt=""
                            className="size-10 shrink-0 rounded-full border-2 border-white object-cover "
                            src={listing.agent.avatar}
                          />
                        ) : (
                          <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-white bg-primary-container text-primary ">
                            <MessageCircle className="size-4" strokeWidth={1.8} />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="truncate text-body-md font-bold text-on-surface ">
                              {agentName}
                            </p>
                            <span className="shrink-0 text-label-sm font-semibold text-on-surface-variant ">
                              {threadStamp(last.sentAt)}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-label-sm font-semibold uppercase  text-on-surface-variant ">
                            {listing.title}
                          </p>
                          <p
                            className={cn(
 'mt-1 line-clamp-2 text-label-md leading-relaxed',
                              thread.unread > 0
                                ? 'font-medium text-on-surface-variant '
                                : 'text-on-surface-variant ',
                            )}
                          >
                            {last.author === 'buyer' ? 'You: ' : ''}
                            {last.body}
                          </p>
                        </div>
                        {thread.unread > 0 && (
                          <span
                            aria-label={`${thread.unread} unread`}
                            className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-tertiary text-label-sm font-bold text-on-tertiary"
                          >
                            {thread.unread}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div
                className={cn(
                  'min-h-0 min-w-0 flex-col',
                  selected ? 'flex max-lg:flex-1' : 'hidden lg:flex',
                )}
              >
                {selected ? (
                  <>
                    <div className="flex shrink-0 items-center gap-3 border-b border-outline-variant px-4 py-3.5 sm:px-5">
                      <button
                        aria-label="Back to all conversations"
                        className="grid size-8 shrink-0 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition hover:border-primary/30 hover:text-primary     lg:hidden"
                        onClick={() => setSearchParams({})}
                        type="button"
                      >
                        <ArrowLeft className="size-3.5" strokeWidth={2} />
                      </button>
                      {selected.listing.agent ? (
                        <img
                          alt={selected.listing.agent.name}
                          className="size-10 shrink-0 rounded-full border-2 border-white object-cover "
                          src={selected.listing.agent.avatar}
                        />
                      ) : (
                        <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-white bg-primary-container text-primary ">
                          <MessageCircle className="size-4" strokeWidth={1.8} />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1 text-body-md font-bold text-on-surface ">
                          {selected.listing.agent?.name ?? 'KSN advisory desk'}
                          <ShieldCheck className="size-3 text-primary " strokeWidth={2} />
                        </p>
                        <p className="mt-0.5 truncate text-label-sm text-on-surface-variant ">
                          {selected.listing.agent
                            ? `${selected.listing.agent.role} · ${selected.listing.agent.responseTime}`
                            : 'Assigned when you send an inquiry'}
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
                      className="flex shrink-0 items-center gap-3 border-b border-outline-variant bg-surface-low px-4 py-2.5 transition-colors hover:bg-surface-container sm:px-5"
                      to={`/listings/${selected.listing.slug}`}
                    >
                      <div className="relative h-11 w-14 shrink-0 overflow-hidden rounded-xl">
                        <PropertyImage
                          alt={selected.listing.title}
                          sizes="56px"
                          src={selected.listing.images[0]}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-body-md font-bold text-on-surface ">
                          {selected.listing.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-label-sm text-on-surface-variant ">
                          <MapPin className="size-2.5" strokeWidth={1.9} />
                          {listingLocation(selected.listing)}
                          <span className="size-0.5 rounded-full bg-on-surface/25 " />
                          {formatPeso(selected.listing.price)}
                        </p>
                      </div>
                      <span className="shrink-0 text-label-sm font-semibold text-primary ">
                        {selected.listing.id}
                      </span>
                    </Link>

                    <div
                      aria-live="polite"
                      className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5 sm:px-5"
                      ref={messagesRef}
                      role="log"
                    >
                      {selected.thread.messages.map((message) => (
                        <MessageBubble
                          key={message.id}
                          message={message}
                          mine={message.author === 'buyer'}
                          otherName={agentFirstName}
                        />
                      ))}
                    </div>

                    {isAgent ? (
                      <div className="shrink-0 border-t border-outline-variant px-4 py-4 sm:px-5">
                        <div className="flex flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-container/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="text-body-md font-bold text-on-surface">
                              Signed in as an agent
                            </p>
                            <p className="mt-0.5 text-label-md leading-relaxed text-on-surface-variant">
                              Buyer messages are read-only here. Reply from the agent inbox so the
                              buyer sees your response.
                            </p>
                          </div>
                          <Link
                            className={cn(buttonStyles('primary', 'sm'), 'shrink-0 justify-center')}
                            to={`/agent/messages?thread=${selected.thread.id}`}
                          >
                            Open agent inbox
                            <ArrowRight className="size-3.5" strokeWidth={1.9} />
                          </Link>
                        </div>
                      </div>
                    ) : (
                    <form
                      className="shrink-0 border-t border-outline-variant px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:p-4"
                      onSubmit={handleSubmit}
                    >
                      <div className="flex items-end gap-2">
                        <textarea
                          aria-label="Your reply"
                          className="min-h-[52px] flex-1 resize-none rounded-2xl border border-outline-variant bg-surface-container/60 px-3.5 py-3 text-body-md leading-relaxed text-on-surface placeholder:text-on-surface-variant focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/15 "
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
                      <p className="mt-2 text-label-sm leading-relaxed text-on-surface-variant ">
                        Messages are saved to your account. Your advisor replies from the KSN agent workspace.
                      </p>
                    </form>
                    )}
                  </>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
                    <span className="grid size-14 place-items-center rounded-full bg-primary-container text-primary ">
                      <MessageCircle className="size-6" strokeWidth={1.7} />
                    </span>
                    <h2 className="mt-4 font-display text-headline-lg leading-none  text-on-surface ">
                      Choose a conversation.
                    </h2>
                    <p className="mt-2.5 max-w-xs text-body-md leading-relaxed text-on-surface-variant ">
                      Pick a thread on the left to read the full exchange with your KSN advisor.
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
