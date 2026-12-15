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
  const agent = listing.agent;
  const firstName = agent ? agent.name.trim().split(/\s+/)[0] : 'KSN desk';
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
    <Modal className="sm:max-w-lg" label={`Message ${agent?.name ?? 'the KSN advisory desk'}`} onClose={onClose} open={open}>
      <form className="p-6 sm:p-8" onSubmit={handleSubmit}>
        <div className="pr-9">
          <p className="eyebrow flex items-center gap-1.5 text-on-surface-variant ">
            <MessageCircle className="size-3" strokeWidth={2} />
            Send an inquiry
          </p>
          <h2 className="mt-3 font-display text-headline-lg   text-on-surface ">
            Message <span className="italic text-primary ">{firstName}.</span>
          </h2>
        </div>
        <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant ">
          Ask about access, paperwork, or timing. Your conversation stays with this parcel under
          Messages, so you can pick it up later.
        </p>

        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-outline-variant bg-surface-container/60 p-3 ">
          {agent ? (
            <img
              alt={agent.name}
              className="size-10 rounded-full border-2 border-white object-cover "
              src={agent.avatar}
            />
          ) : (
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-low text-primary ">
              <MessageCircle className="size-4" strokeWidth={1.8} />
            </span>
          )}
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-body-md font-bold text-on-surface ">
              {agent?.name ?? 'KSN advisory desk'}
              {agent && <ShieldCheck className="size-3 text-primary " strokeWidth={2} />}
            </p>
            <p className="mt-0.5 text-label-sm text-on-surface-variant ">
              {agent
                ? `${agent.role} · ${agent.responseTime}`
                : 'A local advisor is assigned when you send this inquiry'}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <label
            className="text-label-md font-bold uppercase  text-on-surface-variant "
            htmlFor="inquiry-body"
          >
            Your message
          </label>
          <textarea
            className="mt-2 w-full resize-none rounded-2xl border border-outline-variant bg-surface-low p-3.5 text-body-md leading-relaxed text-on-surface placeholder:text-on-surface-variant focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/15 "
            id="inquiry-body"
            maxLength={600}
            onChange={(event) => setBody(event.target.value)}
            placeholder={`Ask ${firstName} about ${listing.title.toLowerCase()}…`}
            rows={4}
            value={body}
          />
          <div className="mt-1.5 flex items-center justify-between gap-3 text-label-sm text-on-surface-variant ">
            <span>{body.length}/600</span>
            {hasThread && <span>Continues your existing thread about this parcel.</span>}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              className="rounded-full border border-outline-variant bg-transparent px-2.5 py-1.5 text-label-sm font-semibold text-on-surface-variant transition hover:border-primary/30 hover:text-primary "
              key={prompt}
              onClick={() => setBody(prompt)}
              type="button"
            >
              {prompt}
            </button>
          ))}
        </div>

        <p className="mt-4 text-label-sm leading-relaxed text-on-surface-variant ">
          Prototype only — replies are simulated and nothing is sent to a real advisor.
        </p>

        <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-outline-variant pt-5  sm:flex-row sm:justify-end">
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
