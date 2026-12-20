import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  CalendarPlus,
  Clock3,
  Copy,
  MapPin,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type { Listing, Viewing } from '../types';
import { downloadViewingInvite } from '../lib/invite';
import { TIME_SLOTS, formatViewingDate, formatViewingTime } from '../lib/schedule';
import { normalizePhone, PHONE_HINT, phoneError } from '../lib/phone';
import { useListingAvailability } from '../lib/useListingAvailability';
import { cn, formatArea, formatPeso, listingLocation } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useViewings, type ViewingRequest } from '../context/ViewingsContext';
import { Button } from './Button';
import { fieldClass, labelClass, textareaClass } from './FormStyles';
import { Modal } from './Modal';
import { PropertyImage } from './PropertyImage';
import { ViewingCalendar } from './ViewingCalendar';
import { ViewingStatusBadge } from './ViewingStatusBadge';

interface ViewingSchedulerModalProps {
  listing: Listing;
  open: boolean;
  onClose: () => void;
  existing?: Viewing;
}

const STEPS = [
  { number: 1, label: 'Date & time' },
  { number: 2, label: 'Your details' },
  { number: 3, label: 'Request sent' },
] as const;

type Step = (typeof STEPS)[number]['number'];

const initialContact = { name: '', email: '', phone: '', note: '' };

