import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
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
import { useListings } from '../context/ListingsContext';
import {
  LEAD_SOURCE_LABELS,
  LEAD_STATUS_FLOW,
  LEAD_STATUS_META,
  LEAD_STATUS_ORDER,
} from '../lib/leads';
import { cn, formatRelativeTime, pluralize } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { leadErrorMessage, useLeads } from '../context/LeadsContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from '../components/Button';
import { AgentSectionNav } from '../components/AgentSectionNav';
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
  { value: 'viewing', label: 'Visit requests' },
  { value: 'offer', label: 'Offers' },
  { value: 'inquiry', label: 'Inquiries' },
  { value: 'direct', label: 'Direct' },
];

const AVATAR_TONES: AvatarTone[] = ['forest', 'clay', 'sun', 'moss', 'sage'];

const iconActionClass =
 'grid size-9 shrink-0 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition hover:border-primary/30 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ';

export function AgentLeads() {
  const { listings } = useListings();
  usePageTitle('Leads inbox');
  const { leads, statusCounts, updateLeadStatus, simulateLead } = useLeads();
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [busy, setBusy] = useState<string | null>(null);

  const listingById = useMemo(
    () => new Map(listings.map((listing) => [listing.id, listing])),
    [listings],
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

  const handleAdvance = async (lead: Lead) => {
    const next = LEAD_STATUS_FLOW[lead.status];
    if (!next || busy) return;
    setBusy(lead.id);
    try {
      await updateLeadStatus(lead.id, next);
      showToast(
        next === 'closed'
          ? `${lead.name} closed out of the pipeline.`
          : `${lead.name} moved to ${LEAD_STATUS_META[next].label.toLowerCase()}.`,
      );
    } catch (error) {
      showToast(leadErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const handleSimulate = async () => {
    if (busy) return;
    setBusy('new');
    try {
      const lead = await simulateLead();
      const listing = listingById.get(lead.listingId);
      showToast(`New lead: ${lead.name}${listing ? ` · ${listing.title}` : ''}.`);
    } catch (error) {
      showToast(leadErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const resetFilters = () => {
    setStatusFilter('all');
    setSourceFilter('all');
  };

  return (
    <div className="container-wide pb-12 pt-4 sm:pb-20 sm:pt-9">
      <AgentSectionNav />

      <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-on-surface-variant ">Agent workspace · Leads inbox</p>
          <h1 className="mt-3 text-balance font-display text-headline-lg   text-on-surface  sm:text-display-lg">
            Leads, <span className="italic text-on-surface-variant ">in focus.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant  sm:mt-3 sm:block">
            Walk-ins, visits, and offers across your parcels. Triage each buyer and
            move the conversation toward a reservation.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-3.5 text-body-md font-bold text-on-surface-variant ">
            <Inbox className="size-3.5 text-primary " strokeWidth={1.9} />
            {statusCounts.new} new
          </span>
          <Button disabled={busy !== null} onClick={() => void handleSimulate()} variant="outline">
            <UserPlus className="size-3.5" strokeWidth={1.9} />
            {busy === 'new' ? 'Adding lead...' : 'Simulate new lead'}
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
 'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-label-md font-bold transition',
                  active
                    ? 'border-primary bg-primary text-on-primary '
                    : 'border-outline-variant text-on-surface-variant hover:border-primary/30 hover:text-primary ',
                )}
                key={option.value}
                onClick={() => setStatusFilter(option.value)}
                type="button"
              >
                {option.label}
                <span
                  className={cn(
 'grid min-w-[16px] place-items-center rounded-full px-1 text-label-sm leading-none',
                    active
                      ? 'bg-surface-low/20 text-white '
                      : 'bg-surface-container text-on-surface-variant ',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <label className="flex shrink-0 items-center gap-2 text-label-sm font-bold uppercase  text-on-surface-variant ">
          Source
          <select
            aria-label="Filter by source"
            className="h-9 rounded-full border border-outline-variant bg-surface-low px-3 text-label-md font-semibold normal-case tracking-normal text-on-surface-variant  outline-none transition focus-visible:ring-2 focus-visible:ring-primary "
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
          <h2 className="text-body-md font-bold uppercase  text-on-surface-variant ">
            Inbox
          </h2>
          <span className="text-label-md text-on-surface-variant ">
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
          <ul className="mt-4 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low ">
            {visible.map((lead, index) => (
              <LeadRow
                busy={busy === lead.id}
                key={lead.id}
                lead={lead}
                listing={listingById.get(lead.listingId)}
                onAdvance={(item) => void handleAdvance(item)}
                tone={AVATAR_TONES[index % AVATAR_TONES.length]}
              />
            ))}
          </ul>
        )}
      </section>

      <p className="mt-6 max-w-2xl text-label-sm leading-relaxed text-on-surface-variant ">
        Leads are saved to your account — direct leads added here, plus visit requests and offers
        on your listings. Stage changes persist when you refresh.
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
  busy,
  lead,
  listing,
  onAdvance,
  tone,
}: {
  busy: boolean;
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
            <span className="text-label-sm font-bold uppercase  text-on-surface-variant ">
              {lead.reference ?? 'Live lead'}
            </span>
            <LeadStatusBadge status={lead.status} />
            <span className="text-label-sm font-semibold text-on-surface-variant ">
              {LEAD_SOURCE_LABELS[lead.source]}
            </span>
            <span className="ml-auto text-label-sm text-on-surface-variant ">
              {formatRelativeTime(lead.createdAt)}
            </span>
          </div>

          <div className="mt-1.5 flex items-center gap-2">
            <UserAvatar className="sm:hidden" name={lead.name} size="xxs" tone={tone} />
            <p className="truncate font-display text-body-md leading-tight  text-on-surface ">
              {lead.name}
            </p>
          </div>

          {listing && (
            <Link
              className="mt-0.5 flex items-center gap-1 text-label-sm text-on-surface-variant transition hover:text-primary "
              to={`/listings/${listing.slug}`}
            >
              <MapPin className="size-2.5 shrink-0" strokeWidth={1.9} />
              <span className="truncate">
                {listing.title} · {listing.city}
              </span>
            </Link>
          )}

          <p className="mt-1.5 line-clamp-2 text-label-md leading-relaxed text-on-surface-variant ">
            {lead.note}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-1.5 border-t border-outline-variant pt-3  sm:border-0 sm:pt-0">
        {next && advance && (
          <button
            className={cn(buttonStyles(next === 'closed' ? 'outline' : 'primary', 'sm'), 'h-9')}
            disabled={busy}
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
