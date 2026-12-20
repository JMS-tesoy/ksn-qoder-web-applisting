import type { AccountIntent, AvatarTone, PropertyType, UserProfile } from '../types';

export const AVATAR_TONES: Array<{ value: AvatarTone; label: string; className: string }> = [
  { value: 'forest', label: 'Forest', className: 'bg-primary text-on-primary' },
  { value: 'clay', label: 'Clay', className: 'bg-secondary text-on-secondary' },
  { value: 'sun', label: 'Sun', className: 'bg-warm-sand text-deep' },
  { value: 'moss', label: 'Moss', className: 'bg-outline text-surface' },
  { value: 'sage', label: 'Sage', className: 'bg-primary-container text-on-primary-container' },
];

export const AVATAR_TONE_CLASSES: Record<AvatarTone, string> = {
  forest: 'bg-primary text-on-primary',
  clay: 'bg-secondary text-on-secondary',
  sun: 'bg-warm-sand text-deep',
  moss: 'bg-outline text-surface',
  sage: 'bg-primary-container text-on-primary-container',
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
  'Agricultural Land',
  'Vacant Land',
  'Coastal Land',
  'Commercial Lot',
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

export function hasActiveAgentAccess(
  user: Pick<UserProfile, 'role' | 'agentStatus'> | null | undefined,
) {
  return user?.role === 'agent' && user.agentStatus === 'active';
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
