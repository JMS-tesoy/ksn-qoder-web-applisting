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
import { ksnChip, ksnNotice } from '../lib/ksnMobile';
import { useListings } from '../context/ListingsContext';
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
  const { listings } = useListings();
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

  const detailedSections = (
    <>
      <section className="px-5 py-4">
        <h3 className="text-label-sm font-bold uppercase  text-on-surface-variant ">Location</h3>
        <div className="mt-3 space-y-2">
          {CITY_LIST.map((city) => {
            const checked = filters.cities.includes(city);
            return (
              <label
                className="group flex cursor-pointer items-center gap-2.5 text-body-md"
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
 'grid size-4 shrink-0 place-items-center rounded-lg border transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30',
                    checked
                      ? 'border-primary bg-primary text-on-primary '
                      : 'border-outline-variant bg-transparent text-transparent group-hover:border-primary/40 ',
                  )}
                >
                  <Check className="size-2.5" strokeWidth={3} />
                </span>
                <span
                  className={cn(
 'flex-1 transition-colors',
                    checked
                      ? 'font-semibold text-on-surface '
                      : 'font-medium text-on-surface-variant group-hover:text-on-surface ',
                  )}
                >
                  {city}
                </span>
                <span className="text-label-md font-medium tabular-nums text-on-surface-variant ">
                  {cityCount(city, listings)}
                </span>
              </label>
            );
          })}
        </div>
      </section>

      <section className="px-5 py-4">
        <div className="flex items-center justify-between">
          <h3 className="text-label-sm font-bold uppercase  text-on-surface-variant ">
            Price range
          </h3>
          <span className="rounded-full bg-surface-container px-2.5 py-1 text-label-md font-bold text-primary ">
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
        <div className="flex items-center justify-between text-label-sm font-medium text-on-surface-variant ">
          <span>₱1M</span>
          <span>₱20M</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          {[3_000_000, 6_000_000, 10_000_000, MAX_PRICE].map((price) => (
            <button
              className={cn(
 'rounded-lg border px-2 py-2 text-label-md font-semibold transition',
                filters.maxPrice === price
                  ? 'border-primary bg-primary text-on-primary '
                  : 'border-outline-variant text-on-surface-variant hover:border-primary/30 hover:text-primary ',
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
        <h3 className="text-label-sm font-bold uppercase  text-on-surface-variant ">
          Land area
        </h3>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {AREA_OPTIONS.map((option) => {
            const active = filters.minArea === option.value;
            return (
              <button
                className={cn(
 'rounded-lg border px-2.5 py-2 text-label-md font-semibold transition',
                  active
                    ? 'border-primary bg-primary text-on-primary '
                    : 'border-outline-variant text-on-surface-variant hover:border-primary/30 hover:text-primary ',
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
          <p className="mt-2.5 text-label-md text-on-surface-variant ">
            Showing parcels of {formatNumber(filters.minArea)} m² or larger
          </p>
        )}
      </section>

      <section className="px-5 py-4">
        <h3 className="text-label-sm font-bold uppercase  text-on-surface-variant ">
          Property type
        </h3>
        <div className="mt-3 space-y-2">
          {PROPERTY_TYPES.map((type) => {
            const checked = filters.types.includes(type);
            return (
              <label
                className="group flex cursor-pointer items-center gap-2.5 text-body-md"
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
 'grid size-4 shrink-0 place-items-center rounded-lg border transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30',
                    checked
                      ? 'border-primary bg-primary text-on-primary '
                      : 'border-outline-variant bg-transparent text-transparent group-hover:border-primary/40 ',
                  )}
                >
                  <Check className="size-2.5" strokeWidth={3} />
                </span>
                <span
                  className={cn(
 'flex flex-1 items-center gap-1.5 transition-colors',
                    checked
                      ? 'font-semibold text-on-surface '
                      : 'font-medium text-on-surface-variant group-hover:text-on-surface ',
                  )}
                >
                  <span className={cn('size-1.5 rounded-full', PROPERTY_DOT[type])} />
                  {type}
                </span>
                <span className="text-label-md font-medium tabular-nums text-on-surface-variant ">
                  {typeCount(type, listings)}
                </span>
              </label>
            );
          })}
        </div>
      </section>

      <div className="flex items-start gap-2.5 px-5 py-4">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary/60 " strokeWidth={1.8} />
        <p className="text-label-sm leading-relaxed text-on-surface-variant ">
          Every parcel is screened for title status before it reaches the marketplace.
        </p>
      </div>
    </>
  );

  const mobileSections = (
    <>
      <section className="px-5 py-4">
        <h3 className="text-title-md text-on-surface">Location</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {CITY_LIST.map((city) => {
            const checked = filters.cities.includes(city);
            return (
              <button
                aria-pressed={checked}
                className={ksnChip(checked)}
                key={city}
                onClick={() => toggleCity(city)}
                type="button"
              >
                {city}
                <span
                  className={cn(
                    'tabular text-label-sm font-medium',
                    checked ? 'text-on-primary/80' : 'text-on-surface-variant',
                  )}
                >
                  ({cityCount(city, listings)})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-title-md text-on-surface">Maximum price</h3>
          <span className="tabular text-label-md font-semibold text-primary">
            {filters.maxPrice >= MAX_PRICE ? 'Any price' : `Up to ${formatCompactPeso(filters.maxPrice)}`}
          </span>
        </div>
        <input
          aria-label="Maximum price"
          className="range-slider mt-3"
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
        <div className="flex items-center justify-between text-label-sm font-medium text-on-surface-variant">
          <span>₱1M</span>
          <span>₱20M</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[3_000_000, 6_000_000, 10_000_000, MAX_PRICE].map((price) => (
            <button
              className={ksnChip(filters.maxPrice === price, 'justify-center')}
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
        <h3 className="text-title-md text-on-surface">Minimum lot area</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {AREA_OPTIONS.map((option) => {
            const active = filters.minArea === option.value;
            return (
              <button
                aria-pressed={active}
                className={ksnChip(active)}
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
          <p className="mt-2.5 text-label-md text-on-surface-variant">
            Showing parcels of {formatNumber(filters.minArea)} m² or larger
          </p>
        )}
      </section>

      <section className="px-5 py-4">
        <h3 className="text-title-md text-on-surface">Property type</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {PROPERTY_TYPES.map((type) => {
            const checked = filters.types.includes(type);
            return (
              <button
                aria-pressed={checked}
                className={ksnChip(checked)}
                key={type}
                onClick={() => toggleType(type)}
                type="button"
              >
                {type}
                <span
                  className={cn(
                    'tabular text-label-sm font-medium',
                    checked ? 'text-on-primary/80' : 'text-on-surface-variant',
                  )}
                >
                  ({typeCount(type, listings)})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="px-5 py-4">
        <div className={ksnNotice('info')}>
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={1.8} />
          <p className="text-label-md leading-relaxed">
            Every parcel is screened for title status before it reaches the marketplace.
          </p>
        </div>
      </div>
    </>
  );

  return (
    <div
      className={cn(
 'flex flex-col',
        mobile
          ? 'min-h-full'
          : 'sticky top-[92px] max-h-[calc(100dvh-112px)] overflow-y-auto rounded-2xl border border-outline-variant bg-surface-low  no-scrollbar ',
        className,
      )}
    >
      {mobile && (
        <div
          aria-hidden="true"
          className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-outline-variant lg:hidden"
        />
      )}
      <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4 max-lg:pb-3 max-lg:pt-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="hidden size-4 text-primary lg:block" strokeWidth={1.8} />
          <h2 className="text-body-md font-bold  text-on-surface max-lg:text-headline-sm max-lg:font-semibold">
            Refine your search
          </h2>
          {activeCount > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-tertiary text-label-sm font-bold text-on-tertiary max-lg:bg-primary-container max-lg:text-on-primary-container">
              {activeCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            className={cn(
 'flex items-center gap-1.5 text-label-md font-semibold transition max-lg:hidden',
              activeCount > 0
                ? 'text-on-surface-variant hover:text-tertiary '
                : 'pointer-events-none text-outline ',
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
              className="relative grid size-8 place-items-center rounded-full border border-outline-variant text-on-surface-variant transition after:absolute after:-inset-1.5 after:content-[''] hover:text-on-surface max-lg:size-10 max-lg:border-transparent max-lg:bg-surface-container"
              onClick={onClose}
              type="button"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      {mobile ? (
        <>
          <div className="flex-1 divide-y divide-outline-variant lg:hidden">{mobileSections}</div>
          <div className="hidden flex-1 divide-y divide-outline-variant lg:block">
            {detailedSections}
          </div>
        </>
      ) : (
        <div className="flex-1 divide-y divide-outline-variant ">{detailedSections}</div>
      )}

      {mobile && (
        <>
          <div className="sticky bottom-0 border-t border-outline-variant bg-surface/95 p-4 backdrop-blur max-lg:pb-[calc(1rem+env(safe-area-inset-bottom))] lg:hidden">
            <div className="flex gap-3">
              <Button className="flex-[2]" onClick={onReset} size="lg" variant="outline">
                Reset
              </Button>
              <Button className="flex-[3]" onClick={onApply} size="lg">
                Show {resultCount} {resultCount === 1 ? 'parcel' : 'parcels'}
              </Button>
            </div>
          </div>
          <div className="sticky bottom-0 hidden border-t border-outline-variant bg-surface/95 p-4 lg:block">
            <Button className="w-full" onClick={onApply} size="lg">
              Show {resultCount} {resultCount === 1 ? 'parcel' : 'parcels'}
            </Button>
          </div>
        </>
      )}

      {!mobile && activeCount > 0 && (
        <div className="border-t border-outline-variant p-4 ">
          <button
            className={cn(buttonStyles('ghost', 'sm'), 'w-full text-on-surface-variant hover:text-tertiary ')}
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
