import type { CSSProperties } from 'react';
import { Check, RotateCcw, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import {
  AREA_OPTIONS,
  CITY_LIST,
  MAX_PRICE,
  MIN_PRICE,
  PROPERTY_TYPES,
  cityCount,
  typeCount,
} from '../lib/filters';
import { PROPERTY_DOT } from '../lib/property';
import { cn, formatCompactPeso, formatNumber } from '../lib/utils';
import type { Filters, PropertyType } from '../types';
import { Button, buttonStyles } from './Button';

interface FilterSidebarProps {
  filters: Filters;
  onChange: (filters: Filters) => void;
  onReset: () => void;
  resultCount: number;
  mobile?: boolean;
  onApply?: () => void;
  onClose?: () => void;
  className?: string;
}

export function FilterSidebar({
  filters,
  onChange,
  onReset,
  resultCount,
  mobile = false,
  onApply,
  onClose,
  className,
}: FilterSidebarProps) {
  const activeCount =
    filters.cities.length +
    filters.types.length +
    (filters.maxPrice < MAX_PRICE ? 1 : 0) +
    (filters.minArea > 0 ? 1 : 0);
  const rangePercent = ((filters.maxPrice - MIN_PRICE) / (MAX_PRICE - MIN_PRICE)) * 100;

  const toggleCity = (city: string) => {
    onChange({
      ...filters,
      cities: filters.cities.includes(city)
        ? filters.cities.filter((item) => item !== city)
        : [...filters.cities, city],
    });
  };

  const toggleType = (type: PropertyType) => {
    onChange({
      ...filters,
      types: filters.types.includes(type)
        ? filters.types.filter((item) => item !== type)
        : [...filters.types, type],
    });
  };

  return (
    <div
      className={cn(
        'flex flex-col',
        mobile
          ? 'min-h-full'
          : 'sticky top-[92px] max-h-[calc(100dvh-112px)] overflow-y-auto rounded-[1.5rem] border border-ink/[0.07] bg-white shadow-soft no-scrollbar dark:border-white/[0.07] dark:bg-night-card',
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-ink/[0.07] px-5 py-4 dark:border-white/[0.07]">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-forest dark:text-sage" strokeWidth={1.8} />
          <h2 className="text-[12.5px] font-bold tracking-[-0.01em] text-ink dark:text-canvas">Refine your search</h2>
          {activeCount > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-clay text-[9px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            className={cn(
              'flex items-center gap-1.5 text-[10px] font-semibold transition',
              activeCount > 0
                ? 'text-ink/45 hover:text-clay dark:text-canvas/40 dark:hover:text-clay-light'
                : 'pointer-events-none text-ink/20 dark:text-canvas/15',
            )}
            disabled={activeCount === 0}
            onClick={onReset}
            type="button"
          >
            <RotateCcw className="size-3" strokeWidth={1.9} />
            Reset
          </button>
          {mobile && onClose && (
            <button
              aria-label="Close filters"
              className="grid size-8 place-items-center rounded-full border border-ink/10 text-ink/50 transition hover:text-ink dark:border-white/10 dark:text-canvas/50 dark:hover:text-canvas"
              onClick={onClose}
              type="button"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 divide-y divide-ink/[0.07] dark:divide-white/[0.07]">
        <section className="px-5 py-4">
          <h3 className="text-[9px] font-bold uppercase tracking-[0.18em] text-ink/40 dark:text-canvas/35">Location</h3>
          <div className="mt-3 space-y-2">
            {CITY_LIST.map((city) => {
              const checked = filters.cities.includes(city);
              return (
                <label
                  className="group flex cursor-pointer items-center gap-2.5 text-[12px]"
                  key={city}
                >
                  <input
                    checked={checked}
                    className="peer sr-only"
                    onChange={() => toggleCity(city)}
                    type="checkbox"
                  />
                  <span
                    className={cn(
                      'grid size-4 shrink-0 place-items-center rounded-[4px] border transition-all duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-forest/30',
                      checked
                        ? 'border-forest bg-forest text-canvas dark:border-sun dark:bg-sun dark:text-forest-950'
                        : 'border-ink/20 bg-transparent text-transparent group-hover:border-forest/40 dark:border-white/20',
                    )}
                  >
                    <Check className="size-2.5" strokeWidth={3} />
                  </span>
                  <span
                    className={cn(
                      'flex-1 transition-colors',
                      checked
                        ? 'font-semibold text-ink dark:text-canvas'
                        : 'font-medium text-ink/60 group-hover:text-ink dark:text-canvas/55 dark:group-hover:text-canvas',
                    )}
                  >
                    {city}
                  </span>
                  <span className="text-[10px] font-medium tabular-nums text-ink/30 dark:text-canvas/25">
                    {cityCount(city)}
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        <section className="px-5 py-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[9px] font-bold uppercase tracking-[0.18em] text-ink/40 dark:text-canvas/35">
              Price range
            </h3>
            <span className="rounded-full bg-canvas px-2.5 py-1 text-[10px] font-bold text-forest dark:bg-white/[0.06] dark:text-sun">
              {filters.maxPrice >= MAX_PRICE ? 'Any budget' : `Up to ${formatCompactPeso(filters.maxPrice)}`}
            </span>
          </div>
          <input
            aria-label="Maximum price"
            className="range-slider mt-4"
            max={MAX_PRICE}
            min={MIN_PRICE}
            onChange={(event) =>
              onChange({ ...filters, maxPrice: Number(event.target.value) })
            }
            step={250_000}
            style={{ '--range-progress': `${rangePercent}%` } as CSSProperties}
            type="range"
            value={filters.maxPrice}
          />
          <div className="flex items-center justify-between text-[9.5px] font-medium text-ink/30 dark:text-canvas/30">
            <span>₱1M</span>
            <span>₱20M</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {[3_000_000, 6_000_000, 10_000_000, MAX_PRICE].map((price) => (
              <button
                className={cn(
                  'rounded-lg border px-2 py-2 text-[10px] font-semibold transition',
                  filters.maxPrice === price
                    ? 'border-forest bg-forest text-canvas dark:border-sun dark:bg-sun dark:text-forest-950'
                    : 'border-ink/[0.08] text-ink/55 hover:border-forest/30 hover:text-forest dark:border-white/[0.08] dark:text-canvas/50 dark:hover:border-sun/30 dark:hover:text-sun',
                )}
                key={price}
                onClick={() => onChange({ ...filters, maxPrice: price })}
                type="button"
              >
                {price >= MAX_PRICE ? 'Any budget' : `Up to ₱${price / 1_000_000}M`}
              </button>
            ))}
          </div>
        </section>

        <section className="px-5 py-4">
          <h3 className="text-[9px] font-bold uppercase tracking-[0.18em] text-ink/40 dark:text-canvas/35">
            Land area
          </h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {AREA_OPTIONS.map((option) => {
              const active = filters.minArea === option.value;
              return (
                <button
                  className={cn(
                    'rounded-lg border px-2.5 py-2 text-[10px] font-semibold transition',
                    active
                      ? 'border-forest bg-forest text-canvas dark:border-sun dark:bg-sun dark:text-forest-950'
                      : 'border-ink/[0.08] text-ink/55 hover:border-forest/30 hover:text-forest dark:border-white/[0.08] dark:text-canvas/50 dark:hover:border-sun/30 dark:hover:text-sun',
                  )}
                  key={option.value}
                  onClick={() => onChange({ ...filters, minArea: option.value })}
                  type="button"
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          {filters.minArea > 0 && (
            <p className="mt-2.5 text-[10px] text-ink/35 dark:text-canvas/30">
              Showing parcels of {formatNumber(filters.minArea)} m² or larger
            </p>
          )}
        </section>

        <section className="px-5 py-4">
          <h3 className="text-[9px] font-bold uppercase tracking-[0.18em] text-ink/40 dark:text-canvas/35">
            Property type
          </h3>
          <div className="mt-3 space-y-2">
            {PROPERTY_TYPES.map((type) => {
              const checked = filters.types.includes(type);
              return (
                <label
                  className="group flex cursor-pointer items-center gap-2.5 text-[12px]"
                  key={type}
                >
                  <input
                    checked={checked}
                    className="peer sr-only"
                    onChange={() => toggleType(type)}
                    type="checkbox"
                  />
                  <span
                    className={cn(
                      'grid size-4 shrink-0 place-items-center rounded-[4px] border transition-all duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-forest/30',
                      checked
                        ? 'border-forest bg-forest text-canvas dark:border-sun dark:bg-sun dark:text-forest-950'
                        : 'border-ink/20 bg-transparent text-transparent group-hover:border-forest/40 dark:border-white/20',
                    )}
                  >
                    <Check className="size-2.5" strokeWidth={3} />
                  </span>
                  <span
                    className={cn(
                      'flex flex-1 items-center gap-1.5 transition-colors',
                      checked
                        ? 'font-semibold text-ink dark:text-canvas'
                        : 'font-medium text-ink/60 group-hover:text-ink dark:text-canvas/55 dark:group-hover:text-canvas',
                    )}
                  >
                    <span className={cn('size-1.5 rounded-full', PROPERTY_DOT[type])} />
                    {type}
                  </span>
                  <span className="text-[10px] font-medium tabular-nums text-ink/30 dark:text-canvas/25">
                    {typeCount(type)}
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        <div className="flex items-start gap-2.5 px-5 py-4">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-forest/60 dark:text-sage/60" strokeWidth={1.8} />
          <p className="text-[9.5px] leading-relaxed text-ink/35 dark:text-canvas/30">
            Every parcel is screened for title status before it reaches the marketplace.
          </p>
        </div>
      </div>

      {mobile && (
        <div className="sticky bottom-0 border-t border-ink/[0.07] bg-canvas/95 p-4 backdrop-blur dark:border-white/[0.07] dark:bg-night/95">
          <Button className="w-full" onClick={onApply} size="lg">
            Show {resultCount} {resultCount === 1 ? 'parcel' : 'parcels'}
          </Button>
        </div>
      )}

      {!mobile && activeCount > 0 && (
        <div className="border-t border-ink/[0.07] p-4 dark:border-white/[0.07]">
          <button
            className={cn(buttonStyles('ghost', 'sm'), 'w-full text-ink/50 hover:text-clay dark:text-canvas/45')}
            onClick={onReset}
            type="button"
          >
            <RotateCcw className="size-3" />
            Clear all {activeCount} filters
          </button>
        </div>
      )}
    </div>
  );
}
