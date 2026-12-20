import type {
  AccountIntent,
  AgentApplication,
  AgentApplicationEvent,
  AgentApplicationEventAction,
  AgentApplicationStatus,
  AgentStatus,
  AppNotification,
  AvatarTone,
  ContactPreference,
  InquiryMessage,
  InquiryThread,
  Listing,
  NotificationType,
  PropertyType,
  UserPreferences,
  UserProfile,
  Viewing,
  ViewingStatus,
} from '../types';

export type ListingRow = {
  id: string;
  slug: string;
  agent_id: string;
  status: 'active' | 'draft' | 'paused' | 'sold';
  title: string;
  city: string;
  barangay: string | null;
  province: string;
  price: number | null;
  price_per_sqm: number | null;
  area_sqm: number;
  property_type: Listing['propertyType'];
  description: string;
  features: string[];
  images: string[];
  featured: boolean;
  is_new: boolean;
  title_status: string | null;
  zoning: string | null;
  terrain: string | null;
  road_access: string | null;
  utilities: string | null;
  view: string | null;
  listed_at: string | null;
  accessibility: string[];
  legal_details: string[];
  financial_details: string[];
  payment_terms: string[];
  amenities: Listing['amenities'] | null;
  alternative_reported_values: string[];
  verification_notes: string[];
  verification_status: Listing['verificationStatus'];
  latitude: number | null;
  longitude: number | null;
};

export type ProfileRow = {
  id: string;
  name: string;
  phone: string;
  location: string;
  bio: string;
  avatar_tone: AvatarTone;
  avatar_path: string | null;
  intent: AccountIntent;
  role: 'buyer' | 'agent';
  agent_status: AgentStatus;
  preferences: Partial<UserPreferences> | null;
  verified: boolean;
  member_since: string;
  created_at: string;
};

export type AgentApplicationEventRow = {
  id: string;
  application_id: string;
  actor_id: string | null;
  action: AgentApplicationEventAction;
  note: string;
  created_at: string;
};

export type AgentApplicationRow = {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  service_area: string;
  agency_name: string;
  license_number: string;
  experience_years: number;
  specialties: AgentApplication['specialties'];
  motivation: string;
  status: AgentApplicationStatus;
  decision_note: string;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
  agent_application_events?: AgentApplicationEventRow[];
};

export type ViewingRow = {
  id: string;
  reference: string;
  listing_id: string;
  buyer_id: string;
  agent_id: string;
  date_key: string;
  time_slot: string;
  status: ViewingStatus;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  note: string;
  created_at: string;
  rescheduled_by: 'buyer' | 'advisor' | null;
};

export type ThreadRow = {
  id: string;
  listing_id: string;
  buyer_id: string;
  agent_id: string;
  buyer_name: string;
  created_at: string;
  last_message_at: string;
  buyer_last_read_at: string | null;
  agent_last_read_at: string | null;
};

export type MessageRow = {
  id: string;
  thread_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export type NotificationRow = {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  href: string | null;
  read_at: string | null;
  created_at: string;
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  propertyTypes: ['Residential Lot', 'Coastal Land'],
  minBudget: 2_000_000,
  maxBudget: 8_000_000,
  contactPreference: 'email',
  viewingReminders: true,
  newListings: true,
  priceDrops: false,
  advisorNotes: true,
};

export function toListing(row: ListingRow): Listing {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    city: row.city,
    barangay: row.barangay,
    province: row.province,
    price: row.price === null ? null : Number(row.price),
    pricePerSqm: row.price_per_sqm === null ? null : Number(row.price_per_sqm),
    areaSqm: Number(row.area_sqm),
    propertyType: row.property_type,
    description: row.description,
    features: row.features ?? [],
    images: row.images ?? [],
    featured: row.featured,
    isNew: row.is_new,
    titleStatus: row.title_status ?? undefined,
    zoning: row.zoning ?? undefined,
    terrain: row.terrain ?? undefined,
    roadAccess: row.road_access ?? undefined,
    utilities: row.utilities ?? undefined,
    view: row.view ?? undefined,
    listedAt: row.listed_at ?? undefined,
    accessibility: row.accessibility ?? [],
    legalDetails: row.legal_details ?? [],
    financialDetails: row.financial_details ?? [],
    paymentTerms: row.payment_terms ?? [],
    amenities: row.amenities ?? { existing: [], advertisedOrUnconfirmed: [], planned: [] },
    alternativeReportedValues: row.alternative_reported_values ?? [],
    verificationNotes: row.verification_notes ?? [],
    verificationStatus: row.verification_status,
    latitude: row.latitude,
    longitude: row.longitude,
  };
}

