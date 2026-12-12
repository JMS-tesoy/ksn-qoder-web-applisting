import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, MapPin, X } from 'lucide-react';
import { cityCounts, locations } from '../../data';
import { cn } from '../../lib/utils';

interface HomeLocationPillProps {
  city: string;
  onChange: (city: string) => void;
}

export function HomeLocationPill({ city, onChange }: HomeLocationPillProps) {
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const select = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <>
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-2 rounded-full border border-sun/50 bg-sun/25 py-2 pl-3 pr-2.5 text-[11.5px] font-semibold text-forest-950 shadow-sm backdrop-blur transition-colors hover:bg-sun/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-sun/25 dark:bg-sun/15 dark:text-sun dark:hover:bg-sun/20 dark:focus-visible:ring-sun"
        onClick={() => setOpen(true)}
        type="button"
      >
        <MapPin className="size-3.5" strokeWidth={2} />
        {city ? city.replace(' City', '') : 'Negros Island'}
        <ChevronDown className="size-3.5 text-forest-950/50 dark:text-sun/60" strokeWidth={2} />
      </button>

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[70] lg:hidden">
            <button
              aria-label="Close location picker"
              className="absolute inset-0 bg-forest-950/45 backdrop-blur-[2px]"
              onClick={() => setOpen(false)}
              type="button"
            />
            <div
              aria-labelledby={titleId}
              aria-modal="true"
              className="absolute inset-x-0 bottom-0 max-h-[78vh] overflow-y-auto rounded-t-[1.75rem] border-t border-ink/[0.08] bg-canvas px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-lift animate-fade-up dark:border-white/10 dark:bg-night"
              role="dialog"
            >
              <div className="mx-auto h-1 w-10 rounded-full bg-ink/15 dark:bg-white/20" />
              <div className="flex items-start justify-between gap-3 pb-3 pt-3">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-moss dark:text-sage">
                    Browse location
                  </p>
                  <h2
                    className="mt-1 font-display text-[1.4rem] leading-none tracking-[-0.03em] text-ink dark:text-canvas"
                    id={titleId}
                  >
                    Where on Negros?
                  </h2>
                </div>
                <button
                  aria-label="Close location picker"
                  className="grid size-9 shrink-0 place-items-center rounded-full border border-ink/10 text-ink/50 transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:border-white/15 dark:text-canvas/60 dark:hover:text-canvas dark:focus-visible:ring-sun"
                  onClick={() => setOpen(false)}
                  type="button"
                >
                  <X className="size-4" strokeWidth={1.9} />
                </button>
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
            </div>
          </div>,
          document.body,
        )}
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
        'flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun',
        active
          ? 'border-forest/25 bg-forest/[0.06] dark:border-sun/30 dark:bg-sun/10'
          : 'border-ink/[0.08] bg-white dark:border-white/[0.08] dark:bg-night-card',
      )}
      onClick={onClick}
      type="button"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-canvas text-forest dark:bg-white/[0.06] dark:text-sage">
        <MapPin className="size-4" strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold text-ink dark:text-canvas">{label}</span>
        <span className="mt-0.5 block text-[10.5px] font-medium text-ink/45 dark:text-canvas/40">{meta}</span>
      </span>
      <span
        className={cn(
          'grid size-5 shrink-0 place-items-center rounded-full border',
          active
            ? 'border-forest bg-forest text-white dark:border-sun dark:bg-sun dark:text-forest-950'
            : 'border-ink/15 text-transparent dark:border-white/20',
        )}
      >
        <Check className="size-3" strokeWidth={3} />
      </span>
    </button>
  );
}
