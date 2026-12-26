import { useId, useState } from 'react';
import { Check, ChevronDown, MapPin, X } from 'lucide-react';
import { locations } from '../../data';
import { useListings } from '../../context/ListingsContext';
import { cn, pluralize } from '../../lib/utils';
import { ksnListTile } from '../../lib/ksnMobile';
import { IconButton } from '../IconButton';
import { MobileSheet } from './MobileSheet';

interface HomeLocationPillProps {
  city: string;
  onChange: (city: string) => void;
}

export function HomeLocationPill({ city, onChange }: HomeLocationPillProps) {
  const { cityCounts, listings } = useListings();
  const [open, setOpen] = useState(false);
  const titleId = useId();

  const select = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <>
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container py-2 pl-3 pr-2.5 text-label-md font-semibold text-on-secondary-container transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onClick={() => setOpen(true)}
        type="button"
      >
        <MapPin className="size-4" strokeWidth={1.9} />
        {city ? city.replace(' City', '') : 'Negros Oriental'}
        <ChevronDown className="size-4" strokeWidth={1.9} />
      </button>

      <MobileSheet
        labelledBy={titleId}
        onClose={() => setOpen(false)}
        open={open}
        panelClassName="max-h-[78vh] px-4 pt-1"
      >
        <div className="flex items-start justify-between gap-3 pb-3 pt-1">
          <div>
            <p className="eyebrow text-primary">Browse location</p>
            <h2 className="mt-1 text-headline-sm text-on-surface" id={titleId}>
              Where on Negros?
            </h2>
          </div>
          <IconButton label="Close location picker" onClick={() => setOpen(false)}>
            <X className="size-4" strokeWidth={1.9} />
          </IconButton>
        </div>

        <div className="space-y-1.5">
          <LocationRow
            active={!city}
            label="Negros Oriental"
            meta={`${locations.length} ${pluralize(locations.length, 'city', 'cities')} · ${listings.length} ${pluralize(listings.length, 'parcel')}`}
            onClick={() => select('')}
          />
          {locations.map((location) => (
            <LocationRow
              active={city === location.city}
              key={location.city}
              label={location.city}
              meta={`${cityCounts[location.city] ?? 0} ${pluralize(cityCounts[location.city] ?? 0, 'parcel')}`}
              onClick={() => select(location.city)}
            />
          ))}
        </div>
      </MobileSheet>
    </>
  );
}

function LocationRow({
  active,
  label,
  meta,
  onClick,
}: {
  active: boolean;
  label: string;
  meta: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        'flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        active
          ? 'border-primary/30 bg-primary-container'
          : 'border-outline-variant bg-surface',
      )}
      onClick={onClick}
      type="button"
    >
      <span className={cn(ksnListTile, active && 'bg-primary text-on-primary')}>
        <MapPin className="size-[18px]" strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-title-md text-on-surface">{label}</span>
        <span className="mt-0.5 block text-label-md text-on-surface-variant">{meta}</span>
      </span>
      <span
        className={cn(
          'grid size-5 shrink-0 place-items-center rounded-full border',
          active
            ? 'border-primary bg-primary text-on-primary'
            : 'border-outline-variant text-transparent',
        )}
      >
        <Check className="size-3" strokeWidth={3} />
      </span>
    </button>
  );
}
