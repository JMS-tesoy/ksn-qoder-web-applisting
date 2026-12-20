import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  Clock3,
  FileText,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type {
  AgentApplication,
  AgentApplicationStatus,
  PropertyType,
  UserProfile,
} from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../lib/usePageTitle';
import {
  AGENT_APPLICATION_EVENT_LABELS,
  AGENT_APPLICATION_STATUS_META,
  AGENT_SPECIALTY_OPTIONS,
  agentApplicationErrorMessage,
  fetchMyAgentApplication,
  formatApplicationTimestamp,
  submitAgentApplication,
} from '../lib/agentApplications';
import { cn } from '../lib/utils';
import { normalizePhone, phoneError } from '../lib/phone';
import { Button, buttonStyles } from '../components/Button';
import { fieldClass, iconFieldClass, labelClass, textareaClass } from '../components/FormStyles';
import { TopographicLines } from '../components/TopographicLines';

interface FormState {
  fullName: string;
  phone: string;
  serviceArea: string;
  agencyName: string;
  licenseNumber: string;
  experienceYears: string;
  specialties: PropertyType[];
  motivation: string;
}

const STATUS_ICONS: Record<AgentApplicationStatus, LucideIcon> = {
  pending: Clock3,
  active: BadgeCheck,
  rejected: ShieldAlert,
  suspended: ShieldAlert,
  revoked: ShieldAlert,
};

const STATUS_HEADINGS: Record<AgentApplicationStatus, string> = {
  pending: 'Your application is in review.',
  active: 'Your advisor workspace is ready.',
  rejected: 'Let’s refine your application.',
  suspended: 'Your agent access is paused.',
  revoked: 'Your agent access is closed.',
};

function emptyForm(user: UserProfile | null): FormState {
  return {
    fullName: user?.name ?? '',
    phone: user?.phone ?? '',
    serviceArea: user?.location ?? '',
    agencyName: '',
    licenseNumber: '',
    experienceYears: '0',
    specialties: [],
    motivation: '',
  };
}

function formFromApplication(application: AgentApplication): FormState {
  return {
    fullName: application.fullName,
    phone: application.phone,
    serviceArea: application.serviceArea,
    agencyName: application.agencyName,
    licenseNumber: application.licenseNumber,
    experienceYears: String(application.experienceYears),
    specialties: application.specialties,
    motivation: application.motivation,
  };
}

function StatusBadge({ status }: { status: AgentApplicationStatus }) {
  const meta = AGENT_APPLICATION_STATUS_META[status];
  const Icon = STATUS_ICONS[status];
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-label-sm font-bold uppercase',
        meta.className,
      )}
    >
      <Icon className="size-3" strokeWidth={2} />
      {meta.label}
    </span>
  );
}

function DetailItem({
  icon: Icon,
  label,
  value,
  wide,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <div className={cn('rounded-xl bg-surface/80 px-3.5 py-3', wide && 'sm:col-span-2')}>
      <div className="flex items-center gap-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
        <Icon className="size-3" strokeWidth={1.9} />
        {label}
      </div>
      <p className="mt-1.5 text-body-md font-semibold leading-relaxed text-on-surface">
        {value || <span className="font-medium text-on-surface-variant">Not provided</span>}
      </p>
    </div>
  );
}

