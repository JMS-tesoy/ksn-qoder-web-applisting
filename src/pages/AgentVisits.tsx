import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  Phone,
  XCircle,
} from 'lucide-react';
import type { Listing, Viewing, ViewingStatus } from '../types';
import { useListings } from '../context/ListingsContext';
import {
  formatViewingDate,
  formatViewingTime,
  relativeDayLabel,
} from '../lib/schedule';
import { cn, listingLocation, pluralize } from '../lib/utils';
import {
  canCancelViewing,
  canCompleteViewing,
  canConfirmViewing,
  canRescheduleViewing,
  sortViewingsForAgent,
  viewingStatusLabel,
} from '../lib/visits';
import { usePageTitle } from '../lib/usePageTitle';
import { useToast } from '../context/ToastContext';
import { useViewings } from '../context/ViewingsContext';
import { AgentSectionNav } from '../components/AgentSectionNav';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { PropertyImage } from '../components/PropertyImage';
import { ViewingStatusBadge } from '../components/ViewingStatusBadge';
import { RescheduleVisitModal } from '../components/agent/RescheduleVisitModal';

type StatusFilter = 'all' | ViewingStatus;

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'requested', label: 'Requested' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const iconActionClass =
  'grid size-9 shrink-0 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition hover:border-primary/30 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

