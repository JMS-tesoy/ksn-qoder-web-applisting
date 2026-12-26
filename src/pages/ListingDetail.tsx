import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  FileCheck2,
  FileText,
  Handshake,
  Heart,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  Scale,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Trees,
} from 'lucide-react';
import type { Listing } from '../types';
import { useListings } from '../context/ListingsContext';
import {
  cn,
  formatArea,
  formatDate,
  formatListingRate,
  formatPeso,
  listingLocation,
} from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { PROPERTY_DOT } from '../lib/property';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { useFavorites } from '../context/FavoritesContext';
import { useReservations } from '../context/ReservationsContext';
import { useToast } from '../context/ToastContext';
import { Button, buttonStyles } from '../components/Button';
import { ReservationCheckout } from '../components/ReservationCheckout';
import { OfferModal } from '../components/OfferModal';
import { ViewingSchedulerModal } from '../components/ViewingScheduler';
import { EmptyState } from '../components/EmptyState';
import { Gallery, MobileGalleryHero } from '../components/Gallery';
import { InquiryComposer } from '../components/InquiryComposer';
import { ListingCard } from '../components/ListingCard';
import { ListingTabs } from '../components/ListingTabs';
import { MobileBottomBar } from '../components/mobile/MobileBottomBar';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';

