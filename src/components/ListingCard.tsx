import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Heart,
  Images,
  MapPin,
  Maximize2,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { Listing } from '../types';
import {
  cn,
  formatArea,
  formatListingRate,
  formatPeso,
  listingLocation,
} from '../lib/utils';
import { PROPERTY_DOT } from '../lib/property';
import { useCompare } from '../context/CompareContext';
import { useFavorites } from '../context/FavoritesContext';
import { useToast } from '../context/ToastContext';
import { PropertyImage } from './PropertyImage';

interface ListingCardProps {
  listing: Listing;
  variant?: 'grid' | 'list';
  className?: string;
  priority?: boolean;
}

export function ListingCard({ listing, variant = 'grid', className, priority }: ListingCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { compareIds, maxCompare, isComparing, toggleCompare } = useCompare();
  const { showToast } = useToast();
  const saved = isFavorite(listing.id);
  const comparing = isComparing(listing.id);
  const isList = variant === 'list';
  const needsVerification = listing.verificationStatus === 'needs_verification';
  const locationLabel = listingLocation(listing);

  const handleSave = () => {
    toggleFavorite(listing.id);
    showToast(
      saved ? `${listing.title} removed from Saved.` : `${listing.title} saved.`,
    );
  };

  const handleCompare = () => {
    const result = toggleCompare(listing.id);
    if (result === 'added') {
      showToast(`${listing.title} added to compare (${compareIds.length + 1} of ${maxCompare}).`);
    } else if (result === 'removed') {
      showToast(`${listing.title} removed from compare.`);
    } else {
      showToast(`Compare holds ${maxCompare} lots. Remove one to add another.`, 'info');
    }
  };

  const badges = (
    <div className="absolute left-3.5 top-3.5 z-10 flex max-w-[calc(100%-4.5rem)] items-center gap-1.5">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-3 py-1.5 text-label-sm font-semibold text-primary">
        <span className={cn('size-1.5 rounded-full', PROPERTY_DOT[listing.propertyType])} />
        {listing.propertyType}
      </span>
      {listing.isNew && (
        <span className="rounded-full bg-secondary-container px-2.5 py-1.5 text-label-sm font-semibold uppercase text-on-secondary-container">
          New
        </span>
      )}
    </div>
  );

  const verificationBadge = needsVerification ? (
    <span className="absolute bottom-3.5 left-3.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-secondary/50 bg-secondary-container/95 px-2.5 py-1.5 text-label-sm font-semibold text-on-secondary-container">
      <ShieldAlert className="size-3" strokeWidth={2} />
      Needs verification
    </span>
  ) : (
    <span className="absolute bottom-3.5 left-3.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-deep/45 px-2.5 py-1.5 text-label-sm font-semibold text-white">
      <ShieldCheck className="size-3" strokeWidth={2} />
      Title verified
    </span>
  );

  const saveButton = (
    <button
      aria-label={saved ? `Remove ${listing.title} from saved lots` : `Save ${listing.title}`}
      aria-pressed={saved}
      className={cn(
 `z-20 grid size-10 place-items-center rounded-full border border-outline-variant bg-surface/95 text-primary transition-colors duration-tap ease-stitch after:absolute after:-inset-1 after:content-[''] hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`,
        isList ? 'absolute right-5 top-5' : 'absolute right-3.5 top-3.5',
        saved && 'border-primary/30 bg-primary-container text-primary',
      )}
      onClick={handleSave}
      type="button"
    >
      <Heart className={cn('size-[17px] transition-transform', saved && 'scale-105 fill-current')} strokeWidth={1.9} />
    </button>
  );

  const compareButton = (
    <button
      aria-label={comparing ? `Remove ${listing.title} from compare` : `Compare ${listing.title}`}
      aria-pressed={comparing}
      className={cn(
 `z-20 grid size-10 place-items-center rounded-full border transition-colors duration-tap ease-stitch after:absolute after:-inset-1 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`,
        isList ? 'absolute right-5 top-[64px]' : 'absolute right-3.5 top-[58px]',
        comparing
          ? 'border-primary bg-primary text-on-primary hover:bg-primary/90'
          : 'border-outline-variant bg-surface/95 text-primary hover:bg-surface-container',
      )}
      onClick={handleCompare}
      type="button"
    >
      <Scale className="size-[16px]" strokeWidth={1.9} />
    </button>
  );

  if (isList) {
    return (
      <article
        className={cn(
 'group relative overflow-hidden rounded-2xl border border-outline-variant bg-surface-low transition-colors duration-tap ease-stitch hover:border-primary',
          className,
        )}
      >
        <Link aria-label={`View ${listing.title}`} className="flex flex-col sm:flex-row" to={`/listings/${listing.slug}`}>
          <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden sm:aspect-auto sm:w-[285px] lg:w-[330px]">
            <PropertyImage
              alt={`${listing.title} in ${listing.city}`}
              className="min-h-[232px]"
              priority={priority}
              sizes="(min-width: 1024px) 330px, (min-width: 640px) 285px, 100vw"
              src={listing.images[0]}
            />
            {badges}
            <div className="absolute inset-x-0 bottom-0 h-24 bg-deep/35 sm:hidden" />
            {verificationBadge}
          </div>

          <div className="flex flex-1 flex-col p-5 pr-14 sm:p-6 sm:pr-14 lg:p-7 lg:pr-16">
            <h3 className="font-display text-headline-sm text-on-surface transition-colors duration-tap group-hover:text-primary">
              {listing.title}
            </h3>
            <p className="mt-2 flex items-center gap-1.5 text-label-md text-on-surface-variant">
              <MapPin className="size-3.5" strokeWidth={2} />
              {locationLabel}
            </p>
            <p className="mt-3 line-clamp-2 max-w-xl text-body-md leading-relaxed text-on-surface-variant">
              {listing.description}
            </p>

            <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-5">
              <div>
                <p className="tabular text-headline-sm text-primary">
                  {formatPeso(listing.price)}
                </p>
                <p className="mt-1 text-label-md text-on-surface-variant">
                  {formatListingRate(listing)} ·{' '}
                  {listing.titleStatus ?? (needsVerification ? 'Details unverified' : 'Title verified')}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="tabular inline-flex items-center gap-1.5 rounded-full bg-surface-container px-3 py-2 text-label-md text-on-surface-variant">
                  <Maximize2 className="size-3.5" strokeWidth={2} />
                  {formatArea(listing.areaSqm)}
                </span>
                <span className="hidden size-9 place-items-center rounded-full border border-outline-variant text-primary transition-colors duration-tap group-hover:border-primary group-hover:bg-primary group-hover:text-on-primary sm:grid">
                  <ArrowUpRight className="size-4" strokeWidth={1.8} />
                </span>
              </div>
            </div>
          </div>
        </Link>
        {saveButton}
        {compareButton}
      </article>
    );
  }

  return (
    <article className={cn('group relative', className)}>
      <Link aria-label={`View ${listing.title}`} className="block" to={`/listings/${listing.slug}`}>
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface-container">
          <PropertyImage
            alt={`${listing.title} in ${listing.city}`}
            priority={priority}
            sizes="(min-width: 1280px) 440px, (min-width: 640px) 46vw, 100vw"
            src={listing.images[0]}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-deep/40" />
          {badges}
          {verificationBadge}
          {listing.images.length > 0 && (
            <span className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-full border border-white/25 bg-deep/45 px-2.5 py-1.5 text-label-sm font-semibold text-white">
              <Images className="size-3" strokeWidth={1.9} />
              {listing.images.length}
            </span>
          )}
          <span className="absolute left-1/2 top-1/2 z-20 hidden size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-surface text-primary opacity-0 transition-opacity duration-tap ease-stitch group-hover:opacity-100 sm:grid">
            <ArrowUpRight className="size-4" strokeWidth={1.8} />
          </span>
        </div>

        <div className="px-0.5 pt-4">
          <p className="flex items-center gap-1.5 text-label-sm font-semibold uppercase text-on-surface-variant">
            <MapPin className="size-3" strokeWidth={2} />
            {locationLabel}
          </p>
          <h3 className="mt-2 font-display text-headline-sm text-on-surface transition-colors duration-tap group-hover:text-primary">
            {listing.title}
          </h3>
          <div className="mt-4 flex items-end justify-between gap-3 border-t border-outline-variant pt-3.5">
            <div>
              <p className="tabular text-title-md text-primary">
                {formatPeso(listing.price)}
              </p>
              <p className="mt-0.5 text-label-sm font-medium text-on-surface-variant">
                {formatListingRate(listing)}
              </p>
            </div>
            <span className="tabular inline-flex items-center gap-1.5 rounded-full bg-surface-container px-2.5 py-1.5 text-label-sm font-semibold text-on-surface-variant">
              <Maximize2 className="size-3" strokeWidth={2} />
              {formatArea(listing.areaSqm)}
            </span>
          </div>
        </div>
      </Link>
      {saveButton}
      {compareButton}
    </article>
  );
}