export function toUserProfile(row: ProfileRow, email: string): UserProfile {
  const preferences = { ...DEFAULT_PREFERENCES, ...(row.preferences ?? {}) };
  preferences.propertyTypes = (preferences.propertyTypes ?? []).filter((type): type is PropertyType =>
    Boolean(type),
  );
  preferences.contactPreference = (preferences.contactPreference ?? 'email') as ContactPreference;
  return {
    id: row.id,
    name: row.name,
    email,
    phone: row.phone,
    location: row.location,
    bio: row.bio,
    avatarTone: row.avatar_tone,
    avatarPath: row.avatar_path ?? null,
    memberSince: row.member_since,
    verified: row.verified,
    role: row.role,
    agentStatus: row.agent_status ?? 'none',
    intent: row.intent,
    preferences,
  };
}

function toAgentApplicationEvent(row: AgentApplicationEventRow): AgentApplicationEvent {
  return {
    id: row.id,
    applicationId: row.application_id,
    actorId: row.actor_id ?? undefined,
    action: row.action,
    note: row.note,
    createdAt: row.created_at,
  };
}

export function toAgentApplication(row: AgentApplicationRow): AgentApplication {
  const events = (row.agent_application_events ?? [])
    .map(toAgentApplicationEvent)
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt));

  return {
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    serviceArea: row.service_area,
    agencyName: row.agency_name,
    licenseNumber: row.license_number,
    experienceYears: Number(row.experience_years),
    specialties: (row.specialties ?? []) as AgentApplication['specialties'],
    motivation: row.motivation,
    status: row.status,
    decisionNote: row.decision_note,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at ?? undefined,
    reviewedBy: row.reviewed_by ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    events,
  };
}

export function toViewing(row: ViewingRow): Viewing {
  return {
    id: row.id,
    reference: row.reference,
    listingId: row.listing_id,
    dateKey: row.date_key,
    time: row.time_slot,
    status: row.status,
    contactName: row.contact_name,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    note: row.note,
    createdAt: row.created_at,
    rescheduledBy: row.rescheduled_by ?? undefined,
  };
}

function isAfter(stamp: string, marker: string | null) {
  return !marker || new Date(stamp).getTime() > new Date(marker).getTime();
}

export function toInquiryThread(row: ThreadRow, messageRows: MessageRow[]): InquiryThread {
  const sorted = [...messageRows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const messages: InquiryMessage[] = sorted.map((message) => ({
    id: message.id,
    author: message.sender_id === row.buyer_id ? 'buyer' : 'advisor',
    body: message.body,
    sentAt: message.created_at,
  }));

  const unread = sorted.filter(
    (message) =>
      message.sender_id !== row.buyer_id && isAfter(message.created_at, row.buyer_last_read_at),
  ).length;
  const advisorUnread = sorted.filter(
    (message) =>
      message.sender_id === row.buyer_id && isAfter(message.created_at, row.agent_last_read_at),
  ).length;

  return {
    id: row.id,
    listingId: row.listing_id,
    createdAt: row.created_at,
    messages,
    unread,
    advisorUnread,
    buyerName: row.buyer_name || undefined,
  };
}

export function toNotification(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    createdAt: row.created_at,
    read: Boolean(row.read_at),
    href: row.href ?? undefined,
  };
}

export type ProfileUpdatesRow = Partial<
  Pick<ProfileRow, 'name' | 'phone' | 'location' | 'bio' | 'avatar_tone' | 'intent'>
>;

export function profileUpdatesToRow(
  updates: Partial<Pick<UserProfile, 'name' | 'phone' | 'location' | 'bio' | 'avatarTone' | 'intent'>>,
): ProfileUpdatesRow {
  const row: ProfileUpdatesRow = {};
  if (updates.name !== undefined) row.name = updates.name;
  if (updates.phone !== undefined) row.phone = updates.phone;
  if (updates.location !== undefined) row.location = updates.location;
  if (updates.bio !== undefined) row.bio = updates.bio;
  if (updates.avatarTone !== undefined) row.avatar_tone = updates.avatarTone;
  if (updates.intent !== undefined) row.intent = updates.intent;
  return row;
}

export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = String((error as { message?: string }).message ?? '');
    if (message) return message;
  }
  return fallback;
}