function relatedToListing(listing: Listing, listings: Listing[]) {
  return listings
    .filter((item) => item.id !== listing.id)
    .map((item) => ({
      item,
      score:
        (item.city === listing.city ? 3 : 0) +
        (item.propertyType === listing.propertyType ? 2 : 0) +
        (item.featured ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ item }) => item);
}

export function ListingDetail() {
  const { slug } = useParams();
  const { listings, listingBySlug, status, error, retry } = useListings();
  const listing = slug ? listingBySlug(slug) : undefined;
  const { isFavorite, toggleFavorite } = useFavorites();
  const { compareIds, maxCompare, isComparing, toggleCompare } = useCompare();
  const { reservations, loading: reservationsLoading } = useReservations();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);

  usePageTitle(listing?.title ?? (status === 'loading' ? 'Loading listing' : 'Listing not found'));

  useEffect(() => {
    if (!listing || !user || searchParams.get('reserve') !== '1') return;
    if (reservationsLoading) return;
    const held = reservations.some(
      (reservation) =>
        reservation.listingId === listing.id &&
        (reservation.status === 'reserved' ||
          reservation.status === 'due-diligence' ||
          reservation.status === 'payments'),
    );
    if (!held) setCheckoutOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('reserve');
    setSearchParams(next, { replace: true });
  }, [listing, reservations, reservationsLoading, searchParams, setSearchParams, user]);

  const related = useMemo(
    () => (listing ? relatedToListing(listing, listings) : []),
    [listing, listings],
  );

  if (status === 'loading') {
    return (
      <div className="container-wide py-8 sm:py-12">
        <div className="h-5 w-32 animate-pulse rounded-full bg-surface-container" />
        <div className="mt-6 h-10 w-2/3 animate-pulse rounded-xl bg-surface-container" />
        <div className="mt-4 h-5 w-1/2 animate-pulse rounded-full bg-surface-container" />
        <div className="mt-6 aspect-[16/9] w-full animate-pulse rounded-3xl bg-surface-container" />
        <p className="mt-4 text-body-md text-on-surface-variant">Loading listing…</p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="container-wide py-16 sm:py-24">
        <EmptyState
          action={
            <Button onClick={retry}>
              Try again
              <ArrowRight className="size-4" strokeWidth={1.8} />
            </Button>
          }
          description={error ?? 'Please check your connection and try again.'}
          eyebrow="Couldn't load listing"
          title="Something went wrong on our side."
        />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="container-wide py-16 sm:py-24">
        <EmptyState
          action={
            <Link className={buttonStyles('primary', 'md')} to="/listings">
              Browse listings
              <ArrowRight className="size-4" strokeWidth={1.8} />
            </Link>
          }
          description="This listing may have been sold or the link is no longer valid. Explore the rest of our Negros Island portfolio instead."
          eyebrow="Off the market"
          title="This parcel is no longer listed."
        />
      </div>
    );
  }

  const saved = isFavorite(listing.id);
  const comparing = isComparing(listing.id);
  const agent = listing.agent;
  const needsVerification = listing.verificationStatus === 'needs_verification';
  const activeReservation = reservations.find(
    (reservation) =>
      reservation.listingId === listing.id &&
      (reservation.status === 'reserved' ||
        reservation.status === 'due-diligence' ||
        reservation.status === 'payments'),
  );
  const highlights = [
    { icon: Maximize2, label: 'Lot area', value: formatArea(listing.areaSqm) },
    { icon: Tag, label: 'Price per m²', value: formatListingRate(listing) },
    {
      icon: ShieldAlert,
      label: 'Verification',
      value: needsVerification ? 'Needs verification' : 'Not independently verified',
    },
    {
      icon: FileText,
      label: 'Access',
      value: listing.accessibility[0] ?? 'Confirm with advisor',
    },
  ];

  const handleSave = () => {
    if (!toggleFavorite(listing.id)) return;
    showToast(
      saved
        ? `${listing.title} removed from Saved.`
        : `${listing.title} saved.`,
    );
  };

  const handleCompare = () => {
    const result = toggleCompare(listing.id);
    if (result === 'added') {
      showToast(
 `${listing.title} added to compare (${compareIds.length + 1} of ${maxCompare}).`,
      );
    } else if (result === 'removed') {
      showToast(`${listing.title} removed from compare.`);
    } else {
      showToast(`Compare holds ${maxCompare} lots. Remove one to add another.`, 'info');
    }
  };

  const handleShare = async () => {
    try {
      await window.navigator.clipboard.writeText(window.location.href);
      showToast('Listing link copied to clipboard.');
    } catch {
      showToast('Copy the listing address from your browser to share it.', 'info');
    }
  };

  return (
    <>
      <div className="container-wide pb-[calc(10rem+env(safe-area-inset-bottom))] pt-0 lg:pb-20 lg:pt-9">
        <div className="-mx-4 sm:-mx-8 lg:hidden">
          <MobileGalleryHero
            images={listing.images}
            onShare={handleShare}
            onToggleSave={handleSave}
            saved={saved}
            title={listing.title}
          />
        </div>

        <div className="mt-4 lg:hidden">
          <p className="font-display text-headline-lg leading-none tabular-nums text-primary">
            {formatPeso(listing.price)}
          </p>
          <p className="mt-1.5 text-label-md font-medium text-on-surface-variant">
            {formatListingRate(listing)} · {formatArea(listing.areaSqm)}
          </p>
          <h1 className="mt-3 text-balance font-display text-headline-sm font-semibold text-on-surface">
            {listing.title}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-body-md font-medium text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 text-primary" strokeWidth={1.9} />
              {listingLocation(listing)}, {listing.province}
            </span>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-2.5 py-1 text-label-sm font-semibold text-on-surface">
              <span className={cn('size-1.5 rounded-full', PROPERTY_DOT[listing.propertyType])} />
              {listing.propertyType}
            </span>
            <span className="rounded-full bg-primary-container/35 px-2.5 py-1 text-label-sm font-semibold text-primary">
              {needsVerification ? 'Seller-advertised · unverified' : 'Seller-advertised'}
            </span>
            {listing.featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary/[0.1] px-2.5 py-1 text-label-sm font-semibold text-tertiary">
                <Sparkles className="size-3" strokeWidth={2} />
                Featured
              </span>
            )}
            {listing.isNew && (
              <span className="rounded-full bg-tertiary px-2.5 py-1 text-label-sm font-bold uppercase text-on-tertiary">
                New listing
              </span>
            )}
          </div>
          {needsVerification && (
            <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-secondary/40 bg-secondary-container/40 px-4 py-3">
              <ShieldAlert
                className="mt-0.5 size-4 shrink-0 text-on-secondary-container"
                strokeWidth={1.9}
              />
              <div>
                <p className="text-label-md font-bold text-on-secondary-container">
                  Seller-provided listing — details not independently verified
                </p>
                <p className="mt-0.5 text-label-sm leading-relaxed text-on-secondary-container/80">
                  Confirm title, boundaries, price and availability before committing. Specific
                  gaps for this parcel are listed under Documents.
                </p>
              </div>
            </div>
          )}
        </div>

        <Link
          className="group mb-6 hidden items-center gap-2 text-body-md font-semibold text-on-surface-variant transition hover:text-primary   lg:inline-flex"
          to="/listings"
        >
          <ArrowLeft className="size-3.5 transition-transform " strokeWidth={2} />
          Back to listings
        </Link>

        <div className="flex flex-col justify-between gap-5 max-lg:hidden sm:flex-row sm:items-end">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-3 py-1.5 text-label-md font-bold text-primary ">
                <span className={cn('size-1.5 rounded-full', PROPERTY_DOT[listing.propertyType])} />
                {listing.propertyType}
              </span>
              <span className="rounded-full bg-primary-container/35 px-3 py-1.5 text-label-md font-bold text-primary ">
                {needsVerification ? 'Seller-advertised · unverified' : 'Seller-advertised'}
              </span>
              {listing.featured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary/[0.1] px-3 py-1.5 text-label-md font-bold text-tertiary ">
                  <Sparkles className="size-3" strokeWidth={2} />
                  Featured
                </span>
              )}
              {listing.isNew && (
                <span className="rounded-full bg-tertiary px-3 py-1.5 text-label-md font-bold uppercase  text-on-tertiary">
                  New listing
                </span>
              )}
            </div>
            <h1 className="mt-3 text-balance font-display text-headline-lg   text-on-surface  sm:mt-4 sm:text-display-lg lg:text-display-lg">
              {listing.title}
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-body-md font-medium text-on-surface-variant ">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-tertiary " strokeWidth={1.9} />
                {listingLocation(listing)}, {listing.province}
              </span>
              {listing.listedAt && (
                <>
                  <span className="size-1 rounded-full bg-surface-container " />
                  <span>Listed {formatDate(listing.listedAt)}</span>
                </>
              )}
              <span className="size-1 rounded-full bg-surface-container " />
              <span>Listing {listing.id}</span>
            </p>
          </div>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <button
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-outline-variant bg-surface-low px-4 text-body-md font-semibold text-on-surface-variant  transition hover:border-primary/30 hover:text-primary "
              onClick={handleShare}
              type="button"
            >
              <Share2 className="size-3.5" strokeWidth={1.9} />
              Share
            </button>
            <button
              aria-pressed={comparing}
              className={cn(
 'inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-body-md font-semibold  transition',
                comparing
                  ? 'border-primary/30 bg-primary-container text-primary '
                  : 'border-outline-variant bg-surface-low text-on-surface-variant hover:border-primary/30 hover:text-primary ',
              )}
              onClick={handleCompare}
              type="button"
            >
              <Scale className="size-3.5" strokeWidth={1.9} />
              {comparing ? 'Comparing' : 'Compare'}
            </button>
            <button
              aria-pressed={saved}
              className={cn(
 'inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-body-md font-semibold  transition',
                saved
                  ? 'border-secondary/40 bg-secondary-container text-tertiary'
                  : 'border-outline-variant bg-surface-low text-on-surface-variant hover:border-secondary/40 hover:text-tertiary ',
              )}
              onClick={handleSave}
              type="button"
            >
              <Heart className={cn('size-3.5', saved && 'fill-current')} strokeWidth={1.9} />
              {saved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>

        {needsVerification && (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-secondary/40 bg-secondary-container/40 px-4 py-3 max-lg:hidden sm:mt-7">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-on-secondary-container" strokeWidth={1.9} />
            <div>
              <p className="text-label-md font-bold text-on-secondary-container">
                Seller-provided listing — details not independently verified
              </p>
              <p className="mt-0.5 text-label-sm leading-relaxed text-on-secondary-container/80">
                Confirm title, boundaries, price and availability before committing. Specific gaps
                for this parcel are listed under Documents.
              </p>
            </div>
          </div>
        )}

        <div className="mt-5 max-lg:hidden sm:mt-7">
          <Gallery images={listing.images} title={listing.title} />
        </div>

        <div className="mt-6 grid gap-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-14">
          <div className="min-w-0">
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-outline-variant bg-surface-container   sm:grid-cols-4">
              {highlights.map(({ icon: Icon, label, value }) => (
                <div className="min-w-0 bg-surface-low px-4 py-4 max-lg:bg-surface " key={label}>
                  <Icon className="size-4 text-on-surface-variant " strokeWidth={1.7} />
                  <p className="mt-2.5 text-label-sm font-bold uppercase  text-on-surface-variant ">
                    {label}
                  </p>
                  <p className="mt-1 truncate text-body-md font-semibold text-on-surface ">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-10">
              <ListingTabs listing={listing} onRequestViewing={() => setSchedulerOpen(true)} />
            </div>
          </div>

          <aside className="order-first lg:order-last">
            <div className="lg:sticky lg:top-[92px]">
              <div className="overflow-hidden rounded-3xl border border-outline-variant bg-surface-low max-lg:rounded-2xl max-lg:bg-surface ">
                <div className="p-5 max-lg:p-4 sm:p-7">
                  <div className="hidden lg:block">
                    <p className="eyebrow text-on-surface-variant ">Asking price</p>
                    <p className="mt-2.5 font-display text-headline-lg leading-none  text-primary ">
                      {formatPeso(listing.price)}
                    </p>
                    <p className="mt-2 text-body-md font-medium text-on-surface-variant ">
                      {formatListingRate(listing)} · {formatArea(listing.areaSqm)}
                    </p>

                    <div className="my-5 grid grid-cols-2 gap-3 border-y border-outline-variant py-4 ">
                      <div>
                        <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                          Lot area
                        </p>
                        <p className="mt-1 text-body-md font-semibold text-on-surface ">
                          {formatArea(listing.areaSqm)}
                        </p>
                      </div>
                      <div>
                        <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                          Type
                        </p>
                        <p className="mt-1 text-body-md font-semibold text-on-surface ">
                          {listing.propertyType}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {agent ? (
                      <>
                        <img
                          alt={agent.name}
                          className="size-12 rounded-full border-2 border-white object-cover "
                          src={agent.avatar}
                        />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1 text-body-md font-bold text-on-surface ">
                            {agent.name}
                            <ShieldCheck className="size-3.5 text-primary " strokeWidth={2} />
                          </p>
                          <p className="mt-0.5 text-label-md text-on-surface-variant ">{agent.role}</p>
                          <p className="mt-0.5 text-label-sm font-medium text-on-surface-variant ">
                            {agent.responseTime}
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-container text-primary ">
                          <Mail className="size-5" strokeWidth={1.7} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-body-md font-bold text-on-surface ">
                            KSN advisory desk
                          </p>
                          <p className="mt-0.5 text-label-md text-on-surface-variant ">
                            Messages are saved to your account
                          </p>
                          <p className="mt-0.5 text-label-sm font-medium text-on-surface-variant ">
                            Advisor replies arrive in your Messages
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="mt-5 hidden space-y-2.5 lg:block">
                    <Button className="w-full" onClick={() => setSchedulerOpen(true)} size="lg">
                      <CalendarDays className="size-4" strokeWidth={1.9} />
                      Request a visit
                    </Button>
                    {activeReservation ? (
                      <Link
                        className={buttonStyles('clay', 'lg', 'w-full')}
                        to={`/reservations/${activeReservation.reference}`}
                      >
                        <FileCheck2 className="size-4" strokeWidth={1.9} />
                        View reservation
                      </Link>
                    ) : (
                      <Button
                        className="w-full"
                        onClick={() => setCheckoutOpen(true)}
                        size="lg"
                        variant="clay"
                      >
                        <Handshake className="size-4" strokeWidth={1.9} />
                        Reserve this lot
                      </Button>
                    )}
                    <Button
                      className="w-full"
                      onClick={() => setInquiryOpen(true)}
                      size="lg"
                      variant="outline"
                    >
                      <Mail className="size-4" strokeWidth={1.9} />
                      {agent ? 'Message your KSN advisor' : 'Ask about this parcel'}
                    </Button>
                    <button
                      className="inline-flex w-full items-center justify-center gap-1.5 py-1 text-body-md font-semibold text-tertiary transition hover:text-tertiary "
                      onClick={() => setOfferOpen(true)}
                      type="button"
                    >
                      <Handshake className="size-3.5" strokeWidth={1.9} />
                      Make an offer instead
                    </button>
                  </div>
                  <p className="mt-2.5 hidden text-center text-label-sm font-medium leading-relaxed text-on-surface-variant  lg:block">
                    {activeReservation
                      ? `On hold under ${activeReservation.reference}`
                      : 'Reservation terms: 30-day hold · ₱50,000 fee · no payment processed'}
                  </p>

                  <Button
                    className="mt-3 w-full lg:hidden"
                    onClick={() => setInquiryOpen(true)}
                    size="md"
                    variant="outline"
                  >
                    <Mail className="size-3.5" strokeWidth={1.9} />
                    {agent ? 'Message your KSN advisor' : 'Ask about this parcel'}
                  </Button>
                  <Button
                    className="mt-2 w-full lg:hidden"
                    onClick={() => setOfferOpen(true)}
                    size="md"
                    variant="ghost"
                  >
                    <Handshake className="size-3.5" strokeWidth={1.9} />
                    Make an offer
                  </Button>

                  {agent && (
                    <>
                      <div className="mt-3 grid grid-cols-2 gap-2.5">
                        <a
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-surface-container text-label-md font-semibold text-on-surface-variant transition hover:bg-primary-container/40 hover:text-primary "
                          href={`tel:${agent.phone.replace(/\s/g, '')}`}
                        >
                          <Phone className="size-3" strokeWidth={1.9} />
                          Call
                        </a>
                        <a
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-surface-container text-label-md font-semibold text-on-surface-variant transition hover:bg-primary-container/40 hover:text-primary "
                          href={`mailto:${agent.email}`}
                        >
                          <Mail className="size-3" strokeWidth={1.9} />
                          Email
                        </a>
                      </div>

                      <p className="mt-4 text-center text-label-sm leading-relaxed text-on-surface-variant ">
                        Licensed broker {agent.license}
                      </p>
                    </>
                  )}
                </div>

                <div className="flex items-start gap-2.5 border-t border-outline-variant bg-surface-container px-6 py-4 max-lg:px-4   sm:px-7">
                  {needsVerification ? (
                    <ShieldAlert className="mt-0.5 size-4 shrink-0 text-tertiary " strokeWidth={1.8} />
                  ) : (
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary " strokeWidth={1.8} />
                  )}
                  <p className="text-label-md leading-relaxed text-on-surface-variant ">
                    {needsVerification
                      ? 'Seller-advertised listing. Title, ownership and boundaries have not been independently verified — confirm everything before paying.'
                      : 'Seller-advertised listing. KSN does not review title documents — confirm everything before paying.'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2 text-label-md text-on-surface-variant ">
                <Trees className="size-3.5" strokeWidth={1.8} />
                <span>Negros Island land marketplace</span>
              </div>
            </div>
          </aside>
        </div>

        <section className="mt-16 border-t border-outline-variant pt-12  sm:mt-20 sm:pt-14">
          <SectionHeading
            action={
              <Link
                className={buttonStyles('outline', 'md')}
                to={`/listings?city=${encodeURIComponent(listing.city)}`}
              >
                More in {listing.city.replace(' City', '')}
                <ArrowUpRight className="size-4" strokeWidth={1.8} />
              </Link>
            }
            description="Handpicked parcels with a similar character, a short drive from this one."
            eyebrow="Keep exploring"
            title={
              <>
                You may also <span className="italic text-on-surface-variant ">like these.</span>
              </>
            }
          />
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item, index) => (
              <Reveal delay={index * 80} key={item.id}>
                <ListingCard listing={item} />
              </Reveal>
            ))}
          </div>
        </section>
      </div>

      <MobileBottomBar
        actions={
          <button
            aria-label={saved ? 'Remove from saved parcels' : 'Save this parcel'}
            aria-pressed={saved}
            className={cn(
              'grid size-10 shrink-0 place-items-center rounded-full border transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              saved
                ? 'border-secondary/40 bg-secondary-container text-tertiary'
                : 'border-outline-variant bg-surface-container text-on-surface-variant',
            )}
            onClick={handleSave}
            type="button"
          >
            <Heart className={cn('size-[18px]', saved && 'fill-current')} strokeWidth={1.9} />
          </button>
        }
        left={
          <div>
            <p className="truncate font-display text-headline-sm leading-none tabular-nums text-primary">
              {formatPeso(listing.price)}
            </p>
            <p className="mt-1 truncate text-label-md font-medium text-on-surface-variant">
              {formatArea(listing.areaSqm)} · {formatListingRate(listing)}
            </p>
          </div>
        }
      >
        {activeReservation ? (
          <Link
            className={cn(buttonStyles('clay', 'md'), 'w-full whitespace-nowrap')}
            to={`/reservations/${activeReservation.reference}`}
          >
            <FileCheck2 className="size-4" strokeWidth={1.9} />
            View reservation
          </Link>
        ) : (
          <Button
            className="w-full whitespace-nowrap"
            onClick={() => setCheckoutOpen(true)}
            size="md"
            variant="clay"
          >
            <Handshake className="size-4" strokeWidth={1.9} />
            Reserve this lot
          </Button>
        )}
      </MobileBottomBar>

      <ViewingSchedulerModal
        listing={listing}
        onClose={() => setSchedulerOpen(false)}
        open={schedulerOpen}
      />
      <InquiryComposer
        listing={listing}
        onClose={() => setInquiryOpen(false)}
        open={inquiryOpen}
      />
      <ReservationCheckout
        listing={listing}
        onClose={() => setCheckoutOpen(false)}
        open={checkoutOpen}
      />
      <OfferModal listing={listing} onClose={() => setOfferOpen(false)} open={offerOpen} />
    </>
  );
}
