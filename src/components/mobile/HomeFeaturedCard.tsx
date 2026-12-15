import { Link } from 'react-router-dom';
import { Heart, MapPin, Maximize2, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { Listing } from '../../types';
import { cn, formatArea, formatPeso } from '../../lib/utils';
import { useFavorites } from '../../context/FavoritesContext';
import { useToast } from '../../context/ToastContext';
import { PropertyImage } from '../PropertyImage';

export function HomeFeaturedCard({ listing }: { listing: Listing }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { showToast } = useToast();
  const saved = isFavorite(listing.id);

  const handleSave = () => {
    toggleFavorite(listing.id);
    showToast(
      saved ? `${listing.title} removed from Saved.` : `${listing.title} saved.`,
    );
  };

  return (
    <article className="group relative w-[76vw] max-w-[280px] shrink-0 snap-start">
      <Link
        aria-label={`View ${listing.title}`}
        className="block rounded-2xl border border-outline-variant bg-surface p-2.5 transition-colors duration-tap ease-stitch hover:border-primary"
        to={`/listings/${listing.slug}`}
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-surface-container">
          <PropertyImage
            alt={`${listing.title} in ${listing.city}`}
            sizes="(min-width: 380px) 280px, 76vw"
            src={listing.images[0]}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-deep/35" />
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-warm-sand px-2.5 py-1 text-label-sm font-semibold text-deep">
            {listing.verificationStatus === 'needs_verification' ? (
              <>
                <ShieldAlert className="size-3" strokeWidth={2} />
                Verify details
              </>
            ) : (
              <>
                <ShieldCheck className="size-3" strokeWidth={2} />
                Title verified
              </>
            )}
          </span>
        </div>

        <div className="px-1 pb-1 pt-3">
          <p className="tabular text-title-md text-primary">
            {formatPeso(listing.price)}
          </p>
          <div className="mt-1 flex items-center justify-between gap-2 text-label-sm font-medium text-on-surface-variant">
            <span className="tabular inline-flex items-center gap-1">
              <Maximize2 className="size-3" strokeWidth={2} />
              {formatArea(listing.areaSqm)}
            </span>
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0" strokeWidth={2} />
              <span className="truncate">{listing.city.replace(' City', '')}</span>
            </span>
          </div>
          <p className="mt-2 line-clamp-1 text-body-md font-semibold text-on-surface">
            {listing.title}
          </p>
        </div>
      </Link>

      <button
        aria-label={saved ? `Remove ${listing.title} from saved lots` : `Save ${listing.title}`}
        aria-pressed={saved}
        className={cn(
 `absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full border border-outline-variant bg-surface/95 text-primary transition-colors duration-tap ease-stitch after:absolute after:-inset-1 after:content-[''] hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`,
          saved && 'border-primary/30 bg-primary-container text-primary',
        )}
        onClick={handleSave}
        type="button"
      >
        <Heart className={cn('size-[16px] transition-transform', saved && 'scale-105 fill-current')} strokeWidth={1.9} />      </button>
    </article>
  );
}
