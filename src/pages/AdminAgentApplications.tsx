import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Ban,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Clock3,
  FileText,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { AgentApplication, AgentApplicationStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../lib/usePageTitle';
import {
  AGENT_APPLICATION_EVENT_LABELS,
  AGENT_APPLICATION_STATUS_META,
  agentApplicationErrorMessage,
  fetchAllAgentApplications,
  formatApplicationTimestamp,
  reviewAgentApplication,
  type AgentReviewAction,
} from '../lib/agentApplications';
import { cn } from '../lib/utils';
import { avatarPublicUrl } from '../lib/avatars';
import { Button, buttonStyles } from '../components/Button';
import { textareaClass } from '../components/FormStyles';
import { TopographicLines } from '../components/TopographicLines';
import { UserAvatar } from '../components/UserAvatar';

type FilterValue = 'all' | AgentApplicationStatus;

const FILTERS: Array<{ value: FilterValue; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Under review' },
  { value: 'active', label: 'Active' },
  { value: 'rejected', label: 'Changes requested' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'revoked', label: 'Revoked' },
];

const STATUS_ICONS: Record<AgentApplicationStatus, LucideIcon> = {
  pending: Clock3,
  active: BadgeCheck,
  rejected: ShieldAlert,
  suspended: ShieldAlert,
  revoked: ShieldAlert,
};

const ACTION_CONFIG: Record<
  AgentReviewAction,
  {
    label: string;
    confirmLabel: string;
    busyLabel: string;
    icon: LucideIcon;
    description: string;
    noteRequired: boolean;
    noteLabel: string;
    toast: string;
  }
> = {
  approve: {
    label: 'Approve',
    confirmLabel: 'Approve and activate',
    busyLabel: 'Approving…',
    icon: CheckCircle2,
    description:
      'Activates the advisor workspace immediately, grants active agent access, and notifies the applicant.',
    noteRequired: false,
    noteLabel: 'Approval note (optional)',
    toast: 'Application approved. Agent access is now active.',
  },
  reject: {
    label: 'Request changes',
    confirmLabel: 'Request changes',
    busyLabel: 'Sending feedback…',
    icon: RotateCcw,
    description:
      'Keeps agent access closed and lets the applicant review your note, update their details, and resubmit.',
    noteRequired: true,
    noteLabel: 'Reviewer note (required)',
    toast: 'Changes requested. The applicant can now update and resubmit.',
  },
  suspend: {
    label: 'Suspend access',
    confirmLabel: 'Suspend access',
    busyLabel: 'Suspending…',
    icon: ShieldAlert,
    description:
      'Pauses the advisor workspace and returns the account to buyer access until it is reinstated.',
    noteRequired: true,
    noteLabel: 'Reason for suspension (required)',
    toast: 'Agent access suspended.',
  },
  reinstate: {
    label: 'Reinstate',
    confirmLabel: 'Reinstate agent',
    busyLabel: 'Reinstating…',
    icon: RotateCcw,
    description: 'Restores the advisor workspace and active agent access for this account.',
    noteRequired: false,
    noteLabel: 'Reinstatement note (optional)',
    toast: 'Agent access reinstated.',
  },
  revoke: {
    label: 'Revoke access',
    confirmLabel: 'Revoke access',
    busyLabel: 'Revoking…',
    icon: Ban,
    description:
      'Closes agent access for this account. The applicant cannot reapply from the application page.',
    noteRequired: true,
    noteLabel: 'Reason for revocation (required)',
    toast: 'Agent access revoked.',
  },
};

function actionsForStatus(status: AgentApplicationStatus): AgentReviewAction[] {
  switch (status) {
    case 'pending':
      return ['approve', 'reject'];
    case 'active':
      return ['suspend', 'revoke'];
    case 'suspended':
      return ['reinstate', 'revoke'];
    default:
      return [];
  }
}

function initials(name: string) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  return letters || '?';
}

