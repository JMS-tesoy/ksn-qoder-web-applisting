import { useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Rocket,
  Sparkles,
} from 'lucide-react';
import type {
  BoostPackageId,
  BoostRequest,
  BoostRequestStatus,
  ListingBoost,
} from '../types';
import {
  BOOST_PACKAGES,
  boostPackageById,
} from '../lib/agentServices';
import {
  formatDate,
  formatPeso,
  listingLocation,
} from '../lib/utils';
import { parseDateKey, todayKey } from '../lib/schedule';
import { usePageTitle } from '../lib/usePageTitle';
import { useAgentListings } from '../context/AgentListingsContext';
import { agentServicesErrorMessage, useAgentServices } from '../context/AgentServicesContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from '../components/Button';
import { AgentSectionNav } from '../components/AgentSectionNav';
import { Modal } from '../components/Modal';
import { PropertyImage } from '../components/PropertyImage';
import { TopographicLines } from '../components/TopographicLines';

const REQUEST_STATUS_META: Record<BoostRequestStatus, { label: string; className: string }> = {
  pending_payment: {
    label: 'Payment pending',
    className: 'bg-secondary-container text-on-secondary-container',
  },
  awaiting_verification: {
    label: 'Awaiting verification',
    className: 'bg-surface-container text-on-surface-variant',
  },
  approved: {
    label: 'Approved',
    className: 'bg-primary-container text-on-primary-container',
  },
  rejected: {
    label: 'Payment not verified',
    className: 'bg-error-container text-on-error-container',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-surface-container text-on-surface-variant',
  },
};

function daysLeft(expiresAt: string) {
  const difference = Math.round(
    (parseDateKey(expiresAt).getTime() - parseDateKey(todayKey()).getTime()) / 86_400_000,
  );
  return Math.max(0, difference);
}

