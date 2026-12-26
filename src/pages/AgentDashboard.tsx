import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CreditCard,
  FileCheck2,
  Handshake,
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
import { cn, formatArea, formatNumber, formatPeso, listingLocation } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useAuth } from '../context/AuthContext';
import { agentListingErrorMessage, useAgentListings } from '../context/AgentListingsContext';
import { useAgentServices } from '../context/AgentServicesContext';
import { useLeads } from '../context/LeadsContext';
import { useMessages } from '../context/MessagesContext';
import { useOffers } from '../context/OffersContext';
import { useReservations } from '../context/ReservationsContext';
import { useToast } from '../context/ToastContext';
import { useViewings } from '../context/ViewingsContext';
import { VERIFICATION_STATUS_META, planById } from '../lib/agentServices';
import { avatarPublicUrl } from '../lib/avatars';
import { Button, buttonStyles } from '../components/Button';
import { AgentListingStatusBadge } from '../components/AgentListingStatusBadge';
import { AgentSectionNav } from '../components/AgentSectionNav';
import { EmptyState } from '../components/EmptyState';
import { ListingEditor } from '../components/ListingEditor';
import { Modal } from '../components/Modal';
import { PropertyImage } from '../components/PropertyImage';
import { UserAvatar } from '../components/UserAvatar';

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
 'grid size-10 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition hover:border-primary/30 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary      sm:size-8';

