import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock3,
  Eye,
  MousePointerClick,
  Rocket,
  Sparkles,
} from 'lucide-react';
import type { BoostPackageId, ListingBoost } from '../types';
import {
  BOOST_PACKAGES,
  boostPackageById,
} from '../lib/agentServices';
import {
  formatDate,
  formatNumber,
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

function daysLeft(expiresAt: string) {
  const difference = Math.round(
    (parseDateKey(expiresAt).getTime() - parseDateKey(todayKey()).getTime()) / 86_400_000,
  );
  return Math.max(0, difference);
}

function clickThroughRate(boost: ListingBoost) {
  if (!boost.impressions) return '—';
  return `${((boost.clicks / boost.impressions) * 100).toFixed(1)}%`;
}

export function AgentBoosts() {
  usePageTitle('Boost a listing');
  const { agentListings } = useAgentListings();
  const {
    boosts,
    activeBoostCount,
    startBoost,
    endBoost,
    isListingBoosted,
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
  const [busy, setBusy] = useState<'start' | 'end' | null>(null);

  const resolvedListingId = liveListings.some((listing) => listing.id === selectedListingId)
    ? selectedListingId
    : initialListingId;
  const selectedListing =
    liveListings.find((listing) => listing.id === resolvedListingId) ?? null;
  const selectedPackage = boostPackageById(selectedPackageId);
  const selectedAlreadyBoosted = selectedListing
    ? isListingBoosted(selectedListing.id)
    : false;

  const activeBoosts = boosts.filter((boost) => boost.status === 'active');
  const endedBoosts = boosts.filter((boost) => boost.status === 'ended');

  const listingFor = (listingId: string) =>
    agentListings.find((listing) => listing.id === listingId);

  const handleStart = async () => {
    if (!selectedListing || busy) return;
    setBusy('start');
    try {
      await startBoost(selectedListing.id, selectedPackageId);
      setConfirmOpen(false);
      showToast(
        `${selectedListing.title} boosted with ${selectedPackage.name} for ${selectedPackage.days} days.`,
      );
    } catch (error) {
      setConfirmOpen(false);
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
                Put a live parcel in front of more buyers for a few days. Boosts are saved to your
                account; packages and performance numbers are simulated for this prototype.
              </p>
            </div>
            <span className="inline-flex h-10 w-fit items-center gap-2 rounded-full border border-outline-variant bg-surface-low px-4 text-label-md font-bold text-on-surface-variant">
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
                <div className="mt-3 rounded-2xl border border-dashed border-outline-variant bg-surface-low/50 px-6 py-10 text-center sm:mt-4">
                  <span className="mx-auto grid size-11 place-items-center rounded-full bg-primary-container text-primary">
                    <Rocket className="size-4" strokeWidth={1.8} />
                  </span>
                  <p className="mt-4 font-display text-title-md text-on-surface">
                    No boosts running right now.
                  </p>
                  <p className="mx-auto mt-1.5 max-w-sm text-label-md leading-relaxed text-on-surface-variant">
                    Pick a live listing and a package to start a boost.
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
                        className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low"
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

                            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-outline-variant pt-4">
                              <div>
                                <p className="flex items-center gap-1 text-label-sm font-bold uppercase text-on-surface-variant">
                                  <Eye className="size-3" strokeWidth={1.9} />
                                  Views
                                </p>
                                <p className="mt-1 text-body-md font-bold text-on-surface">
                                  {formatNumber(boost.impressions)}
                                </p>
                              </div>
                              <div>
                                <p className="flex items-center gap-1 text-label-sm font-bold uppercase text-on-surface-variant">
                                  <MousePointerClick className="size-3" strokeWidth={1.9} />
                                  Clicks
                                </p>
                                <p className="mt-1 text-body-md font-bold text-on-surface">
                                  {formatNumber(boost.clicks)}
                                </p>
                              </div>
                              <div>
                                <p className="text-label-sm font-bold uppercase text-on-surface-variant">
                                  CTR
                                </p>
                                <p className="mt-1 text-body-md font-bold text-on-surface">
                                  {clickThroughRate(boost)}
                                </p>
                              </div>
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

            {endedBoosts.length > 0 && (
              <section>
                <h2 className="font-display text-headline-sm text-on-surface sm:text-headline-md">
                  Past boosts
                </h2>
                <p className="mt-1 text-label-md text-on-surface-variant">
                  Finished placements, kept for reference.
                </p>
                <ul className="mt-3 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low sm:mt-4">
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
                        <p className="shrink-0 text-label-md text-on-surface-variant">
                          {formatNumber(boost.impressions)} views ·{' '}
                          {formatNumber(boost.clicks)} clicks
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <p className="max-w-2xl text-label-sm leading-relaxed text-on-surface-variant">
              Prototype boosts — boosts and their dates are saved to your account, while
              performance numbers are simulated and nothing changes on the public catalog.
            </p>
          </div>

          <aside className="lg:sticky lg:top-28">
            <section className="rounded-2xl border border-outline-variant bg-surface-low p-5">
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
                  <Link className={buttonStyles('outline', 'sm', 'mt-4 w-full')} to="/agent">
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
                    disabled={!selectedListing || selectedAlreadyBoosted}
                    onClick={() => setConfirmOpen(true)}
                  >
                    <Rocket className="size-3.5" strokeWidth={1.9} />
                    Boost listing
                  </Button>
                  <p className="mt-3 text-label-sm leading-relaxed text-on-surface-variant">
                    Prototype checkout — no payment is taken. The boost is saved to your account;
                    stats are simulated.
                  </p>
                </>
              )}
            </section>
          </aside>
        </div>
      </div>

      <Modal
        className="sm:max-w-md"
        label="Confirm boost"
        onClose={() => setConfirmOpen(false)}
        open={confirmOpen}
      >
        {selectedListing && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-on-surface-variant">Boost listing</p>
              <h2 className="mt-3 font-display text-headline-md text-on-surface">
                Boost {selectedListing.title}?
              </h2>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              {selectedPackage.name} for {selectedPackage.days} days ·{' '}
              {formatPeso(selectedPackage.price)}. {selectedPackage.placement}.
            </p>
            <p className="mt-3 rounded-xl border border-outline-variant bg-surface-container px-3.5 py-3 text-label-md leading-relaxed text-on-surface-variant">
              Prototype boost — no charge is made, nothing changes on the public catalog, and the
              boost is saved to your account.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button disabled={busy !== null} onClick={() => setConfirmOpen(false)} variant="outline">
                Not now
              </Button>
              <Button disabled={busy !== null} onClick={() => void handleStart()}>
                <Rocket className="size-3.5" strokeWidth={1.9} />
                {busy === 'start'
                  ? 'Starting...'
                  : `Start ${selectedPackage.days}-day boost`}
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