export function AgentBoosts() {
  usePageTitle('Boost a listing');
  const { agentListings } = useAgentListings();
  const {
    boosts,
    boostRequests,
    activeBoostCount,
    requestBoost,
    submitBoostPayment,
    cancelBoostRequest,
    endBoost,
    isListingBoosted,
    refresh,
  } = useAgentServices();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const liveListings = useMemo(
    () => agentListings.filter((listing) => listing.status === 'active'),
    [agentListings],
  );
  const requestedListingId = searchParams.get('listing');
  const initialListingId =
    liveListings.find((listing) => listing.id === requestedListingId)?.id ??
    liveListings[0]?.id ??
    '';

  const [selectedListingId, setSelectedListingId] = useState(initialListingId);
  const [selectedPackageId, setSelectedPackageId] = useState<BoostPackageId>('featured');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [endTarget, setEndTarget] = useState<ListingBoost | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<BoostRequest | null>(null);
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [cancelTarget, setCancelTarget] = useState<BoostRequest | null>(null);
  const [busy, setBusy] = useState<'request' | 'end' | 'payment' | 'cancel' | 'refresh' | null>(
    null,
  );

  const resolvedListingId = liveListings.some((listing) => listing.id === selectedListingId)
    ? selectedListingId
    : initialListingId;
  const selectedListing =
    liveListings.find((listing) => listing.id === resolvedListingId) ?? null;
  const selectedPackage = boostPackageById(selectedPackageId);
  const selectedAlreadyBoosted = selectedListing
    ? isListingBoosted(selectedListing.id)
    : false;

  const openRequests = useMemo(
    () =>
      boostRequests.filter(
        (request) =>
          request.status === 'pending_payment' || request.status === 'awaiting_verification',
      ),
    [boostRequests],
  );
  const requestHistory = useMemo(
    () =>
      boostRequests
        .filter((request) => request.status === 'rejected' || request.status === 'cancelled')
        .slice(0, 10),
    [boostRequests],
  );
  const selectedOpenRequest = selectedListing
    ? openRequests.find((request) => request.listingId === selectedListing.id) ?? null
    : null;
  const selectedHasOpenRequest = Boolean(selectedOpenRequest);

  const activeBoosts = boosts.filter((boost) => boost.status === 'active');
  const endedBoosts = boosts.filter((boost) => boost.status === 'ended');

  const listingFor = (listingId: string) =>
    agentListings.find((listing) => listing.id === listingId);

  const openPaymentDialog = (request: BoostRequest) => {
    setPaymentTarget(request);
    setPaymentReference('');
    setPaymentError('');
  };

  const closePaymentDialog = () => {
    if (busy === 'payment') return;
    setPaymentTarget(null);
    setPaymentReference('');
    setPaymentError('');
  };

  const handleRequest = async () => {
    if (!selectedListing || busy) return;
    setBusy('request');
    try {
      const request = await requestBoost(selectedListing.id, selectedPackageId);
      setConfirmOpen(false);
      showToast(
        `Payment request ${request.id} created for ${selectedListing.title}. Submit your payment reference to continue.`,
      );
      openPaymentDialog(request);
    } catch (error) {
      setConfirmOpen(false);
      showToast(agentServicesErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const handleSubmitPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!paymentTarget || busy) return;
    const reference = paymentReference.trim();
    if (reference.length < 4 || reference.length > 64) {
      setPaymentError('Enter a payment reference between 4 and 64 characters.');
      return;
    }
    setBusy('payment');
    setPaymentError('');
    try {
      await submitBoostPayment(paymentTarget.id, reference);
      setPaymentTarget(null);
      setPaymentReference('');
      showToast(
        'Payment reference submitted. A KSN admin will confirm it before the boost starts.',
      );
    } catch (error) {
      setPaymentError(agentServicesErrorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget || busy) return;
    setBusy('cancel');
    try {
      const request = await cancelBoostRequest(cancelTarget.id);
      const listing = listingFor(request.listingId);
      setCancelTarget(null);
      showToast(
        listing ? `Payment request cancelled for ${listing.title}.` : 'Payment request cancelled.',
      );
    } catch (error) {
      setCancelTarget(null);
      showToast(agentServicesErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const handleEnd = async () => {
    if (!endTarget || busy) return;
    setBusy('end');
    try {
      await endBoost(endTarget.id);
      const listing = listingFor(endTarget.listingId);
      setEndTarget(null);
      showToast(listing ? `Boost ended for ${listing.title}.` : 'Boost ended.');
    } catch (error) {
      setEndTarget(null);
      showToast(agentServicesErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const handleRefresh = async () => {
    if (busy) return;
    setBusy('refresh');
    try {
      await refresh();
    } catch {
      showToast('Could not refresh boost requests. Please try again.', 'info');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <section className="relative overflow-hidden border-b border-outline-variant bg-surface-container">
        <TopographicLines className="absolute -right-52 -top-64 h-[720px] w-[720px] text-primary/[0.045]" />
        <div className="container-wide relative pb-6 pt-4 sm:pb-10 sm:pt-9">
          <AgentSectionNav />
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 max-w-2xl">
              <p className="eyebrow text-on-surface-variant">Agent workspace · Boosts</p>
              <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
                More eyes, <span className="italic text-on-surface-variant">on purpose.</span>
              </h1>
              <p className="mt-3 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant sm:block">
                Put a live parcel in front of more buyers for a few days. Request a package, submit
                your payment reference, and a KSN admin confirms it before the boost goes live.
              </p>
            </div>
            <span className="inline-flex h-10 w-fit items-center gap-2 rounded-full border border-outline-variant bg-surface-low px-4 text-label-md font-bold text-on-surface-variant max-lg:bg-surface">
              <Rocket className="size-3.5 text-primary" strokeWidth={1.9} />
              {activeBoostCount} active {activeBoostCount === 1 ? 'boost' : 'boosts'}
            </span>
          </div>
        </div>
      </section>

      <div className="container-wide pb-12 pt-6 sm:pb-20 sm:pt-9">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
          <div className="min-w-0 space-y-8">
            <section>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-headline-sm text-on-surface sm:text-headline-md">
                    Active boosts
                  </h2>
                  <p className="mt-1 text-label-md text-on-surface-variant">
                    Placements running on your account.
                  </p>
                </div>
                <span className="hidden text-label-md text-on-surface-variant sm:block">
                  {activeBoosts.length} running
                </span>
              </div>

              {activeBoosts.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-dashed border-outline-variant bg-surface-low/50 px-6 py-10 max-lg:bg-surface text-center sm:mt-4">
                  <span className="mx-auto grid size-11 place-items-center rounded-full bg-primary-container text-primary">
                    <Rocket className="size-4" strokeWidth={1.8} />
                  </span>
                  <p className="mt-4 font-display text-title-md text-on-surface">
                    No boosts running right now.
                  </p>
                  <p className="mx-auto mt-1.5 max-w-sm text-label-md leading-relaxed text-on-surface-variant">
                    Pick a live listing and a package to request a boost. It starts once a KSN
                    admin confirms your payment.
                  </p>
                </div>
              ) : (
                <ul className="mt-3 space-y-3 sm:mt-4">
                  {activeBoosts.map((boost) => {
                    const listing = listingFor(boost.listingId);
                    if (!listing) return null;
                    const pkg = boostPackageById(boost.packageId);
                    const remaining = daysLeft(boost.expiresAt);
                    return (
                      <li
                        className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface"
                        key={boost.id}
                      >
                        <div className="grid sm:grid-cols-[132px_1fr]">
                          <div className="relative h-36 overflow-hidden sm:h-full sm:min-h-[164px]">
                            <PropertyImage
                              alt={`${listing.title} in ${listing.city}`}
                              sizes="(min-width: 640px) 132px, 100vw"
                              src={listing.image}
                            />
                            <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-label-sm font-bold uppercase text-on-primary">
                              <Rocket className="size-2.5" strokeWidth={2.2} />
                              Boosted
                            </span>
                          </div>
                          <div className="flex min-w-0 flex-col p-4 sm:p-5">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-label-sm font-bold uppercase text-on-surface-variant">
                                  {pkg.name} · {pkg.days} days
                                </p>
                                <h3 className="mt-1 font-display text-title-md leading-snug text-on-surface">
                                  {listing.title}
                                </h3>
                                <p className="mt-1 text-label-md text-on-surface-variant">
                                  {listingLocation(listing)}
                                </p>
                              </div>
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/20 bg-primary-container/60 px-2.5 py-1 text-label-sm font-bold text-primary">
                                <Clock3 className="size-3" strokeWidth={2} />
                                {remaining === 0
                                  ? 'Ends today'
                                  : `${remaining} ${remaining === 1 ? 'day' : 'days'} left`}
                              </span>
                            </div>

                            <div className="mt-4 flex items-center gap-2 text-label-sm text-on-surface-variant">
                              <CalendarDays className="size-3.5 shrink-0" strokeWidth={1.8} />
                              {formatDate(boost.startedAt)} – {formatDate(boost.expiresAt)}
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-4">
                              {listing.publicSlug ? (
                                <Link
                                  className="inline-flex items-center gap-1 text-label-md font-semibold text-on-surface-variant transition hover:text-primary"
                                  to={`/listings/${listing.publicSlug}`}
                                >
                                  View public page
                                  <ArrowUpRight className="size-3" strokeWidth={1.9} />
                                </Link>
                              ) : (
                                <span className="text-label-sm text-on-surface-variant">
                                  Created in this workspace
                                </span>
                              )}
                              <Button
                                disabled={busy !== null}
                                onClick={() => setEndTarget(boost)}
                                size="sm"
                                variant="ghost"
                              >
                                End boost
                              </Button>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-headline-sm text-on-surface sm:text-headline-md">
                    Payment requests
                  </h2>
                  <p className="mt-1 text-label-md text-on-surface-variant">
                    Boost requests waiting for payment or KSN admin confirmation.
                  </p>
                </div>
                <Button
                  disabled={busy !== null}
                  onClick={() => void handleRefresh()}
                  size="sm"
                  variant="outline"
                >
                  <RefreshCw
                    className={busy === 'refresh' ? 'size-3.5 animate-spin' : 'size-3.5'}
                    strokeWidth={1.9}
                  />
                  Refresh
                </Button>
              </div>

              {openRequests.length === 0 ? (
                <div className="mt-3 rounded-2xl border border-dashed border-outline-variant bg-surface-low/50 px-6 py-8 max-lg:bg-surface text-center sm:mt-4">
                  <p className="font-display text-title-md text-on-surface">
                    No payment requests open.
                  </p>
                  <p className="mx-auto mt-1.5 max-w-sm text-label-md leading-relaxed text-on-surface-variant">
                    Create a boost to start a payment request. It appears here until a KSN admin
                    confirms your payment.
                  </p>
                </div>
              ) : (
                <ul className="mt-3 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface sm:mt-4">
                  {openRequests.map((request) => {
                    const listing = listingFor(request.listingId);
                    const pkg = boostPackageById(request.packageId);
                    const meta = REQUEST_STATUS_META[request.status];
                    return (
                      <li className="flex flex-col gap-3 p-4 sm:p-5" key={request.id}>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex min-w-0 items-start gap-3">
                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-container text-on-surface-variant">
                              <Rocket className="size-4" strokeWidth={1.8} />
                            </span>
                            <div className="min-w-0">
                              <p className="text-label-sm font-bold uppercase text-on-surface-variant">
                                {request.id} · {formatDate(request.createdAt)}
                              </p>
                              <p className="mt-0.5 break-words text-body-md font-bold text-on-surface">
                                {listing?.title ?? request.listingId}
                              </p>
                              <p className="mt-0.5 text-label-md text-on-surface-variant">
                                {pkg.name} · {pkg.days} days · {formatPeso(request.amount)}
                              </p>
                              {request.submittedAt && (
                                <p className="mt-1 break-words text-label-md text-on-surface-variant">
                                  {request.paymentReference ? (
                                    <>
                                      Reference:{' '}
                                      <span className="font-semibold text-on-surface">
                                        {request.paymentReference}
                                      </span>{' '}
                                      ·{' '}
                                    </>
                                  ) : null}
                                  Submitted {formatDate(request.submittedAt)}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-label-sm font-semibold uppercase ${meta.className}`}
                            >
                              {request.status === 'awaiting_verification' && (
                                <Clock3 className="size-3" strokeWidth={2} />
                              )}
                              {meta.label}
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {request.status === 'pending_payment' && (
                                <Button
                                  disabled={busy !== null}
                                  onClick={() => openPaymentDialog(request)}
                                  size="sm"
                                >
                                  Submit payment
                                </Button>
                              )}
                              {request.status === 'awaiting_verification' && (
                                <Button
                                  disabled={busy !== null}
                                  onClick={() => openPaymentDialog(request)}
                                  size="sm"
                                  variant="outline"
                                >
                                  Update reference
                                </Button>
                              )}
                              <Button
                                disabled={busy !== null}
                                onClick={() => setCancelTarget(request)}
                                size="sm"
                                variant="ghost"
                              >
                                Cancel request
                              </Button>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {requestHistory.length > 0 && (
                <div className="mt-5">
                  <h3 className="text-label-md font-bold uppercase text-on-surface-variant">
                    Recent request history
                  </h3>
                  <ul className="mt-2 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface">
                    {requestHistory.map((request) => {
                      const listing = listingFor(request.listingId);
                      const pkg = boostPackageById(request.packageId);
                      const meta = REQUEST_STATUS_META[request.status];
                      return (
                        <li className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:p-5" key={request.id}>
                          <div className="min-w-0">
                            <p className="text-label-sm font-bold uppercase text-on-surface-variant">
                              {request.id} · {formatDate(request.createdAt)}
                            </p>
                            <p className="mt-0.5 break-words text-label-md font-bold text-on-surface">
                              {listing?.title ?? request.listingId}
                            </p>
                            <p className="mt-0.5 text-label-md text-on-surface-variant">
                              {pkg.name} · {formatPeso(request.amount)}
                            </p>
                            {request.status === 'rejected' && (
                              <p className="mt-1.5 text-label-sm leading-relaxed text-on-surface-variant">
                                Payment not verified — no boost was started. You can create a new
                                request when ready.
                              </p>
                            )}
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-label-sm font-semibold uppercase ${meta.className}`}
                          >
                            {meta.label}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </section>

            {endedBoosts.length > 0 && (
              <section>
                <h2 className="font-display text-headline-sm text-on-surface sm:text-headline-md">
                  Past boosts
                </h2>
                <p className="mt-1 text-label-md text-on-surface-variant">
                  Finished placements, kept for reference.
                </p>
                <ul className="mt-3 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface sm:mt-4">
                  {endedBoosts.map((boost) => {
                    const listing = listingFor(boost.listingId);
                    const pkg = boostPackageById(boost.packageId);
                    return (
                      <li
                        className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5"
                        key={boost.id}
                      >
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-container text-on-surface-variant">
                          <Rocket className="size-4" strokeWidth={1.8} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-body-md font-bold text-on-surface">
                            {listing?.title ?? 'Removed listing'}
                          </p>
                          <p className="mt-0.5 text-label-md text-on-surface-variant">
                            {pkg.name} · {formatDate(boost.startedAt)} –{' '}
                            {formatDate(boost.expiresAt)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <p className="max-w-2xl text-label-sm leading-relaxed text-on-surface-variant">
              Boosts activate only after a KSN admin confirms your payment. Every boost runs for
              its package window and can be ended early from this page.
            </p>
          </div>

          <aside className="lg:sticky lg:top-28">
            <section className="rounded-2xl border border-outline-variant bg-surface-low p-5 max-lg:bg-surface">
              <div className="flex items-center gap-2">
                <Sparkles className="size-3.5 text-primary" strokeWidth={1.9} />
                <h2 className="font-display text-title-md text-on-surface">Create a boost</h2>
              </div>

              {liveListings.length === 0 ? (
                <div className="mt-4">
                  <p className="text-label-md leading-relaxed text-on-surface-variant">
                    You have no live listings to boost right now. Publish one in the workspace
                    first.
                  </p>
                  <Link className={buttonStyles('outline', 'sm', 'mt-4 w-full max-lg:h-[52px]')} to="/agent">
                    Go to workspace
                    <ArrowRight className="size-3.5" strokeWidth={1.9} />
                  </Link>
                </div>
              ) : (
                <>
                  <div className="mt-4">
                    <label
                      className="mb-1.5 block text-label-md text-on-surface-variant"
                      htmlFor="boost-listing"
                    >
                      Live listing
                    </label>
                    <select
                      className="h-12 w-full rounded-xl border border-transparent bg-surface-container px-4 text-body-md text-on-surface outline-none transition-colors duration-150 ease-out focus:border-primary focus:ring-2 focus:ring-primary/20"
                      id="boost-listing"
                      onChange={(event) => setSelectedListingId(event.target.value)}
                      value={resolvedListingId}
                    >
                      {liveListings.map((listing) => (
                        <option key={listing.id} value={listing.id}>
                          {listing.title} · {listing.city}
                        </option>
                      ))}
                    </select>
                    {selectedListing && selectedAlreadyBoosted && (
                      <p className="mt-2 rounded-xl border border-secondary/40 bg-secondary-container px-3 py-2 text-label-md leading-relaxed text-on-secondary-container">
                        This listing already has an active boost. Pick another live listing or end
                        its boost first.
                      </p>
                    )}
                    {selectedListing && selectedHasOpenRequest && !selectedAlreadyBoosted && (
                      <p className="mt-2 rounded-xl border border-secondary/40 bg-secondary-container px-3 py-2 text-label-md leading-relaxed text-on-secondary-container">
                        This listing already has a{' '}
                        {selectedOpenRequest?.status === 'awaiting_verification'
                          ? 'payment request awaiting confirmation'
                          : 'payment request waiting for your reference'}
                        . Complete or cancel it first.
                      </p>
                    )}
                  </div>

                  <fieldset className="mt-5">
                    <legend className="mb-1.5 block text-label-md text-on-surface-variant">
                      Package
                    </legend>
                    <div className="space-y-2">
                      {BOOST_PACKAGES.map((pkg) => {
                        const active = selectedPackageId === pkg.id;
                        return (
                          <button
                            aria-pressed={active}
                            className={
                              active
                                ? 'flex w-full items-start justify-between gap-3 rounded-xl border-2 border-primary bg-surface p-3.5 text-left transition'
                                : 'flex w-full items-start justify-between gap-3 rounded-xl border border-outline-variant bg-surface p-3.5 text-left transition hover:border-primary/30'
                            }
                            key={pkg.id}
                            onClick={() => setSelectedPackageId(pkg.id)}
                            type="button"
                          >
                            <span className="min-w-0">
                              <span className="flex items-center gap-2">
                                <span className="text-label-lg font-bold text-on-surface">
                                  {pkg.name}
                                </span>
                                <span className="rounded-full bg-surface-container px-2 py-0.5 text-label-sm font-bold text-on-surface-variant">
                                  {pkg.days} days
                                </span>
                              </span>
                              <span className="mt-1 block text-label-sm leading-snug text-on-surface-variant">
                                {pkg.tagline}
                              </span>
                              <span className="mt-1 block text-label-sm text-on-surface-variant">
                                {pkg.placement}
                              </span>
                            </span>
                            <span className="shrink-0 text-right">
                              <span className="block text-body-md font-bold text-on-surface">
                                {formatPeso(pkg.price)}
                              </span>
                              {active && (
                                <span className="mt-1 inline-flex items-center gap-0.5 text-label-sm font-bold text-primary">
                                  <Check className="size-3" strokeWidth={2.4} />
                                  Selected
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="mt-5 flex items-center justify-between border-t border-outline-variant pt-4">
                    <span className="text-label-md font-bold uppercase text-on-surface-variant">
                      Total
                    </span>
                    <span className="font-display text-headline-sm text-on-surface">
                      {formatPeso(selectedPackage.price)}
                    </span>
                  </div>
                  <Button
                    className="mt-4 w-full"
                    disabled={
                      !selectedListing ||
                      selectedAlreadyBoosted ||
                      selectedHasOpenRequest ||
                      busy !== null
                    }
                    onClick={() => setConfirmOpen(true)}
                  >
                    <Rocket className="size-3.5" strokeWidth={1.9} />
                    Request boost
                  </Button>
                  <p className="mt-3 text-label-sm leading-relaxed text-on-surface-variant">
                    Creating a request reserves the package price. Boosts go live only after a KSN
                    admin confirms your payment reference.
                  </p>
                </>
              )}
            </section>
          </aside>
        </div>
      </div>

      <Modal
        className="sm:max-w-md"
        label="Confirm boost request"
        onClose={() => setConfirmOpen(false)}
        open={confirmOpen}
      >
        {selectedListing && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-on-surface-variant">Boost request</p>
              <h2 className="mt-3 font-display text-headline-md text-on-surface">
                Request {selectedPackage.name} for {selectedListing.title}?
              </h2>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              {selectedPackage.name} for {selectedPackage.days} days ·{' '}
              {formatPeso(selectedPackage.price)}. {selectedPackage.placement}.
            </p>
            <p className="mt-3 rounded-xl border border-outline-variant bg-surface-container px-3.5 py-3 text-label-md leading-relaxed text-on-surface-variant">
              This creates a payment request — the boost does not start yet. Next you&apos;ll
              submit your payment reference, and a KSN admin confirms it before the boost goes
              live.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button disabled={busy !== null} onClick={() => setConfirmOpen(false)} variant="outline">
                Not now
              </Button>
              <Button disabled={busy !== null} onClick={() => void handleRequest()}>
                <Rocket className="size-3.5" strokeWidth={1.9} />
                {busy === 'request' ? 'Creating request...' : 'Create payment request'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        className="sm:max-w-md"
        label="Submit boost payment"
        onClose={closePaymentDialog}
        open={Boolean(paymentTarget)}
      >
        {paymentTarget && (
          <form className="p-6 sm:p-8" onSubmit={handleSubmitPayment}>
            <div className="pr-9">
              <p className="eyebrow text-on-surface-variant">
                {paymentTarget.status === 'awaiting_verification'
                  ? 'Update reference'
                  : 'Manual payment'}
              </p>
              <h2 className="mt-3 font-display text-headline-md text-on-surface">
                {paymentTarget.status === 'awaiting_verification' ? 'Update' : 'Submit'} payment
                for {formatPeso(paymentTarget.amount)}
              </h2>
            </div>
            <div className="mt-3 rounded-xl border border-outline-variant bg-surface-container px-3.5 py-3 text-label-md leading-relaxed text-on-surface-variant">
              <p className="font-semibold text-on-surface">
                {paymentTarget.id} ·{' '}
                {listingFor(paymentTarget.listingId)?.title ?? paymentTarget.listingId}
              </p>
              <p className="mt-0.5">
                {boostPackageById(paymentTarget.packageId).name} ·{' '}
                {boostPackageById(paymentTarget.packageId).days} days ·{' '}
                {formatPeso(paymentTarget.amount)}
              </p>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              Pay {formatPeso(paymentTarget.amount)} directly by GCash, bank transfer, or card,
              then enter the reference from your receipt. A KSN admin confirms it before the boost
              goes live.
            </p>
            {paymentTarget.status === 'awaiting_verification' &&
              paymentTarget.paymentReference && (
                <p className="mt-3 rounded-xl border border-outline-variant bg-surface-container px-3.5 py-3 text-label-md leading-relaxed text-on-surface-variant">
                  Currently submitted:{' '}
                  <span className="font-semibold text-on-surface">
                    {paymentTarget.paymentReference}
                  </span>
                  {paymentTarget.submittedAt
                    ? ` on ${formatDate(paymentTarget.submittedAt)}`
                    : ''}
                  . Submitting a new reference replaces it.
                </p>
              )}
            <div className="mt-4">
              <label className="mb-1.5 block text-label-md text-on-surface-variant" htmlFor="boost-payment-reference">
                Payment reference
              </label>
              <input
                aria-describedby={paymentError ? 'boost-payment-reference-error' : undefined}
                autoComplete="off"
                className="h-12 w-full rounded-xl border border-outline-variant bg-surface px-4 text-body-md text-on-surface outline-none transition-colors duration-150 ease-out focus:border-primary focus:ring-2 focus:ring-primary/20"
                disabled={busy === 'payment'}
                id="boost-payment-reference"
                maxLength={64}
                onChange={(event) => {
                  setPaymentReference(event.target.value);
                  if (paymentError) setPaymentError('');
                }}
                placeholder="e.g. GCash ref 9021 4432 7788"
                type="text"
                value={paymentReference}
              />
              <p className="mt-1.5 text-label-sm text-on-surface-variant">
                Enter the reference shown on your GCash, bank, or card receipt (4–64 characters).
              </p>
              {paymentError && (
                <p
                  className="mt-1.5 rounded-xl border border-outline-variant bg-error-container px-3.5 py-2.5 text-label-md font-semibold text-on-error-container"
                  id="boost-payment-reference-error"
                  role="alert"
                >
                  {paymentError}
                </p>
              )}
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button disabled={busy === 'payment'} onClick={closePaymentDialog} variant="outline">
                Cancel
              </Button>
              <Button disabled={busy === 'payment'} type="submit">
                <CheckCircle2 className="size-3.5" strokeWidth={1.9} />
                {busy === 'payment' ? 'Submitting...' : 'Submit reference'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        className="sm:max-w-md"
        label="Cancel boost request"
        onClose={() => setCancelTarget(null)}
        open={Boolean(cancelTarget)}
      >
        {cancelTarget && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-tertiary">Cancel request</p>
              <h2 className="mt-3 font-display text-headline-md text-on-surface">
                Cancel this payment request?
              </h2>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              {listingFor(cancelTarget.listingId)?.title ?? cancelTarget.listingId} ·{' '}
              {boostPackageById(cancelTarget.packageId).name} ·{' '}
              {formatPeso(cancelTarget.amount)}. No boost will be started and the request is
              closed. You can create a new request later.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button disabled={busy !== null} onClick={() => setCancelTarget(null)} variant="outline">
                Keep request
              </Button>
              <Button disabled={busy !== null} onClick={() => void handleCancel()} variant="clay">
                {busy === 'cancel' ? 'Cancelling...' : 'Cancel request'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        className="sm:max-w-md"
        label="End boost"
        onClose={() => setEndTarget(null)}
        open={Boolean(endTarget)}
      >
        {endTarget && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-tertiary">End boost</p>
              <h2 className="mt-3 font-display text-headline-md text-on-surface">
                End this boost early?
              </h2>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              {listingFor(endTarget.listingId)?.title ?? 'This listing'} ·{' '}
              {boostPackageById(endTarget.packageId).name}. It moves to Past boosts.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button disabled={busy !== null} onClick={() => setEndTarget(null)} variant="outline">
                Keep boost
              </Button>
              <Button disabled={busy !== null} onClick={() => void handleEnd()} variant="clay">
                {busy === 'end' ? 'Ending...' : 'End boost'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
