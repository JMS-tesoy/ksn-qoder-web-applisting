import type { PropertyType } from '../types';

export const PROPERTY_DOT: Record<PropertyType, string> = {
  'Residential Lot': 'bg-forest-400 dark:bg-forest-300',
  'Farm Lot': 'bg-sun',
  Beachfront: 'bg-sky-500',
  'Commercial Lot': 'bg-clay',
  'Hillside Lot': 'bg-moss',
  'Agricultural Land': 'bg-lime-600',
};

export function titleStatusShort(status: string): string {
  const [base, detail] = status.split('·').map((part) => part.trim());
  if (!detail) return status;
  return `${base === 'Clean title' ? 'Clean' : base} ${detail}`;
}

export const PROPERTY_BLURB: Record<PropertyType, string> = {
  'Residential Lot': 'Ready-to-build homesites',
  'Farm Lot': 'Productive country parcels',
  Beachfront: 'Sand, sea, and shoreline',
  'Commercial Lot': 'Main-road opportunities',
  'Hillside Lot': 'Elevated land with views',
  'Agricultural Land': 'Working farmland',
};
