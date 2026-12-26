import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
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
  Search,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type {
  AgentApplication,
  AgentApplicationEvent,
  AgentApplicationEventAction,
  AgentApplicationStatus,
} from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../lib/usePageTitle';
import {
  AGENT_APPLICATION_EVENT_LABELS,
  AGENT_APPLICATION_STATUS_META,
  agentApplicationErrorMessage,
  fetchAdminProfileDirectory,
  fetchAllAgentApplications,
  formatApplicationTimestamp,
  reviewAgentApplication,
  type AdminProfileSummary,
  type AgentReviewAction,
} from '../lib/agentApplications';
import { cn } from '../lib/utils';
import { avatarPublicUrl } from '../lib/avatars';
import { Button, buttonStyles } from '../components/Button';
import { AdminSectionTabs } from '../components/AdminSectionTabs';
import { textareaClass } from '../components/FormStyles';
import { TopographicLines } from '../components/TopographicLines';
import { UserAvatar } from '../components/UserAvatar';

type FilterValue = 'all' | 'attention' | AgentApplicationStatus;
type SortValue = 'newest' | 'oldest' | 'reviewed';

const DAY_MS = 24 * 60 * 60 * 1000;
const WAITING_URGENT_MS = 48 * 60 * 60 * 1000;
const CHART_HEIGHT = 64;
const ACTIVITY_LIMIT = 12;

const ATTENTION_STATUSES: AgentApplicationStatus[] = ['rejected', 'suspended', 'revoked'];

const FILTERS: Array<{ value: FilterValue; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Under review' },
  { value: 'active', label: 'Active' },
  { value: 'rejected', label: 'Changes requested' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'revoked', label: 'Revoked' },
  { value: 'attention', label: 'Needs follow-up' },
];

const SORT_OPTIONS: Array<{ value: SortValue; label: string }> = [
  { value: 'newest', label: 'Newest submitted' },
  { value: 'oldest', label: 'Oldest waiting' },
  { value: 'reviewed', label: 'Recently reviewed' },
];

const STATUS_ICONS: Record<AgentApplicationStatus, LucideIcon> = {
  pending: Clock3,
  active: BadgeCheck,
  rejected: ShieldAlert,
  suspended: ShieldAlert,
  revoked: ShieldAlert,
};

const EVENT_ACTION_ICONS: Record<AgentApplicationEventAction, LucideIcon> = {
  submitted: FileText,
  resubmitted: RotateCcw,
  approved: CheckCircle2,
  rejected: RotateCcw,
  suspended: ShieldAlert,
  reinstated: RotateCcw,
  revoked: Ban,
};

