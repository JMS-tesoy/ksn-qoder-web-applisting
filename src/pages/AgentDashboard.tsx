import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Check,
  Eye,
  House,
  Inbox,
  MessageCircle,
  Pencil,
  Pause,
  Play,
  Plus,
  Rocket,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { AgentListing, AgentListingStatus } from '../types';
import { cn, formatArea, formatNumber, formatPeso } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useAuth } from '../context/AuthContext';
import { useAgentListings } from '../context/AgentListingsContext';
import { useLeads } from '../context/LeadsContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from '../components/Button';
import { AgentListingStatusBadge } from '../components/AgentListingStatusBadge';
import { EmptyState } from '../components/EmptyState';
import { ListingEditor } from '../components/ListingEditor';
import { Modal } from '../components/Modal';
import { PropertyImage } from '../components/PropertyImage';

type FilterValue = 'all' | AgentListingStatus;

const FILTERS: Array<{ value: FilterValue; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Live' },
  { value: 'draft', label: 'Drafts' },
  { value: 'paused', label: 'Paused' },
  { value: 'sold', label: 'Sold' },
];

const STATUS_ORDER: Record<AgentListingStatus, number> = {
  active: 0,
  draft: 1,
  paused: 2,
  sold: 3,
};

const actionClass =
  'grid size-10 place-items-center rounded-full border border-ink/10 text-ink/45 transition hover:border-forest/30 hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/10 dark:text-canvas/40 dark:hover:border-sun/30 dark:hover:text-sun dark:focus-visible:ring-sun sm:size-8';

