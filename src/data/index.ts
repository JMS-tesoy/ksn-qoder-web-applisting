import listingsJson from './listings.json';
import locationsJson from './locations.json';
import type { Listing, Location } from '../types';

export const listings = listingsJson as Listing[];
export const locations = locationsJson as Location[];

export const listingBySlug = (slug: string) => listings.find((listing) => listing.slug === slug);

export const featuredListings = listings.filter((listing) => listing.featured);

export const cityCounts = locations.reduce<Record<string, number>>((counts, location) => {
  counts[location.city] = listings.filter((listing) => listing.city === location.city).length;
  return counts;
}, {});

export const totalArea = listings.reduce((total, listing) => total + listing.areaSqm, 0);
export const averagePricePerSqm = Math.round(
  listings.reduce((total, listing) => total + listing.price, 0) / totalArea,
);
export const totalListedHectares = totalArea / 10_000;