function StatusBadge({ status }: { status: AgentApplicationStatus }) {
  const meta = AGENT_APPLICATION_STATUS_META[status];
  const Icon = STATUS_ICONS[status];
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-label-sm font-bold uppercase',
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

export function AdminAgentApplications() {
  usePageTitle('Agent applications');
  const { user } = useAuth();
  const { showToast } = useToast();
  const [applications, setApplications] = useState<AgentApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState<FilterValue>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedAction, setSelectedAction] = useState<AgentReviewAction | null>(null);
  const [note, setNote] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetchAllAgentApplications()
      .then((list) => {
        if (cancelled) return;
        setApplications(list);
        setSelectedId((current) => {
          if (current && list.some((application) => application.id === current)) return current;
          return (
            list.find((application) => application.status === 'pending')?.id ?? list[0]?.id ?? null
          );
        });
      })
      .catch((failure) => {
        if (!cancelled) setLoadError(agentApplicationErrorMessage(failure));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    setSelectedAction(null);
    setNote('');
    setActionError('');
  }, [selectedId]);

  const counts = useMemo(
    () => ({
      total: applications.length,
      pending: applications.filter((application) => application.status === 'pending').length,
      active: applications.filter((application) => application.status === 'active').length,
      attention: applications.filter((application) =>
        ['rejected', 'suspended', 'revoked'].includes(application.status),
      ).length,
    }),
    [applications],
  );

  const visibleApplications = useMemo(
    () =>
      filter === 'all'
        ? applications
        : applications.filter((application) => application.status === filter),
    [applications, filter],
  );

  const selectedApplication = applications.find((application) => application.id === selectedId) ?? null;
  const allowedActions = selectedApplication ? actionsForStatus(selectedApplication.status) : [];
  const isOwnApplication = Boolean(selectedApplication && selectedApplication.userId === user?.id);
  const config = selectedAction ? ACTION_CONFIG[selectedAction] : null;

  const handleFilter = (value: FilterValue) => {
    setFilter(value);
    const next =
      value === 'all'
        ? applications
        : applications.filter((application) => application.status === value);
    setSelectedId(next[0]?.id ?? null);
  };

  const handleConfirm = async () => {
    if (!selectedApplication || !selectedAction || !config) return;
    if (config.noteRequired && note.trim().length < 5) {
      setActionError('Add a short note (at least 5 characters) for this decision.');
      return;
    }
    setBusy(true);
    setActionError('');
    try {
      const updated = await reviewAgentApplication(selectedApplication.id, selectedAction, note.trim());
      try {
        const list = await fetchAllAgentApplications();
        setApplications(list);
      } catch {
        setApplications((current) =>
          current.map((application) =>
            application.id === updated.id ? updated : application,
          ),
        );
      }
      setFilter('all');
      setSelectedId(updated.id);
      setSelectedAction(null);
      setNote('');
      showToast(config.toast);
    } catch (failure) {
      setActionError(agentApplicationErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  const dangerAction = selectedAction === 'reject' || selectedAction === 'suspend' || selectedAction === 'revoke';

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
            <span aria-current="page">Admin review</span>
          </nav>

          <div className="mt-0 flex flex-col gap-4 sm:mt-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="eyebrow text-on-surface-variant">Administrator review</p>
              <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
                Agent applications
              </h1>
              <p className="mt-3 max-w-2xl text-body-md leading-relaxed text-on-surface-variant">
                Review advisor applications, approve workspace activation, and manage access for
                existing agents. Every decision is recorded on the application history.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
              {user ? (
                <Link
                  aria-label={`Profile settings for ${user.name}`}
                  className="flex min-h-[44px] items-center gap-2 rounded-full border border-outline-variant bg-surface py-1 pl-1 pr-3 text-left transition hover:border-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container"
                  to="/account?tab=profile"
                >
                  <UserAvatar
                    name={user.name}
                    size="xs"
                    src={avatarPublicUrl(user.avatarPath)}
                    tone={user.avatarTone}
                  />
                  <span className="hidden min-w-0 sm:block">
                    <span className="block max-w-[150px] truncate text-label-md font-semibold text-on-surface">
                      {user.name}
                    </span>
                    <span className="block text-label-sm text-on-surface-variant">Administrator</span>
                  </span>
                </Link>
              ) : null}
              <Button
                disabled={loading}
                onClick={() => setReloadKey((value) => value + 1)}
                variant="outline"
              >
                <RefreshCw className={cn('size-4', loading && 'animate-spin')} strokeWidth={1.8} />
                Refresh
              </Button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Total applications', value: counts.total },
              { label: 'Under review', value: counts.pending },
              { label: 'Active advisors', value: counts.active },
              { label: 'Needs follow-up', value: counts.attention },
            ].map((stat) => (
              <div
                className="rounded-2xl border border-outline-variant bg-surface px-4 py-3"
                key={stat.label}
              >
                <p className="font-display text-headline-md leading-none text-on-surface">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="container-wide pb-12 pt-6 sm:pb-20 sm:pt-9">
        {loading ? (
          <section className="surface flex items-center gap-3 rounded-2xl p-6">
            <LoaderCircle className="size-5 animate-spin text-primary" strokeWidth={1.9} />
            <div>
              <p className="font-display text-headline-sm text-on-surface">Loading applications…</p>
              <p className="mt-1 text-body-md text-on-surface-variant">
                Fetching the latest advisor applications.
              </p>
            </div>
          </section>
        ) : loadError ? (
          <section className="surface rounded-2xl p-6">
            <span className="grid size-11 place-items-center rounded-full bg-error-container text-on-error-container">
              <ShieldAlert className="size-5" strokeWidth={1.8} />
            </span>
            <h2 className="mt-4 font-display text-headline-md text-on-surface">
              We couldn&apos;t load applications.
            </h2>
            <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant">{loadError}</p>
            <Button className="mt-4" onClick={() => setReloadKey((value) => value + 1)} variant="outline">
              <RotateCcw className="size-3.5" strokeWidth={1.9} />
              Try again
            </Button>
          </section>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-6">
            <section className="surface overflow-hidden rounded-2xl">
              <div className="flex flex-wrap gap-1.5 border-b border-outline-variant px-3 py-2.5">
                {FILTERS.map((item) => {
                  const active = filter === item.value;
                  const count =
                    item.value === 'all'
                      ? applications.length
                      : applications.filter((application) => application.status === item.value)
                          .length;
                  return (
                    <button
                      aria-pressed={active}
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1.5 text-label-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        active
                          ? 'bg-primary text-on-primary'
                          : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
                      )}
                      key={item.value}
                      onClick={() => handleFilter(item.value)}
                      type="button"
                    >
                      {item.label} ({count})
                    </button>
                  );
                })}
              </div>

              {visibleApplications.length === 0 ? (
                <div className="p-5">
                  <p className="font-display text-headline-sm text-on-surface">
                    No applications here yet.
                  </p>
                  <p className="mt-1.5 text-body-md leading-relaxed text-on-surface-variant">
                    {applications.length === 0
                      ? 'When a buyer submits an advisor application, it will appear in this queue.'
                      : 'No applications match this filter. Try another status or refresh the list.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-outline-variant">
                  {visibleApplications.map((application) => {
                    const selected = application.id === selectedId;
                    return (
                      <button
                        aria-pressed={selected}
                        className={cn(
                          'flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
                          selected ? 'bg-primary-container/35' : 'hover:bg-surface-container/60',
                        )}
                        key={application.id}
                        onClick={() => setSelectedId(application.id)}
                        type="button"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-container text-label-md font-bold text-primary">
                          {initials(application.fullName)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-start justify-between gap-1.5">
                            <span className="min-w-0 flex-1 truncate text-label-lg font-semibold text-on-surface">
                              {application.fullName}
                            </span>
                            <StatusBadge status={application.status} />
                          </span>
                          <span className="mt-0.5 block truncate text-label-sm text-on-surface-variant">
                            {application.email}
                          </span>
                          <span className="mt-1.5 block truncate text-label-sm text-on-surface-variant">
                            {application.serviceArea} · {application.experienceYears}{' '}
                            {application.experienceYears === 1 ? 'year' : 'years'}
                          </span>
                          <span className="mt-0.5 block text-label-sm text-on-surface-variant">
                            Submitted {formatApplicationTimestamp(application.submittedAt)}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="min-w-0">
              {selectedApplication ? (
                <section className="surface overflow-hidden rounded-2xl">
                  <div className="flex flex-col gap-3 border-b border-outline-variant p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-container text-label-lg font-bold text-primary">
                        {initials(selectedApplication.fullName)}
                      </span>
                      <div className="min-w-0">
                        <p className="eyebrow text-on-surface-variant">Applicant</p>
                        <h2 className="mt-1 font-display text-headline-md leading-tight text-on-surface">
                          {selectedApplication.fullName}
                        </h2>
                        <p className="mt-1 truncate text-label-md text-on-surface-variant">
                          {selectedApplication.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
                      <StatusBadge status={selectedApplication.status} />
                      <p className="text-label-sm text-on-surface-variant">
                        Submitted {formatApplicationTimestamp(selectedApplication.submittedAt)}
                      </p>
                      {selectedApplication.reviewedAt ? (
                        <p className="text-label-sm text-on-surface-variant">
                          Last reviewed {formatApplicationTimestamp(selectedApplication.reviewedAt)}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="space-y-6 p-5 sm:p-6">
                    {selectedApplication.decisionNote ? (
                      <div className="rounded-xl border border-outline-variant bg-surface-container/60 px-4 py-3 text-label-md leading-relaxed text-on-surface-variant">
                        <span className="font-bold text-on-surface">Latest reviewer note:</span>{' '}
                        {selectedApplication.decisionNote}
                      </div>
                    ) : null}

                    <div className="rounded-2xl border border-outline-variant bg-surface-low p-4 sm:p-5">
                      <p className="eyebrow text-on-surface-variant">Review decision</p>
                      <h3 className="mt-1.5 font-display text-headline-sm leading-tight text-on-surface">
                        {isOwnApplication
                          ? 'This is your own application.'
                          : allowedActions.length > 0
                            ? 'Choose an action'
                            : 'No further actions available'}
                      </h3>
                      <p className="mt-1.5 text-label-md leading-relaxed text-on-surface-variant">
                        {isOwnApplication
                          ? 'Administrators cannot review their own application. Ask another administrator to handle this record.'
                          : allowedActions.length > 0
                            ? selectedApplication.status === 'pending'
                              ? 'Approving activates the workspace immediately. Requesting changes returns the application to the applicant.'
                              : selectedApplication.status === 'active'
                                ? 'Suspending pauses workspace access. Revoking closes agent access for this account.'
                                : 'Suspended accounts can be reinstated or revoked. Revocation is final from the applicant page.'
                            : AGENT_APPLICATION_STATUS_META[selectedApplication.status].description}
                      </p>

                      {!isOwnApplication && allowedActions.length > 0 ? (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {allowedActions.map((action) => {
                            const actionConfig = ACTION_CONFIG[action];
                            const Icon = actionConfig.icon;
                            const danger = action === 'reject' || action === 'suspend' || action === 'revoke';
                            const active = selectedAction === action;
                            return (
                              <button
                                aria-pressed={active}
                                className={buttonStyles(
                                  action === 'approve' || action === 'reinstate'
                                    ? 'primary'
                                    : 'outline',
                                  'sm',
                                  cn(
                                    danger &&
                                      'border-error/30 text-error hover:bg-error-container',
                                    active && 'ring-2 ring-primary/40',
                                  ),
                                )}
                                key={action}
                                onClick={() => {
                                  setSelectedAction(action);
                                  setNote('');
                                  setActionError('');
                                }}
                                type="button"
                              >
                                <Icon className="size-3.5" strokeWidth={1.9} />
                                {actionConfig.label}
                              </button>
                            );
                          })}
                        </div>
                      ) : null}

                      {selectedAction && config && !isOwnApplication ? (
                        <div className="mt-4 rounded-xl border border-primary/20 bg-surface p-4">
                          <p className="font-display text-headline-sm leading-tight text-on-surface">
                            {config.confirmLabel}?
                          </p>
                          <p className="mt-1.5 text-label-md leading-relaxed text-on-surface-variant">
                            {config.description}
                          </p>
                          <label
                            className="mb-1.5 mt-3 block text-label-md text-on-surface-variant"
                            htmlFor="admin-review-note"
                          >
                            {config.noteLabel}
                          </label>
                          <textarea
                            className={textareaClass}
                            id="admin-review-note"
                            maxLength={2000}
                            onChange={(event) => setNote(event.target.value)}
                            placeholder={
                              config.noteRequired
                                ? 'Write a clear note for the applicant and the audit history.'
                                : 'Add context for the application history (optional).'
                            }
                            rows={3}
                            value={note}
                          />
                          {actionError ? (
                            <p
                              className="mt-3 rounded-xl border border-outline-variant bg-error-container px-3.5 py-2.5 text-label-md font-semibold text-on-error-container"
                              role="alert"
                            >
                              {actionError}
                            </p>
                          ) : null}
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              className={buttonStyles(
                                dangerAction ? 'outline' : 'primary',
                                'md',
                                cn(
                                  dangerAction &&
                                    'border-error/30 text-error hover:bg-error-container',
                                ),
                              )}
                              disabled={busy}
                              onClick={handleConfirm}
                              type="button"
                            >
                              {busy && (
                                <LoaderCircle className="size-4 animate-spin" strokeWidth={1.9} />
                              )}
                              {busy ? config.busyLabel : config.confirmLabel}
                            </button>
                            <Button
                              disabled={busy}
                              onClick={() => {
                                setSelectedAction(null);
                                setNote('');
                                setActionError('');
                              }}
                              variant="ghost"
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <div>
                      <p className="eyebrow text-on-surface-variant">Submitted details</p>
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        <DetailItem
                          icon={UserRound}
                          label="Full name"
                          value={selectedApplication.fullName}
                        />
                        <DetailItem icon={Mail} label="Email" value={selectedApplication.email} />
                        <DetailItem icon={Phone} label="Mobile" value={selectedApplication.phone} />
                        <DetailItem
                          icon={MapPin}
                          label="Service area"
                          value={selectedApplication.serviceArea}
                        />
                        <DetailItem
                          icon={Building2}
                          label="Agency or brokerage"
                          value={selectedApplication.agencyName}
                        />
                        <DetailItem
                          icon={ShieldCheck}
                          label="Licence or accreditation"
                          value={selectedApplication.licenseNumber}
                        />
                        <DetailItem
                          icon={BriefcaseBusiness}
                          label="Experience"
                          value={`${selectedApplication.experienceYears} ${
                            selectedApplication.experienceYears === 1 ? 'year' : 'years'
                          }`}
                        />
                        <DetailItem
                          icon={BadgeCheck}
                          label="Specialties"
                          value={selectedApplication.specialties.join(', ')}
                        />
                        <DetailItem
                          icon={FileText}
                          label="Motivation"
                          value={selectedApplication.motivation}
                          wide
                        />
                      </div>
                    </div>

                    {selectedApplication.events.length > 0 ? (
                      <div className="border-t border-outline-variant pt-5">
                        <p className="eyebrow text-on-surface-variant">Application history</p>
                        <ol className="mt-3 space-y-3">
                          {selectedApplication.events.map((event) => (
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
                  </div>
                </section>
              ) : (
                <section className="surface rounded-2xl p-8 text-center">
                  <span className="mx-auto grid size-12 place-items-center rounded-full bg-primary-container text-primary">
                    <BadgeCheck className="size-5" strokeWidth={1.8} />
                  </span>
                  <h2 className="mt-4 font-display text-headline-md text-on-surface">
                    Select an application
                  </h2>
                  <p className="mx-auto mt-2 max-w-sm text-body-md leading-relaxed text-on-surface-variant">
                    Choose an applicant from the queue to review their details, history, and
                    available decisions.
                  </p>
                </section>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