export function AgentVisits() {
  const { listings } = useListings();
  usePageTitle('Visit requests');
  const { agentViewings, confirmViewing, completeViewing, cancelViewing } = useViewings();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resolveTarget, setResolveTarget] = useState<{
    kind: 'complete' | 'cancel';
    viewing: Viewing;
  } | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Viewing | null>(null);

  const listingById = useMemo(
    () => new Map(listings.map((listing) => [listing.id, listing])),
    [listings],
  );

  const sorted = useMemo(() => sortViewingsForAgent(agentViewings), [agentViewings]);
  const counts = useMemo(
    () => ({
      all: agentViewings.length,
      requested: agentViewings.filter((viewing) => viewing.status === 'requested').length,
      confirmed: agentViewings.filter((viewing) => viewing.status === 'confirmed').length,
      completed: agentViewings.filter((viewing) => viewing.status === 'completed').length,
      cancelled: agentViewings.filter((viewing) => viewing.status === 'cancelled').length,
    }),
    [agentViewings],
  );
  const visible = useMemo(
    () => (filter === 'all' ? sorted : sorted.filter((viewing) => viewing.status === filter)),
    [sorted, filter],
  );

  const handleConfirm = async (viewing: Viewing) => {
    if (busyId) return;
    setBusyId(viewing.id);
    try {
      await confirmViewing(viewing.id);
      showToast('Visit confirmed. The buyer has been notified in KSN.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to confirm this visit.', 'info');
    } finally {
      setBusyId(null);
    }
  };

  const handleResolve = async () => {
    if (!resolveTarget || busyId) return;
    const { kind, viewing } = resolveTarget;

    setBusyId(viewing.id);
    try {
      if (kind === 'complete') {
        await completeViewing(viewing.id);
        showToast('Visit marked completed. The buyer has been notified in KSN.');
      } else {
        await cancelViewing(viewing.id);
        showToast('Visit cancelled. The buyer has been notified in KSN.');
      }
      setResolveTarget(null);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to update this visit.', 'info');
    } finally {
      setBusyId(null);
    }
  };

  const rescheduleListing = rescheduleTarget
    ? listingById.get(rescheduleTarget.listingId)
    : undefined;

  return (
    <div className="container-wide pb-12 pt-4 sm:pb-20 sm:pt-9">
      <AgentSectionNav />

      <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-5">
        <div className="min-w-0 max-w-2xl">
          <p className="eyebrow text-on-surface-variant">Agent workspace · Visit requests</p>
          <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
            Visits, <span className="italic text-on-surface-variant">managed.</span>
          </h1>
          <p className="mt-2.5 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant sm:mt-3 sm:block">
            Confirm buyer visit requests, propose another time, or close the loop once the walk is
            done. Changes appear in the buyer&apos;s My visits page and notify them in KSN.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-3.5 text-body-md font-bold text-on-surface-variant max-lg:bg-surface">
            <CalendarClock className="size-3.5 text-primary" strokeWidth={1.9} />
            {counts.requested} awaiting confirmation
          </span>
        </div>
      </div>

      <div className="mt-5 grid max-w-3xl grid-cols-3 divide-x divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface sm:mt-7">
        <div className="px-4 py-4 sm:px-5">
          <Clock3 className="size-3.5 text-tertiary" strokeWidth={1.9} />
          <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
            {counts.requested}
          </p>
          <p className="mt-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
            Requested
          </p>
        </div>
        <div className="px-4 py-4 sm:px-5">
          <CalendarDays className="size-3.5 text-primary" strokeWidth={1.9} />
          <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
            {counts.confirmed}
          </p>
          <p className="mt-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
            Confirmed
          </p>
        </div>
        <div className="px-4 py-4 sm:px-5">
          <CheckCircle2 className="size-3.5 text-primary" strokeWidth={1.9} />
          <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
            {counts.completed}
          </p>
          <p className="mt-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
            Completed
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-1.5">
        {FILTERS.map((option) => {
          const active = filter === option.value;
          return (
            <button
              aria-pressed={active}
              className={cn(
                'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-label-md font-bold transition',
                active
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant text-on-surface-variant hover:border-primary/30 hover:text-primary',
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
                    ? 'bg-surface-low/20 text-white'
                    : 'bg-surface-container text-on-surface-variant',
                )}
              >
                {counts[option.value]}
              </span>
            </button>
          );
        })}
      </div>

      <section className="mt-5 sm:mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-body-md font-bold uppercase text-on-surface-variant">Requests</h2>
          <span className="text-label-md text-on-surface-variant">
            {visible.length} {pluralize(visible.length, 'visit')}
          </span>
        </div>

        {visible.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              action={
                filter !== 'all' ? (
                  <Button onClick={() => setFilter('all')} variant="outline">
                    Show all visits
                  </Button>
                ) : undefined
              }
              description={
                filter === 'all'
                  ? 'Visit requests for your listings will appear here.'
                  : 'No visits match this status. Show all visits to see the rest.'
              }
              eyebrow="Nothing in this view"
              title="No visit requests here."
            />
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface">
            {visible.map((viewing) => (
              <VisitRow
                key={viewing.id}
                busy={busyId === viewing.id}
                listing={listingById.get(viewing.listingId)}
                onCancel={() => setResolveTarget({ kind: 'cancel', viewing })}
                onComplete={() => setResolveTarget({ kind: 'complete', viewing })}
                onConfirm={() => handleConfirm(viewing)}
                onReschedule={() => setRescheduleTarget(viewing)}
                viewing={viewing}
              />
            ))}
          </ul>
        )}
      </section>

      <p className="mt-6 max-w-2xl text-label-sm leading-relaxed text-on-surface-variant">
        Only visit requests for your listings appear here. Confirmations, reschedules, and status
        changes are saved and trigger a KSN notification for the buyer.
      </p>

      {rescheduleTarget && rescheduleListing && (
        <RescheduleVisitModal
          key={rescheduleTarget.id}
          listing={rescheduleListing}
          onClose={() => setRescheduleTarget(null)}
          open
          viewing={rescheduleTarget}
        />
      )}

      <Modal
        className="sm:max-w-md"
        label={resolveTarget?.kind === 'complete' ? 'Mark visit completed' : 'Cancel visit'}
        onClose={() => setResolveTarget(null)}
        open={Boolean(resolveTarget)}
      >
        {resolveTarget && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-tertiary">
                {resolveTarget.kind === 'complete' ? 'Complete visit' : 'Cancel visit'}
              </p>
              <h2 className="mt-3 font-display text-headline-lg text-on-surface">
                {resolveTarget.kind === 'complete'
                  ? 'Mark this walk as done?'
                  : 'Cancel this visit?'}
              </h2>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              {listingById.get(resolveTarget.viewing.listingId)?.title} ·{' '}
              {formatViewingDate(resolveTarget.viewing.dateKey)} at{' '}
              {formatViewingTime(resolveTarget.viewing.time)}.
              {resolveTarget.kind === 'complete'
                ? ' The buyer will see it under Past visits.'
                : ' The buyer will see it under Cancelled and can request another time.'}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button onClick={() => setResolveTarget(null)} variant="outline">
                Keep as is
              </Button>
              <Button
                disabled={Boolean(busyId)}
                onClick={handleResolve}
                variant={resolveTarget.kind === 'complete' ? 'primary' : 'clay'}
              >
                {resolveTarget.kind === 'complete' ? (
                  <Check className="size-3.5" strokeWidth={2} />
                ) : (
                  <XCircle className="size-3.5" strokeWidth={1.9} />
                )}
                {resolveTarget.kind === 'complete' ? 'Mark completed' : 'Cancel visit'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function VisitRow({
  viewing,
  listing,
  busy,
  onConfirm,
  onReschedule,
  onComplete,
  onCancel,
}: {
  viewing: Viewing;
  listing?: Listing;
  busy: boolean;
  onConfirm: () => void;
  onReschedule: () => void;
  onComplete: () => void;
  onCancel: () => void;
}) {
  return (
    <li className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:gap-5 sm:p-5">
      <div className="flex min-w-0 flex-1 gap-3 sm:gap-4">
        {listing ? (
          <Link
            aria-label={`View ${listing.title}`}
            className="relative hidden h-20 w-24 shrink-0 overflow-hidden rounded-xl sm:block"
            to={`/listings/${listing.slug}`}
          >
            <PropertyImage alt={listing.title} sizes="96px" src={listing.images[0]} />
          </Link>
        ) : null}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <ViewingStatusBadge label={viewingStatusLabel(viewing)} status={viewing.status} />
            <span className="text-label-sm font-bold uppercase text-on-surface-variant">
              {viewing.reference}
            </span>
          </div>

          <p className="mt-1.5 font-display text-body-md font-semibold leading-tight text-on-surface">
            {listing?.title ?? 'Listing unavailable'}
          </p>
          {listing && (
            <Link
              className="mt-0.5 flex items-center gap-1 text-label-sm text-on-surface-variant transition hover:text-primary"
              to={`/listings/${listing.slug}`}
            >
              <MapPin className="size-2.5 shrink-0" strokeWidth={1.9} />
              <span className="truncate">
                {listingLocation(listing)} · {listing.id}
              </span>
            </Link>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-outline-variant bg-surface-container/60 px-3 py-2.5 text-label-md">
            <span className="inline-flex items-center gap-1.5 font-bold text-on-surface">
              <CalendarDays className="size-3.5 text-on-surface-variant" strokeWidth={1.8} />
              {formatViewingDate(viewing.dateKey)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-bold text-on-surface">
              <Clock3 className="size-3.5 text-on-surface-variant" strokeWidth={1.8} />
              {formatViewingTime(viewing.time)}
            </span>
            <span className="text-label-sm font-semibold text-on-surface-variant">
              {relativeDayLabel(viewing.dateKey)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-label-md text-on-surface-variant">
            <span className="font-bold text-on-surface">{viewing.contactName}</span>
            <a className="underline-offset-2 hover:text-primary hover:underline" href={`mailto:${viewing.contactEmail}`}>
              {viewing.contactEmail}
            </a>
            <a className="underline-offset-2 hover:text-primary hover:underline" href={`tel:${viewing.contactPhone.replace(/\s/g, '')}`}>
              {viewing.contactPhone}
            </a>
          </div>

          {viewing.note && (
            <p className="mt-2 line-clamp-2 text-label-md leading-relaxed text-on-surface-variant">
              {viewing.note}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-outline-variant pt-3 sm:max-w-[230px] sm:border-0 sm:pt-0">
        {canConfirmViewing(viewing) && (
          <Button disabled={busy} onClick={onConfirm} size="sm">
            <Check className="size-3.5" strokeWidth={2} />
            Confirm
          </Button>
        )}
        {canCompleteViewing(viewing) && (
          <Button disabled={busy} onClick={onComplete} size="sm">
            <CheckCircle2 className="size-3.5" strokeWidth={1.9} />
            Mark completed
          </Button>
        )}
        {canRescheduleViewing(viewing) && (
          <Button disabled={busy} onClick={onReschedule} size="sm" variant="outline">
            <CalendarClock className="size-3.5" strokeWidth={1.9} />
            Reschedule
          </Button>
        )}
        {canCancelViewing(viewing) && (
          <button
            aria-label={`Cancel visit ${viewing.reference}`}
            className={cn(
              iconActionClass,
              'hover:border-secondary/40 hover:text-tertiary disabled:pointer-events-none disabled:opacity-50',
            )}
            disabled={busy}
            onClick={onCancel}
            type="button"
          >
            <XCircle className="size-3.5" strokeWidth={1.9} />
          </button>
        )}
        <a
          aria-label={`Email ${viewing.contactName}`}
          className={iconActionClass}
          href={`mailto:${viewing.contactEmail}`}
        >
          <Mail className="size-3.5" strokeWidth={1.9} />
        </a>
        <a
          aria-label={`Call ${viewing.contactName}`}
          className={cn(iconActionClass, 'hidden sm:grid')}
          href={`tel:${viewing.contactPhone.replace(/\s/g, '')}`}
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
