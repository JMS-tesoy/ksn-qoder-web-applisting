import { useId, useState } from 'react';
import { Check, ChevronDown, MapPin, X } from 'lucide-react';
import { locations } from '../../data';
import { useListings } from '../../context/ListingsContext';
import { cn } from '../../lib/utils';
import { Dialog } from '../Dialog';
import { IconButton } from '../IconButton';

interface HomeLocationPillProps {
  city: string;
  onChange: (city: string) => void;
}

export function HomeLocationPill({ city, onChange }: HomeLocationPillProps) {
  const { cityCounts } = useListings();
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
        className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container py-2 pl-3 pr-2.5 text-label-md font-semibold text-on-surface transition-colors duration-tap ease-stitch hover:bg-surface-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onClick={() => setOpen(true)}
        type="button"
      >
        <MapPin className="size-3.5" strokeWidth={2} />
        {city ? city.replace(' City', '') : 'Negros Island'}
        <ChevronDown className="size-3.5 text-on-surface-variant" strokeWidth={2} />
      </button>

      <Dialog
        labelledBy={titleId}
        onClose={() => setOpen(false)}
        open={open}
        overlayClassName="z-[70] lg:hidden sm:p-0"
        panelClassName="max-h-[78vh] w-full overflow-y-auto rounded-t-3xl border-t border-outline-variant bg-surface px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 shadow-sheet animate-sheet-up"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-outline-variant" />
        <div className="flex items-start justify-between gap-3 pb-3 pt-3">
          <div>
            <p className="eyebrow text-primary">
              Browse location
            </p>
            <h2
              className="mt-1 font-display text-headline-sm text-on-surface"
              id={titleId}
            >
              Where on Negros?
            </h2>
          </div>
          <IconButton
            label="Close location picker"
            onClick={() => setOpen(false)}
          >
            <X className="size-4" strokeWidth={1.9} />
          </IconButton>
        </div>

        <div className="space-y-1.5">
          <LocationRow
            active={!city}
            label="Anywhere on Negros"
            meta={`${locations.length} cities · 28 parcels`}
            onClick={() => select('')}
          />
          {locations.map((location) => (
            <LocationRow
              active={city === location.city}
              key={location.city}
              label={location.city}
              meta={`${cityCounts[location.city]} ${cityCounts[location.city] === 1 ? 'parcel' : 'parcels'}`}
              onClick={() => select(location.city)}
            />
          ))}
        </div>
      </Dialog>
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
 'flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        active
          ? 'border-primary bg-primary-container'
          : 'border-outline-variant bg-surface',
      )}
      onClick={onClick}
      type="button"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-container text-primary">
        <MapPin className="size-4" strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-label-lg font-semibold text-on-surface">{label}</span>
        <span className="mt-0.5 block text-label-sm text-on-surface-variant">{meta}</span>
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
