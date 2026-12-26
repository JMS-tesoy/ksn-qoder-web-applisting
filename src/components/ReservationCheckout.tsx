import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CreditCard,
  Landmark,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
  UserPlus,
} from 'lucide-react';
import type { Listing, PaymentMethod } from '../types';
import { PAYMENT_METHODS, RESERVATION_FEE } from '../lib/reservations';
import { normalizePhone, PHONE_HINT, phoneError } from '../lib/phone';
import { cn, formatPeso, listingLocation } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { reservationErrorMessage, useReservations } from '../context/ReservationsContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from './Button';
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
  const location = useLocation();
  const { user } = useAuth();
  const { createReservation } = useReservations();
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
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
    !phoneError(contact.phone);

  const updateContact = (field: keyof typeof contact, value: string) => {
    setContact((current) => ({ ...current, [field]: value }));
  };

  const confirm = async () => {
    if (!user || submitting) return;
    setSubmitting(true);
    try {
      const reservation = await createReservation({
        listingId: listing.id,
        method,
        buyer: {
          name: contact.name.trim(),
          email: contact.email.trim(),
          phone: normalizePhone(contact.phone) ?? contact.phone.trim(),
        },
      });
      onClose();
      showToast(`Reservation ${reservation.reference} saved to your account.`);
      navigate(`/reservations/${reservation.reference}`);
    } catch (error) {
      showToast(reservationErrorMessage(error), 'info');
    } finally {
      setSubmitting(false);
    }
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
    if (agreed) void confirm();
  };

  const methodLabel = PAYMENT_METHODS.find((option) => option.value === method)?.label ?? method;
  const returnTo = `${location.pathname}?reserve=1`;

  if (!user) {
    return (
      <Modal
        className="sm:max-w-md"
        label={`Sign in to reserve ${listing.title}`}
        onClose={onClose}
        open={open}
      >
        <div className="p-6 sm:p-8">
          <div className="pr-9">
            <p className="eyebrow flex items-center gap-1.5 text-on-surface-variant ">
              <LockKeyhole className="size-3" strokeWidth={2} />
              Account required
            </p>
            <h2 className="mt-3 font-display text-headline-lg   text-on-surface ">
              Sign in to{' '}
              <span className="italic text-primary ">reserve this lot.</span>
            </h2>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant ">
              A reservation holds {listing.title} for 30 days and needs a signed-in account.
              Sign in, or create one in a few seconds, and we will bring you straight back to
              the reservation.
            </p>
          </div>

          <div className="mt-5 rounded-2xl border border-outline-variant bg-surface-container/60 p-4 text-body-md ">
            <p className="font-semibold text-on-surface ">{listing.title}</p>
            <p className="mt-1 text-label-md text-on-surface-variant ">
              {listingLocation(listing)} · {formatPeso(listing.price)}
            </p>
          </div>

          <div className="mt-6 space-y-2.5">
            <Link
              className={buttonStyles('primary', 'lg', 'w-full')}
              state={{ from: returnTo }}
              to="/login"
            >
              Sign in
              <ArrowRight className="size-4" strokeWidth={1.8} />
            </Link>
            <Link
              className={buttonStyles('outline', 'lg', 'w-full')}
              state={{ from: returnTo }}
              to="/signup"
            >
              <UserPlus className="size-4" strokeWidth={1.8} />
              Create account
            </Link>
            <Button className="w-full" onClick={onClose} type="button" variant="ghost">
              Not now
            </Button>
          </div>

          <p className="mt-4 text-center text-label-sm leading-relaxed text-on-surface-variant ">
            Secure sign-in — your account is protected by KSN.
          </p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      className="sm:max-w-xl"
      label={`Reserve ${listing.title}`}
      onClose={onClose}
      open={open}
    >
      <form className="p-6 sm:p-8" onSubmit={handleSubmit}>
        <div className="pr-9">
          <p className="eyebrow flex items-center gap-1.5 text-on-surface-variant ">
            <ShieldCheck className="size-3" strokeWidth={2} />
            Reserve this parcel
          </p>
          <h2 className="mt-3 font-display text-headline-lg   text-on-surface  sm:text-headline-lg">
            Hold {listing.title}{' '}
            <span className="italic text-primary ">for 30 days.</span>
          </h2>
          <p className="mt-2 line-clamp-2 text-body-md text-on-surface-variant ">
            {listingLocation(listing)} · {formatPeso(listing.price)}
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
 'grid size-6 shrink-0 place-items-center rounded-full text-label-sm font-bold',
                      active || done
                        ? 'bg-primary text-on-primary '
                        : 'bg-surface-container text-on-surface-variant ',
                    )}
                  >
                    {done ? <Check className="size-3" strokeWidth={2.4} /> : number}
                  </span>
                  <span
                    className={cn(
 'text-label-sm font-bold uppercase ',
                      active ? 'text-primary ' : 'text-on-surface-variant ',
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
                        ? 'bg-primary/30 '
                        : 'bg-surface-container ',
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
                inputMode="tel"
                maxLength={24}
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
        )}

        {step === 2 && (
          <div className="mt-6">
            <div className="rounded-2xl border border-outline-variant bg-surface-container/60 p-4 ">
              <div className="flex items-center justify-between gap-3 text-body-md">
                <span className="text-on-surface-variant ">Parcel price</span>
                <span className="font-semibold text-on-surface ">
                  {formatPeso(listing.price)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 text-body-md">
                <span className="text-on-surface-variant ">Reservation fee</span>
                <span className="font-bold text-primary ">
                  {formatPeso(RESERVATION_FEE)}
                </span>
              </div>
              <p className="mt-2 text-label-sm leading-relaxed text-on-surface-variant ">
                The fee is credited toward the purchase price and refundable within 7 days.
              </p>
            </div>

            <p className="mt-5 text-label-md font-bold uppercase  text-on-surface-variant ">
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
                        ? 'border-primary/35 bg-primary-container '
                        : 'border-outline-variant hover:border-outline-variant ',
                    )}
                    key={option.value}
                    onClick={() => setMethod(option.value)}
                    type="button"
                  >
                    <span
                      className={cn(
 'grid size-9 shrink-0 place-items-center rounded-full',
                        selected
                          ? 'bg-primary text-on-primary '
                          : 'bg-surface-container text-on-surface-variant ',
                      )}
                    >
                      <Icon className="size-4" strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-body-md font-bold text-on-surface ">
                        {option.label}
                      </span>
                      <span className="mt-0.5 block text-label-sm text-on-surface-variant ">
                        {option.note}
                      </span>
                    </span>
                    <span
                      className={cn(
 'grid size-5 shrink-0 place-items-center rounded-full border',
                        selected
                          ? 'border-primary bg-primary text-on-primary '
                          : 'border-outline-variant ',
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
            <div className="overflow-hidden rounded-2xl border border-outline-variant ">
              {[
                ['Parcel', listing.title],
                ['Buyer', contact.name.trim()],
                ['Email', contact.email.trim()],
                ['Mobile', contact.phone.trim()],
                ['Payment method', methodLabel],
                ['Reservation fee', `${formatPeso(RESERVATION_FEE)} · payable now`],
              ].map(([label, value]) => (
                <div
                  className="flex items-start justify-between gap-4 border-b border-outline-variant px-4 py-2.5 text-body-md last:border-b-0 "
                  key={label}
                >
                  <span className="shrink-0 text-on-surface-variant ">{label}</span>
                  <span className="min-w-0 text-right font-semibold text-on-surface ">
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl border border-outline-variant bg-surface-container/60 px-3.5 py-2.5 text-label-sm text-on-surface-variant ">
              <CalendarClock className="size-3.5 shrink-0 text-primary " strokeWidth={1.9} />
              The parcel is held for 30 days while documents are checked.
            </div>

            <label className="mt-4 flex items-start gap-2.5 text-label-md leading-relaxed text-on-surface-variant ">
              <input
                checked={agreed}
                className="mt-0.5 size-4 shrink-0 accent-primary "
                onChange={(event) => setAgreed(event.target.checked)}
                type="checkbox"
              />
              <span>
                I understand no payment is processed here — the reservation fee is arranged with
                the listing&apos;s advisor.
              </span>
            </label>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-outline-variant pt-5  sm:flex-row sm:justify-between">
          {step > 1 ? (
            <Button
              disabled={submitting}
              onClick={() => setStep((current) => current - 1)}
              type="button"
              variant="ghost"
            >
              <ArrowLeft className="size-3.5" strokeWidth={2} />
              Back
            </Button>
          ) : (
            <Button disabled={submitting} onClick={onClose} type="button" variant="ghost">
              Cancel
            </Button>
          )}
          {step < 3 ? (
            <Button disabled={step === 1 && !detailsReady} type="submit">
              Continue
              <ArrowRight className="size-3.5" strokeWidth={2} />
            </Button>
          ) : (
            <Button disabled={!agreed || submitting} type="submit">
              <ShieldCheck className="size-3.5" strokeWidth={2} />
              {submitting
                ? 'Creating reservation...'
                : `Confirm reservation · ${formatPeso(RESERVATION_FEE)}`}
            </Button>
          )}
        </div>

        <p className="mt-3 text-center text-label-sm leading-relaxed text-on-surface-variant ">
          Your reservation is saved to your account and the parcel is held for 30 days. No payment
          is processed here.
        </p>
      </form>
    </Modal>
  );
}
