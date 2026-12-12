import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Handshake, Info, ShieldCheck } from 'lucide-react';
import type { Listing, OfferTerms } from '../types';
import { OFFER_TERMS } from '../lib/offers';
import { cn, formatPeso } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { useOffers } from '../context/OffersContext';
import { useToast } from '../context/ToastContext';
import { Button } from './Button';
import { fieldClass, labelClass } from './FormStyles';
import { Modal } from './Modal';

export function OfferModal({
  listing,
  open,
  onClose,
}: {
  listing: Listing;
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { createOffer, activeOfferForListing } = useOffers();
  const { showToast } = useToast();
  const existing = activeOfferForListing(listing.id);

  const suggested = useMemo(
    () => Math.round((listing.price * 0.95) / 10000) * 10000,
    [listing.price],
  );

  const [amount, setAmount] = useState(String(suggested));
  const [terms, setTerms] = useState<OfferTerms>('bank');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
  });

  useEffect(() => {
    if (!open) return;
    setAmount(String(suggested));
    setTerms('bank');
    setMessage('');
    setContact({
      name: user?.name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
    });
  }, [open, suggested, user]);

  const amountValue = Number(amount.replace(/[^\d]/g, ''));
  const percent = listing.price ? Math.round((amountValue / listing.price) * 100) : 0;
  const detailsReady =
    contact.name.trim().length > 1 &&
    contact.email.includes('@') &&
    contact.phone.trim().length >= 7;
  const valid = amountValue >= 100000 && amountValue <= listing.price * 1.2 && detailsReady;

  const updateContact = (field: keyof typeof contact, value: string) => {
    setContact((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid) return;

    const offer = createOffer({
      listingId: listing.id,
      amount: amountValue,
      terms,
      message,
      buyer: {
        name: contact.name.trim(),
        email: contact.email.trim(),
        phone: contact.phone.trim(),
      },
    });
    onClose();
    showToast(`Offer ${offer.reference} sent to ${listing.agent.name.split(' ')[0]}.`);
    navigate(`/offers/${offer.reference}`);
  };

  if (existing) {
    return (
      <Modal className="sm:max-w-lg" label={`Offer for ${listing.title}`} onClose={onClose} open={open}>
        <div className="p-6 sm:p-8">
          <div className="pr-9">
            <p className="eyebrow flex items-center gap-1.5 text-moss dark:text-sage">
              <Handshake className="size-3" strokeWidth={2} />
              Offer in progress
            </p>
            <h2 className="mt-3 font-display text-[1.9rem] leading-[1.02] tracking-[-0.04em] text-ink dark:text-canvas sm:text-[2.1rem]">
              You already have an{' '}
              <span className="italic text-forest dark:text-sun">offer on this lot.</span>
            </h2>
            <p className="mt-2 text-[11.5px] leading-relaxed text-ink/50 dark:text-canvas/45">
              {existing.reference} · {formatPeso(existing.amount)} · waiting on the table. One
              active negotiation per parcel keeps things clear.
            </p>
          </div>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Button
              className="w-full sm:flex-1"
              onClick={() => {
                onClose();
                navigate(`/offers/${existing.reference}`);
              }}
              size="lg"
            >
              View your offer
            </Button>
            <Button className="w-full sm:w-auto" onClick={onClose} size="lg" variant="outline">
              Keep browsing
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal className="sm:max-w-xl" label={`Make an offer on ${listing.title}`} onClose={onClose} open={open}>
      <form className="p-6 sm:p-8" onSubmit={handleSubmit}>
        <div className="pr-9">
          <p className="eyebrow flex items-center gap-1.5 text-moss dark:text-sage">
            <Handshake className="size-3" strokeWidth={2} />
            Make an offer
          </p>
          <h2 className="mt-3 font-display text-[1.9rem] leading-[1.02] tracking-[-0.04em] text-ink dark:text-canvas sm:text-[2.1rem]">
            Put your figure{' '}
            <span className="italic text-forest dark:text-sun">on the table.</span>
          </h2>
          <p className="mt-2 line-clamp-2 text-[11px] text-ink/45 dark:text-canvas/40">
            {listing.title} · asking {formatPeso(listing.price)}
          </p>
        </div>

        <label className={labelClass} htmlFor="offer-amount">
          Your offer
        </label>
        <div className="relative mt-1.5">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-lg text-ink/40 dark:text-canvas/35">
            ₱
          </span>
          <input
            className={cn(fieldClass, 'pl-9 font-display text-[1.15rem] tracking-[-0.02em]')}
            id="offer-amount"
            inputMode="numeric"
            onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ''))}
            placeholder={String(suggested)}
            value={amount}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {[0.95, 0.9, 1].map((ratio) => {
            const value = Math.round((listing.price * ratio) / 10000) * 10000;
            const active = amountValue === value;
            return (
              <button
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[9.5px] font-bold transition',
                  active
                    ? 'border-forest/40 bg-forest/[0.07] text-forest dark:border-sun/40 dark:bg-sun/10 dark:text-sun'
                    : 'border-ink/10 text-ink/45 hover:border-forest/30 hover:text-forest dark:border-white/10 dark:text-canvas/40 dark:hover:text-sun',
                )}
                key={ratio}
                onClick={() => setAmount(String(value))}
                type="button"
              >
                {Math.round(ratio * 100)}% · {formatPeso(value)}
              </button>
            );
          })}
          <span className="ml-auto text-[9.5px] font-semibold text-ink/35 dark:text-canvas/30">
            {percent ? `${percent}% of asking` : ''}
          </span>
        </div>

        <p className={cn(labelClass, 'mt-5')}>How you will pay</p>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
          {OFFER_TERMS.map((option) => {
            const active = terms === option.value;
            return (
              <button
                className={cn(
                  'rounded-xl border px-3 py-2.5 text-left transition',
                  active
                    ? 'border-forest/45 bg-forest/[0.05] text-ink dark:border-sun/40 dark:bg-sun/[0.07] dark:text-canvas'
                    : 'border-ink/10 text-ink/55 hover:border-forest/25 dark:border-white/10 dark:text-canvas/50',
                )}
                key={option.value}
                onClick={() => setTerms(option.value)}
                type="button"
              >
                <span className="block text-[11px] font-bold">{option.label}</span>
                <span className="mt-0.5 block text-[9px] text-ink/40 dark:text-canvas/35">
                  {option.note}
                </span>
              </button>
            );
          })}
        </div>

        <label className={labelClass} htmlFor="offer-message">
          Note to the seller <span className="font-medium normal-case text-ink/30">(optional)</span>
        </label>
        <textarea
          className={cn(fieldClass, 'mt-1.5 min-h-[74px] resize-none leading-relaxed')}
          id="offer-message"
          maxLength={400}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Timeline, conditions, or why this parcel fits."
          value={message}
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label className={labelClass} htmlFor="offer-name">
              Name
            </label>
            <input
              className={cn(fieldClass, 'mt-1.5')}
              id="offer-name"
              onChange={(event) => updateContact('name', event.target.value)}
              value={contact.name}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="offer-email">
              Email
            </label>
            <input
              className={cn(fieldClass, 'mt-1.5')}
              id="offer-email"
              onChange={(event) => updateContact('email', event.target.value)}
              type="email"
              value={contact.email}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="offer-phone">
              Phone
            </label>
            <input
              className={cn(fieldClass, 'mt-1.5')}
              id="offer-phone"
              onChange={(event) => updateContact('phone', event.target.value)}
              value={contact.phone}
            />
          </div>
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-xl bg-canvas px-3 py-2.5 text-[9.5px] leading-relaxed text-ink/45 dark:bg-white/[0.04] dark:text-canvas/40">
          <Info className="mt-0.5 size-3 shrink-0" strokeWidth={1.9} />
          Prototype only — the offer is simulated in this browser session. Nothing is sent or
          stored, and seller responses appear when you open the offer.
        </p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button className="w-full sm:w-auto" onClick={onClose} size="lg" variant="outline">
            Cancel
          </Button>
          <Button className="w-full sm:w-auto" disabled={!valid} size="lg" type="submit">
            <ShieldCheck className="size-4" strokeWidth={1.9} />
            Submit offer
          </Button>
        </div>
      </form>
    </Modal>
  );
}
