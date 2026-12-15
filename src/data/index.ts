import locationsJson from './locations.json';
import { properties, toListing } from './properties';
import type { Listing, Location } from '../types';

export const listings: Listing[] = properties.map(toListing);
export const locations = locationsJson as Location[];

export const listingBySlug = (slug: string) => listings.find((listing) => listing.slug === slug);

export const featuredListings = listings.filter((listing) => listing.featured);

export const cityCounts = locations.reduce<Record<string, number>>((counts, location) => {
  counts[location.city] = listings.filter((listing) => listing.city === location.city).length;
  return counts;
}, {});

export const totalArea = listings.reduce((total, listing) => total + listing.areaSqm, 0);
const pricedListings = listings.filter(
  (listing): listing is Listing & { price: number } => listing.price !== null,
);
const pricedArea = pricedListings.reduce((total, listing) => total + listing.areaSqm, 0);
export const averagePricePerSqm = pricedArea
  ? Math.round(
      pricedListings.reduce((total, listing) => total + listing.price, 0) / pricedArea,
    )
  : 0;
export const totalListedHectares = totalArea / 10_000;
