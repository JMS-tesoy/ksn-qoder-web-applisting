import { Link } from 'react-router-dom';
import { Heart, MapPin, Maximize2, ShieldAlert } from 'lucide-react';
import type { Listing } from '../../types';
import { cn, formatArea, formatPeso } from '../../lib/utils';
import { ksnPill } from '../../lib/ksnMobile';
import { useFavorites } from '../../context/FavoritesContext';
import { useToast } from '../../context/ToastContext';
import { PropertyImage } from '../PropertyImage';

export function HomeFeaturedCard({ listing }: { listing: Listing }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { showToast } = useToast();
  const saved = isFavorite(listing.id);

  const handleSave = () => {
    if (!toggleFavorite(listing.id)) return;
    showToast(
      saved ? `${listing.title} removed from Saved.` : `${listing.title} saved.`,
    );
  };

  return (
    <article className="group relative w-[76vw] max-w-[280px] shrink-0 snap-start">
      <Link
        aria-label={`View ${listing.title}`}
        className="block rounded-2xl border border-outline-variant bg-surface p-2 transition-colors duration-tap ease-stitch hover:border-primary"
        to={`/listings/${listing.slug}`}
      >
        <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-surface-container">
          <PropertyImage
            alt={`${listing.title} in ${listing.city}`}
            sizes="(min-width: 380px) 280px, 76vw"
            src={listing.images[0]}
          />
          <span
            className={ksnPill(
              'sand',
              'absolute left-2.5 top-2.5 max-w-[calc(100%-3.75rem)] bg-secondary-container/95 backdrop-blur-sm',
            )}
          >
            <ShieldAlert className="size-3 shrink-0" strokeWidth={2} />
            <span className="truncate">
              {listing.verificationStatus === 'needs_verification'
                ? 'Verify details'
                : 'Verification not shown'}
            </span>
          </span>
        </div>

        <div className="px-1 pb-1 pt-2.5">
          <p className="tabular text-headline-sm text-primary">
            {formatPeso(listing.price)}
          </p>
          <div className="mt-1 flex items-center justify-between gap-2 text-label-md font-medium text-on-surface-variant">
            <span className="tabular inline-flex shrink-0 items-center gap-1">
              <Maximize2 className="size-3.5" strokeWidth={1.9} />
              {formatArea(listing.areaSqm)}
            </span>
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3.5 shrink-0" strokeWidth={1.9} />
              <span className="truncate">{listing.city.replace(' City', '')}</span>
            </span>
          </div>
          <p className="mt-1.5 line-clamp-1 text-body-md font-medium text-on-surface">
            {listing.title}
          </p>
        </div>
      </Link>

      <button
        aria-label={saved ? `Remove ${listing.title} from saved lots` : `Save ${listing.title}`}
        aria-pressed={saved}
        className={cn(
          "absolute right-3.5 top-3.5 z-10 grid size-9 place-items-center rounded-full bg-surface/90 text-on-surface transition-colors duration-tap ease-stitch after:absolute after:-inset-1 after:content-[''] hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          saved && 'text-error',
        )}
        onClick={handleSave}
        type="button"
      >
        <Heart className={cn('size-[18px] transition-transform', saved && 'fill-current')} strokeWidth={1.9} />
      </button>
    </article>
  );
}
