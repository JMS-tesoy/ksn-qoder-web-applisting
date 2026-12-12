import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  Check,
  Inbox,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import type { AvatarTone, Lead, LeadSource, LeadStatus, Listing } from '../types';
import { listings } from '../data';
import {
  LEAD_SOURCE_LABELS,
  LEAD_STATUS_FLOW,
  LEAD_STATUS_META,
  LEAD_STATUS_ORDER,
} from '../lib/leads';
import { cn, formatRelativeTime, pluralize } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useAuth } from '../context/AuthContext';
import { useLeads } from '../context/LeadsContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { LeadStatusBadge } from '../components/LeadStatusBadge';
import { UserAvatar } from '../components/UserAvatar';

type StatusFilter = 'all' | LeadStatus;
type SourceFilter = 'all' | LeadSource;

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'closed', label: 'Closed' },
];

const SOURCE_FILTERS: Array<{ value: SourceFilter; label: string }> = [
  { value: 'all', label: 'All sources' },
  { value: 'viewing', label: 'Viewing requests' },
  { value: 'offer', label: 'Offers' },
  { value: 'inquiry', label: 'Inquiries' },
  { value: 'direct', label: 'Direct' },
];

const AVATAR_TONES: AvatarTone[] = ['forest', 'clay', 'sun', 'moss', 'sage'];

const iconActionClass =
  'grid size-9 shrink-0 place-items-center rounded-full border border-ink/10 text-ink/45 transition hover:border-forest/30 hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:text-canvas/40 dark:hover:border-sun/30 dark:hover:text-sun dark:focus-visible:ring-sun';

