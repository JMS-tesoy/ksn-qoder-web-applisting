import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { TIME_SLOTS, formatViewingDate, formatViewingTime, getAvailableSlots } from '../lib/schedule';
import { cn, formatArea, formatPeso } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationsContext';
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
  const { showToast } = useToast();
  const { pushNotification } = useNotifications();
  const { user } = useAuth();
  const { addViewing, rescheduleViewing } = useViewings();
  const [step, setStep] = useState<Step>(1);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [contact, setContact] = useState(initialContact);
  const [confirmed, setConfirmed] = useState<Viewing | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const agentFirstName = listing.agent.name.split(' ')[0];

  useEffect(() => {
    if (!open) return;

    const date = existing?.dateKey ?? '';
    const slots = date ? getAvailableSlots(date) : [];

    setStep(1);
    setConfirmed(null);
    setSelectedDate(date);
    setSelectedTime(existing && slots.includes(existing.time) ? existing.time : '');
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
    () => (selectedDate ? getAvailableSlots(selectedDate) : []),
    [selectedDate],
  );
  const canContinue = Boolean(selectedDate && selectedTime);

  const handleDateSelect = (dateKey: string) => {
    setSelectedDate(dateKey);
    if (!getAvailableSlots(dateKey).includes(selectedTime)) setSelectedTime('');
  };

  const updateContact = (field: keyof typeof contact, value: string) => {
    setContact((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedDate || !selectedTime) return;

    const request: ViewingRequest = {
      dateKey: selectedDate,
      time: selectedTime,
      contactName: contact.name.trim(),
      contactEmail: contact.email.trim(),
      contactPhone: contact.phone.trim(),
      note: contact.note.trim(),
    };

    if (existing) {
      rescheduleViewing(existing.id, request);
      setConfirmed({ ...existing, ...request, status: 'requested' });
      showToast('New viewing time requested. Your advisor will reconfirm.');
    } else {
      const viewing = addViewing({ listingId: listing.id, ...request });
      setConfirmed(viewing);
      showToast('Viewing requested. Your advisor will confirm shortly.');
    }

    pushNotification({
      type: 'visit',
      title: existing ? 'Viewing time updated' : 'Viewing requested',
      body: `${listing.title} — ${formatViewingDate(selectedDate)} at ${formatViewingTime(
        selectedTime,
      )}. We will confirm shortly.`,
      href: '/visits',
    });

    setStep(3);
  };

  const handleCopyReference = () => {
    if (!confirmed) return;

    if (!navigator.clipboard) {
      showToast(`Reference: ${confirmed.reference}`, 'info');
      return;
    }

    navigator.clipboard
      .writeText(confirmed.reference)
      .then(() => showToast('Viewing reference copied.'))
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
    ? `Pick a day that works better. ${agentFirstName} will reconfirm the updated slot.`
    : `Choose a day and time that suits you. ${agentFirstName} will meet you on site and walk the boundaries with you.`;

  return (
    <Modal
      className="sm:max-w-[800px]"
      label={`Schedule a viewing for ${listing.title}`}
      onClose={onClose}
      open={open}
    >
      <div className="p-6 sm:p-8" ref={contentRef}>
        {step < 3 && (
          <>
            <div className="pr-9">
              <p className="eyebrow text-moss dark:text-sage">
                {existing ? 'Reschedule viewing' : 'Private viewing'}
              </p>
              <h2 className="mt-3 font-display text-[2.1rem] leading-[1.02] tracking-[-0.04em] text-ink dark:text-canvas">
                {step === 1 ? heading : 'Who should we expect?'}
              </h2>
              <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-ink/50 dark:text-canvas/45">
                {step === 1
                  ? intro
                  : 'Your advisor will use these details to confirm the viewing and share directions.'}
              </p>
            </div>

            <StepProgress step={step} />

            <div className="mt-5 flex items-center gap-3 rounded-[1.15rem] border border-ink/[0.07] bg-white p-2.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
              <div className="h-[58px] w-[76px] shrink-0 overflow-hidden rounded-lg">
                <PropertyImage alt="" src={listing.images[0]} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[15px] font-medium tracking-[-0.015em] text-ink dark:text-canvas">
                  {listing.title}
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[9.5px] text-ink/40 dark:text-canvas/35">
                  <MapPin className="size-2.5" />
                  {listing.barangay}, {listing.city}
                </p>
                <p className="mt-1 text-[11px] font-bold text-forest dark:text-sun">
                  {formatPeso(listing.price)}
                  <span className="ml-1.5 font-medium text-ink/30 dark:text-canvas/30">
                    · {formatArea(listing.areaSqm)}
                  </span>
                </p>
              </div>
              <img
                alt={listing.agent.name}
                className="mr-1 size-9 rounded-full border-2 border-white object-cover dark:border-night-raised"
                src={listing.agent.avatar}
              />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="mt-6 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
              <ViewingCalendar onSelect={handleDateSelect} selectedDate={selectedDate} />

              <div>
                {selectedDate ? (
                  <>
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className="eyebrow text-moss dark:text-sage">Available times</p>
                        <p className="mt-1.5 text-[12px] font-semibold text-ink dark:text-canvas">
                          {formatViewingDate(selectedDate)}
                        </p>
                      </div>
                      <p className="text-[9.5px] font-medium text-ink/30 dark:text-canvas/25">
                        PHT
                      </p>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {TIME_SLOTS.map((slot) => {
                        const available = slots.includes(slot.value);
                        const selected = selectedTime === slot.value;

                        return (
                          <button
                            aria-pressed={selected}
                            className={cn(
                              'flex min-h-[58px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest disabled:cursor-not-allowed dark:focus-visible:ring-sun',
                              selected
                                ? 'border-forest bg-forest text-white shadow-sm dark:border-sun dark:bg-sun dark:text-forest-950'
                                : available
                                  ? 'border-ink/10 bg-white text-ink hover:border-forest/35 hover:bg-forest/[0.035] dark:border-white/10 dark:bg-white/[0.025] dark:text-canvas dark:hover:border-sun/30 dark:hover:bg-white/[0.05]'
                                  : 'border-ink/[0.05] bg-ink/[0.02] text-ink/25 dark:border-white/[0.05] dark:bg-white/[0.015] dark:text-canvas/20',
                            )}
                            disabled={!available}
                            key={slot.value}
                            onClick={() => setSelectedTime(slot.value)}
                            type="button"
                          >
                            <span className="text-[12px] font-bold">{slot.label}</span>
                            <span
                              className={cn(
                                'mt-0.5 text-[8.5px] font-bold uppercase tracking-[0.12em]',
                                selected
                                  ? 'text-white/60 dark:text-forest-950/60'
                                  : available
                                    ? 'text-ink/30 dark:text-canvas/25'
                                    : 'text-ink/15 dark:text-canvas/10',
                              )}
                            >
                              {selected ? 'Selected' : available ? 'Available' : 'Taken'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <p className="mt-4 rounded-xl bg-canvas p-3 text-[10px] leading-relaxed text-ink/40 dark:bg-white/[0.03] dark:text-canvas/35">
                      All times are Philippine time. Some slots are already held by other viewings.
                    </p>
                  </>
                ) : (
                  <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-[1.35rem] border border-dashed border-ink/15 bg-canvas/40 p-6 text-center dark:border-white/10 dark:bg-white/[0.015]">
                    <span className="grid size-12 place-items-center rounded-full bg-forest/[0.06] text-forest dark:bg-sun/10 dark:text-sun">
                      <CalendarDays className="size-5" strokeWidth={1.7} />
                    </span>
                    <p className="mt-4 font-display text-[1.25rem] leading-tight tracking-[-0.025em] text-ink dark:text-canvas">
                      Pick a day to see times.
                    </p>
                    <p className="mt-2 max-w-[220px] text-[11px] leading-relaxed text-ink/40 dark:text-canvas/35">
                      Advisors walk land Monday to Saturday, 9am to 5pm.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-ink/[0.06] pt-5 dark:border-white/[0.06] sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[10px] leading-relaxed text-ink/35 dark:text-canvas/30">
                  <ShieldCheck className="size-3 shrink-0" />
                  No obligation. Your details are shared only with your advisor.
                </p>
                <p
                  className={cn(
                    'mt-1.5 text-[10.5px] font-semibold',
                    canContinue ? 'text-forest dark:text-sun' : 'text-ink/30 dark:text-canvas/25',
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
            <div className="mt-5 rounded-[1.15rem] border border-forest/15 bg-forest/[0.035] p-4 dark:border-sun/15 dark:bg-sun/[0.05]">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-forest shadow-sm dark:bg-night-raised dark:text-sun">
                  <CalendarDays className="size-4" strokeWidth={1.8} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="eyebrow text-moss dark:text-sage">Your slot</p>
                  <p className="mt-1.5 font-display text-[1.15rem] leading-tight tracking-[-0.02em] text-ink dark:text-canvas">
                    {formatViewingDate(selectedDate)}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-ink/45 dark:text-canvas/40">
                    {formatViewingTime(selectedTime)} · {listing.city}
                  </p>
                </div>
                <button
                  className="shrink-0 rounded-full border border-ink/10 bg-white px-3 py-1.5 text-[10px] font-semibold text-ink/55 transition hover:border-forest/25 hover:text-forest dark:border-white/10 dark:bg-white/[0.04] dark:text-canvas/50 dark:hover:border-sun/25 dark:hover:text-sun"
                  onClick={() => setStep(1)}
                  type="button"
                >
                  Change
                </button>
              </div>
            </div>

            <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
              {user && !existing && (
                <p className="flex items-center gap-2 rounded-xl bg-forest/[0.04] px-3 py-2 text-[9.5px] font-medium text-forest/70 dark:bg-sun/[0.05] dark:text-sun/70">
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
                  onChange={(event) => updateContact('phone', event.target.value)}
                  placeholder="+63 917 000 0000"
                  required
                  type="tel"
                  value={contact.phone}
                />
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

              <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <Button onClick={() => setStep(1)} variant="ghost">
                  <ArrowLeft className="size-4" strokeWidth={1.8} />
                  Back
                </Button>
                <Button size="lg" type="submit">
                  Confirm viewing
                  <ArrowRight className="size-4" strokeWidth={1.8} />
                </Button>
              </div>

              <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-[9.5px] leading-relaxed text-ink/30 dark:text-canvas/25">
                <ShieldCheck className="size-3" />
                No obligation. Your details are shared only with your advisor.
              </p>
            </form>
          </>
        )}

        {step === 3 && confirmed && (
          <div className="py-3 text-center">
            <StepProgress step={step} />

            <div className="mx-auto mt-7 grid size-16 place-items-center rounded-full bg-forest/[0.08] text-forest dark:bg-sun/10 dark:text-sun">
              <CalendarCheck2 className="size-8" strokeWidth={1.5} />
            </div>
            <p className="eyebrow mt-6 text-moss dark:text-sage">
              {existing ? 'Reschedule requested' : 'Request received'}
            </p>
            <h2 className="mx-auto mt-3 max-w-md font-display text-[2.1rem] leading-[1.02] tracking-[-0.04em] text-ink dark:text-canvas">
              {existing ? 'Your new time is requested.' : 'Your walk is requested.'}
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-ink/50 dark:text-canvas/45">
              {agentFirstName} will confirm this slot shortly. Keep the reference below for your
              records.
            </p>

            <div className="mt-5 flex justify-center">
              <ViewingStatusBadge status={confirmed.status} />
            </div>

            <button
              className="group mx-auto mt-5 flex w-full max-w-sm items-center justify-between gap-3 rounded-2xl border border-dashed border-ink/15 bg-canvas px-4 py-3 text-left transition hover:border-forest/30 dark:border-white/15 dark:bg-white/[0.025] dark:hover:border-sun/30"
              onClick={handleCopyReference}
              type="button"
            >
              <span>
                <span className="block text-[8.5px] font-bold uppercase tracking-[0.15em] text-ink/35 dark:text-canvas/30">
                  Viewing reference
                </span>
                <span className="mt-1 block font-display text-[1.2rem] tracking-[-0.02em] text-ink dark:text-canvas">
                  {confirmed.reference}
                </span>
              </span>
              <span className="grid size-8 place-items-center rounded-full border border-ink/10 text-ink/35 transition group-hover:border-forest/25 group-hover:text-forest dark:border-white/10 dark:text-canvas/30 dark:group-hover:border-sun/25 dark:group-hover:text-sun">
                <Copy className="size-3.5" strokeWidth={1.8} />
              </span>
            </button>

            <div className="mx-auto mt-5 max-w-sm rounded-[1.2rem] border border-ink/[0.07] bg-white p-4 text-left dark:border-white/[0.07] dark:bg-white/[0.03]">
              <div className="flex items-center gap-3">
                <div className="h-14 w-[72px] shrink-0 overflow-hidden rounded-lg">
                  <PropertyImage alt="" src={listing.images[0]} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-[14px] font-medium tracking-[-0.015em] text-ink dark:text-canvas">
                    {listing.title}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[9.5px] text-ink/40 dark:text-canvas/35">
                    <MapPin className="size-2.5" />
                    {listing.barangay}, {listing.city}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-ink/[0.06] pt-4 dark:border-white/[0.06]">
                <div>
                  <CalendarDays className="size-3.5 text-moss dark:text-sage" strokeWidth={1.8} />
                  <p className="mt-1.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
                    Date
                  </p>
                  <p className="mt-1 text-[10.5px] font-semibold leading-snug text-ink dark:text-canvas/85">
                    {formatViewingDate(confirmed.dateKey)}
                  </p>
                </div>
                <div>
                  <Clock3 className="size-3.5 text-moss dark:text-sage" strokeWidth={1.8} />
                  <p className="mt-1.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
                    Time
                  </p>
                  <p className="mt-1 text-[10.5px] font-semibold leading-snug text-ink dark:text-canvas/85">
                    {formatViewingTime(confirmed.time)} PHT
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2.5 border-t border-ink/[0.06] pt-3 dark:border-white/[0.06]">
                <img
                  alt=""
                  className="size-8 rounded-full object-cover"
                  src={listing.agent.avatar}
                />
                <div className="min-w-0">
                  <p className="truncate text-[10.5px] font-bold text-ink dark:text-canvas">
                    {listing.agent.name}
                  </p>
                  <p className="mt-0.5 text-[9px] text-ink/40 dark:text-canvas/35">
                    {listing.agent.phone}
                  </p>
                </div>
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

            <p className="mx-auto mt-4 max-w-sm text-[9.5px] leading-relaxed text-ink/30 dark:text-canvas/25">
              Saved for this session only. No request leaves this browser.
            </p>
            <button
              className="mt-3 text-[11px] font-semibold text-ink/40 underline-offset-4 transition hover:text-forest hover:underline dark:text-canvas/35 dark:hover:text-sun"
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
              step >= number ? 'bg-forest dark:bg-sun' : 'bg-ink/10 dark:bg-white/10',
            )}
          />
          <p
            className={cn(
              'mt-1.5 text-[9px] font-bold uppercase tracking-[0.12em]',
              step >= number
                ? 'text-forest dark:text-sun'
                : 'text-ink/25 dark:text-canvas/20',
            )}
          >
            {label}
          </p>
        </div>
      ))}
    </div>
  );
}
