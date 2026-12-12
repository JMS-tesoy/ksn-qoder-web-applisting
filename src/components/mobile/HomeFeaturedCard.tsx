import { Link } from 'react-router-dom';
import { Heart, MapPin, Maximize2, ShieldCheck } from 'lucide-react';
import type { Listing } from '../../types';
import { cn, formatArea, formatPeso } from '../../lib/utils';
import { titleStatusShort } from '../../lib/property';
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
      saved ? `${listing.title} removed from your shortlist.` : `${listing.title} saved to your shortlist.`,
    );
  };

  return (
    <article className="group relative w-[76vw] max-w-[280px] shrink-0 snap-start">
      <Link
        aria-label={`View ${listing.title}`}
        className="block rounded-[1.4rem] border border-ink/[0.08] bg-white p-2.5 shadow-soft transition-colors hover:border-forest/20 dark:border-white/[0.08] dark:bg-night-card dark:hover:border-white/15"
        to={`/listings/${listing.slug}`}
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-[1.05rem] bg-sand dark:bg-night-raised">
          <PropertyImage
            alt={`${listing.title} in ${listing.city}`}
            imgClassName="transition-transform duration-700 group-hover:scale-[1.045]"
            src={listing.images[0]}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-forest-950/45 to-transparent" />
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-white/40 bg-sun/95 px-2.5 py-1 text-[9.5px] font-bold text-forest-950 shadow-sm">
            <ShieldCheck className="size-3" strokeWidth={2.2} />
            {titleStatusShort(listing.titleStatus)}
          </span>
        </div>

        <div className="px-1 pb-1 pt-3">
          <p className="text-[17px] font-bold tracking-[-0.02em] text-forest dark:text-canvas">
            {formatPeso(listing.price)}
          </p>
          <div className="mt-1 flex items-center justify-between gap-2 text-[10.5px] font-medium text-ink/45 dark:text-canvas/40">
            <span className="inline-flex items-center gap-1">
              <Maximize2 className="size-3" strokeWidth={1.9} />
              {formatArea(listing.areaSqm)}
            </span>
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3 shrink-0" strokeWidth={2} />
              <span className="truncate">{listing.city.replace(' City', '')}</span>
            </span>
          </div>
          <p className="mt-2 line-clamp-1 text-[12px] font-semibold text-ink/75 dark:text-canvas/70">
            {listing.title}
          </p>
        </div>
      </Link>

      <button
        aria-label={saved ? `Remove ${listing.title} from favorites` : `Save ${listing.title} to favorites`}
        aria-pressed={saved}
        className={cn(
          'absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full border border-white/60 bg-white/90 text-forest shadow-sm backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun',
          saved && 'border-clay/20 text-clay',
        )}
        onClick={handleSave}
        type="button"
      >
        <Heart className={cn('size-[16px] transition-transform', saved && 'scale-105 fill-current')} strokeWidth={1.9} />
      </button>
    </article>
  );
}