export function ViewingSchedulerModal({
  listing,
  open,
  onClose,
  existing,
}: ViewingSchedulerModalProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const { user } = useAuth();
  const { addViewing, rescheduleViewing } = useViewings();
  const [step, setStep] = useState<Step>(1);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [contact, setContact] = useState(initialContact);
  const [confirmed, setConfirmed] = useState<Viewing | null>(null);
  const [contactError, setContactError] = useState('');
  const [busy, setBusy] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const availability = useListingAvailability(listing.id, open);



  useEffect(() => {
    if (!open) return;

    const date = existing?.dateKey ?? '';

    setStep(1);
    setConfirmed(null);
    setContactError('');
    setBusy(false);
    setSelectedDate(date);
    setSelectedTime(existing?.time ?? '');
    setContact({
      name: existing?.contactName ?? user?.name ?? '',
      email: existing?.contactEmail ?? user?.email ?? '',
      phone: existing?.contactPhone ?? user?.phone ?? '',
      note: existing?.note ?? '',
    });
  }, [open, listing.id, existing?.id, user?.id, user?.name, user?.email, user?.phone]);

  useEffect(() => {
    const scrollParent = contentRef.current?.closest<HTMLElement>('.overflow-y-auto');
    scrollParent?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const slots = useMemo(
    () => (selectedDate ? availability.slotsByDate[selectedDate] ?? [] : []),
    [selectedDate, availability.slotsByDate],
  );
  const isCurrentSlot = (dateKey: string, time: string) =>
    Boolean(existing && existing.dateKey === dateKey && existing.time === time);
  const canContinue = Boolean(selectedDate && selectedTime);

  const handleDateSelect = (dateKey: string) => {
    setSelectedDate(dateKey);
    const daySlots = availability.slotsByDate[dateKey] ?? [];
    if (!daySlots.includes(selectedTime) && !isCurrentSlot(dateKey, selectedTime)) {
      setSelectedTime('');
    }
  };

  const updateContact = (field: keyof typeof contact, value: string) => {
    setContact((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedDate || !selectedTime) return;
    if (!user) {
      showToast('Sign in to request a visit.', 'info');
      const from = `${location.pathname}${location.search}`;
      onClose();
      navigate('/login', { state: { from: from.startsWith('/') ? from : '/listings' } });
      return;
    }

    const phoneProblem = phoneError(contact.phone);
    if (phoneProblem) {
      setContactError(phoneProblem);
      return;
    }
    setContactError('');

    const request: ViewingRequest = {
      dateKey: selectedDate,
      time: selectedTime,
      contactName: contact.name.trim(),
      contactEmail: contact.email.trim(),
      contactPhone: normalizePhone(contact.phone) ?? contact.phone.trim(),
      note: contact.note.trim(),
    };

    setBusy(true);
    try {
      if (existing) {
        const updated = await rescheduleViewing(existing.id, request);
        setConfirmed(updated);
        showToast('Visit time updated. Your advisor will see the new request.');
      } else {
        const viewing = await addViewing({ listingId: listing.id, ...request });
        setConfirmed(viewing);
        showToast('Visit requested. Your advisor will confirm the time shortly.');
      }
      availability.reload();
      setStep(3);
    } catch (submitError) {
      showToast(
        submitError instanceof Error ? submitError.message : 'Unable to save your visit.',
        'info',
      );
      availability.reload();
    } finally {
      setBusy(false);
    }
  };

  const handleCopyReference = () => {
    if (!confirmed) return;

    if (!navigator.clipboard) {
      showToast(`Reference: ${confirmed.reference}`, 'info');
      return;
    }

    navigator.clipboard
      .writeText(confirmed.reference)
      .then(() => showToast('Visit reference copied.'))
      .catch(() => showToast('Could not copy the reference.', 'info'));
  };

  const handleDownloadInvite = () => {
    if (!confirmed) return;
    downloadViewingInvite(listing, confirmed);
    showToast('Calendar invite downloaded.');
  };

  const handleViewVisits = () => {
    onClose();
    navigate('/visits');
  };

  const heading = existing ? 'Choose a new time.' : 'See it for yourself.';
  const intro = existing
    ? 'Pick a day that works better. Your advisor will see the updated request.'
    : 'Choose a day and time that suits you. Your advisor will meet you on site and walk the boundaries.';

  return (
    <Modal
      className="sm:max-w-[800px]"
      label={`Schedule a visit for ${listing.title}`}
      onClose={onClose}
      open={open}
    >
      <div className="p-6 sm:p-8" ref={contentRef}>
        {step < 3 && (
          <>
            <div className="pr-9">
              <p className="eyebrow text-on-surface-variant ">
                {existing ? 'Reschedule visit' : 'Private visit'}
              </p>
              <h2 className="mt-3 font-display text-headline-lg   text-on-surface ">
                {step === 1 ? heading : 'Who should we expect?'}
              </h2>
              <p className="mt-3 max-w-xl text-body-md leading-relaxed text-on-surface-variant ">
                {step === 1
                  ? intro
                  : 'In a real visit, your advisor would use these details to confirm the visit and share directions.'}
              </p>
            </div>

            <StepProgress step={step} />

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-low p-2.5 ">
              <div className="h-[58px] w-[76px] shrink-0 overflow-hidden rounded-lg">
                <PropertyImage alt="" sizes="76px" src={listing.images[0]} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-label-lg font-medium  text-on-surface ">
                  {listing.title}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-label-sm text-on-surface-variant ">
                  <MapPin className="size-2.5" />
                  {listingLocation(listing)}
                </p>
                <p className="mt-1 text-body-md font-bold text-primary ">
                  {formatPeso(listing.price)}
                  <span className="ml-1.5 font-medium text-on-surface-variant ">
                    · {formatArea(listing.areaSqm)}
                  </span>
                </p>
              </div>
              {listing.agent && (
                <img
                  alt={listing.agent.name}
                  className="mr-1 size-9 rounded-full border-2 border-white object-cover "
                  src={listing.agent.avatar}
                />
              )}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="mt-6 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
              <ViewingCalendar
                loading={availability.loading}
                onSelect={handleDateSelect}
                selectedDate={selectedDate}
                slotsByDate={availability.slotsByDate}
              />

              <div>
                {selectedDate ? (
                  <>
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className="eyebrow text-on-surface-variant ">Available times</p>
                        <p className="mt-1.5 text-body-md font-semibold text-on-surface ">
                          {formatViewingDate(selectedDate)}
                        </p>
                      </div>
                      <p className="text-label-sm font-medium text-on-surface-variant ">
                        PHT
                      </p>
                    </div>

                    {availability.error ? (
                      <div className="mt-3 rounded-xl bg-error-container p-3 text-label-md font-semibold text-on-error-container">
                        <p>{availability.error}</p>
                        <button
                          className="mt-2 underline underline-offset-4"
                          onClick={availability.reload}
                          type="button"
                        >
                          Try again
                        </button>
                      </div>
                    ) : availability.loading ? (
                      <p className="mt-3 rounded-xl bg-surface-container p-3 text-label-md text-on-surface-variant">
                        Checking live availability…
                      </p>
                    ) : (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {TIME_SLOTS.map((slot) => {
                        const current = isCurrentSlot(selectedDate, slot.value);
                        const available = slots.includes(slot.value) || current;
                        const selected = selectedTime === slot.value;

                        return (
                          <button
                            aria-pressed={selected}
                            className={cn(
 'flex min-h-[58px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed ',
                              selected
                                ? 'border-primary bg-primary text-on-primary '
                                : available
                                  ? 'border-outline-variant bg-surface-low text-on-surface hover:border-primary/35 hover:bg-primary-container '
                                  : 'border-outline-variant bg-surface-container text-on-surface-variant ',
                            )}
                            disabled={!available}
                            key={slot.value}
                            onClick={() => setSelectedTime(slot.value)}
                            type="button"
                          >
                            <span className="text-body-md font-bold">{slot.label}</span>
                            <span
                              className={cn(
 'mt-0.5 text-label-sm font-bold uppercase ',
                                selected
                                  ? 'text-white/60 '
                                  : available
                                    ? 'text-on-surface-variant '
                                    : 'text-on-surface/15 ',
                              )}
                            >
                              {selected
                                ? 'Selected'
                                : current
                                  ? 'Current slot'
                                  : available
                                    ? 'Available'
                                    : 'Taken'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    )}

                    <p className="mt-4 rounded-xl bg-surface-container p-3 text-label-md leading-relaxed text-on-surface-variant ">
                      All times are Philippine time. Availability updates as other visits are booked.
                    </p>
                  </>
                ) : (
                  <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-3xl border border-dashed border-outline-variant bg-surface-container/40 p-6 text-center ">
                    <span className="grid size-12 place-items-center rounded-full bg-primary-container text-primary ">
                      <CalendarDays className="size-5" strokeWidth={1.7} />
                    </span>
                    <p className="mt-4 font-display text-headline-sm leading-tight  text-on-surface ">
                      Pick a day to see times.
                    </p>
                    <p className="mt-2 max-w-[220px] text-body-md leading-relaxed text-on-surface-variant ">
                      Advisors walk land Monday to Saturday, 9am to 5pm.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-outline-variant pt-5  sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-label-md leading-relaxed text-on-surface-variant ">
                  <ShieldCheck className="size-3 shrink-0" />
                  Your request is sent to the listing&apos;s advisor. Visits are confirmed by the advisor.
                </p>
                <p
                  className={cn(
 'mt-1.5 text-label-md font-semibold',
                    canContinue ? 'text-primary ' : 'text-on-surface-variant ',
                  )}
                >
                  {canContinue
                    ? `${formatViewingDate(selectedDate)} · ${formatViewingTime(selectedTime)}`
                    : 'Pick a day and time to continue.'}
                </p>
              </div>
              <Button
                className="shrink-0 sm:min-w-[180px]"
                disabled={!canContinue}
                onClick={() => setStep(2)}
                size="lg"
              >
                Continue
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="mt-5 rounded-xl border border-primary/15 bg-primary-container p-4 ">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-low text-primary ">
                  <CalendarDays className="size-4" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="eyebrow text-on-surface-variant ">Your slot</p>
                  <p className="mt-1.5 font-display text-title-md leading-tight  text-on-surface ">
                    {formatViewingDate(selectedDate)}
                  </p>
                  <p className="mt-0.5 text-body-md font-medium text-on-surface-variant ">
                    {formatViewingTime(selectedTime)} · {listing.city}
                  </p>
                </div>
                <button
                  className="shrink-0 rounded-full border border-outline-variant bg-surface-low px-3 py-1.5 text-label-md font-semibold text-on-surface-variant transition hover:border-primary/30 hover:text-primary "
                  onClick={() => setStep(1)}
                  type="button"
                >
                  Change
                </button>
              </div>
            </div>

            <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
              {user && !existing && (
                <p className="flex items-center gap-2 rounded-xl bg-primary-container px-3 py-2 text-label-sm font-medium text-primary/70 ">
                  <UserRound className="size-3.5 shrink-0" strokeWidth={1.8} />
                  Contact details filled from your KSN account. You can edit them here.
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="viewing-name">
                    Your name
                  </label>
                  <input
                    autoComplete="name"
                    className={fieldClass}
                    id="viewing-name"
                    onChange={(event) => updateContact('name', event.target.value)}
                    placeholder="Full name"
                    required
                    type="text"
                    value={contact.name}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="viewing-email">
                    Email
                  </label>
                  <input
                    autoComplete="email"
                    className={fieldClass}
                    id="viewing-email"
                    onChange={(event) => updateContact('email', event.target.value)}
                    placeholder="you@email.com"
                    required
                    type="email"
                    value={contact.email}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass} htmlFor="viewing-phone">
                  Mobile
                </label>
                <input
                  autoComplete="tel"
                  className={fieldClass}
                  id="viewing-phone"
                  inputMode="tel"
                  onChange={(event) => {
                    updateContact('phone', event.target.value);
                    if (contactError) setContactError('');
                  }}
                  placeholder={PHONE_HINT}
                  required
                  type="tel"
                  value={contact.phone}
                />
                {contactError ? (
                  <p className="mt-1.5 text-label-sm font-semibold text-error" role="alert">
                    {contactError}
                  </p>
                ) : null}
              </div>

              <div>
                <label className={labelClass} htmlFor="viewing-note">
                  Anything to prepare? <span className="font-medium normal-case tracking-normal">(optional)</span>
                </label>
                <textarea
                  className={textareaClass}
                  id="viewing-note"
                  onChange={(event) => updateContact('note', event.target.value)}
                  placeholder="Who is coming, questions, access needs…"
                  value={contact.note}
                />
              </div>

              {!user && (
                <p className="rounded-xl bg-surface-container px-3 py-2 text-label-sm font-medium text-on-surface-variant">
                  You&apos;ll be asked to sign in before sending your request.
                </p>
              )}

              <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <Button disabled={busy} onClick={() => setStep(1)} variant="ghost">
                  <ArrowLeft className="size-4" strokeWidth={1.8} />
                  Back
                </Button>
                <Button disabled={busy} size="lg" type="submit">
                  {busy ? 'Sending request…' : existing ? 'Request new time' : 'Request visit'}
                  <ArrowRight className="size-4" strokeWidth={1.8} />
                </Button>
              </div>

              <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-label-sm leading-relaxed text-on-surface-variant ">
                <ShieldCheck className="size-3" />
                No obligation. Your details are shared only with your KSN advisor.
              </p>
            </form>
          </>
        )}

        {step === 3 && confirmed && (
          <div className="py-3 text-center">
            <StepProgress step={step} />

            <div className="mx-auto mt-7 grid size-16 place-items-center rounded-full bg-primary-container text-primary ">
              <CalendarCheck2 className="size-8" strokeWidth={1.5} />
            </div>
            <p className="eyebrow mt-6 text-on-surface-variant ">
              {existing ? 'Reschedule requested' : 'Request received'}
            </p>
            <h2 className="mx-auto mt-3 max-w-md font-display text-headline-lg   text-on-surface ">
              {existing ? 'Your new time is requested.' : 'Your walk is requested.'}
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-body-md leading-relaxed text-on-surface-variant ">
              Your request is with your KSN advisor. They will confirm the time shortly. Keep the
              reference below for your records.
            </p>

            <div className="mt-5 flex justify-center">
              <ViewingStatusBadge status={confirmed.status} />
            </div>

            <button
              className="group mx-auto mt-5 flex w-full max-w-sm items-center justify-between gap-3 rounded-2xl border border-dashed border-outline-variant bg-surface-container px-4 py-3 text-left transition hover:border-primary/30 "
              onClick={handleCopyReference}
              type="button"
            >
              <span>
                <span className="block text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Visit reference
                </span>
                <span className="mt-1 block font-display text-headline-sm  text-on-surface ">
                  {confirmed.reference}
                </span>
              </span>
              <span className="grid size-8 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition group-hover:border-primary/30 group-hover:text-primary ">
                <Copy className="size-3.5" strokeWidth={1.8} />
              </span>
            </button>

            <div className="mx-auto mt-5 max-w-sm rounded-2xl border border-outline-variant bg-surface-low p-4 text-left ">
              <div className="flex items-center gap-3">
                <div className="h-14 w-[72px] shrink-0 overflow-hidden rounded-lg">
                  <PropertyImage alt="" sizes="72px" src={listing.images[0]} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-body-md font-medium  text-on-surface ">
                    {listing.title}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-label-sm text-on-surface-variant ">
                    <MapPin className="size-2.5" />
                    {listingLocation(listing)}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-outline-variant pt-4 ">
                <div>
                  <CalendarDays className="size-3.5 text-on-surface-variant " strokeWidth={1.8} />
                  <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                    Date
                  </p>
                  <p className="mt-1 text-label-md font-semibold leading-snug text-on-surface ">
                    {formatViewingDate(confirmed.dateKey)}
                  </p>
                </div>
                <div>
                  <Clock3 className="size-3.5 text-on-surface-variant " strokeWidth={1.8} />
                  <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                    Time
                  </p>
                  <p className="mt-1 text-label-md font-semibold leading-snug text-on-surface ">
                    {formatViewingTime(confirmed.time)} PHT
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2.5 border-t border-outline-variant pt-3 ">
                {listing.agent ? (
                  <>
                    <img
                      alt=""
                      className="size-8 rounded-full object-cover"
                      src={listing.agent.avatar}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-label-md font-bold text-on-surface ">
                        {listing.agent.name}
                      </p>
                      <p className="mt-0.5 text-label-sm text-on-surface-variant ">
                        {listing.agent.phone}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="min-w-0">
                    <p className="truncate text-label-md font-bold text-on-surface ">
                      KSN advisory desk
                    </p>
                    <p className="mt-0.5 text-label-sm text-on-surface-variant ">
                      An advisor is assigned after your request
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mx-auto mt-5 grid max-w-sm gap-2 sm:grid-cols-2">
              <Button onClick={handleViewVisits} size="lg">
                View my visits
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Button>
              <Button onClick={handleDownloadInvite} size="lg" variant="outline">
                <CalendarPlus className="size-4" strokeWidth={1.8} />
                Add to calendar
              </Button>
            </div>

            <p className="mx-auto mt-4 max-w-sm text-label-sm leading-relaxed text-on-surface-variant ">
              Your visit request is saved to your account. Your advisor will confirm it in KSN.
            </p>
            <button
              className="mt-3 text-body-md font-semibold text-on-surface-variant underline-offset-4 transition hover:text-primary hover:underline "
              onClick={onClose}
              type="button"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}

function StepProgress({ step }: { step: Step }) {
  return (
    <div aria-label={`Step ${step} of 3`} className="mt-5 grid grid-cols-3 gap-2">
      {STEPS.map(({ number, label }) => (
        <div key={number}>
          <div
            className={cn(
 'h-1 rounded-full transition-colors',
              step >= number ? 'bg-primary ' : 'bg-surface-container ',
            )}
          />
          <p
            className={cn(
 'mt-1.5 text-label-sm font-bold uppercase ',
              step >= number
                ? 'text-primary '
                : 'text-on-surface-variant ',
            )}
          >
            {label}
          </p>
        </div>
      ))}
    </div>
  );
}
