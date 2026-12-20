import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Heart, MapPin } from 'lucide-react';
import type { Listing } from '../../types';
import { cn, formatArea, formatPeso, listingLocation } from '../../lib/utils';
import { PROPERTY_DOT } from '../../lib/property';
import { useFavorites } from '../../context/FavoritesContext';
import { useToast } from '../../context/ToastContext';
import { PropertyImage } from '../PropertyImage';

interface MapParcelCardProps {
  listing: Listing;
  active: boolean;
  onSelect: (id: string) => void;
  className?: string;
}

export function MapParcelCard({ listing, active, onSelect, className }: MapParcelCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { showToast } = useToast();
  const saved = isFavorite(listing.id);

  const handleSave = () => {
    if (!toggleFavorite(listing.id)) return;
    showToast(saved ? `${listing.title} removed from Saved.` : `${listing.title} saved.`);
  };

  return (
    <article
      className={cn(
        'group relative rounded-2xl border p-2.5 transition-colors duration-200',
        active
          ? 'border-primary/60 bg-primary-container/30 ring-1 ring-primary/25'
          : 'border-outline-variant bg-surface hover:bg-surface-low',
        className,
      )}
      data-parcel-id={listing.id}
    >
      <button
        aria-label={`Show ${listing.title} on the map`}
        aria-pressed={active}
        className="absolute inset-0 z-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        onClick={() => onSelect(listing.id)}
        type="button"
      />
      <div className="pointer-events-none relative z-10 flex gap-3">
        <div className="relative h-[84px] w-[96px] shrink-0 overflow-hidden rounded-xl">
          <PropertyImage alt="" sizes="96px" src={listing.images[0]} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 pr-7 text-label-sm font-bold uppercase text-on-surface-variant">
            <span className={cn('size-1.5 rounded-full', PROPERTY_DOT[listing.propertyType])} />
            {listing.propertyType}
          </p>
          <p className="mt-0.5 line-clamp-2 font-display text-label-lg font-medium leading-tight text-on-surface transition-colors group-hover:text-primary">
            {listing.title}
          </p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-label-sm text-on-surface-variant">
            <MapPin className="size-2.5 shrink-0" strokeWidth={1.8} />
            {listingLocation(listing)}
          </p>
          <div className="mt-1.5 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="text-body-md font-bold leading-tight text-primary">
                {formatPeso(listing.price)}
              </p>
              <p className="text-label-sm font-medium text-on-surface-variant">
                {formatArea(listing.areaSqm)}
              </p>
            </div>
            <Link
              aria-label={`View ${listing.title} details`}
              className="pointer-events-auto inline-flex min-h-9 shrink-0 items-center gap-0.5 rounded-full px-2 text-label-sm font-bold text-primary transition hover:bg-primary-container/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              to={`/listings/${listing.slug}`}
            >
              View
              <ChevronRight className="size-3" strokeWidth={2} />
            </Link>
          </div>
        </div>
      </div>
      <button
        aria-label={saved ? `Remove ${listing.title} from saved lots` : `Save ${listing.title}`}
        aria-pressed={saved}
        className={cn(
          'pointer-events-auto absolute right-2 top-2 z-20 grid size-8 place-items-center rounded-full border transition-colors after:absolute after:-inset-1.5 after:content-[""] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          saved
            ? 'border-secondary/40 bg-secondary-container text-tertiary'
            : 'border-outline-variant bg-surface/90 text-on-surface-variant hover:text-on-surface',
        )}
        onClick={handleSave}
        type="button"
      >
        <Heart className={cn('size-3.5', saved && 'fill-current')} strokeWidth={1.9} />
      </button>
    </article>
  );
}

interface MapParcelPanelProps {
  listings: Listing[];
  activeId: string | null;
  onSelect: (id: string) => void;
  emptyMessage: string;
  className?: string;
}

export const MapParcelPanel = forwardRef<HTMLDivElement, MapParcelPanelProps>(
  function MapParcelPanel({ listings, activeId, onSelect, emptyMessage, className }, ref) {
    return (
      <div className={cn('no-scrollbar relative min-h-0 overflow-y-auto', className)} ref={ref}>
        {listings.length === 0 ? (
          <p className="px-5 py-8 text-center text-label-md text-on-surface-variant">
            {emptyMessage}
          </p>
        ) : (
          <div className="space-y-2 p-2.5">
            {listings.map((listing) => (
              <MapParcelCard
                active={listing.id === activeId}
                key={listing.id}
                listing={listing}
                onSelect={onSelect}
              />
            ))}
          </div>
        )}
      </div>
    );
  },
);
