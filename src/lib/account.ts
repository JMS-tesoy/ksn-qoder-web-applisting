import type { AccountIntent, AvatarTone, PropertyType, UserProfile } from '../types';

export const AVATAR_TONES: Array<{ value: AvatarTone; label: string; className: string }> = [
  { value: 'forest', label: 'Forest', className: 'bg-forest text-canvas' },
  { value: 'clay', label: 'Clay', className: 'bg-clay text-white' },
  { value: 'sun', label: 'Sun', className: 'bg-sun text-forest-950' },
  { value: 'moss', label: 'Moss', className: 'bg-moss text-white' },
  { value: 'sage', label: 'Sage', className: 'bg-sage text-forest-950' },
];

export const AVATAR_TONE_CLASSES: Record<AvatarTone, string> = {
  forest: 'bg-forest text-canvas',
  clay: 'bg-clay text-white',
  sun: 'bg-sun text-forest-950',
  moss: 'bg-moss text-white',
  sage: 'bg-sage text-forest-950',
};

export const INTENT_LABELS: Record<AccountIntent, string> = {
  home: 'A place to call home',
  investment: 'Land as an investment',
  farm: 'Farm or retreat',
  browsing: 'Still exploring',
};

export const INTENT_OPTIONS: Array<{ value: AccountIntent; label: string; description: string }> = [
  { value: 'home', label: 'Build a home', description: 'A quiet parcel to settle on.' },
  { value: 'investment', label: 'Invest', description: 'Land with long-term value.' },
  { value: 'farm', label: 'Farm or retreat', description: 'Space, soil, and slower days.' },
  { value: 'browsing', label: 'Browse first', description: 'See what the island offers.' },
];

export const PROPERTY_TYPE_OPTIONS: PropertyType[] = [
  'Residential Lot',
  'Hillside Lot',
  'Farm Lot',
  'Beachfront',
  'Commercial Lot',
  'Agricultural Land',
];

export function getInitials(name: string) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return initials || 'IL';
}

export function formatMemberSince(dateKey: string) {
  if (!dateKey) return 'This session';
  return new Intl.DateTimeFormat('en-PH', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${dateKey.slice(0, 10)}T12:00:00`));
}

export function getProfileCompletion(user: UserProfile) {
  const fields = [
    { label: 'Name', complete: Boolean(user.name.trim()) },
    { label: 'Email', complete: Boolean(user.email.trim()) },
    { label: 'Mobile number', complete: Boolean(user.phone.trim()) },
    { label: 'Location', complete: Boolean(user.location.trim()) },
    { label: 'A short introduction', complete: Boolean(user.bio.trim()) },
  ];
  const complete = fields.filter((field) => field.complete).length;

  return {
    fields,
    complete,
    total: fields.length,
    percent: Math.round((complete / fields.length) * 100),
  };
}