const EVENT_ACTION_TONES: Record<AgentApplicationEventAction, string> = {
  submitted: 'bg-primary-container/70 text-primary',
  resubmitted: 'bg-primary-container/70 text-primary',
  approved: 'bg-primary text-on-primary',
  rejected: 'bg-error-container text-on-error-container',
  suspended: 'bg-secondary-container text-on-secondary-container',
  reinstated: 'bg-primary-container text-primary',
  revoked: 'bg-error-container text-on-error-container',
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

interface ActivityDay {
  key: string;
  date: Date;
  label: string;
  intake: number;
  decisions: number;
  showLabel: boolean;
}

interface ActivityEntry {
  id: string;
  applicationId: string;
  applicationName: string;
  action: AgentApplicationEventAction;
  note: string;
  createdAt: string;
  actorName: string;
}

function isApplicantAction(action: AgentApplicationEventAction) {
  return action === 'submitted' || action === 'resubmitted';
}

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

function matchesFilter(application: AgentApplication, filter: FilterValue) {
  if (filter === 'all') return true;
  if (filter === 'attention') return ATTENTION_STATUSES.includes(application.status);
  return application.status === filter;
}

function matchesSearch(application: AgentApplication, query: string) {
  if (!query) return true;
  const haystack = [
    application.fullName,
    application.email,
    application.serviceArea,
    application.agencyName,
    application.licenseNumber,
    ...application.specialties,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(query);
}

function compareApplications(first: AgentApplication, second: AgentApplication, sort: SortValue) {
  if (sort === 'oldest') return first.submittedAt.localeCompare(second.submittedAt);
  if (sort === 'reviewed') {
    const firstReviewed = first.reviewedAt ?? '';
    const secondReviewed = second.reviewedAt ?? '';
    if (firstReviewed !== secondReviewed) return secondReviewed.localeCompare(firstReviewed);
    return second.submittedAt.localeCompare(first.submittedAt);
  }
  return second.submittedAt.localeCompare(first.submittedAt);
}

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

function waitingSince(value: string) {
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return { label: 'just now', urgent: false };
  if (minutes < 60) return { label: `${minutes}m`, urgent: false };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { label: `${hours}h`, urgent: elapsed >= WAITING_URGENT_MS };
  const days = Math.floor(hours / 24);
  return { label: `${days}d`, urgent: elapsed >= WAITING_URGENT_MS };
}

function relativeTime(value: string) {
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' }).format(
    new Date(value),
  );
}

function eventActorName(
  application: AgentApplication,
  event: AgentApplicationEvent,
  profileDirectory: Record<string, AdminProfileSummary>,
) {
  const directoryName = event.actorId ? profileDirectory[event.actorId]?.name : undefined;
  if (directoryName) return directoryName;
  return isApplicantAction(event.action) ? application.fullName : 'Administrator';
}

function eventActorPrefix(action: AgentApplicationEventAction) {
  if (action === 'submitted') return 'Submitted by';
  if (action === 'resubmitted') return 'Resubmitted by';
  return 'Handled by';
}

function barHeight(value: number, max: number) {
  if (value === 0) return 3;
  return Math.max(8, Math.round((value / max) * CHART_HEIGHT));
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

function KpiCard({
  active,
  hint,
  icon: Icon,
  label,
  onClick,
  value,
}: {
  active: boolean;
  hint: string;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  value: number;
}) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        'rounded-2xl border px-4 py-3.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container',
        active
          ? 'border-primary/40 bg-primary-container/25 shadow-sm'
          : 'border-outline-variant bg-surface hover:border-primary/30 hover:bg-surface-low',
      )}
      onClick={onClick}
      type="button"
    >
      <span className="flex items-start justify-between gap-2">
        <span
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-full transition-colors',
            active ? 'bg-primary text-on-primary' : 'bg-primary-container/70 text-primary',
          )}
        >
          <Icon className="size-4" strokeWidth={1.9} />
        </span>
        {active && label !== 'Total applications' ? (
          <span className="text-label-sm font-bold uppercase text-primary">Filtered</span>
        ) : null}
      </span>
      <span className="mt-3 block font-display text-headline-md leading-none text-on-surface">
        {value}
      </span>
      <span className="mt-1.5 block text-label-sm font-bold uppercase leading-tight text-on-surface">
        {label}
      </span>
      <span className="mt-1 block text-label-sm leading-snug text-on-surface-variant">{hint}</span>
    </button>
  );
}

