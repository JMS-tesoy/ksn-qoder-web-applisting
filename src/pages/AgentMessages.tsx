import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Inbox,
  MapPin,
  MessageCircle,
  Send,
} from 'lucide-react';
import type { Listing } from '../types';
import { useListings } from '../context/ListingsContext';
import { cn, formatPeso, listingLocation, pluralize } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { lastMessage, sortThreadsByActivity, threadStamp } from '../lib/messages';
import { useMessages } from '../context/MessagesContext';
import { useToast } from '../context/ToastContext';
import { AgentSectionNav } from '../components/AgentSectionNav';
import { buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { MessageBubble } from '../components/messages/MessageBubble';
import { PropertyImage } from '../components/PropertyImage';

export function AgentMessages() {
  const { listings } = useListings();
  usePageTitle('Inquiries inbox');
  const { agentThreads, advisorUnreadCount, sendMessage, markRead } = useMessages();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = useState('');
  const messagesRef = useRef<HTMLDivElement>(null);

  const rows = useMemo(
    () =>
      sortThreadsByActivity(agentThreads)
        .map((thread) => {
          const listing = listings.find((item) => item.id === thread.listingId);
          const last = lastMessage(thread);
          return listing && last ? { thread, listing, last } : null;
        })
        .filter(
          (
            row,
          ): row is {
            thread: (typeof agentThreads)[number];
            listing: Listing;
            last: (typeof agentThreads)[number]['messages'][number];
          } => Boolean(row),
        ),
    [agentThreads, listings],
  );

  const selected = rows.find((row) => row.thread.id === searchParams.get('thread')) ?? null;
  const selectedId = selected?.thread.id;
  const messageCount = selected?.thread.messages.length ?? 0;
  const buyerName = selected?.thread.buyerName ?? 'Buyer';

  useEffect(() => {
    if (selectedId) markRead(selectedId, 'advisor');
  }, [selectedId, markRead]);

  useEffect(() => {
    setDraft('');
  }, [selectedId]);

  useEffect(() => {
    const node = messagesRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [selectedId, messageCount]);

  const handleSend = async () => {
    if (!selected || !draft.trim()) return;
    try {
      await sendMessage(selected.thread.id, draft.trim(), 'advisor');
      setDraft('');
      showToast('Reply sent. The buyer has been notified in KSN.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to send your reply.', 'info');
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleSend();
  };

  return (
    <div className="container-wide pb-12 pt-4 sm:pb-20 sm:pt-9">
      <AgentSectionNav />

      <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-on-surface-variant">Agent workspace · Inquiries</p>
          <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
            Buyer questions, <span className="italic text-on-surface-variant">in one place.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant sm:mt-3 sm:block">
            Reply to inquiries about your parcels. Replies appear in the buyer&apos;s Messages
            page and notify them in KSN.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low max-lg:bg-surface px-3.5 text-body-md font-bold text-on-surface-variant">
            <Inbox className="size-3.5 text-primary" strokeWidth={1.9} />
            {advisorUnreadCount > 0
              ? `${advisorUnreadCount} unread`
              : `${agentThreads.length} ${pluralize(agentThreads.length, 'thread')}`}
          </span>
        </div>
      </div>

      <section className="mt-6 sm:mt-7">
        {rows.length === 0 ? (
          <EmptyState
            description="When a buyer sends an inquiry about a parcel, the thread will appear here so you can reply."
            eyebrow="No inquiries yet"
            title="The inbox is quiet."
          />
        ) : (
          <div
            className={cn(
              'overflow-hidden rounded-3xl border border-outline-variant bg-surface-low max-lg:rounded-2xl max-lg:bg-surface lg:grid lg:grid-cols-[330px_minmax(0,1fr)]',
              selected
                ? 'lg:h-[calc(100dvh-18rem)] lg:min-h-[540px]'
                : 'lg:min-h-[480px]',
            )}
          >
            <div
              className={cn(
                'border-outline-variant lg:min-h-0 lg:overflow-y-auto lg:border-r',
                selected ? 'hidden lg:block' : 'block',
              )}
            >
              <div className="sticky top-0 hidden items-center justify-between border-b border-outline-variant bg-surface-low px-4 py-3.5 lg:flex">
                <p className="text-label-md font-bold uppercase text-on-surface-variant">
                  Inquiries
                </p>
                <span className="grid min-w-[20px] place-items-center rounded-full bg-primary-container px-1.5 py-0.5 text-label-sm font-bold text-primary">
                  {rows.length}
                </span>
              </div>
              <div className="divide-y divide-outline-variant">
                {rows.map(({ thread, listing, last }) => {
                  const active = selected?.thread.id === thread.id;
                  const unread = thread.advisorUnread;
                  const threadBuyer = thread.buyerName ?? 'Buyer';
                  return (
                    <Link
                      aria-label={`Conversation with ${threadBuyer} about ${listing.title}`}
                      className={cn(
                        'flex w-full gap-3 px-4 py-4 text-left transition-colors max-lg:px-3.5',
                        active ? 'bg-surface-container' : 'hover:bg-surface-container/60',
                      )}
                      key={thread.id}
                      to={`/agent/messages?thread=${thread.id}`}
                    >
                      <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-white bg-primary-container text-primary max-lg:border-outline-variant">
                        <MessageCircle className="size-4" strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-body-md font-bold text-on-surface">
                            {threadBuyer}
                          </p>
                          <span className="shrink-0 text-label-sm font-semibold text-on-surface-variant">
                            {threadStamp(last.sentAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-label-sm font-semibold uppercase text-on-surface-variant">
                          {listing.title}
                        </p>
                        <p
                          className={cn(
                            'mt-1 line-clamp-2 text-label-md leading-relaxed',
                            unread > 0
                              ? 'font-medium text-on-surface-variant'
                              : 'text-on-surface-variant',
                          )}
                        >
                          {last.author === 'advisor' ? 'You: ' : ''}
                          {last.body}
                        </p>
                      </div>
                      {unread > 0 && (
                        <span
                          aria-label={`${unread} unread`}
                          className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-tertiary text-label-sm font-bold text-on-tertiary"
                        >
                          {unread}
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
                selected ? 'flex max-lg:min-h-[60vh]' : 'hidden lg:flex',
              )}
            >
              {selected ? (
                <>
                  <div className="flex shrink-0 items-center gap-3 border-b border-outline-variant px-4 py-3.5 sm:px-5">
                    <button
                      aria-label="Back to all inquiries"
                      className="grid size-10 shrink-0 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition-colors duration-tap hover:border-primary/30 hover:text-primary lg:hidden"
                      onClick={() => setSearchParams({})}
                      type="button"
                    >
                      <ArrowLeft className="size-4" strokeWidth={2} />
                    </button>
                    <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-white bg-primary-container text-primary max-lg:border-outline-variant">
                      <MessageCircle className="size-4" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-body-md font-bold text-on-surface">
                        {buyerName}
                      </p>
                      <p className="mt-0.5 truncate text-label-sm text-on-surface-variant">
                        Buyer inquiry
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
                      <p className="truncate text-body-md font-bold text-on-surface">
                        {selected.listing.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-label-sm text-on-surface-variant">
                        <MapPin className="size-2.5" strokeWidth={1.9} />
                        {listingLocation(selected.listing)}
                        <span className="size-0.5 rounded-full bg-on-surface/25" />
                        {formatPeso(selected.listing.price)}
                      </p>
                    </div>
                    <span className="shrink-0 text-label-sm font-semibold text-primary">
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
                        mine={message.author === 'advisor'}
                        otherName={buyerName}
                      />
                    ))}
                  </div>

                  <form
                    className="shrink-0 border-t border-outline-variant px-3 pb-3 pt-3 sm:p-4"
                    onSubmit={handleSubmit}
                  >
                    <div className="flex items-end gap-2">
                      <textarea
                        aria-label="Reply to buyer"
                        className="min-h-[52px] flex-1 resize-none rounded-2xl border border-outline-variant bg-surface-container/60 px-3.5 py-3 text-body-md leading-relaxed text-on-surface placeholder:text-on-surface-variant focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/15 max-lg:border-transparent max-lg:bg-surface-container"
                        maxLength={600}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            handleSend();
                          }
                        }}
                        placeholder={`Reply to ${buyerName}…`}
                        rows={2}
                        value={draft}
                      />
                      <button
                        aria-label="Send reply"
                        className={cn(buttonStyles('primary', 'md'), 'shrink-0')}
                        disabled={!draft.trim()}
                        type="submit"
                      >
                        <Send className="size-3.5" strokeWidth={1.9} />
                        <span className="hidden sm:inline">Send</span>
                      </button>
                    </div>
                    <p className="mt-2 text-label-sm leading-relaxed text-on-surface-variant">
                      Replies are saved to the conversation and notify the buyer in KSN.
                    </p>
                  </form>
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
                  <span className="grid size-14 place-items-center rounded-full bg-primary-container text-primary">
                    <MessageCircle className="size-6" strokeWidth={1.7} />
                  </span>
                  <h2 className="mt-4 font-display text-headline-lg leading-none text-on-surface">
                    Choose an inquiry.
                  </h2>
                  <p className="mt-2.5 max-w-xs text-body-md leading-relaxed text-on-surface-variant">
                    Pick a thread on the left to read the buyer&apos;s question and reply.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      <p className="mt-5 max-w-2xl text-label-sm leading-relaxed text-on-surface-variant">
        Only inquiries for your listings appear here. Replies are saved to the conversation and
        trigger a KSN notification for the buyer.
      </p>
    </div>
  );
}
