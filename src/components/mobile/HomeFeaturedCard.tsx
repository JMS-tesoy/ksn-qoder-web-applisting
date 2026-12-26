import { Link } from 'react-router-dom';
import { Heart, MapPin } from 'lucide-react';
import type { Listing } from '../../types';
import { cn, formatArea, formatPeso } from '../../lib/utils';
import { useFavorites } from '../../context/FavoritesContext';
import { useToast } from '../../context/ToastContext';
import { PropertyImage } from '../PropertyImage';

export function HomeFeaturedCard({ listing }: { listing: Listing }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { showToast } = useToast();
  const saved = isFavorite(listing.id);
  const locationLine = [listing.barangay, listing.city, listing.province]
    .filter(Boolean)
    .join(', ');

  const handleSave = () => {
    if (!toggleFavorite(listing.id)) return;
    showToast(
      saved ? `${listing.title} removed from Saved.` : `${listing.title} saved.`,
    );
  };

  return (
    <article className="group relative w-[72vw] max-w-[272px] shrink-0 snap-start">
      <Link
        aria-label={`View ${listing.title}`}
        className="block overflow-hidden rounded-2xl border border-outline-variant bg-surface transition-colors duration-tap ease-stitch hover:border-primary"
        to={`/listings/${listing.slug}`}
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-surface-container">
          <PropertyImage
            alt={`${listing.title} in ${listing.city}`}
            sizes="(min-width: 380px) 272px, 72vw"
            src={listing.images[0]}
          />
          <span className="absolute left-2.5 top-2.5 max-w-[calc(100%-3.25rem)] truncate rounded-full bg-surface/90 px-2.5 py-1 text-label-sm font-semibold text-on-surface backdrop-blur-sm">
            {listing.titleStatus ??
              (listing.verificationStatus === 'needs_verification'
                ? 'Verify details'
                : 'Verification not shown')}
          </span>
        </div>

        <div className="p-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="tabular min-w-0 truncate text-title-md font-bold text-primary">
              {formatPeso(listing.price)}
            </p>
            <span className="tabular shrink-0 text-label-sm font-medium text-on-surface-variant">
              {formatArea(listing.areaSqm)}
            </span>
          </div>
          <p className="mt-1 line-clamp-1 text-title-md text-on-surface">{listing.title}</p>
          <p className="mt-1 flex items-center gap-1 text-label-md text-on-surface-variant">
            <MapPin className="size-3.5 shrink-0" strokeWidth={1.9} />
            <span className="truncate">{locationLine}</span>
          </p>
        </div>
      </Link>

      <button
        aria-label={saved ? `Remove ${listing.title} from saved lots` : `Save ${listing.title}`}
        aria-pressed={saved}
        className={cn(
          "absolute right-2.5 top-2.5 z-10 grid size-9 place-items-center rounded-full bg-surface/90 text-on-surface transition-colors duration-tap ease-stitch after:absolute after:-inset-1 after:content-[''] hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          saved && 'text-error',
        )}
        onClick={handleSave}
        type="button"
      >
        <Heart
          className={cn('size-[18px] transition-transform', saved && 'fill-current')}
          strokeWidth={1.9}
        />
      </button>
    </article>
  );
}