export function AgentLeads() {
  usePageTitle('Leads inbox');
  const { user } = useAuth();
  const { leads, statusCounts, updateLeadStatus, simulateLead } = useLeads();
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');

  const listingById = useMemo(
    () => new Map(listings.map((listing) => [listing.id, listing])),
    [],
  );

  const visible = useMemo(() => {
    const filtered = leads.filter(
      (lead) =>
        (statusFilter === 'all' || lead.status === statusFilter) &&
        (sourceFilter === 'all' || lead.source === sourceFilter),
    );

    return [...filtered].sort(
      (first, second) =>
        LEAD_STATUS_ORDER[first.status] - LEAD_STATUS_ORDER[second.status] ||
        second.createdAt.localeCompare(first.createdAt),
    );
  }, [leads, statusFilter, sourceFilter]);

  if (!user) {
    return <Navigate replace state={{ from: '/agent/leads' }} to="/login" />;
  }

  const handleAdvance = (lead: Lead) => {
    const next = LEAD_STATUS_FLOW[lead.status];
    if (!next) return;
    updateLeadStatus(lead.id, next);
    showToast(
      next === 'closed'
        ? `${lead.name} closed out of the pipeline.`
        : `${lead.name} moved to ${LEAD_STATUS_META[next].label.toLowerCase()}.`,
    );
  };

  const handleSimulate = () => {
    const lead = simulateLead();
    const listing = listingById.get(lead.listingId);
    showToast(`New lead: ${lead.name}${listing ? ` · ${listing.title}` : ''}.`);
  };

  const resetFilters = () => {
    setStatusFilter('all');
    setSourceFilter('all');
  };

  return (
    <div className="container-wide pb-12 pt-4 sm:pb-20 sm:pt-9">
      <Link
        className="hidden items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink/40 transition hover:text-forest dark:text-canvas/35 dark:hover:text-sun lg:inline-flex"
        to="/agent"
      >
        <ArrowLeft className="size-3.5" strokeWidth={2} />
        Agent workspace
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:mt-5 sm:flex-row sm:items-end sm:gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-moss dark:text-sage">Agent workspace · Leads inbox</p>
          <h1 className="mt-3 text-balance font-display text-[2rem] leading-[0.98] tracking-[-0.045em] text-ink dark:text-canvas sm:text-[3.2rem]">
            Leads, <span className="italic text-moss dark:text-sage">in focus.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-[12.5px] leading-relaxed text-ink/50 dark:text-canvas/45 sm:mt-3 sm:block">
            Walk-ins, viewings, and offers across the parcels you steward. Triage each buyer and
            move the conversation toward a reservation.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3.5 text-[11px] font-bold text-ink/55 shadow-sm dark:border-white/10 dark:bg-night-card dark:text-canvas/55">
            <Inbox className="size-3.5 text-forest dark:text-sun" strokeWidth={1.9} />
            {statusCounts.new} new
          </span>
          <Button onClick={handleSimulate} variant="outline">
            <UserPlus className="size-3.5" strokeWidth={1.9} />
            Simulate new lead
          </Button>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-4 flex w-[calc(100%+2rem)] gap-1.5 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {STATUS_FILTERS.map((option) => {
            const active = statusFilter === option.value;
            const count =
              option.value === 'all' ? leads.length : statusCounts[option.value];
            return (
              <button
                aria-pressed={active}
                className={cn(
                  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[10px] font-bold transition',
                  active
                    ? 'border-forest bg-forest text-canvas dark:border-sun dark:bg-sun dark:text-forest-950'
                    : 'border-ink/10 text-ink/45 hover:border-forest/30 hover:text-forest dark:border-white/10 dark:text-canvas/40 dark:hover:border-sun/30 dark:hover:text-sun',
                )}
                key={option.value}
                onClick={() => setStatusFilter(option.value)}
                type="button"
              >
                {option.label}
                <span
                  className={cn(
                    'grid min-w-[16px] place-items-center rounded-full px-1 text-[8px] leading-none',
                    active
                      ? 'bg-white/20 text-canvas dark:bg-forest-950/15 dark:text-forest-950'
                      : 'bg-ink/[0.05] text-ink/40 dark:bg-white/[0.07] dark:text-canvas/35',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <label className="flex shrink-0 items-center gap-2 text-[9px] font-bold uppercase tracking-[0.12em] text-ink/35 dark:text-canvas/30">
          Source
          <select
            aria-label="Filter by source"
            className="h-9 rounded-full border border-ink/10 bg-white px-3 text-[10.5px] font-semibold normal-case tracking-normal text-ink/60 shadow-sm outline-none transition focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:bg-night-card dark:text-canvas/60 dark:focus-visible:ring-sun"
            onChange={(event) => setSourceFilter(event.target.value as SourceFilter)}
            value={sourceFilter}
          >
            {SOURCE_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="mt-5 sm:mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink/40 dark:text-canvas/35">
            Inbox
          </h2>
          <span className="text-[10px] text-ink/35 dark:text-canvas/30">
            {visible.length} {pluralize(visible.length, 'lead')}
          </span>
        </div>

        {visible.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              action={
                <Button onClick={resetFilters} variant="outline">
                  Clear filters
                </Button>
              }
              description="No leads match this combination of status and source. Clear the filters to see the full inbox."
              eyebrow="Inbox zero"
              title="Nothing in this view."
            />
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-ink/[0.06] overflow-hidden rounded-[1.4rem] border border-ink/[0.08] bg-white shadow-card dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-night-card">
            {visible.map((lead, index) => (
              <LeadRow
                key={lead.id}
                lead={lead}
                listing={listingById.get(lead.listingId)}
                onAdvance={handleAdvance}
                tone={AVATAR_TONES[index % AVATAR_TONES.length]}
              />
            ))}
          </ul>
        )}
      </section>

      <p className="mt-6 max-w-2xl text-[9.5px] leading-relaxed text-ink/30 dark:text-canvas/25">
        Prototype inbox — seeded leads plus anything you request in this session appear here, and
        status changes reset when you refresh. Real leads would also arrive by email and phone.
      </p>
    </div>
  );
}

const ADVANCE_META: Record<
  Exclude<LeadStatus, 'closed'>,
  { label: string; icon: typeof Check }
> = {
  new: { label: 'Mark contacted', icon: Check },
  contacted: { label: 'Qualify', icon: Sparkles },
  qualified: { label: 'Close lead', icon: BadgeCheck },
};

function LeadRow({
  lead,
  listing,
  onAdvance,
  tone,
}: {
  lead: Lead;
  listing?: Listing;
  onAdvance: (lead: Lead) => void;
  tone: AvatarTone;
}) {
  const next = LEAD_STATUS_FLOW[lead.status];
  const advance = lead.status === 'closed' ? null : ADVANCE_META[lead.status];
  const Icon = advance?.icon;

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      <div className="flex min-w-0 flex-1 gap-3 sm:gap-4">
        <UserAvatar className="hidden sm:inline-grid" name={lead.name} size="sm" tone={tone} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
              {lead.reference ?? 'Live lead'}
            </span>
            <LeadStatusBadge status={lead.status} />
            <span className="text-[9px] font-semibold text-ink/40 dark:text-canvas/35">
              {LEAD_SOURCE_LABELS[lead.source]}
            </span>
            <span className="ml-auto text-[9px] text-ink/30 dark:text-canvas/25">
              {formatRelativeTime(lead.createdAt)}
            </span>
          </div>

          <div className="mt-1.5 flex items-center gap-2">
            <UserAvatar className="sm:hidden" name={lead.name} size="xxs" tone={tone} />
            <p className="truncate font-display text-[1.02rem] leading-tight tracking-[-0.02em] text-ink dark:text-canvas">
              {lead.name}
            </p>
          </div>

          {listing && (
            <Link
              className="mt-0.5 flex items-center gap-1 text-[9.5px] text-ink/40 transition hover:text-forest dark:text-canvas/35 dark:hover:text-sun"
              to={`/listings/${listing.slug}`}
            >
              <MapPin className="size-2.5 shrink-0" strokeWidth={1.9} />
              <span className="truncate">
                {listing.title} · {listing.city}
              </span>
            </Link>
          )}

          <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-relaxed text-ink/45 dark:text-canvas/40">
            {lead.note}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-1.5 border-t border-ink/[0.05] pt-3 dark:border-white/[0.05] sm:border-0 sm:pt-0">
        {next && advance && (
          <button
            className={cn(buttonStyles(next === 'closed' ? 'outline' : 'primary', 'sm'), 'h-9')}
            onClick={() => onAdvance(lead)}
            type="button"
          >
            {Icon && <Icon className="size-3.5" strokeWidth={2} />}
            {advance.label}
          </button>
        )}
        <a aria-label={`Email ${lead.name}`} className={iconActionClass} href={`mailto:${lead.email}`}>
          <Mail className="size-3.5" strokeWidth={1.9} />
        </a>
        <a
          aria-label={`Call ${lead.name}`}
          className={cn(iconActionClass, 'hidden sm:grid')}
          href={`tel:${lead.phone.replace(/\s/g, '')}`}
        >
          <Phone className="size-3.5" strokeWidth={1.9} />
        </a>
        {listing && (
          <Link
            aria-label={`View ${listing.title}`}
            className={iconActionClass}
            to={`/listings/${listing.slug}`}
          >
            <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
          </Link>
        )}
      </div>
    </li>
  );
}
