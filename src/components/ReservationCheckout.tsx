import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CreditCard,
  Landmark,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { Listing, PaymentMethod } from '../types';
import { PAYMENT_METHODS, RESERVATION_FEE } from '../lib/reservations';
import { cn, formatPeso } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { useReservations } from '../context/ReservationsContext';
import { useToast } from '../context/ToastContext';
import { Button } from './Button';
import { fieldClass, labelClass } from './FormStyles';
import { Modal } from './Modal';

const STEPS = ['Details', 'Payment', 'Review'] as const;

const METHOD_ICONS = {
  bank: Landmark,
  gcash: Smartphone,
  card: CreditCard,
} as const;

export function ReservationCheckout({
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
  const { createReservation } = useReservations();
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [method, setMethod] = useState<PaymentMethod>('bank');
  const [agreed, setAgreed] = useState(false);
  const [contact, setContact] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
  });

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setAgreed(false);
  }, [open]);

  const detailsReady =
    contact.name.trim().length > 1 &&
    contact.email.includes('@') &&
    contact.phone.trim().length >= 7;

  const updateContact = (field: keyof typeof contact, value: string) => {
    setContact((current) => ({ ...current, [field]: value }));
  };

  const confirm = () => {
    const reservation = createReservation({
      listingId: listing.id,
      method,
      buyer: {
        name: contact.name.trim(),
        email: contact.email.trim(),
        phone: contact.phone.trim(),
      },
    });
    onClose();
    showToast(`Reservation ${reservation.reference} confirmed.`);
    navigate(`/reservations/${reservation.reference}`);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step === 1) {
      if (detailsReady) setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
      return;
    }
    if (agreed) confirm();
  };

  const methodLabel = PAYMENT_METHODS.find((option) => option.value === method)?.label ?? method;

  return (
    <Modal
      className="sm:max-w-xl"
      label={`Reserve ${listing.title}`}
      onClose={onClose}
      open={open}
    >
      <form className="p-6 sm:p-8" onSubmit={handleSubmit}>
        <div className="pr-9">
          <p className="eyebrow flex items-center gap-1.5 text-moss dark:text-sage">
            <ShieldCheck className="size-3" strokeWidth={2} />
            Reserve this parcel
          </p>
          <h2 className="mt-3 font-display text-[1.9rem] leading-[1.02] tracking-[-0.04em] text-ink dark:text-canvas sm:text-[2.1rem]">
            Hold {listing.title}{' '}
            <span className="italic text-forest dark:text-sun">for 30 days.</span>
          </h2>
          <p className="mt-2 line-clamp-2 text-[11px] text-ink/45 dark:text-canvas/40">
            {listing.barangay}, {listing.city} · {formatPeso(listing.price)}
          </p>
        </div>

        <div className="mt-5 flex items-center gap-1.5">
          {STEPS.map((label, index) => {
            const number = index + 1;
            const active = step === number;
            const done = step > number;
            return (
              <div className="flex flex-1 items-center gap-1.5" key={label}>
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'grid size-6 shrink-0 place-items-center rounded-full text-[9px] font-bold',
                      active || done
                        ? 'bg-forest text-canvas dark:bg-sun dark:text-forest-950'
                        : 'bg-ink/[0.06] text-ink/40 dark:bg-white/[0.06] dark:text-canvas/40',
                    )}
                  >
                    {done ? <Check className="size-3" strokeWidth={2.4} /> : number}
                  </span>
                  <span
                    className={cn(
                      'text-[9.5px] font-bold uppercase tracking-[0.1em]',
                      active ? 'text-forest dark:text-sun' : 'text-ink/35 dark:text-canvas/30',
                    )}
                  >
                    {label}
                  </span>
                </div>
                {index < STEPS.length - 1 && (
                  <span
                    className={cn(
                      'h-px flex-1',
                      step > number
                        ? 'bg-forest/30 dark:bg-sun/30'
                        : 'bg-ink/[0.08] dark:bg-white/[0.08]',
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>

        {step === 1 && (
          <div className="mt-6 space-y-4">
            <div>
              <label className={labelClass} htmlFor="reserve-name">
                Full name
              </label>
              <input
                autoComplete="name"
                className={fieldClass}
                id="reserve-name"
                maxLength={80}
                onChange={(event) => updateContact('name', event.target.value)}
                placeholder="Juan Dela Cruz"
                value={contact.name}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="reserve-email">
                Email address
              </label>
              <input
                autoComplete="email"
                className={fieldClass}
                id="reserve-email"
                maxLength={120}
                onChange={(event) => updateContact('email', event.target.value)}
                placeholder="you@example.com"
                type="email"
                value={contact.email}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="reserve-phone">
                Mobile number
              </label>
              <input
                autoComplete="tel"
                className={fieldClass}
                id="reserve-phone"
                maxLength={24}
                onChange={(event) => updateContact('phone', event.target.value)}
                placeholder="+63 917 000 0000"
                type="tel"
                value={contact.phone}
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-6">
            <div className="rounded-2xl border border-ink/[0.07] bg-canvas/60 p-4 dark:border-white/[0.07] dark:bg-white/[0.03]">
              <div className="flex items-center justify-between gap-3 text-[11.5px]">
                <span className="text-ink/50 dark:text-canvas/45">Parcel price</span>
                <span className="font-semibold text-ink dark:text-canvas">
                  {formatPeso(listing.price)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 text-[11.5px]">
                <span className="text-ink/50 dark:text-canvas/45">Reservation fee</span>
                <span className="font-bold text-forest dark:text-sun">
                  {formatPeso(RESERVATION_FEE)}
                </span>
              </div>
              <p className="mt-2 text-[9px] leading-relaxed text-ink/35 dark:text-canvas/30">
                The fee is credited toward the purchase price and refundable within 7 days.
              </p>
            </div>

            <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.13em] text-ink/40 dark:text-canvas/35">
              Payment method
            </p>
            <div className="mt-2 space-y-2">
              {PAYMENT_METHODS.map((option) => {
                const Icon = METHOD_ICONS[option.value];
                const selected = method === option.value;
                return (
                  <button
                    aria-pressed={selected}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition',
                      selected
                        ? 'border-forest/35 bg-forest/[0.04] dark:border-sun/35 dark:bg-sun/[0.05]'
                        : 'border-ink/[0.09] hover:border-ink/20 dark:border-white/[0.09] dark:hover:border-white/20',
                    )}
                    key={option.value}
                    onClick={() => setMethod(option.value)}
                    type="button"
                  >
                    <span
                      className={cn(
                        'grid size-9 shrink-0 place-items-center rounded-full',
                        selected
                          ? 'bg-forest text-canvas dark:bg-sun dark:text-forest-950'
                          : 'bg-ink/[0.05] text-ink/45 dark:bg-white/[0.06] dark:text-canvas/45',
                      )}
                    >
                      <Icon className="size-4" strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-bold text-ink dark:text-canvas">
                        {option.label}
                      </span>
                      <span className="mt-0.5 block text-[9.5px] text-ink/40 dark:text-canvas/35">
                        {option.note}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'grid size-5 shrink-0 place-items-center rounded-full border',
                        selected
                          ? 'border-forest bg-forest text-canvas dark:border-sun dark:bg-sun dark:text-forest-950'
                          : 'border-ink/20 dark:border-white/20',
                      )}
                    >
                      {selected && <Check className="size-3" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mt-6">
            <div className="overflow-hidden rounded-2xl border border-ink/[0.07] dark:border-white/[0.07]">
              {[
                ['Parcel', listing.title],
                ['Buyer', contact.name.trim()],
                ['Email', contact.email.trim()],
                ['Mobile', contact.phone.trim()],
                ['Payment method', methodLabel],
                ['Reservation fee', `${formatPeso(RESERVATION_FEE)} · payable now`],
              ].map(([label, value]) => (
                <div
                  className="flex items-start justify-between gap-4 border-b border-ink/[0.06] px-4 py-2.5 text-[11px] last:border-b-0 dark:border-white/[0.06]"
                  key={label}
                >
                  <span className="shrink-0 text-ink/45 dark:text-canvas/40">{label}</span>
                  <span className="min-w-0 text-right font-semibold text-ink dark:text-canvas">
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl border border-ink/[0.07] bg-canvas/60 px-3.5 py-2.5 text-[9.5px] text-ink/45 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-canvas/40">
              <CalendarClock className="size-3.5 shrink-0 text-forest dark:text-sun" strokeWidth={1.9} />
              Your parcel is held for 30 days while documents are verified.
            </div>

            <label className="mt-4 flex items-start gap-2.5 text-[10.5px] leading-relaxed text-ink/55 dark:text-canvas/50">
              <input
                checked={agreed}
                className="mt-0.5 size-4 shrink-0 accent-forest dark:accent-sun"
                onChange={(event) => setAgreed(event.target.checked)}
                type="checkbox"
              />
              <span>
                I understand the reservation fee is refundable within 7 days and that this
                prototype does not process a real payment.
              </span>
            </label>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-ink/[0.07] pt-5 dark:border-white/[0.07] sm:flex-row sm:justify-between">
          {step > 1 ? (
            <Button onClick={() => setStep((current) => current - 1)} type="button" variant="ghost">
              <ArrowLeft className="size-3.5" strokeWidth={2} />
              Back
            </Button>
          ) : (
            <Button onClick={onClose} type="button" variant="ghost">
              Cancel
            </Button>
          )}
          {step < 3 ? (
            <Button disabled={step === 1 && !detailsReady} type="submit">
              Continue
              <ArrowRight className="size-3.5" strokeWidth={2} />
            </Button>
          ) : (
            <Button disabled={!agreed} type="submit">
              <ShieldCheck className="size-3.5" strokeWidth={2} />
              Confirm reservation · {formatPeso(RESERVATION_FEE)}
            </Button>
          )}
        </div>

        <p className="mt-3 text-center text-[9px] leading-relaxed text-ink/30 dark:text-canvas/25">
          Prototype only — no payment is processed and reservations reset when you refresh.
        </p>
      </form>
    </Modal>
  );
}
