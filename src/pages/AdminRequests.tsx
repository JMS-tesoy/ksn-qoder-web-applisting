import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Clock3,
  LoaderCircle,
  MapPin,
  Phone,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  UserRound,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../lib/usePageTitle';
import { formatApplicationTimestamp } from '../lib/agentApplications';
import {
  fetchSellerRequests,
  sellerRequestErrorMessage,
  updateSellerRequestStatus,
  type SellerRequest,
  type SellerRequestStatus,
} from '../lib/sellerRequests';
import { Button, buttonStyles } from '../components/Button';
import { AdminSectionTabs } from '../components/AdminSectionTabs';
import { TopographicLines } from '../components/TopographicLines';
import { cn } from '../lib/utils';

type FilterValue = 'all' | SellerRequestStatus;

const FILTERS: Array<{ value: FilterValue; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'closed', label: 'Closed' },
];

const STATUS_META: Record<
  SellerRequestStatus,
  { label: string; badge: string; description: string }
> = {
  new: {
    label: 'New',
    badge: 'bg-secondary-container text-on-secondary-container',
    description: 'Waiting for an advisor to make first contact.',
  },
  contacted: {
    label: 'Contacted',
    badge: 'bg-primary-container text-primary',
    description: 'An advisor has followed up with the landowner.',
  },
  closed: {
    label: 'Closed',
    badge: 'bg-surface-container text-on-surface-variant',
    description: 'No further follow-up planned.',
  },
};

