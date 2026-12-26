import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Handshake, Info, ShieldCheck } from 'lucide-react';
import type { Listing, OfferTerms } from '../types';
import { OFFER_TERMS } from '../lib/offers';
import { normalizePhone, PHONE_HINT, phoneError } from '../lib/phone';
import { cn, formatPeso } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { offerErrorMessage, useOffers } from '../context/OffersContext';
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
    () => (listing.price ? Math.round((listing.price * 0.95) / 10000) * 10000 : 100000),
    [listing.price],
  );

  const [amount, setAmount] = useState(String(suggested));
  const [terms, setTerms] = useState<OfferTerms>('bank');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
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
    !phoneError(contact.phone);
  const valid =
    amountValue >= 100000 &&
    (listing.price === null || amountValue <= listing.price * 1.2) &&
    detailsReady;

  const updateContact = (field: keyof typeof contact, value: string) => {
    setContact((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid || submitting) return;

    setSubmitting(true);
    try {
      const offer = await createOffer({
        listingId: listing.id,
        amount: amountValue,
        terms,
        message,
        buyer: {
          name: contact.name.trim(),
          email: contact.email.trim(),
          phone: normalizePhone(contact.phone) ?? contact.phone.trim(),
        },
      });
      onClose();
      showToast(`Offer ${offer.reference} sent to the listing's advisor.`);
      navigate(`/offers/${offer.reference}`);
    } catch (error) {
      showToast(offerErrorMessage(error), 'info');
    } finally {
      setSubmitting(false);
    }
  };

  if (existing) {
    return (
      <Modal className="sm:max-w-lg" label={`Offer for ${listing.title}`} onClose={onClose} open={open}>
        <div className="p-6 sm:p-8">
          <div className="pr-9">
            <p className="eyebrow flex items-center gap-1.5 text-on-surface-variant ">
              <Handshake className="size-3" strokeWidth={2} />
              Offer in progress
            </p>
            <h2 className="mt-3 font-display text-headline-lg   text-on-surface  sm:text-headline-lg">
              You already have an{' '}
              <span className="italic text-primary ">offer on this lot.</span>
            </h2>
            <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant ">
              {existing.reference} · {formatPeso(existing.amount)} · already with the listing&apos;s
              advisor. One active negotiation per parcel keeps things clear.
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
          <p className="eyebrow flex items-center gap-1.5 text-on-surface-variant ">
            <Handshake className="size-3" strokeWidth={2} />
            Make an offer
          </p>
          <h2 className="mt-3 font-display text-headline-lg   text-on-surface  sm:text-headline-lg">
            Put your figure{' '}
            <span className="italic text-primary ">on the table.</span>
          </h2>
          <p className="mt-2 line-clamp-2 text-body-md text-on-surface-variant ">
            {listing.title} ·{' '}
            {listing.price === null
              ? 'asking price unconfirmed'
              : `asking ${formatPeso(listing.price)}`}
          </p>
        </div>

        <label className={labelClass} htmlFor="offer-amount">
          Your offer
        </label>
        <div className="relative mt-1.5">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-lg text-on-surface-variant ">
            ₱
          </span>
          <input
            className={cn(fieldClass, 'pl-9 font-display text-title-md ')}
            id="offer-amount"
            inputMode="numeric"
            onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ''))}
            placeholder={String(suggested)}
            value={amount}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {listing.price !== null &&
            [0.95, 0.9, 1].map((ratio) => {
              const value = Math.round((listing.price! * ratio) / 10000) * 10000;
              const active = amountValue === value;
              return (
                <button
                  className={cn(
 'rounded-full border px-2.5 py-1 text-label-sm font-bold transition',
                    active
                      ? 'border-primary/40 bg-primary-container text-primary '
                      : 'border-outline-variant text-on-surface-variant hover:border-primary/30 hover:text-primary ',
                  )}
                  key={ratio}
                  onClick={() => setAmount(String(value))}
                  type="button"
                >
                  {Math.round(ratio * 100)}% · {formatPeso(value)}
                </button>
              );
            })}
          <span className="ml-auto text-label-sm font-semibold text-on-surface-variant ">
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
                    ? 'border-primary/45 bg-primary-container text-on-surface '
                    : 'border-outline-variant text-on-surface-variant hover:border-primary/30 ',
                )}
                key={option.value}
                onClick={() => setTerms(option.value)}
                type="button"
              >
                <span className="block text-body-md font-bold">{option.label}</span>
                <span className="mt-0.5 block text-label-sm text-on-surface-variant ">
                  {option.note}
                </span>
              </button>
            );
          })}
        </div>

        <label className={labelClass} htmlFor="offer-message">
          Note to the listing&apos;s advisor{' '}
          <span className="font-medium normal-case text-on-surface-variant">(optional)</span>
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
              autoComplete="tel"
              className={cn(fieldClass, 'mt-1.5')}
              id="offer-phone"
              inputMode="tel"
              onChange={(event) => updateContact('phone', event.target.value)}
              placeholder={PHONE_HINT}
              type="tel"
              value={contact.phone}
            />
            {contact.phone.trim() && phoneError(contact.phone) ? (
              <p className="mt-1.5 text-label-sm font-semibold text-error" role="alert">
                {phoneError(contact.phone)}
              </p>
            ) : null}
          </div>
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-xl bg-surface-container px-3 py-2.5 text-label-sm leading-relaxed text-on-surface-variant ">
          <Info className="mt-0.5 size-3 shrink-0" strokeWidth={1.9} />
          Offers are saved to your account and sent to the listing&apos;s advisor. You&apos;ll be
          notified in KSN when they accept, counter, or decline.
        </p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            className="w-full sm:w-auto"
            disabled={submitting}
            onClick={onClose}
            size="lg"
            variant="outline"
          >
            Cancel
          </Button>
          <Button
            className="w-full sm:w-auto"
            disabled={!valid || submitting}
            size="lg"
            type="submit"
          >
            <ShieldCheck className="size-4" strokeWidth={1.9} />
            {submitting ? 'Submitting...' : 'Submit offer'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
