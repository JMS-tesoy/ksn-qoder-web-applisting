import { Link } from 'react-router-dom';
import { ArrowUpRight, Heart, Images, MapPin, Maximize2, Scale, ShieldCheck } from 'lucide-react';
import type { Listing } from '../types';
import { cn, formatArea, formatPeso, formatPricePerSqm } from '../lib/utils';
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

  const handleSave = () => {
    toggleFavorite(listing.id);
    showToast(
      saved ? `${listing.title} removed from your shortlist.` : `${listing.title} saved to your shortlist.`,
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
      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/90 px-3 py-1.5 text-[10px] font-bold text-forest shadow-sm backdrop-blur-md">
        <span className={cn('size-1.5 rounded-full', PROPERTY_DOT[listing.propertyType])} />
        {listing.propertyType}
      </span>
      {listing.isNew && (
        <span className="rounded-full bg-clay px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-white shadow-sm">
          New
        </span>
      )}
    </div>
  );

  const saveButton = (
    <button
      aria-label={saved ? `Remove ${listing.title} from favorites` : `Save ${listing.title} to favorites`}
      aria-pressed={saved}
      className={cn(
        'z-20 grid size-9 place-items-center rounded-full border border-white/60 bg-white/85 text-forest shadow-sm backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest',
        isList ? 'absolute right-5 top-5' : 'absolute right-3.5 top-3.5',
        saved && 'border-clay/20 bg-white text-clay',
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
        'z-20 grid size-9 place-items-center rounded-full border shadow-sm backdrop-blur-md transition-all duration-300 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest',
        isList ? 'absolute right-5 top-[64px]' : 'absolute right-3.5 top-[58px]',
        comparing
          ? 'border-forest/20 bg-forest text-white hover:bg-forest-700'
          : 'border-white/60 bg-white/85 text-forest hover:bg-white',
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
          'group relative overflow-hidden rounded-[1.75rem] border border-ink/[0.07] bg-white shadow-soft transition-all duration-500 hover:-translate-y-0.5 hover:border-forest/15 hover:shadow-card dark:border-white/[0.08] dark:bg-night-card dark:hover:border-white/15',
          className,
        )}
      >
        <Link aria-label={`View ${listing.title}`} className="flex flex-col sm:flex-row" to={`/listings/${listing.slug}`}>
          <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden sm:aspect-auto sm:w-[285px] lg:w-[330px]">
            <PropertyImage
              alt={`${listing.title} in ${listing.city}`}
              className="min-h-[232px]"
              imgClassName="transition-transform duration-700 group-hover:scale-[1.04]"
              priority={priority}
              src={listing.images[0]}
            />
            {badges}
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-forest-950/45 to-transparent sm:hidden" />
            <span className="absolute bottom-3.5 left-3.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-forest-950/30 px-2.5 py-1.5 text-[10px] font-semibold text-white backdrop-blur-md">
              <ShieldCheck className="size-3" strokeWidth={2} />
              Title verified
            </span>
          </div>

          <div className="flex flex-1 flex-col p-5 pr-14 sm:p-6 sm:pr-14 lg:p-7 lg:pr-16">
            <h3 className="font-display text-[1.4rem] font-medium leading-[1.1] tracking-[-0.03em] text-ink transition-colors group-hover:text-forest dark:text-canvas dark:group-hover:text-sun sm:text-[1.6rem]">
              {listing.title}
            </h3>
            <p className="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-ink/55 dark:text-canvas/50">
              <MapPin className="size-3.5" strokeWidth={1.8} />
              {listing.barangay}, {listing.city}
            </p>
            <p className="mt-3 line-clamp-2 max-w-xl text-[13px] leading-relaxed text-ink/55 dark:text-canvas/50">
              {listing.description}
            </p>

            <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-5">
              <div>
                <p className="text-[19px] font-bold tracking-[-0.03em] text-forest dark:text-canvas">
                  {formatPeso(listing.price)}
                </p>
                <p className="mt-1 text-[11px] font-medium text-ink/45 dark:text-canvas/40">
                  {formatPricePerSqm(listing.price, listing.areaSqm)} · {listing.titleStatus}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-3 py-2 text-[11px] font-semibold text-ink/70 dark:bg-white/[0.06] dark:text-canvas/65">
                  <Maximize2 className="size-3.5" strokeWidth={1.8} />
                  {formatArea(listing.areaSqm)}
                </span>
                <span className="hidden size-9 place-items-center rounded-full border border-ink/10 text-forest transition-all duration-300 group-hover:border-forest group-hover:bg-forest group-hover:text-white dark:border-white/15 dark:text-canvas sm:grid">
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
        <div className="relative aspect-[4/3] overflow-hidden rounded-[1.6rem] bg-sand dark:bg-night-raised">
          <PropertyImage
            alt={`${listing.title} in ${listing.city}`}
            imgClassName="transition-transform duration-[900ms] ease-out group-hover:scale-[1.045]"
            priority={priority}
            src={listing.images[0]}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-forest-950/55 via-forest-950/5 to-transparent opacity-85" />
          {badges}
          <span className="absolute bottom-3.5 left-3.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-forest-950/25 px-2.5 py-1.5 text-[9.5px] font-semibold text-white backdrop-blur-md">
            <ShieldCheck className="size-3" strokeWidth={2} />
            Title verified
          </span>
          <span className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-full border border-white/25 bg-forest-950/25 px-2.5 py-1.5 text-[9.5px] font-semibold text-white backdrop-blur-md">
            <Images className="size-3" strokeWidth={1.9} />
            {listing.images.length}
          </span>
          <span className="absolute left-1/2 top-1/2 z-20 hidden size-11 -translate-x-1/2 -translate-y-1/2 scale-90 place-items-center rounded-full bg-white text-forest opacity-0 shadow-md transition-all duration-300 group-hover:scale-100 group-hover:opacity-100 sm:grid">
            <ArrowUpRight className="size-4" strokeWidth={1.8} />
          </span>
        </div>

        <div className="px-0.5 pt-4">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-moss dark:text-sage">
            <MapPin className="size-3" strokeWidth={2} />
            {listing.city} · {listing.barangay}
          </p>
          <h3 className="mt-2 font-display text-[1.35rem] font-medium leading-[1.08] tracking-[-0.03em] text-ink transition-colors duration-300 group-hover:text-forest dark:text-canvas dark:group-hover:text-sun">
            {listing.title}
          </h3>
          <div className="mt-4 flex items-end justify-between gap-3 border-t border-ink/[0.08] pt-3.5 dark:border-white/[0.08]">
            <div>
              <p className="text-[17px] font-bold tracking-[-0.03em] text-forest dark:text-canvas">
                {formatPeso(listing.price)}
              </p>
              <p className="mt-0.5 text-[10.5px] font-medium text-ink/40 dark:text-canvas/35">
                {formatPricePerSqm(listing.price, listing.areaSqm)}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1.5 text-[10.5px] font-semibold text-ink/65 dark:bg-white/[0.06] dark:text-canvas/60">
              <Maximize2 className="size-3" strokeWidth={1.8} />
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
