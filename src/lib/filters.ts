import { locations } from '../data';
import type { Filters, Listing, PropertyType } from '../types';

export const MAX_PRICE = 20_000_000;
export const MIN_PRICE = 1_000_000;

export const CITY_LIST = locations.map((location) => location.city);

export const PROPERTY_TYPES: PropertyType[] = [
  'Residential Lot',
  'Agricultural Land',
  'Vacant Land',
  'Coastal Land',
  'Commercial Lot',
];

export const AREA_OPTIONS = [
  { label: 'Any', value: 0 },
  { label: '500+ m²', value: 500 },
  { label: '1,000+ m²', value: 1000 },
  { label: '2,500+ m²', value: 2500 },
  { label: '5,000+ m²', value: 5000 },
];

export const SORT_OPTIONS = [
  { label: 'Newest first', value: 'newest' },
  { label: 'Price: low to high', value: 'price-asc' },
  { label: 'Price: high to low', value: 'price-desc' },
  { label: 'Largest land area', value: 'area-desc' },
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number]['value'];
export type ViewMode = 'grid' | 'list' | 'map';

export const DEFAULT_FILTERS: Filters = {
  query: '',
  cities: [],
  types: [],
  maxPrice: MAX_PRICE,
  minArea: 0,
};

export function parseFilters(params: URLSearchParams): Filters {
  const cities = (params.get('city') ?? '')
    .split(',')
    .map((city) => city.trim())
    .filter((city) => CITY_LIST.includes(city));

  const types = (params.get('type') ?? '')
    .split(',')
    .map((type) => type.trim())
    .filter((type): type is PropertyType => PROPERTY_TYPES.includes(type as PropertyType));

  const rawPrice = Number(params.get('maxPrice'));
  const rawArea = Number(params.get('area'));

  return {
    query: params.get('q')?.trim() ?? '',
    cities,
    types,
    maxPrice:
      Number.isFinite(rawPrice) && rawPrice >= MIN_PRICE && rawPrice <= MAX_PRICE
        ? rawPrice
        : MAX_PRICE,
    minArea: Number.isFinite(rawArea) && rawArea > 0 ? rawArea : 0,
  };
}

export function parseSort(value: string | null): SortOption {
  const match = SORT_OPTIONS.find((option) => option.value === value);
  return match?.value ?? 'newest';
}

export function parseView(value: string | null): ViewMode {
  return value === 'list' || value === 'map' ? value : 'grid';
}

export function applyFilters(items: Listing[], filters: Filters, sort: SortOption) {
  const query = filters.query.toLowerCase();

  return items
    .filter((listing) => {
      if (
        query &&
        !`${listing.title} ${listing.city} ${listing.barangay ?? ''} ${listing.propertyType} ${listing.description}`
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }
      if (filters.cities.length && !filters.cities.includes(listing.city)) return false;
      if (filters.types.length && !filters.types.includes(listing.propertyType)) return false;
      if (listing.price !== null && listing.price > filters.maxPrice) return false;
      if (listing.areaSqm < filters.minArea) return false;
      return true;
    })
    .sort((a, b) => {
      switch (sort) {
        case 'price-asc':
          return (a.price ?? Number.POSITIVE_INFINITY) - (b.price ?? Number.POSITIVE_INFINITY);
        case 'price-desc':
          return (b.price ?? Number.NEGATIVE_INFINITY) - (a.price ?? Number.NEGATIVE_INFINITY);
        case 'area-desc':
          return b.areaSqm - a.areaSqm;
        case 'newest':
        default:
          return (
            new Date(b.listedAt ?? 0).getTime() - new Date(a.listedAt ?? 0).getTime()
          );
      }
    });
}

export function cityCount(city: string, listings: Listing[]) {
  return listings.filter((listing) => listing.city === city).length;
}

export function typeCount(type: PropertyType, listings: Listing[]) {
  return listings.filter((listing) => listing.propertyType === type).length;
}

export function countActiveFilters(filters: Filters) {
  return (
    (filters.query ? 1 : 0) +
    filters.cities.length +
    filters.types.length +
    (filters.maxPrice < MAX_PRICE ? 1 : 0) +
    (filters.minArea > 0 ? 1 : 0)
  );
}