export function AgentApplication() {
  usePageTitle('Become an agent');
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [application, setApplication] = useState<AgentApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState<FormState>(() => emptyForm(user));
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const userId = user?.id;

  useEffect(() => {
    if (!userId || !user) return;
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetchMyAgentApplication()
      .then((next) => {
        if (cancelled) return;
        setApplication(next);
        setForm(next ? formFromApplication(next) : emptyForm(user));
      })
      .catch((loadFailure) => {
        if (!cancelled) setLoadError(agentApplicationErrorMessage(loadFailure));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // Only reload when the signed-in account or retry marker changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, reloadKey]);

  if (!user) {
    return <Navigate replace state={{ from: '/become-agent' }} to="/login" />;
  }

  const status = application?.status ?? null;
  const meta = status ? AGENT_APPLICATION_STATUS_META[status] : null;
  const StatusIcon = status ? STATUS_ICONS[status] : FileText;
  const isReapply = status === 'rejected';
  const showForm = !loading && !loadError && (status === null || status === 'rejected');

  const handleSpecialty = (option: PropertyType) => {
    setForm((current) => ({
      ...current,
      specialties: current.specialties.includes(option)
        ? current.specialties.filter((item) => item !== option)
        : [...current.specialties, option],
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    const experienceYears = Number(form.experienceYears);
    if (form.fullName.trim().length < 2) {
      setError('Enter your full legal name.');
      return;
    }
    const phoneProblem = phoneError(form.phone);
    if (phoneProblem) {
      setError(phoneProblem);
      return;
    }
    if (form.serviceArea.trim().length < 2) {
      setError('Tell us where you work.');
      return;
    }
    if (!Number.isInteger(experienceYears) || experienceYears < 0 || experienceYears > 80) {
      setError('Years of experience must be a whole number between 0 and 80.');
      return;
    }
    if (form.specialties.length === 0) {
      setError('Choose at least one property specialty.');
      return;
    }
    if (form.motivation.trim().length < 20) {
      setError('Write at least 20 characters about why you want to join KSN.');
      return;
    }
    if (!consent) {
      setError('Confirm that these details are accurate before submitting.');
      return;
    }

    setBusy(true);
    try {
      const submitted = await submitAgentApplication({
        fullName: form.fullName,
        phone: normalizePhone(form.phone) ?? form.phone,
        serviceArea: form.serviceArea,
        agencyName: form.agencyName,
        licenseNumber: form.licenseNumber,
        experienceYears,
        specialties: form.specialties,
        motivation: form.motivation,
      });

      let next: AgentApplication = submitted;
      try {
        const fresh = await fetchMyAgentApplication();
        if (fresh) next = fresh;
      } catch {
        // Keep the RPC response if the follow-up read fails.
      }
      try {
        await refreshProfile();
      } catch {
        // The page status still reflects the server response.
      }

      setApplication(next);
      setForm(formFromApplication(next));
      setConsent(false);
      showToast(
        isReapply
          ? 'Application resubmitted. The review team will take another look.'
          : 'Application submitted. A KSN administrator will review it.',
      );
    } catch (submitError) {
      setError(agentApplicationErrorMessage(submitError));
    } finally {
      setBusy(false);
    }
  };

  const inputIconClass =
    'pointer-events-none absolute left-4 top-1/2 size-[15px] -translate-y-1/2 text-on-surface-variant';

  return (
    <>
      <section className="relative overflow-hidden border-b border-outline-variant bg-surface-container">
        <TopographicLines className="absolute -right-56 -top-64 h-[720px] w-[720px] text-primary/[0.04]" />
        <div className="container-wide relative pb-7 pt-4 sm:pb-10 sm:pt-9">
          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-2 text-label-md font-medium text-on-surface-variant lg:flex"
          >
            <Link className="transition hover:text-on-surface" to="/account">
              Your account
            </Link>
            <span aria-hidden="true" className="text-outline">
              /
            </span>
            <span aria-current="page">Become an agent</span>
          </nav>

          <div className="mt-0 max-w-3xl sm:mt-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="eyebrow text-on-surface-variant">Advisor applications</p>
              {status ? <StatusBadge status={status} /> : null}
            </div>
            <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
              {status && meta ? (
                STATUS_HEADINGS[status]
              ) : (
                <>
                  Build your practice <span className="italic text-on-surface-variant">on solid ground.</span>
                </>
              )}
            </h1>
            <p className="mt-3 max-w-2xl text-body-md leading-relaxed text-on-surface-variant">
              {meta
                ? meta.description
                : 'Tell us about your land experience and the areas you serve. A KSN administrator reviews every application before workspace access is activated.'}
            </p>
          </div>
        </div>
      </section>

      <div className="container-wide pb-12 pt-6 sm:pb-20 sm:pt-9">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
          <div className="min-w-0 space-y-5">
            {loading ? (
              <section className="surface flex items-center gap-3 rounded-2xl p-6">
                <LoaderCircle className="size-5 animate-spin text-primary" strokeWidth={1.9} />
                <div>
                  <p className="font-display text-headline-sm text-on-surface">
                    Loading your application…
                  </p>
                  <p className="mt-1 text-body-md text-on-surface-variant">
                    Checking your current advisor application status.
                  </p>
                </div>
              </section>
            ) : loadError ? (
              <section className="surface rounded-2xl p-6">
                <span className="grid size-11 place-items-center rounded-full bg-error-container text-on-error-container">
                  <ShieldAlert className="size-5" strokeWidth={1.8} />
                </span>
                <h2 className="mt-4 font-display text-headline-md text-on-surface">
                  We couldn&apos;t load your application.
                </h2>
                <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant">
                  {loadError}
                </p>
                <Button className="mt-4" onClick={() => setReloadKey((value) => value + 1)} variant="outline">
                  <RotateCcw className="size-3.5" strokeWidth={1.9} />
                  Try again
                </Button>
              </section>
            ) : (
              <>
                {application && status && meta ? (
                  <section className="surface overflow-hidden rounded-2xl">
                    <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                      <div className="flex items-start gap-3.5">
                        <span
                          className={cn(
                            'grid size-11 shrink-0 place-items-center rounded-full border',
                            meta.className,
                          )}
                        >
                          <StatusIcon className="size-5" strokeWidth={1.8} />
                        </span>
                        <div className="min-w-0">
                          <p className="eyebrow text-on-surface-variant">Application status</p>
                          <h2 className="mt-1.5 font-display text-headline-md leading-tight text-on-surface">
                            {meta.label}
                          </h2>
                          <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant">
                            {status === 'pending'
                              ? `Submitted ${formatApplicationTimestamp(application.submittedAt)}. You will be notified when an administrator completes the review.`
                              : status === 'active'
                                ? 'Your advisor account is approved and active. Use the workspace to manage inquiries, visits, and your parcel portfolio.'
                                : application.decisionNote
                                  ? application.decisionNote
                                  : meta.description}
                          </p>
                        </div>
                      </div>
                      {status === 'active' ? (
                        <Link className={buttonStyles('primary', 'md', 'shrink-0')} to="/agent">
                          Open agent workspace
                          <ArrowRight className="size-4" strokeWidth={1.8} />
                        </Link>
                      ) : null}
                    </div>
                    {status !== 'pending' && application.decisionNote && status !== 'rejected' ? (
                      <div className="border-t border-outline-variant bg-surface-container/50 px-5 py-3.5 text-label-md leading-relaxed text-on-surface-variant sm:px-6">
                        <span className="font-bold text-on-surface">Reviewer note:</span>{' '}
                        {application.decisionNote}
                      </div>
                    ) : null}
                  </section>
                ) : null}

                {showForm ? (
                  <section className="surface overflow-hidden rounded-2xl">
                    <div className="border-b border-outline-variant px-5 py-4 sm:px-6">
                      <p className="eyebrow text-on-surface-variant">
                        {isReapply ? 'Reapply after changes' : 'Advisor application'}
                      </p>
                      <h2 className="mt-1.5 font-display text-headline-md leading-none text-on-surface">
                        {isReapply ? 'Update your details' : 'Tell us about your practice'}
                      </h2>
                      <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant">
                        {isReapply
                          ? 'Use the reviewer note above and your previous answers below to prepare a stronger application.'
                          : 'All fields are required unless marked optional. We use this to review your fit for the KSN advisor workspace.'}
                      </p>
                    </div>

                    <form className="p-5 sm:p-6" onSubmit={handleSubmit}>
                      {isReapply && application?.decisionNote ? (
                        <div className="mb-5 rounded-xl border border-error/20 bg-error-container px-4 py-3 text-label-md leading-relaxed text-on-error-container">
                          <span className="font-bold">Reviewer feedback:</span>{' '}
                          {application.decisionNote}
                        </div>
                      ) : null}

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className={labelClass} htmlFor="application-name">
                            Full legal name
                          </label>
                          <div className="relative">
                            <UserRound className={inputIconClass} strokeWidth={1.8} />
                            <input
                              autoComplete="name"
                              className={iconFieldClass}
                              id="application-name"
                              maxLength={120}
                              onChange={(event) =>
                                setForm((current) => ({ ...current, fullName: event.target.value }))
                              }
                              required
                              type="text"
                              value={form.fullName}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass} htmlFor="application-email">
                            Account email
                          </label>
                          <div className="relative">
                            <Mail className={inputIconClass} strokeWidth={1.8} />
                            <input
                              className={cn(iconFieldClass, 'cursor-default text-on-surface-variant')}
                              id="application-email"
                              readOnly
                              type="email"
                              value={user.email}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass} htmlFor="application-phone">
                            Mobile number
                          </label>
                          <div className="relative">
                            <Phone className={inputIconClass} strokeWidth={1.8} />
                            <input
                              autoComplete="tel"
                              className={iconFieldClass}
                              id="application-phone"
                              maxLength={40}
                              onChange={(event) =>
                                setForm((current) => ({ ...current, phone: event.target.value }))
                              }
                              placeholder="+63 917 000 0000"
                              required
                              type="tel"
                              value={form.phone}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass} htmlFor="application-area">
                            Service area
                          </label>
                          <div className="relative">
                            <MapPin className={inputIconClass} strokeWidth={1.8} />
                            <input
                              className={iconFieldClass}
                              id="application-area"
                              maxLength={160}
                              onChange={(event) =>
                                setForm((current) => ({
                                  ...current,
                                  serviceArea: event.target.value,
                                }))
                              }
                              placeholder="City, province or island"
                              required
                              type="text"
                              value={form.serviceArea}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass} htmlFor="application-agency">
                            Agency or brokerage <span className="font-normal">(optional)</span>
                          </label>
                          <div className="relative">
                            <Building2 className={inputIconClass} strokeWidth={1.8} />
                            <input
                              className={iconFieldClass}
                              id="application-agency"
                              maxLength={160}
                              onChange={(event) =>
                                setForm((current) => ({
                                  ...current,
                                  agencyName: event.target.value,
                                }))
                              }
                              placeholder="Independent or firm name"
                              type="text"
                              value={form.agencyName}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass} htmlFor="application-license">
                            Licence or accreditation no. <span className="font-normal">(optional)</span>
                          </label>
                          <div className="relative">
                            <ShieldCheck className={inputIconClass} strokeWidth={1.8} />
                            <input
                              className={iconFieldClass}
                              id="application-license"
                              maxLength={80}
                              onChange={(event) =>
                                setForm((current) => ({
                                  ...current,
                                  licenseNumber: event.target.value,
                                }))
                              }
                              placeholder="PRC licence or broker accreditation"
                              type="text"
                              value={form.licenseNumber}
                            />
                          </div>
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass} htmlFor="application-experience">
                            Years of land or property experience
                          </label>
                          <div className="relative">
                            <BriefcaseBusiness className={inputIconClass} strokeWidth={1.8} />
                            <input
                              className={iconFieldClass}
                              id="application-experience"
                              max={80}
                              min={0}
                              onChange={(event) =>
                                setForm((current) => ({
                                  ...current,
                                  experienceYears: event.target.value,
                                }))
                              }
                              required
                              step={1}
                              type="number"
                              value={form.experienceYears}
                            />
                          </div>
                        </div>
                      </div>

                      <fieldset className="mt-6">
                        <legend className="mb-2 text-label-md text-on-surface-variant">
                          Property specialties
                        </legend>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {AGENT_SPECIALTY_OPTIONS.map((option) => {
                            const active = form.specialties.includes(option);
                            return (
                              <button
                                aria-pressed={active}
                                className={cn(
                                  'rounded-xl border px-3 py-2.5 text-left text-label-md font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                                  active
                                    ? 'border-primary bg-primary-container text-primary'
                                    : 'border-outline-variant bg-surface-low text-on-surface hover:border-primary/30',
                                )}
                                key={option}
                                onClick={() => handleSpecialty(option)}
                                type="button"
                              >
                                {option}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>

                      <div className="mt-6">
                        <label className={labelClass} htmlFor="application-motivation">
                          Why do you want to join KSN?
                        </label>
                        <textarea
                          className={textareaClass}
                          id="application-motivation"
                          maxLength={2000}
                          minLength={20}
                          onChange={(event) =>
                            setForm((current) => ({ ...current, motivation: event.target.value }))
                          }
                          placeholder="Describe your experience with land, the clients you serve, and how you work with buyers."
                          required
                          rows={5}
                          value={form.motivation}
                        />
                        <p className="mt-1.5 text-right text-label-sm text-on-surface-variant">
                          {form.motivation.trim().length} / 2000 characters
                        </p>
                      </div>

                      <label className="mt-5 flex items-start gap-2.5 rounded-xl bg-surface-container/70 p-3 text-label-md leading-relaxed text-on-surface-variant">
                        <input
                          checked={consent}
                          className="mt-0.5 size-4 shrink-0 rounded border-outline-variant accent-primary"
                          onChange={(event) => setConsent(event.target.checked)}
                          required
                          type="checkbox"
                        />
                        <span>
                          I confirm these details are accurate and understand a KSN administrator
                          will review them before any agent workspace access is activated.
                        </span>
                      </label>

                      {error ? (
                        <p
                          className="mt-4 rounded-xl border border-outline-variant bg-error-container px-3.5 py-2.5 text-label-md font-semibold text-on-error-container"
                          role="alert"
                        >
                          {error}
                        </p>
                      ) : null}

                      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
                        <Button disabled={busy} size="lg" type="submit">
                          {busy
                            ? isReapply
                              ? 'Resubmitting…'
                              : 'Submitting…'
                            : isReapply
                              ? 'Resubmit for review'
                              : 'Submit application'}
                          {busy ? (
                            <LoaderCircle className="size-4 animate-spin" strokeWidth={1.9} />
                          ) : (
                            <Send className="size-4" strokeWidth={1.8} />
                          )}
                        </Button>
                        <p className="text-label-md leading-relaxed text-on-surface-variant">
                          Submitting does not activate agent access.
                        </p>
                      </div>
                    </form>
                  </section>
                ) : null}

                {application && status ? (
                  <section className="surface overflow-hidden rounded-2xl">
                    <div className="border-b border-outline-variant px-5 py-4 sm:px-6">
                      <p className="eyebrow text-on-surface-variant">Submitted details</p>
                      <h2 className="mt-1.5 font-display text-headline-md leading-none text-on-surface">
                        Your application record
                      </h2>
                    </div>
                    <div className="grid gap-2.5 p-4 sm:grid-cols-2 sm:p-5">
                      <DetailItem icon={UserRound} label="Full name" value={application.fullName} />
                      <DetailItem icon={Mail} label="Email" value={application.email} />
                      <DetailItem icon={Phone} label="Mobile" value={application.phone} />
                      <DetailItem icon={MapPin} label="Service area" value={application.serviceArea} />
                      <DetailItem
                        icon={Building2}
                        label="Agency or brokerage"
                        value={application.agencyName}
                      />
                      <DetailItem
                        icon={ShieldCheck}
                        label="Licence or accreditation"
                        value={application.licenseNumber}
                      />
                      <DetailItem
                        icon={BriefcaseBusiness}
                        label="Experience"
                        value={`${application.experienceYears} ${
                          application.experienceYears === 1 ? 'year' : 'years'
                        }`}
                      />
                      <DetailItem
                        icon={BadgeCheck}
                        label="Specialties"
                        value={application.specialties.join(', ')}
                      />
                      <DetailItem
                        icon={FileText}
                        label="Motivation"
                        value={application.motivation}
                        wide
                      />
                    </div>
                    {application.events.length > 0 ? (
                      <div className="border-t border-outline-variant px-5 py-4 sm:px-6">
                        <p className="text-label-sm font-bold uppercase text-on-surface-variant">
                          Application history
                        </p>
                        <ol className="mt-3 space-y-3">
                          {application.events.map((event) => (
                            <li className="flex items-start gap-3" key={event.id}>
                              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                                  <p className="text-label-md font-bold text-on-surface">
                                    {AGENT_APPLICATION_EVENT_LABELS[event.action]}
                                  </p>
                                  <time
                                    className="text-label-sm text-on-surface-variant"
                                    dateTime={event.createdAt}
                                  >
                                    {formatApplicationTimestamp(event.createdAt)}
                                  </time>
                                </div>
                                {event.note ? (
                                  <p className="mt-1 text-label-md leading-relaxed text-on-surface-variant">
                                    {event.note}
                                  </p>
                                ) : null}
                              </div>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ) : null}
                  </section>
                ) : null}
              </>
            )}
          </div>

          <aside className="space-y-5">
            <section className="surface rounded-2xl p-5">
              <p className="eyebrow text-on-surface-variant">How review works</p>
              <h2 className="mt-1.5 font-display text-headline-md leading-tight text-on-surface">
                From application to workspace.
              </h2>
              <ol className="mt-4 space-y-4">
                {[
                  {
                    title: 'Submit your details',
                    body: 'Share your experience, service area, and the parcels you work with.',
                  },
                  {
                    title: 'Administrator review',
                    body: 'A KSN administrator reviews your application and the details you provided.',
                  },
                  {
                    title: 'Activation or feedback',
                    body: 'Approved advisors get workspace access immediately. If changes are needed, you get a note and can reapply.',
                  },
                ].map((step, index) => (
                  <li className="flex gap-3" key={step.title}>
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-container text-label-sm font-bold text-primary">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-label-md font-bold text-on-surface">{step.title}</p>
                      <p className="mt-0.5 text-label-md leading-relaxed text-on-surface-variant">
                        {step.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="rounded-2xl border border-dashed border-outline-variant px-4 py-3.5 text-label-md leading-relaxed text-on-surface-variant">
              Submitting an application does not activate agent access or publish listings. Access
              is only granted after approval. Listing editing, verification, billing, and boosts
              remain prototype tools inside the workspace.
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