export function AgentDashboard() {
  usePageTitle('Agent workspace');
  const { user } = useAuth();
  const { agentListings, setListingStatus, removeListing } = useAgentListings();
  const {
    verification,
    missingDocCount,
    planId,
    cycle,
    invoices,
    activeBoostCount,
    isListingBoosted,
  } = useAgentServices();
  const { newCount: leadCount } = useLeads();
  const { agentThreads, advisorUnreadCount } = useMessages();
  const { agentViewings } = useViewings();
  const { agentOffers } = useOffers();
  const { agentReservations } = useReservations();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<FilterValue>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<AgentListing | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    kind: 'sold' | 'delete';
    listing: AgentListing;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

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
        .sort(
          (a, b) =>
            b.inquiries + b.viewings - (a.inquiries + a.viewings) ||
            b.updatedAt.localeCompare(a.updatedAt),
        )
        .slice(0, 3),
    [agentListings],
  );

  if (!user) return null;

  const openCreate = () => {
    setEditing(null);
    setEditorOpen(true);
  };

  const openEdit = (listing: AgentListing) => {
    setEditing(listing);
    setEditorOpen(true);
  };

  const togglePause = async (listing: AgentListing) => {
    if (busyId) return;
    const next = listing.status === 'active' ? 'paused' : 'active';
    setBusyId(listing.id);
    try {
      await setListingStatus(listing.id, next);
      showToast(
        next === 'paused'
          ? `${listing.title} paused — off the market for now.`
          : `${listing.title} is live again.`,
      );
    } catch (error) {
      showToast(agentListingErrorMessage(error), 'info');
    } finally {
      setBusyId(null);
    }
  };

  const publishDraft = async (listing: AgentListing) => {
    if (busyId) return;
    setBusyId(listing.id);
    try {
      await setListingStatus(listing.id, 'active');
      showToast(`${listing.title} published. It is now live in the public catalog.`);
    } catch (error) {
      showToast(agentListingErrorMessage(error), 'info');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirm = async () => {
    if (!confirmAction || busyId) return;
    const { kind, listing } = confirmAction;
    setBusyId(listing.id);
    try {
      if (kind === 'sold') {
        await setListingStatus(listing.id, 'sold');
        showToast(`${listing.title} marked as sold. Congratulations!`);
      } else {
        await removeListing(listing.id);
        showToast(`${listing.title} removed from the workspace.`);
      }
      setConfirmAction(null);
    } catch (error) {
      showToast(agentListingErrorMessage(error), 'info');
    } finally {
      setBusyId(null);
    }
  };

  const maxSignals = topPerformers[0]
    ? topPerformers[0].inquiries + topPerformers[0].viewings || 1
    : 1;
  const firstName = user.name.trim().split(/\s+/)[0] || 'there';
  const currentPlan = planById(planId);
  const dueInvoiceCount = invoices.filter((invoice) => invoice.status === 'due').length;
  const verificationMeta = VERIFICATION_STATUS_META[verification.status];
  const requestedVisitCount = agentViewings.filter(
    (viewing) => viewing.status === 'requested',
  ).length;
  const activeVisitCount = agentViewings.filter(
    (viewing) => viewing.status === 'requested' || viewing.status === 'confirmed',
  ).length;
  const offersAwaitingCount = agentOffers.filter((offer) => offer.status === 'submitted').length;
  const activeReservationCount = agentReservations.filter(
    (reservation) => reservation.status !== 'cancelled' && reservation.status !== 'completed',
  ).length;
  const tools = [
    {
      to: '/agent/offers',
      icon: Handshake,
      label: 'Offer review',
      value:
        offersAwaitingCount > 0
          ? `${offersAwaitingCount} awaiting review`
          : `${agentOffers.length} ${agentOffers.length === 1 ? 'offer' : 'offers'}`,
      note: 'Accept, counter, or decline',
    },
    {
      to: '/agent/reservations',
      icon: FileCheck2,
      label: 'Reservations',
      value:
        activeReservationCount > 0
          ? `${activeReservationCount} active ${activeReservationCount === 1 ? 'hold' : 'holds'}`
          : `${agentReservations.length} total`,
      note: 'Advance stages or cancel holds',
    },
    {
      to: '/agent/messages',
      icon: MessageCircle,
      label: 'Inquiries',
      value:
        advisorUnreadCount > 0
          ? `${advisorUnreadCount} unread`
          : `${agentThreads.length} ${agentThreads.length === 1 ? 'thread' : 'threads'}`,
      note: 'Buyer conversations in KSN',
    },
    {
      to: '/agent/visits',
      icon: CalendarDays,
      label: 'Visit requests',
      value:
        requestedVisitCount > 0
          ? `${requestedVisitCount} awaiting confirmation`
          : `${activeVisitCount} upcoming`,
      note: 'Confirm, reschedule, or complete',
    },
    {
      to: '/agent/verification',
      icon: ShieldCheck,
      label: 'Verification',
      value: verificationMeta.label,
      note:
        verification.status === 'verified'
          ? 'Documents on file'
          : verification.status === 'in_review'
            ? 'Admin review in progress'
            : `${missingDocCount} ${missingDocCount === 1 ? 'document' : 'documents'} left to attach`,
    },
    {
      to: '/agent/billing',
      icon: CreditCard,
      label: 'Billing',
      value: `${currentPlan.name} · ${cycle === 'annual' ? 'Annual' : 'Monthly'}`,
      note: dueInvoiceCount > 0
        ? `${dueInvoiceCount} ${dueInvoiceCount === 1 ? 'invoice' : 'invoices'} awaiting payment`
        : 'All invoices paid',
    },
    {
      to: '/agent/boosts',
      icon: Rocket,
      label: 'Boosts',
      value: activeBoostCount > 0 ? `${activeBoostCount} active` : 'None running',
      note: `${counts.active} live ${counts.active === 1 ? 'listing' : 'listings'} available to boost`,
    },
  ];

  return (
    <>
      <div className="container-wide pb-12 pt-4 sm:pb-20 sm:pt-9">
        <AgentSectionNav className="mb-5" />
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="eyebrow text-on-surface-variant ">Agent workspace</p>
              <Link
                aria-label={`Profile settings for ${user.name}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-primary-container py-1 pl-1 pr-2.5 text-label-sm font-bold uppercase text-primary transition hover:border-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                to="/account?tab=profile"
              >
                <UserAvatar
                  name={user.name}
                  size="xxs"
                  src={avatarPublicUrl(user.avatarPath)}
                  tone={user.avatarTone}
                />
                <span>Signed in · {firstName}</span>
              </Link>
            </div>
            <h1 className="mt-3 text-balance font-display text-headline-lg   text-on-surface  sm:text-display-lg">
              Your parcels, <span className="italic text-on-surface-variant ">in hand.</span>
            </h1>
            <p className="mt-3 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant sm:block">
              Inquiries and visit requests sync live with buyers. Listings, statuses, and
              services are saved to your account — published parcels appear in the public
              catalog.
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
                <span className="grid min-w-[16px] place-items-center rounded-full bg-tertiary px-1 py-0.5 text-label-sm font-bold leading-none text-on-tertiary">
                  {leadCount}
                </span>
              )}
            </Link>
            <Link
              className="inline-flex items-center justify-center gap-1.5 py-2 text-label-md font-bold uppercase  text-primary/70 transition hover:text-primary   sm:hidden"
              to="/listings"
            >
              View public catalog
              <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
            </Link>
            <Link
              className={cn(buttonStyles('outline', 'md'), 'hidden sm:inline-flex')}
              to="/agent/visits"
            >
              <CalendarDays className="size-3.5" strokeWidth={1.9} />
              Visit requests
              {requestedVisitCount > 0 && (
                <span className="grid min-w-[16px] place-items-center rounded-full bg-tertiary px-1 py-0.5 text-label-sm font-bold leading-none text-on-tertiary">
                  {requestedVisitCount}
                </span>
              )}
            </Link>
            <Link
              className={cn(buttonStyles('outline', 'md'), 'hidden sm:inline-flex')}
              to="/listings"
            >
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
              icon: Rocket,
              value: activeBoostCount,
              label: 'Active boosts',
              note: 'Confirmed by KSN admin',
            },
            {
              icon: MessageCircle,
              value: agentThreads.length,
              label: 'Buyer inquiries',
              note: 'Live buyer conversations',
            },
            {
              icon: CalendarDays,
              value: activeVisitCount,
              label: 'Visits booked',
              note:
                requestedVisitCount > 0
                  ? `${requestedVisitCount} awaiting confirmation`
                  : 'No visits awaiting confirmation',
            },
          ].map(({ icon: Icon, value, label, note }) => (
            <div
              className="rounded-2xl border border-outline-variant bg-surface-low p-3 max-lg:bg-surface sm:p-5"
              key={label}
            >
              <Icon className="size-3.5 text-on-surface-variant " strokeWidth={1.9} />
              <p className="mt-2 font-display text-headline-sm leading-none  text-on-surface  sm:mt-2.5 sm:text-headline-md">
                {value}
              </p>
              <p className="mt-1.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                {label}
              </p>
              <p className="mt-1 text-label-sm text-on-surface-variant">{note}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:mt-5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
          {tools.map(({ to, icon: Icon, label, value, note }) => (
            <Link
              className="group flex min-w-0 items-center gap-3 rounded-2xl border border-outline-variant bg-surface-low p-4 transition max-lg:bg-surface hover:border-primary/40 hover:bg-surface-container/60"
              key={to}
              to={to}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-container text-primary">
                <Icon className="size-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-label-sm font-bold uppercase text-on-surface-variant">
                  {label}
                </span>
                <span className="mt-0.5 block truncate text-body-md font-bold text-on-surface">
                  {value}
                </span>
                <span className="mt-0.5 block truncate text-label-sm text-on-surface-variant">
                  {note}
                </span>
              </span>
              <ArrowUpRight
                className="size-3.5 shrink-0 text-on-surface-variant transition group-hover:text-primary"
                strokeWidth={1.9}
              />
            </Link>
          ))}
        </div>

        <div className="mt-7 grid grid-cols-1 items-start gap-8 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
          <section className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-headline-sm  text-on-surface  sm:text-headline-md">
                  Your parcels
                </h2>
                <p className="mt-1 text-label-md text-on-surface-variant">
                  Everything in this workspace · {counts.all}{' '}
                  {counts.all === 1 ? 'listing' : 'listings'}. Listing edits and statuses are
                  saved to your account; inquiries and visits come from live records.
                </p>
              </div>
              <div className="-mx-4 flex w-[calc(100%+2rem)] gap-1.5 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                {FILTERS.map((option) => {
                  const active = filter === option.value;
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
                      onClick={() => setFilter(option.value)}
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
                        {counts[option.value]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {(counts.draft > 0 || counts.paused > 0 || requestedVisitCount > 0) && (
              <div className="mt-4 rounded-2xl border border-secondary/40 bg-secondary-container p-3 lg:hidden">
                <p className="text-label-sm font-bold uppercase text-tertiary">Needs attention</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {requestedVisitCount > 0 && (
                    <Link
                      className="inline-flex items-center gap-1 rounded-full bg-surface-low px-3 py-1.5 text-label-md font-semibold text-on-surface-variant transition hover:text-primary"
                      to="/agent/visits"
                    >
                      {requestedVisitCount} visit{' '}
                      {requestedVisitCount === 1 ? 'request' : 'requests'} to confirm
                    </Link>
                  )}
                  {counts.draft > 0 && (
                    <button
                      className="inline-flex items-center gap-1 rounded-full bg-surface-low px-3 py-1.5 text-label-md font-semibold text-on-surface-variant  transition hover:text-primary "
                      onClick={() => setFilter('draft')}
                      type="button"
                    >
                      {counts.draft} {counts.draft === 1 ? 'draft' : 'drafts'} to review
                    </button>
                  )}
                  {counts.paused > 0 && (
                    <button
                      className="inline-flex items-center gap-1 rounded-full bg-surface-low px-3 py-1.5 text-label-md font-semibold text-on-surface-variant  transition hover:text-primary "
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
              <ul className="mt-3 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface sm:mt-5">
                {visible.map((listing) => (
                  <li
                    className="flex flex-col gap-3 p-3 transition hover:bg-surface-container/60  sm:flex-row sm:items-center sm:gap-5 sm:p-5"
                    key={listing.id}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                      <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-surface-container  sm:size-20">
                        <PropertyImage alt={listing.title} sizes="80px" src={listing.image} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <AgentListingStatusBadge status={listing.status} />
                          {isListingBoosted(listing.id) && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2 py-1 text-label-sm font-bold uppercase text-primary">
                              <Rocket className="size-2.5" strokeWidth={2.2} />
                              Boosted
                            </span>
                          )}
                          <span className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                            {listing.id}
                          </span>
                        </div>
                        <h3 className="mt-1.5 truncate font-display text-title-md leading-tight  text-on-surface  sm:text-title-md">
                          {listing.title}
                        </h3>
                        <p className="mt-1 truncate text-label-md text-on-surface-variant ">
                          {listingLocation(listing)} · {listing.propertyType} ·{' '}
                          {formatArea(listing.areaSqm)}
                        </p>
                        <p className="mt-1.5 text-body-md font-bold text-primary ">
                          {formatPeso(listing.price)}
                        </p>
                      </div>
                    </div>

                    <dl className="grid w-full grid-cols-2 gap-3 border-y border-outline-variant py-2 text-center  sm:w-[124px] sm:border-0 sm:py-0">
                      {[
                        ['Inquiries', listing.inquiries],
                        ['Visits', listing.viewings],
                      ].map(([label, value]) => (
                        <div className="flex flex-col-reverse" key={label}>
                          <dt className="mt-0.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                            {label}
                          </dt>
                          <dd className="text-body-md font-bold text-on-surface ">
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
                      {listing.status === 'active' && (
                        <Link
                          aria-label={
                            isListingBoosted(listing.id)
                              ? `Manage boost for ${listing.title}`
                              : `Boost ${listing.title}`
                          }
                          className={cn(
                            actionClass,
                            isListingBoosted(listing.id) &&
                              'border-primary bg-primary-container text-primary',
                          )}
                          to={`/agent/boosts?listing=${listing.id}`}
                        >
                          <Rocket className="size-3.5" strokeWidth={1.9} />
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
                          disabled={busyId === listing.id}
                          onClick={() => void togglePause(listing)}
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
                          disabled={busyId === listing.id}
                          onClick={() => void publishDraft(listing)}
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
 'hover:border-secondary/40 hover:text-tertiary ',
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
            <section className="rounded-2xl border border-outline-variant bg-surface-low p-5 max-lg:bg-surface ">
              <h2 className="text-label-md font-bold uppercase  text-on-surface-variant ">
                Top performers
              </h2>
              {topPerformers.length === 0 ? (
                <p className="mt-3 text-label-md leading-relaxed text-on-surface-variant ">
                  Publish a listing to start collecting inquiries and visits.
                </p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {topPerformers.map((listing) => (
                    <li key={listing.id}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-label-md font-semibold text-on-surface ">
                          {listing.title}
                        </span>
                        <span className="shrink-0 text-label-sm font-bold text-on-surface-variant ">
                          {formatNumber(listing.inquiries)} inq · {formatNumber(listing.viewings)} visits
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-container ">
                        <div
                          className="h-full rounded-full bg-primary "
                          style={{
                            width: `${Math.max(
                              8,
                              Math.round(
                                ((listing.inquiries + listing.viewings) / maxSignals) * 100,
                              ),
                            )}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-4 border-t border-outline-variant pt-3 text-label-sm leading-relaxed text-on-surface-variant ">
                Ranked by inquiries and visits from live records.
              </p>
            </section>

            <section className="hidden rounded-2xl border border-outline-variant bg-surface-low p-5    lg:block">
              <h2 className="text-label-md font-bold uppercase  text-on-surface-variant ">
                Needs attention
              </h2>
              {counts.draft + counts.paused + requestedVisitCount === 0 ? (
                <p className="mt-3 flex items-start gap-2 text-label-md leading-relaxed text-on-surface-variant ">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary " strokeWidth={2.4} />
                  Everything is tidy — all parcels are live or closed.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {requestedVisitCount > 0 && (
                    <li>
                      <Link
                        className="flex w-full items-center justify-between rounded-xl bg-surface-container px-3 py-2.5 text-left text-label-md font-semibold text-on-surface-variant transition hover:text-primary"
                        to="/agent/visits"
                      >
                        {requestedVisitCount} visit{' '}
                        {requestedVisitCount === 1 ? 'request' : 'requests'} awaiting confirmation
                        <ArrowUpRight className="size-3" strokeWidth={2} />
                      </Link>
                    </li>
                  )}
                  {counts.draft > 0 && (
                    <li>
                      <button
                        className="flex w-full items-center justify-between rounded-xl bg-surface-container px-3 py-2.5 text-left text-label-md font-semibold text-on-surface-variant transition hover:text-primary "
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
                        className="flex w-full items-center justify-between rounded-xl bg-surface-container px-3 py-2.5 text-left text-label-md font-semibold text-on-surface-variant transition hover:text-primary "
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

            <p className="px-1 text-label-sm leading-relaxed text-on-surface-variant ">
              Listings, statuses, and services are saved to your account and sync live. Boosts go
              live after a KSN admin confirms payment.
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
          <p className="eyebrow text-tertiary ">
            {confirmAction?.kind === 'delete' ? 'Remove draft' : 'Close the sale'}
          </p>
          <h2 className="mt-3 font-display text-headline-md   text-on-surface ">
            {confirmAction?.kind === 'delete'
              ? 'Delete this draft?'
              : `Mark ${confirmAction?.listing.title ?? 'this parcel'} sold?`}
          </h2>
          <p className="mt-2.5 text-body-md leading-relaxed text-on-surface-variant ">
            {confirmAction?.kind === 'delete'
              ? 'This draft will be removed from your workspace. This cannot be undone.'
              : 'The parcel moves to your sold history and is removed from the public catalog.'}
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button disabled={busyId !== null} onClick={() => setConfirmAction(null)} variant="outline">
              {confirmAction?.kind === 'delete' ? 'Keep draft' : 'Not yet'}
            </Button>
            <Button
              disabled={busyId !== null}
              onClick={() => void handleConfirm()}
              variant={confirmAction?.kind === 'delete' ? 'clay' : 'primary'}
            >
              {confirmAction?.kind === 'delete' ? (
                <>
                  <Trash2 className="size-3.5" strokeWidth={1.9} />
                  {busyId ? 'Deleting...' : 'Delete draft'}
                </>
              ) : (
                <>
                  <BadgeCheck className="size-3.5" strokeWidth={1.9} />
                  {busyId ? 'Saving...' : 'Mark as sold'}
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
