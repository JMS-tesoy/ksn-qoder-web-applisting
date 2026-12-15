import type { PropertyType } from '../types';

export const PROPERTY_DOT: Record<PropertyType, string> = {
  'Residential Lot': 'bg-primary',
  'Farm Lot': 'bg-secondary',
  Beachfront: 'bg-tertiary',
  'Commercial Lot': 'bg-outline',
  'Hillside Lot': 'bg-primary-container',
  'Agricultural Land': 'bg-on-secondary-container',
  'Vacant Land': 'bg-outline-variant',
  'Coastal Land': 'bg-secondary',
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
  'Vacant Land': 'Open land for future use',
  'Coastal Land': 'Water-adjacent parcels',
};