export function AgentDashboard() {
  usePageTitle('Agent workspace');
  const { user } = useAuth();
  const { agentListings, setListingStatus, removeListing } = useAgentListings();
  const { newCount: leadCount } = useLeads();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<FilterValue>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AgentListing | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    kind: 'sold' | 'delete';
    listing: AgentListing;
  } | null>(null);

  const totals = useMemo(
    () =>
      agentListings.reduce(
        (sum, listing) => ({
          views: sum.views + listing.views,
          inquiries: sum.inquiries + listing.inquiries,
          viewings: sum.viewings + listing.viewings,
        }),
        { views: 0, inquiries: 0, viewings: 0 },
      ),
    [agentListings],
  );

  const counts = useMemo(
    () => ({
      all: agentListings.length,
      active: agentListings.filter((listing) => listing.status === 'active').length,
      draft: agentListings.filter((listing) => listing.status === 'draft').length,
      paused: agentListings.filter((listing) => listing.status === 'paused').length,
      sold: agentListings.filter((listing) => listing.status === 'sold').length,
    }),
    [agentListings],
  );

  const visible = useMemo(() => {
    const rows = filter === 'all' ? agentListings : agentListings.filter((l) => l.status === filter);
    return [...rows].sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        b.updatedAt.localeCompare(a.updatedAt),
    );
  }, [agentListings, filter]);

  const topPerformers = useMemo(
    () =>
      agentListings
        .filter((listing) => listing.status === 'active' || listing.status === 'paused')
        .sort((a, b) => b.views - a.views)
        .slice(0, 3),
    [agentListings],
  );

  if (!user) {
    return <Navigate replace state={{ from: '/agent' }} to="/login" />;
  }

  const openCreate = () => {
    setEditing(null);
    setEditorOpen(true);
  };

  const openEdit = (listing: AgentListing) => {
    setEditing(listing);
    setEditorOpen(true);
  };

  const togglePause = (listing: AgentListing) => {
    const next = listing.status === 'active' ? 'paused' : 'active';
    setListingStatus(listing.id, next);
    showToast(
      next === 'paused'
        ? `${listing.title} paused — off the market for now.`
        : `${listing.title} is live again.`,
    );
  };

  const publishDraft = (listing: AgentListing) => {
    setListingStatus(listing.id, 'active');
    showToast(`${listing.title} published. It is now live in your workspace.`);
  };

  const handleConfirm = () => {
    if (!confirmAction) return;
    const { kind, listing } = confirmAction;
    if (kind === 'sold') {
      setListingStatus(listing.id, 'sold');
      showToast(`${listing.title} marked as sold. Congratulations!`);
    } else {
      removeListing(listing.id);
      showToast(`${listing.title} removed from the workspace.`);
    }
    setConfirmAction(null);
  };

  const maxViews = topPerformers[0]?.views || 1;
  const firstName = user.name.trim().split(/\s+/)[0] || 'there';

  return (
    <>
      <div className="container-wide pb-12 pt-4 sm:pb-20 sm:pt-9">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="eyebrow text-moss dark:text-sage">Agent workspace</p>
              <span className="inline-flex items-center gap-1 rounded-full border border-forest/15 bg-forest/[0.05] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-forest dark:border-sun/20 dark:bg-sun/[0.07] dark:text-sun">
                <ShieldCheck className="size-3" strokeWidth={2} />
                Demo steward · {firstName}
              </span>
            </div>
            <h1 className="mt-3 text-balance font-display text-[2rem] leading-[0.98] tracking-[-0.045em] text-ink dark:text-canvas sm:text-[3.2rem]">
              Your parcels, <span className="italic text-moss dark:text-sage">in hand.</span>
            </h1>
            <p className="mt-3 hidden max-w-xl text-[12.5px] leading-relaxed text-ink/50 dark:text-canvas/45 sm:block">
              Publish, pause, and close the listings you steward. Engagement numbers are simulated
              for this prototype workspace.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
            <Button className="w-full sm:w-auto" onClick={openCreate}>
              <Plus className="size-3.5" strokeWidth={2} />
              New listing
            </Button>
            <Link
              className={cn(buttonStyles('outline', 'md'), 'hidden sm:inline-flex')}
              to="/agent/leads"
            >
              <Inbox className="size-3.5" strokeWidth={1.9} />
              Leads inbox
              {leadCount > 0 && (
                <span className="grid min-w-[16px] place-items-center rounded-full bg-clay px-1 py-0.5 text-[8px] font-bold leading-none text-white">
                  {leadCount}
                </span>
              )}
            </Link>
            <Link
              className="inline-flex items-center justify-center gap-1.5 py-2 text-[10px] font-bold uppercase tracking-[0.1em] text-forest/70 transition hover:text-forest dark:text-sun/70 dark:hover:text-sun sm:hidden"
              to="/listings"
            >
              View public catalog
              <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
            </Link>
            <Link className={cn(buttonStyles('outline', 'md'), 'hidden sm:inline-flex')} to="/listings">
              View public catalog
              <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2 sm:mt-7 sm:gap-3 lg:grid-cols-4">
          {[
            {
              icon: House,
              value: counts.active,
              label: 'Live listings',
              note: `${counts.all} parcels managed`,
            },
            {
              icon: Eye,
              value: formatNumber(totals.views),
              label: 'Total views',
              note: 'Simulated engagement',
            },
            {
              icon: MessageCircle,
              value: totals.inquiries,
              label: 'Buyer inquiries',
              note: 'Across all parcels',
            },
            {
              icon: CalendarDays,
              value: totals.viewings,
              label: 'Viewings booked',
              note: 'Walk-through requests',
            },
          ].map(({ icon: Icon, value, label, note }) => (
            <div
              className="rounded-[1.3rem] border border-ink/[0.08] bg-white p-3 shadow-card dark:border-white/[0.08] dark:bg-night-card sm:p-5"
              key={label}
            >
              <Icon className="size-3.5 text-moss dark:text-sage" strokeWidth={1.9} />
              <p className="mt-2 font-display text-[1.45rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas sm:mt-2.5 sm:text-[1.7rem]">
                {value}
              </p>
              <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-ink/35 dark:text-canvas/30">
                {label}
              </p>
              <p className="mt-1 hidden text-[9.5px] text-ink/35 dark:text-canvas/30 sm:block">{note}</p>
            </div>
          ))}
        </div>

        <div className="mt-7 grid items-start gap-8 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
          <section className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-[1.3rem] tracking-[-0.02em] text-ink dark:text-canvas sm:text-[1.5rem]">
                  Your parcels
                </h2>
                <p className="mt-1 text-[10px] text-ink/35 dark:text-canvas/30">
                  Everything in this session workspace · {counts.all}{' '}
                  {counts.all === 1 ? 'listing' : 'listings'}
                </p>
              </div>
              <div className="-mx-4 flex w-[calc(100%+2rem)] gap-1.5 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                {FILTERS.map((option) => {
                  const active = filter === option.value;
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
                      onClick={() => setFilter(option.value)}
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
                        {counts[option.value]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {(counts.draft > 0 || counts.paused > 0) && (
              <div className="mt-4 rounded-2xl border border-clay/20 bg-clay/[0.05] p-3 dark:border-clay/25 dark:bg-clay/[0.08] lg:hidden">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-clay dark:text-[#E7A88D]">
                  Needs attention
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {counts.draft > 0 && (
                    <button
                      className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[10.5px] font-semibold text-ink/60 shadow-sm transition hover:text-forest dark:bg-night-raised dark:text-canvas/60 dark:hover:text-sun"
                      onClick={() => setFilter('draft')}
                      type="button"
                    >
                      {counts.draft} {counts.draft === 1 ? 'draft' : 'drafts'} to review
                    </button>
                  )}
                  {counts.paused > 0 && (
                    <button
                      className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[10.5px] font-semibold text-ink/60 shadow-sm transition hover:text-forest dark:bg-night-raised dark:text-canvas/60 dark:hover:text-sun"
                      onClick={() => setFilter('paused')}
                      type="button"
                    >
                      {counts.paused} paused {counts.paused === 1 ? 'parcel' : 'parcels'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {visible.length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  action={
                    <Button onClick={openCreate} variant="outline">
                      Create a listing
                      <Plus className="size-3.5" strokeWidth={2} />
                    </Button>
                  }
                  description="No parcels in this filter yet. Switch tabs or add a new listing to the workspace."
                  eyebrow="Nothing here"
                  title="This shelf is empty."
                />
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-ink/[0.06] overflow-hidden rounded-[1.4rem] border border-ink/[0.08] bg-white shadow-card dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-night-card sm:mt-5">
                {visible.map((listing) => (
                  <li
                    className="flex flex-col gap-3 p-3 transition hover:bg-canvas/60 dark:hover:bg-white/[0.02] sm:flex-row sm:items-center sm:gap-5 sm:p-5"
                    key={listing.id}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                      <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-canvas dark:bg-night sm:size-20">
                        <PropertyImage alt={listing.title} src={listing.image} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <AgentListingStatusBadge status={listing.status} />
                          <span className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
                            {listing.id}
                          </span>
                        </div>
                        <h3 className="mt-1.5 truncate font-display text-[1.05rem] leading-tight tracking-[-0.02em] text-ink dark:text-canvas sm:text-[1.15rem]">
                          {listing.title}
                        </h3>
                        <p className="mt-1 truncate text-[10px] text-ink/40 dark:text-canvas/35">
                          {listing.barangay}, {listing.city} · {listing.propertyType} ·{' '}
                          {formatArea(listing.areaSqm)}
                        </p>
                        <p className="mt-1.5 text-[12px] font-bold text-forest dark:text-sun">
                          {formatPeso(listing.price)}
                        </p>
                      </div>
                    </div>

                    <dl className="grid w-full grid-cols-3 gap-3 border-y border-ink/[0.05] py-2 text-center dark:border-white/[0.05] sm:w-[172px] sm:border-0 sm:py-0">
                      {[
                        ['Views', listing.views],
                        ['Inquiries', listing.inquiries],
                        ['Viewings', listing.viewings],
                      ].map(([label, value]) => (
                        <div className="flex flex-col-reverse" key={label}>
                          <dt className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-ink/30 dark:text-canvas/25">
                            {label}
                          </dt>
                          <dd className="text-[12px] font-bold text-ink dark:text-canvas">
                            {formatNumber(value as number)}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    <div className="flex items-center justify-end gap-1.5">
                      {listing.publicSlug && (
                        <Link
                          aria-label={`Preview ${listing.title}`}
                          className={actionClass}
                          to={`/listings/${listing.publicSlug}`}
                        >
                          <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
                        </Link>
                      )}
                      {listing.status !== 'sold' && (
                        <button
                          aria-label={`Edit ${listing.title}`}
                          className={actionClass}
                          onClick={() => openEdit(listing)}
                          type="button"
                        >
                          <Pencil className="size-3.5" strokeWidth={1.9} />
                        </button>
                      )}
                      {(listing.status === 'active' || listing.status === 'paused') && (
                        <button
                          aria-label={
                            listing.status === 'active'
                              ? `Pause ${listing.title}`
                              : `Resume ${listing.title}`
                          }
                          className={actionClass}
                          onClick={() => togglePause(listing)}
                          type="button"
                        >
                          {listing.status === 'active' ? (
                            <Pause className="size-3.5" strokeWidth={1.9} />
                          ) : (
                            <Play className="size-3.5" strokeWidth={1.9} />
                          )}
                        </button>
                      )}
                      {listing.status === 'draft' && (
                        <button
                          aria-label={`Publish ${listing.title}`}
                          className={actionClass}
                          onClick={() => publishDraft(listing)}
                          type="button"
                        >
                          <Rocket className="size-3.5" strokeWidth={1.9} />
                        </button>
                      )}
                      {listing.status !== 'sold' && (
                        <button
                          aria-label={`Mark ${listing.title} as sold`}
                          className={actionClass}
                          onClick={() => setConfirmAction({ kind: 'sold', listing })}
                          type="button"
                        >
                          <BadgeCheck className="size-3.5" strokeWidth={1.9} />
                        </button>
                      )}
                      {listing.status === 'draft' && (
                        <button
                          aria-label={`Delete draft ${listing.title}`}
                          className={cn(
                            actionClass,
                            'hover:border-clay/30 hover:text-clay dark:hover:border-clay/30 dark:hover:text-[#E7A88D]',
                          )}
                          onClick={() => setConfirmAction({ kind: 'delete', listing })}
                          type="button"
                        >
                          <Trash2 className="size-3.5" strokeWidth={1.9} />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <aside className="space-y-4">
            <section className="rounded-[1.3rem] border border-ink/[0.08] bg-white p-5 shadow-card dark:border-white/[0.08] dark:bg-night-card">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink/40 dark:text-canvas/35">
                Top performers
              </h2>
              {topPerformers.length === 0 ? (
                <p className="mt-3 text-[10.5px] leading-relaxed text-ink/40 dark:text-canvas/35">
                  Publish a listing to start collecting views.
                </p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {topPerformers.map((listing) => (
                    <li key={listing.id}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-[10.5px] font-semibold text-ink dark:text-canvas">
                          {listing.title}
                        </span>
                        <span className="shrink-0 text-[9.5px] font-bold text-ink/45 dark:text-canvas/40">
                          {formatNumber(listing.views)} views
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/[0.06] dark:bg-white/[0.07]">
                        <div
                          className="h-full rounded-full bg-forest dark:bg-sun"
                          style={{ width: `${Math.max(8, Math.round((listing.views / maxViews) * 100))}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-4 border-t border-ink/[0.06] pt-3 text-[8.5px] leading-relaxed text-ink/30 dark:border-white/[0.06] dark:text-canvas/25">
                Engagement counts are mock data for the prototype.
              </p>
            </section>

            <section className="hidden rounded-[1.3rem] border border-ink/[0.08] bg-white p-5 shadow-card dark:border-white/[0.08] dark:bg-night-card lg:block">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.13em] text-ink/40 dark:text-canvas/35">
                Needs attention
              </h2>
              {counts.draft + counts.paused === 0 ? (
                <p className="mt-3 flex items-start gap-2 text-[10.5px] leading-relaxed text-ink/45 dark:text-canvas/40">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-forest dark:text-sun" strokeWidth={2.4} />
                  Everything is tidy — all parcels are live or closed.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {counts.draft > 0 && (
                    <li>
                      <button
                        className="flex w-full items-center justify-between rounded-xl bg-canvas px-3 py-2.5 text-left text-[10.5px] font-semibold text-ink/60 transition hover:text-forest dark:bg-white/[0.04] dark:text-canvas/55 dark:hover:text-sun"
                        onClick={() => setFilter('draft')}
                        type="button"
                      >
                        {counts.draft} {counts.draft === 1 ? 'draft' : 'drafts'} to review
                        <ArrowUpRight className="size-3" strokeWidth={2} />
                      </button>
                    </li>
                  )}
                  {counts.paused > 0 && (
                    <li>
                      <button
                        className="flex w-full items-center justify-between rounded-xl bg-canvas px-3 py-2.5 text-left text-[10.5px] font-semibold text-ink/60 transition hover:text-forest dark:bg-white/[0.04] dark:text-canvas/55 dark:hover:text-sun"
                        onClick={() => setFilter('paused')}
                        type="button"
                      >
                        {counts.paused} paused {counts.paused === 1 ? 'parcel' : 'parcels'} to revisit
                        <ArrowUpRight className="size-3" strokeWidth={2} />
                      </button>
                    </li>
                  )}
                </ul>
              )}
            </section>

            <p className="px-1 text-[8.5px] leading-relaxed text-ink/30 dark:text-canvas/25">
              Prototype workspace — listings and statuses reset when you refresh. Public catalog
              pages remain read-only mock data.
            </p>
          </aside>
        </div>
      </div>

      <ListingEditor
        listing={editing}
        onClose={() => setEditorOpen(false)}
        open={editorOpen}
      />

      <Modal
        className="sm:max-w-md"
        label={confirmAction?.kind === 'delete' ? 'Delete draft' : 'Mark listing sold'}
        onClose={() => setConfirmAction(null)}
        open={Boolean(confirmAction)}
      >
        <div className="p-6 sm:p-8">
          <p className="eyebrow text-clay dark:text-[#E7A88D]">
            {confirmAction?.kind === 'delete' ? 'Remove draft' : 'Close the sale'}
          </p>
          <h2 className="mt-3 font-display text-[1.8rem] leading-[1.03] tracking-[-0.04em] text-ink dark:text-canvas">
            {confirmAction?.kind === 'delete'
              ? 'Delete this draft?'
              : `Mark ${confirmAction?.listing.title ?? 'this parcel'} sold?`}
          </h2>
          <p className="mt-2.5 text-[12px] leading-relaxed text-ink/50 dark:text-canvas/45">
            {confirmAction?.kind === 'delete'
              ? 'This draft will be removed from your session workspace. This cannot be undone here.'
              : 'The parcel moves to your sold history and stops collecting new inquiries in this workspace.'}
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button onClick={() => setConfirmAction(null)} variant="outline">
              {confirmAction?.kind === 'delete' ? 'Keep draft' : 'Not yet'}
            </Button>
            <Button
              onClick={handleConfirm}
              variant={confirmAction?.kind === 'delete' ? 'clay' : 'primary'}
            >
              {confirmAction?.kind === 'delete' ? (
                <>
                  <Trash2 className="size-3.5" strokeWidth={1.9} />
                  Delete draft
                </>
              ) : (
                <>
                  <BadgeCheck className="size-3.5" strokeWidth={1.9} />
                  Mark as sold
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
