import type { Listing } from '../types';

export type PointPrecision = 'exact' | 'barangay' | 'town';

export interface ListingPoint {
  lng: number;
  lat: number;
  precision: PointPrecision;
  label: string;
}

export type LngLat = [number, number];
export type Bounds = [LngLat, LngLat];

interface Coordinate {
  lng: number;
  lat: number;
}

// Approximate town and barangay centers from OpenStreetMap / Nominatim lookups.
// They only locate the general area; never treat them as parcel coordinates.
const TOWN_CENTERS: Record<string, Coordinate> = {
  Dauin: { lng: 123.26577, lat: 9.1897165 },
  Bacong: { lng: 123.2951117, lat: 9.2452115 },
};

const BARANGAY_CENTERS: Record<string, Record<string, Coordinate>> = {
  Dauin: {
    Bunga: { lng: 123.2259155, lat: 9.1905498 },
    // Anhawan has no OpenStreetMap entry yet, so it falls back to the Dauin town center.
  },
  Bacong: {
    'West Poblacion': { lng: 123.2943464, lat: 9.2466613 },
  },
};

export const NEGROS_ORIENTAL_BOUNDS: Bounds = [
  [123.05, 9.05],
  [123.45, 9.4],
];

export const BOUNDS_PADDING_DEG = 0.012;

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function offsetFromCenter(center: Coordinate, seedValue: string): Coordinate {
  const seed = hashString(seedValue);
  // Favor the landward (western) half around the coastal town centers so pins avoid the sea.
  const angle = Math.PI / 2 + ((seed % 360) / 360) * Math.PI;
  const meters = 260 + ((seed >>> 9) % 640);
  const dLat = (Math.sin(angle) * meters) / 110540;
  const dLng = (Math.cos(angle) * meters) / (111320 * Math.cos((center.lat * Math.PI) / 180));
  return { lng: center.lng + dLng, lat: center.lat + dLat };
}

function hasExactCoordinates(listing: Listing): boolean {
  return (
    typeof listing.latitude === 'number' &&
    typeof listing.longitude === 'number' &&
    Number.isFinite(listing.latitude) &&
    Number.isFinite(listing.longitude)
  );
}

export function resolveListingPoint(listing: Listing): ListingPoint {
  if (hasExactCoordinates(listing)) {
    return {
      lng: listing.longitude as number,
      lat: listing.latitude as number,
      precision: 'exact',
      label: 'Exact location supplied for this parcel',
    };
  }

  const barangayCenter = listing.barangay
    ? BARANGAY_CENTERS[listing.city]?.[listing.barangay]
    : undefined;
  if (barangayCenter) {
    const point = offsetFromCenter(barangayCenter, listing.id);
    return {
      ...point,
      precision: 'barangay',
      label: `Approximate — ${listing.barangay} area, ${listing.city}`,
    };
  }

  const townCenter = TOWN_CENTERS[listing.city];
  if (townCenter) {
    const point = offsetFromCenter(townCenter, listing.id);
    return {
      ...point,
      precision: 'town',
      label: listing.barangay
        ? `Approximate — ${listing.barangay} area shown near ${listing.city} town`
        : `Approximate — ${listing.city} town area`,
    };
  }

  const fallback = offsetFromCenter({ lng: 123.3, lat: 9.3 }, listing.id);
  return {
    ...fallback,
    precision: 'town',
    label: 'Approximate — Negros Oriental',
  };
}

export function townCentersFor(listings: Listing[]): Array<{ city: string; lng: number; lat: number }> {
  const seen = new Set<string>();
  const towns: Array<{ city: string; lng: number; lat: number }> = [];
  listings.forEach((listing) => {
    if (seen.has(listing.city)) return;
    const center = TOWN_CENTERS[listing.city];
    if (!center) return;
    seen.add(listing.city);
    towns.push({ city: listing.city, ...center });
  });
  return towns;
}

export function boundsContainPoint(bounds: Bounds, point: { lng: number; lat: number }): boolean {
  const [[west, south], [east, north]] = bounds;
  return point.lng >= west && point.lng <= east && point.lat >= south && point.lat <= north;
}

export function filterListingsByBounds(
  listings: Listing[],
  points: Map<string, ListingPoint>,
  bounds: Bounds,
): Listing[] {
  return listings.filter((listing) => {
    const point = points.get(listing.id);
    return point ? boundsContainPoint(bounds, point) : false;
  });
}

export function boundsForPoints(points: ListingPoint[]): Bounds {
  if (points.length === 0) return NEGROS_ORIENTAL_BOUNDS;

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  points.forEach((point) => {
    minLng = Math.min(minLng, point.lng);
    maxLng = Math.max(maxLng, point.lng);
    minLat = Math.min(minLat, point.lat);
    maxLat = Math.max(maxLat, point.lat);
  });

  return [
    [minLng - BOUNDS_PADDING_DEG, minLat - BOUNDS_PADDING_DEG],
    [maxLng + BOUNDS_PADDING_DEG, maxLat + BOUNDS_PADDING_DEG],
  ];
}
