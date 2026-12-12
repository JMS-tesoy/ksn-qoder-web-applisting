import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Send, ShieldCheck } from 'lucide-react';
import type { Listing } from '../types';
import { useMessages } from '../context/MessagesContext';
import { useNotifications } from '../context/NotificationsContext';
import { useToast } from '../context/ToastContext';
import { Button } from './Button';
import { Modal } from './Modal';

const QUICK_PROMPTS = [
  'Is the title clean and transferable?',
  'Can I visit this week?',
  'What utilities reach the lot?',
];

export function InquiryComposer({
  listing,
  open,
  onClose,
}: {
  listing: Listing;
  open: boolean;
  onClose: () => void;
}) {
  const { threads, startThread } = useMessages();
  const { pushNotification } = useNotifications();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [body, setBody] = useState('');
  const firstName = listing.agent.name.trim().split(/\s+/)[0];
  const hasThread = threads.some((thread) => thread.listingId === listing.id);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;

    const thread = startThread(listing.id, trimmed);
    pushNotification({
      type: 'message',
      title: hasThread
        ? `Replied to ${firstName}`
        : `${firstName} replied to your inquiry`,
      body: `About ${listing.title} — open the thread for the latest message.`,
      href: `/messages?thread=${thread.id}`,
    });
    setBody('');
    onClose();
    showToast(`Message sent to ${firstName}.`);
    navigate(`/messages?thread=${thread.id}`);
  };

  return (
    <Modal className="sm:max-w-lg" label={`Message ${listing.agent.name}`} onClose={onClose} open={open}>
      <form className="p-6 sm:p-8" onSubmit={handleSubmit}>
        <div className="pr-9">
          <p className="eyebrow flex items-center gap-1.5 text-moss dark:text-sage">
            <MessageCircle className="size-3" strokeWidth={2} />
            Send an inquiry
          </p>
          <h2 className="mt-3 font-display text-[2rem] leading-[1.02] tracking-[-0.04em] text-ink dark:text-canvas">
            Message <span className="italic text-forest dark:text-sun">{firstName}.</span>
          </h2>
        </div>
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink/50 dark:text-canvas/45">
          Ask about access, paperwork, or timing. Your conversation stays with this parcel under
          Messages, so you can pick it up later.
        </p>

        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-ink/[0.07] bg-canvas/60 p-3 dark:border-white/[0.07] dark:bg-white/[0.03]">
          <img
            alt={listing.agent.name}
            className="size-10 rounded-full border-2 border-white object-cover shadow-sm dark:border-white/10"
            src={listing.agent.avatar}
          />
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[12px] font-bold text-ink dark:text-canvas">
              {listing.agent.name}
              <ShieldCheck className="size-3 text-forest dark:text-sun" strokeWidth={2} />
            </p>
            <p className="mt-0.5 text-[9.5px] text-ink/45 dark:text-canvas/40">
              {listing.agent.role} · {listing.agent.responseTime}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <label
            className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink/40 dark:text-canvas/35"
            htmlFor="inquiry-body"
          >
            Your message
          </label>
          <textarea
            className="mt-2 w-full resize-none rounded-2xl border border-ink/10 bg-white p-3.5 text-[13px] leading-relaxed text-ink placeholder:text-ink/30 focus:border-forest/40 focus:outline-none focus:ring-2 focus:ring-forest/15 dark:border-white/10 dark:bg-white/[0.04] dark:text-canvas dark:placeholder:text-canvas/25 dark:focus:border-sun/40 dark:focus:ring-sun/15"
            id="inquiry-body"
            maxLength={600}
            onChange={(event) => setBody(event.target.value)}
            placeholder={`Ask ${firstName} about ${listing.title.toLowerCase()}…`}
            rows={4}
            value={body}
          />
          <div className="mt-1.5 flex items-center justify-between gap-3 text-[9px] text-ink/30 dark:text-canvas/25">
            <span>{body.length}/600</span>
            {hasThread && <span>Continues your existing thread about this parcel.</span>}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              className="rounded-full border border-ink/10 bg-transparent px-2.5 py-1.5 text-[9.5px] font-semibold text-ink/50 transition hover:border-forest/30 hover:text-forest dark:border-white/10 dark:text-canvas/45 dark:hover:border-sun/30 dark:hover:text-sun"
              key={prompt}
              onClick={() => setBody(prompt)}
              type="button"
            >
              {prompt}
            </button>
          ))}
        </div>

        <p className="mt-4 text-[9px] leading-relaxed text-ink/30 dark:text-canvas/25">
          Prototype only — replies are simulated and nothing is sent to a real advisor.
        </p>

        <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-ink/[0.07] pt-5 dark:border-white/[0.07] sm:flex-row sm:justify-end">
          <Button onClick={onClose} type="button" variant="outline">
            Cancel
          </Button>
          <Button disabled={!body.trim()} type="submit">
            <Send className="size-3.5" strokeWidth={1.9} />
            Send message
          </Button>
        </div>
      </form>
    </Modal>
  );
}