function ActivityChart({
  days,
  max,
  intakeTotal,
  decisionTotal,
}: {
  days: ActivityDay[];
  max: number;
  intakeTotal: number;
  decisionTotal: number;
}) {
  return (
    <section
      aria-label="14-day application activity"
      className="rounded-2xl border border-outline-variant bg-surface px-4 py-3.5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-on-surface-variant">14-day activity</p>
          <h2 className="mt-1 font-display text-headline-sm leading-tight text-on-surface">
            Review pulse
          </h2>
        </div>
        <div className="flex shrink-0 flex-col gap-1 text-label-sm text-on-surface-variant">
          <span className="flex items-center justify-end gap-1.5">
            <span className="size-2 rounded-full bg-primary" />
            Intake {intakeTotal}
          </span>
          <span className="flex items-center justify-end gap-1.5">
            <span className="size-2 rounded-full bg-secondary" />
            Decisions {decisionTotal}
          </span>
        </div>
      </div>
      <p className="mt-1 text-label-sm leading-snug text-on-surface-variant">
        Submissions and review actions recorded across all applications.
      </p>
      <div
        aria-label={`Last 14 days: ${intakeTotal} applications submitted or resubmitted, ${decisionTotal} review decisions recorded.`}
        className="mt-3 flex items-end gap-1 sm:gap-1.5"
        role="img"
      >
        {days.map((day) => (
          <div
            className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
            key={day.key}
            title={`${day.label}: ${day.intake} intake, ${day.decisions} ${
              day.decisions === 1 ? 'decision' : 'decisions'
            }`}
          >
            <div className="flex h-16 w-full items-end justify-center gap-[3px]">
              <span
                className={cn(
                  'w-[5px] rounded-t-sm',
                  day.intake > 0 ? 'bg-primary' : 'bg-outline-variant/35',
                )}
                style={{ height: `${barHeight(day.intake, max)}px` }}
              />
              <span
                className={cn(
                  'w-[5px] rounded-t-sm',
                  day.decisions > 0 ? 'bg-secondary' : 'bg-outline-variant/35',
                )}
                style={{ height: `${barHeight(day.decisions, max)}px` }}
              />
            </div>
            <span className="text-[10px] font-semibold leading-none text-on-surface-variant">
              {day.showLabel ? day.date.getDate() : '\u00A0'}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function ActivityRail({
  entries,
  selectedId,
  totalEvents,
  onSelect,
}: {
  entries: ActivityEntry[];
  selectedId: string | null;
  totalEvents: number;
  onSelect: (entry: ActivityEntry) => void;
}) {
  return (
    <aside
      aria-labelledby="admin-activity-heading"
      className="surface overflow-hidden rounded-2xl lg:col-span-2 xl:col-span-1"
    >
      <div className="flex items-start justify-between gap-3 border-b border-outline-variant px-4 py-4">
        <div>
          <p className="eyebrow text-on-surface-variant">Audit trail</p>
          <h2
            className="mt-1 font-display text-headline-sm leading-tight text-on-surface"
            id="admin-activity-heading"
          >
            Recent activity
          </h2>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-2.5 py-1 text-label-sm font-semibold text-on-surface-variant">
          <Activity className="size-3.5" strokeWidth={1.9} />
          {totalEvents}
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="p-5">
          <p className="font-display text-headline-sm text-on-surface">No activity recorded yet.</p>
          <p className="mt-1.5 text-label-md leading-relaxed text-on-surface-variant">
            Submissions, resubmissions, and review decisions will appear here as they happen.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-outline-variant">
          {entries.map((entry) => {
            const Icon = EVENT_ACTION_ICONS[entry.action];
            const selected = entry.applicationId === selectedId;
            return (
              <button
                aria-pressed={selected}
                className={cn(
                  'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
                  selected ? 'bg-primary-container/35' : 'hover:bg-surface-container/60',
                )}
                key={entry.id}
                onClick={() => onSelect(entry)}
                type="button"
              >
                <span
                  className={cn(
                    'mt-0.5 grid size-7 shrink-0 place-items-center rounded-full',
                    EVENT_ACTION_TONES[entry.action],
                  )}
                >
                  <Icon className="size-3.5" strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-label-md font-bold text-on-surface">
                      {AGENT_APPLICATION_EVENT_LABELS[entry.action]}
                    </span>
                    <span className="shrink-0 text-label-sm text-on-surface-variant">
                      {relativeTime(entry.createdAt)}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-label-md font-semibold text-on-surface">
                    {entry.applicationName}
                  </span>
                  {entry.note ? (
                    <span className="mt-1 line-clamp-2 block text-label-sm leading-relaxed text-on-surface-variant">
                      “{entry.note}”
                    </span>
                  ) : null}
                  <span className="mt-1 block text-label-sm text-on-surface-variant">
                    {eventActorPrefix(entry.action)} {entry.actorName}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      <p className="border-t border-outline-variant px-4 py-3 text-label-sm leading-relaxed text-on-surface-variant">
        {totalEvents > entries.length
          ? `Showing the latest ${entries.length} of ${totalEvents} events. `
          : 'Newest events across all applications. '}
        Select an event to open its application.
      </p>
    </aside>
  );
}

export function AdminAgentApplications() {
  usePageTitle('Agent applications');
  const { user } = useAuth();
  const { showToast } = useToast();
  const [applications, setApplications] = useState<AgentApplication[]>([]);
  const [profileDirectory, setProfileDirectory] = useState<Record<string, AdminProfileSummary>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState<FilterValue>('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortValue>('newest');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedAction, setSelectedAction] = useState<AgentReviewAction | null>(null);
  const [note, setNote] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    Promise.all([
      fetchAllAgentApplications(),
      fetchAdminProfileDirectory().catch(() => ({})),
    ])
      .then(([list, directory]) => {
        if (cancelled) return;
        setApplications(list);
        setProfileDirectory(directory);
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

  const counts = useMemo(() => {
    const countStatus = (status: AgentApplicationStatus) =>
      applications.filter((application) => application.status === status).length;
    const pendingApplications = applications.filter(
      (application) => application.status === 'pending',
    );
    const oldestPendingAt = pendingApplications.reduce<string | null>((oldest, application) => {
      if (!oldest || application.submittedAt < oldest) return application.submittedAt;
      return oldest;
    }, null);
    const recentCutoff = Date.now() - 14 * DAY_MS;
    const recentApprovals = applications.reduce(
      (total, application) =>
        total +
        application.events.filter(
          (event) =>
            event.action === 'approved' && new Date(event.createdAt).getTime() >= recentCutoff,
        ).length,
      0,
    );
    const active = countStatus('active');
    const rejected = countStatus('rejected');
    const suspended = countStatus('suspended');
    const revoked = countStatus('revoked');
    return {
      all: applications.length,
      pending: pendingApplications.length,
      active,
      rejected,
      suspended,
      revoked,
      attention: rejected + suspended + revoked,
      oldestPendingAt,
      recentApprovals,
    };
  }, [applications]);

  const visibleApplications = useMemo(() => {
    const query = search.trim().toLowerCase();
    return applications
      .filter(
        (application) =>
          matchesFilter(application, filter) && matchesSearch(application, query),
      )
      .sort((first, second) => compareApplications(first, second, sort));
  }, [applications, filter, search, sort]);

  useEffect(() => {
    if (loading) return;
    setSelectedId((current) => {
      if (current && visibleApplications.some((application) => application.id === current)) {
        return current;
      }
      return visibleApplications[0]?.id ?? null;
    });
  }, [loading, visibleApplications]);

  const activityFeed = useMemo<ActivityEntry[]>(
    () =>
      applications
        .flatMap((application) =>
          application.events.map((event) => ({
            id: event.id,
            applicationId: application.id,
            applicationName: application.fullName,
            action: event.action,
            note: event.note,
            createdAt: event.createdAt,
            actorName: eventActorName(application, event, profileDirectory),
          })),
        )
        .sort((first, second) => second.createdAt.localeCompare(first.createdAt)),
    [applications, profileDirectory],
  );

  const activitySeries = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setDate(start.getDate() - 13);
    const days: ActivityDay[] = Array.from({ length: 14 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return {
        key: localDateKey(date),
        date,
        label: new Intl.DateTimeFormat('en-PH', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }).format(date),
        intake: 0,
        decisions: 0,
        showLabel: index === 0 || index === 4 || index === 8 || index === 13,
      };
    });
    const buckets = new Map(days.map((day) => [day.key, day]));
    for (const application of applications) {
      for (const event of application.events) {
        const bucket = buckets.get(localDateKey(new Date(event.createdAt)));
        if (!bucket) continue;
        if (isApplicantAction(event.action)) bucket.intake += 1;
        else bucket.decisions += 1;
      }
    }
    return {
      days,
      max: Math.max(1, ...days.flatMap((day) => [day.intake, day.decisions])),
      intakeTotal: days.reduce((total, day) => total + day.intake, 0),
      decisionTotal: days.reduce((total, day) => total + day.decisions, 0),
    };
  }, [applications]);

  const selectedApplication =
    applications.find((application) => application.id === selectedId) ?? null;
  const selectedApplicant = selectedApplication
    ? profileDirectory[selectedApplication.userId]
    : undefined;
  const allowedActions = selectedApplication ? actionsForStatus(selectedApplication.status) : [];
  const isOwnApplication = Boolean(selectedApplication && selectedApplication.userId === user?.id);
  const config = selectedAction ? ACTION_CONFIG[selectedAction] : null;
  const selectedReviewerName = selectedApplication?.reviewedBy
    ? profileDirectory[selectedApplication.reviewedBy]?.name
    : undefined;
  const attentionParts = [
    counts.rejected ? `${counts.rejected} changes` : '',
    counts.suspended ? `${counts.suspended} suspended` : '',
    counts.revoked ? `${counts.revoked} revoked` : '',
  ].filter(Boolean);
  const kpis: Array<{
    label: string;
    value: number;
    hint: string;
    icon: LucideIcon;
    filter: FilterValue;
  }> = [
    {
      label: 'Total applications',
      value: counts.all,
      hint: 'All advisor applications',
      icon: FileText,
      filter: 'all',
    },
    {
      label: 'Under review',
      value: counts.pending,
      hint: counts.oldestPendingAt
        ? `Oldest waiting ${waitingSince(counts.oldestPendingAt).label}`
        : 'Queue is clear',
      icon: Clock3,
      filter: 'pending',
    },
    {
      label: 'Active advisors',
      value: counts.active,
      hint: `${counts.recentApprovals} approved in last 14d`,
      icon: BadgeCheck,
      filter: 'active',
    },
    {
      label: 'Needs follow-up',
      value: counts.attention,
      hint: attentionParts.length > 0 ? attentionParts.join(' · ') : 'Nothing flagged',
      icon: ShieldAlert,
      filter: 'attention',
    },
  ];

  const handleFilter = (value: FilterValue) => {
    setFilter(value);
  };

  const handleActivitySelect = (entry: ActivityEntry) => {
    setFilter('all');
    setSearch('');
    setSelectedId(entry.applicationId);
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

  const dangerAction =
    selectedAction === 'reject' || selectedAction === 'suspend' || selectedAction === 'revoke';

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
          <AdminSectionTabs active="agents" />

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

          <div className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {kpis.map((kpi) => (
                <KpiCard
                  active={filter === kpi.filter}
                  hint={kpi.hint}
                  icon={kpi.icon}
                  key={kpi.label}
                  label={kpi.label}
                  onClick={() => handleFilter(kpi.filter)}
                  value={kpi.value}
                />
              ))}
            </div>
            <ActivityChart
              days={activitySeries.days}
              decisionTotal={activitySeries.decisionTotal}
              intakeTotal={activitySeries.intakeTotal}
              max={activitySeries.max}
            />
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
          <div className="grid items-start gap-5 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[340px_minmax(0,1fr)_300px]">
            <section className="surface overflow-hidden rounded-2xl">
              <div className="space-y-2.5 border-b border-outline-variant p-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-on-surface-variant"
                    strokeWidth={1.8}
                  />
                  <input
                    aria-label="Search applications"
                    className="h-10 w-full rounded-xl border border-outline-variant bg-surface pl-9 pr-9 text-label-md text-on-surface placeholder:text-on-surface-variant/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 [&::-webkit-search-cancel-button]:hidden"
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search name, email, area, licence…"
                    type="search"
                    value={search}
                  />
                  {search ? (
                    <button
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      onClick={() => setSearch('')}
                      type="button"
                    >
                      <X className="size-3.5" strokeWidth={2} />
                    </button>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {FILTERS.map((item) => {
                    const active = filter === item.value;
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
                        {item.label} ({counts[item.value]})
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm text-on-surface-variant">
                  <span aria-live="polite">
                    {visibleApplications.length} of {applications.length} shown
                  </span>
                  <label className="flex items-center gap-1.5">
                    <span className="font-bold uppercase">Sort</span>
                    <select
                      aria-label="Sort applications"
                      className="h-8 rounded-lg border border-outline-variant bg-surface px-2 text-label-sm font-semibold text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      onChange={(event) => setSort(event.target.value as SortValue)}
                      value={sort}
                    >
                      {SORT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              {visibleApplications.length === 0 ? (
                <div className="p-5">
                  <p className="font-display text-headline-sm text-on-surface">
                    {search.trim() ? 'No matching applications.' : 'No applications here yet.'}
                  </p>
                  <p className="mt-1.5 text-body-md leading-relaxed text-on-surface-variant">
                    {search.trim()
                      ? `No applications match “${search.trim()}”. Try another search or clear it.`
                      : applications.length === 0
                        ? 'When a buyer submits an advisor application, it will appear in this queue.'
                        : 'No applications match this filter. Try another status or refresh the list.'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-outline-variant">
                  {visibleApplications.map((application) => {
                    const selected = application.id === selectedId;
                    const waiting = waitingSince(application.submittedAt);
                    const applicant = profileDirectory[application.userId];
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
                        <UserAvatar
                          loading="lazy"
                          name={application.fullName}
                          size="xs"
                          src={avatarPublicUrl(applicant?.avatarPath)}
                          tone={applicant?.avatarTone ?? 'forest'}
                        />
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
                          <span className="mt-1.5 flex flex-wrap gap-1">
                            {application.specialties.slice(0, 2).map((specialty) => (
                              <span
                                className="rounded-full bg-surface-container px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant"
                                key={specialty}
                              >
                                {specialty}
                              </span>
                            ))}
                            {application.specialties.length > 2 ? (
                              <span className="rounded-full bg-surface-container px-2 py-0.5 text-[10px] font-semibold text-on-surface-variant">
                                +{application.specialties.length - 2}
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-2">
                            {application.status === 'pending' ? (
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-label-sm font-semibold',
                                  waiting.urgent
                                    ? 'border-error/25 bg-error-container text-on-error-container'
                                    : 'border-outline-variant bg-surface text-on-surface-variant',
                                )}
                              >
                                <Clock3 className="size-3" strokeWidth={1.9} />
                                Waiting {waiting.label}
                              </span>
                            ) : null}
                            <span className="text-label-sm text-on-surface-variant">
                              Submitted {formatApplicationTimestamp(application.submittedAt)}
                            </span>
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
                      <UserAvatar
                        name={selectedApplication.fullName}
                        size="sm"
                        src={avatarPublicUrl(selectedApplicant?.avatarPath)}
                        tone={selectedApplicant?.avatarTone ?? 'forest'}
                      />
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
                          {selectedReviewerName ? ` by ${selectedReviewerName}` : ''}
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

                    <div className="rounded-2xl border border-outline-variant bg-surface-low p-4 max-lg:bg-surface sm:p-5">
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
                            const danger =
                              action === 'reject' || action === 'suspend' || action === 'revoke';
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
                          {selectedApplication.events.map((event) => {
                            const EventIcon = EVENT_ACTION_ICONS[event.action];
                            const actorName = eventActorName(
                              selectedApplication,
                              event,
                              profileDirectory,
                            );
                            return (
                              <li className="flex items-start gap-3" key={event.id}>
                                <span
                                  className={cn(
                                    'mt-0.5 grid size-7 shrink-0 place-items-center rounded-full',
                                    EVENT_ACTION_TONES[event.action],
                                  )}
                                >
                                  <EventIcon className="size-3.5" strokeWidth={2} />
                                </span>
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
                                  <p className="mt-0.5 text-label-sm text-on-surface-variant">
                                    {eventActorPrefix(event.action)} {actorName}
                                  </p>
                                  {event.note ? (
                                    <p className="mt-1 text-label-md leading-relaxed text-on-surface-variant">
                                      {event.note}
                                    </p>
                                  ) : null}
                                </div>
                              </li>
                            );
                          })}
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

            <ActivityRail
              entries={activityFeed.slice(0, ACTIVITY_LIMIT)}
              onSelect={handleActivitySelect}
              selectedId={selectedId}
              totalEvents={activityFeed.length}
            />
          </div>
        )}
      </div>
    </>
  );
}