export function AdminRequests() {
  usePageTitle('Land requests');
  const { user } = useAuth();
  const { showToast } = useToast();
  const [requests, setRequests] = useState<SellerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState<FilterValue>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetchSellerRequests()
      .then((result) => {
        if (!cancelled) setRequests(result);
      })
      .catch((failure) => {
        if (!cancelled) setLoadError(sellerRequestErrorMessage(failure));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const counts = useMemo(
    () => ({
      all: requests.length,
      new: requests.filter((item) => item.status === 'new').length,
      contacted: requests.filter((item) => item.status === 'contacted').length,
      closed: requests.filter((item) => item.status === 'closed').length,
    }),
    [requests],
  );

  const visible = useMemo(
    () => (filter === 'all' ? requests : requests.filter((item) => item.status === filter)),
    [filter, requests],
  );

  const handleStatus = async (request: SellerRequest, status: SellerRequestStatus) => {
    if (busyId) return;
    setBusyId(request.id);
    setActionError('');
    try {
      const updated = await updateSellerRequestStatus(request.id, status);
      setRequests((current) =>
        current.map((item) => (item.id === request.id ? updated : item)),
      );
      const meta = STATUS_META[status];
      showToast(
        status === 'new'
          ? 'Request reopened for follow-up.'
          : `Marked ${meta.label.toLowerCase()} for ${request.name}.`,
      );
    } catch (failure) {
      setActionError(sellerRequestErrorMessage(failure));
    } finally {
      setBusyId(null);
    }
  };

  const filterLabel = FILTERS.find((item) => item.value === filter)?.label ?? 'All';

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
            <Link className="transition hover:text-on-surface" to="/admin/agents">
              Admin review
            </Link>
            <span aria-hidden="true" className="text-outline">
              /
            </span>
            <span aria-current="page">Land requests</span>
          </nav>
          <AdminSectionTabs active="requests" />

          <div className="mt-4 flex flex-col gap-4 sm:mt-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="eyebrow text-on-surface-variant">Administrator review</p>
              <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
                Land requests
              </h1>
              <p className="mt-3 max-w-2xl text-body-md leading-relaxed text-on-surface-variant">
                Valuation and listing requests sent from the website. Contact the landowner, then
                mark the request so the team knows where follow-up stands.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
              {user ? (
                <span className="hidden text-label-md text-on-surface-variant sm:block">
                  Signed in as <span className="font-semibold text-on-surface">{user.name}</span>
                </span>
              ) : null}
              <Button
                disabled={loading}
                onClick={() => setReloadKey((value) => value + 1)}
                variant="outline"
              >
                <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} strokeWidth={1.8} />
                Refresh
              </Button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-outline-variant bg-surface px-4 py-3.5">
              <span className="flex items-center gap-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
                <ClipboardList className="size-3.5" strokeWidth={1.9} />
                New
              </span>
              <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
                {counts.new}
              </p>
              <p className="mt-1.5 text-label-sm text-on-surface-variant">
                Waiting for first contact
              </p>
            </div>
            <div className="rounded-2xl border border-outline-variant bg-surface px-4 py-3.5">
              <span className="flex items-center gap-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
                <Phone className="size-3.5" strokeWidth={1.9} />
                Contacted
              </span>
              <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
                {counts.contacted}
              </p>
              <p className="mt-1.5 text-label-sm text-on-surface-variant">
                Follow-up in progress
              </p>
            </div>
            <div className="rounded-2xl border border-outline-variant bg-surface px-4 py-3.5">
              <span className="flex items-center gap-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
                <Clock3 className="size-3.5" strokeWidth={1.9} />
                Closed
              </span>
              <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
                {counts.closed}
              </p>
              <p className="mt-1.5 text-label-sm text-on-surface-variant">
                No further follow-up
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="container-wide pb-12 pt-6 sm:pb-20 sm:pt-9">
        <div className="mb-4 flex flex-wrap gap-1.5">
          {FILTERS.map((item) => {
            const current = item.value === filter;
            return (
              <button
                aria-pressed={current}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-label-md font-bold transition',
                  current
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-outline-variant bg-surface text-on-surface-variant hover:text-on-surface',
                )}
                key={item.value}
                onClick={() => setFilter(item.value)}
                type="button"
              >
                {item.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 text-label-sm',
                    current ? 'bg-on-primary/20' : 'bg-surface-container',
                  )}
                >
                  {counts[item.value]}
                </span>
              </button>
            );
          })}
        </div>

        {actionError ? (
          <p
            className="mb-4 flex items-start gap-2 rounded-2xl border border-error/30 bg-error-container px-4 py-3 text-label-md leading-relaxed text-on-error-container"
            role="alert"
          >
            <ShieldAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.9} />
            {actionError}
          </p>
        ) : null}

        {loading ? (
          <section className="surface flex items-center gap-3 rounded-2xl p-6">
            <LoaderCircle className="size-5 animate-spin text-primary" strokeWidth={1.9} />
            <div>
              <p className="font-display text-headline-sm text-on-surface">Loading requests…</p>
              <p className="mt-1 text-body-md text-on-surface-variant">
                Fetching landowner valuation requests.
              </p>
            </div>
          </section>
        ) : loadError ? (
          <section className="surface rounded-2xl p-6">
            <span className="grid size-11 place-items-center rounded-full bg-error-container text-on-error-container">
              <ShieldAlert className="size-5" strokeWidth={1.8} />
            </span>
            <h2 className="mt-4 font-display text-headline-md text-on-surface">
              We couldn&apos;t load land requests.
            </h2>
            <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant">{loadError}</p>
            <Button
              className="mt-4"
              onClick={() => setReloadKey((value) => value + 1)}
              variant="outline"
            >
              <RotateCcw className="size-3.5" strokeWidth={1.9} />
              Try again
            </Button>
          </section>
        ) : (
          <section className="surface overflow-hidden rounded-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant px-4 py-4 sm:px-5">
              <div>
                <p className="eyebrow text-on-surface-variant">Follow-up queue</p>
                <h2 className="mt-1 font-display text-headline-sm leading-tight text-on-surface">
                  {filterLabel === 'All' ? 'All land requests' : `${filterLabel} requests`}
                </h2>
                <p className="mt-1 text-label-md text-on-surface-variant">
                  Newest requests first. {filter === 'all' ? '' : `${STATUS_META[filter].description} `}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-2.5 py-1 text-label-sm font-semibold text-on-surface-variant">
                <ClipboardList className="size-3.5" strokeWidth={1.9} />
                {visible.length}
              </span>
            </div>
            {visible.length === 0 ? (
              <div className="px-5 py-8">
                <p className="font-display text-headline-sm text-on-surface">
                  {requests.length === 0
                    ? 'No land requests yet.'
                    : `No ${filterLabel.toLowerCase()} requests.`}
                </p>
                <p className="mt-1.5 text-label-md leading-relaxed text-on-surface-variant">
                  {requests.length === 0
                    ? 'When a landowner submits the “List your land” form, the request appears here for follow-up.'
                    : 'Choose another filter to see the rest of the queue.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {visible.map((request) => {
                  const meta = STATUS_META[request.status];
                  const busy = busyId !== null;
                  const telHref = `tel:${request.phone.replace(/[^0-9+]/g, '')}`;
                  return (
                    <li
                      className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between"
                      key={request.id}
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              'inline-flex items-center rounded-full px-2.5 py-0.5 text-label-sm font-bold',
                              meta.badge,
                            )}
                          >
                            {meta.label}
                          </span>
                          <span className="text-label-sm text-on-surface-variant">
                            Received {formatApplicationTimestamp(request.createdAt)}
                          </span>
                          {request.updatedAt !== request.createdAt ? (
                            <span className="text-label-sm text-on-surface-variant">
                              · Updated {formatApplicationTimestamp(request.updatedAt)}
                            </span>
                          ) : null}
                        </div>
                        <p className="flex items-center gap-1.5 break-words text-body-md font-bold text-on-surface">
                          <UserRound className="size-4 shrink-0 text-on-surface-variant" strokeWidth={1.8} />
                          {request.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-label-md text-on-surface-variant">
                          <a
                            className="inline-flex items-center gap-1.5 font-semibold text-primary underline decoration-primary/30 underline-offset-2"
                            href={telHref}
                          >
                            <Phone className="size-3.5" strokeWidth={1.8} />
                            {request.phone}
                          </a>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="size-3.5" strokeWidth={1.8} />
                            {request.city}
                          </span>
                          <span>
                            {request.landType} · {request.areaText}
                          </span>
                        </div>
                        {request.notes ? (
                          <p className="max-w-2xl whitespace-pre-line break-words text-label-md leading-relaxed text-on-surface-variant">
                            Notes: {request.notes}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        {request.status === 'new' ? (
                          <>
                            <Button
                              disabled={busy}
                              onClick={() => void handleStatus(request, 'contacted')}
                              size="sm"
                            >
                              <CheckCircle2 className="size-3.5" strokeWidth={1.9} />
                              Mark contacted
                            </Button>
                            <button
                              className={buttonStyles('outline', 'sm')}
                              disabled={busy}
                              onClick={() => void handleStatus(request, 'closed')}
                              type="button"
                            >
                              <XCircle className="size-3.5" strokeWidth={1.9} />
                              Close
                            </button>
                          </>
                        ) : request.status === 'contacted' ? (
                          <>
                            <Button
                              disabled={busy}
                              onClick={() => void handleStatus(request, 'closed')}
                              size="sm"
                            >
                              <CheckCircle2 className="size-3.5" strokeWidth={1.9} />
                              Mark closed
                            </Button>
                            <button
                              className={buttonStyles('outline', 'sm')}
                              disabled={busy}
                              onClick={() => void handleStatus(request, 'new')}
                              type="button"
                            >
                              <RotateCcw className="size-3.5" strokeWidth={1.9} />
                              Reopen
                            </button>
                          </>
                        ) : (
                          <button
                            className={buttonStyles('outline', 'sm')}
                            disabled={busy}
                            onClick={() => void handleStatus(request, 'new')}
                            type="button"
                          >
                            <RotateCcw className="size-3.5" strokeWidth={1.9} />
                            Reopen
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}
