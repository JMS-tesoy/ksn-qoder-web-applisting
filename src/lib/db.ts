import { paymentMethodLabel } from './agentServices';
import type {
  AccountIntent,
  AgentApplication,
  AgentApplicationEvent,
  AgentApplicationEventAction,
  AgentApplicationStatus,
  AgentStatus,
  AgentVerification,
  AgentVerificationDocId,
  AppNotification,
  AvatarTone,
  BillingCycle,
  BillingInvoice,
  BillingPlanId,
  BoostRequest,
  ContactPreference,
  InquiryMessage,
  InquiryThread,
  Lead,
  LeadSource,
  Listing,
  ListingBoost,
  NotificationType,
  Offer,
  OfferEvent,
  PaymentMethodKind,
  PropertyType,
  Reservation,
  SavedPaymentMethod,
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
  updated_at?: string;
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
    buyerId: row.buyer_id,
    agentId: row.agent_id,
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
    buyerId: row.buyer_id,
    agentId: row.agent_id,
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

export type OfferRow = {
  id: string;
  reference: string;
  listing_id: string;
  buyer_id: string;
  agent_id: string;
  amount: number;
  terms: Offer['terms'];
  message: string;
  status: Offer['status'];
  counter_amount: number | null;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  created_at: string;
  responded_at: string | null;
  updated_at: string;
};

export type OfferEventRow = {
  id: number | string;
  offer_id: string;
  at: string;
  label: string;
  note: string | null;
};

export type ReservationRow = {
  id: string;
  reference: string;
  listing_id: string;
  buyer_id: string;
  agent_id: string;
  fee: number;
  method: Reservation['method'];
  status: Reservation['status'];
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  reserved_at: string;
  hold_expires_at: string;
  updated_at: string;
};

export type AgentLeadRow = {
  id: string;
  reference: string;
  agent_id: string;
  listing_id: string | null;
  name: string;
  email: string;
  phone: string;
  source: LeadSource;
  status: Lead['status'];
  note: string;
  created_at: string;
  updated_at: string;
};

export type AgentLeadOverrideRow = {
  agent_id: string;
  lead_key: string;
  status: Lead['status'];
  last_touch_at: string;
  updated_at: string;
};

export type AgentVerificationRow = {
  agent_id: string;
  status: AgentVerification['status'];
  doc_identity: boolean;
  doc_license: boolean;
  doc_authority: boolean;
  submitted_at: string | null;
  reviewed_at: string | null;
  review_note?: string | null;
  updated_at: string;
};

export type AgentVerificationDocRow = {
  agent_id: string;
  doc: AgentVerificationDocId;
  storage_path: string;
  original_name: string;
  uploaded_at: string;
  updated_at: string;
};

export type AgentBillingRow = {
  agent_id: string;
  plan_id: BillingPlanId;
  billing_cycle: BillingCycle;
  payment_kind: PaymentMethodKind | null;
  payment_detail: string | null;
  renewal_on: string;
  updated_at: string;
};

export type AgentBillingInvoiceRow = {
  agent_id: string;
  id: string;
  issued_at: string;
  description: string;
  amount: number;
  status: BillingInvoice['status'];
  paid_at: string | null;
  payment_reference: string | null;
  submitted_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  plan_id: BillingPlanId | null;
  billing_cycle: BillingCycle | null;
  created_at: string;
};

export type AgentBoostRow = {
  agent_id: string;
  id: string;
  listing_id: string;
  package_id: ListingBoost['packageId'];
  started_at: string;
  expires_at: string;
  status: ListingBoost['status'];
  created_at: string;
};

export type AgentBoostRequestRow = {
  id: string;
  agent_id: string;
  listing_id: string;
  package_id: BoostRequest['packageId'];
  amount: number;
  status: BoostRequest['status'];
  payment_reference: string | null;
  submitted_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export function toOffer(row: OfferRow, eventRows: OfferEventRow[] = []): Offer {
  const history: OfferEvent[] = [...eventRows]
    .sort((first, second) =>
      first.at === second.at ? Number(first.id) - Number(second.id) : first.at.localeCompare(second.at),
    )
    .map((event) => ({
      at: event.at,
      label: event.label,
      ...(event.note ? { note: event.note } : {}),
    }));

  return {
    id: row.id,
    reference: row.reference,
    listingId: row.listing_id,
    agentId: row.agent_id,
    buyerId: row.buyer_id,
    amount: Number(row.amount),
    terms: row.terms,
    message: row.message ?? '',
    status: row.status,
    createdAt: row.created_at,
    respondedAt: row.responded_at ?? undefined,
    counterAmount: row.counter_amount === null ? undefined : Number(row.counter_amount),
    history,
    buyer: {
      name: row.buyer_name,
      email: row.buyer_email,
      phone: row.buyer_phone,
    },
  };
}

export function toReservation(row: ReservationRow): Reservation {
  return {
    id: row.id,
    reference: row.reference,
    listingId: row.listing_id,
    buyerId: row.buyer_id,
    agentId: row.agent_id,
    fee: Number(row.fee),
    method: row.method,
    status: row.status,
    reservedAt: row.reserved_at,
    holdExpiresAt: row.hold_expires_at ?? undefined,
    buyer: {
      name: row.contact_name,
      email: row.contact_email,
      phone: row.contact_phone,
    },
  };
}

export function toAgentLead(row: AgentLeadRow): Lead {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    listingId: row.listing_id ?? '',
    source: row.source,
    status: row.status,
    note: row.note,
    createdAt: row.created_at,
    lastTouchAt: row.updated_at !== row.created_at ? row.updated_at : undefined,
    reference: row.reference,
  };
}

export function toAgentVerification(
  row: AgentVerificationRow,
  docs: AgentVerificationDocRow[] = [],
): AgentVerification {
  const documents: Record<AgentVerificationDocId, boolean> = {
    identity: row.doc_identity,
    license: row.doc_license,
    authority: row.doc_authority,
  };
  const files: AgentVerification['files'] = {};
  for (const doc of docs) {
    if (doc.doc === 'identity' || doc.doc === 'license' || doc.doc === 'authority') {
      files[doc.doc] = {
        name: doc.original_name || 'Uploaded document',
        path: doc.storage_path,
        uploadedAt: doc.uploaded_at,
      };
    }
  }
  return {
    status: row.status,
    documents,
    files,
    submittedAt: row.submitted_at ?? undefined,
    reviewedAt: row.reviewed_at ?? undefined,
    reviewNote: row.review_note?.trim() ? row.review_note : undefined,
  };
}

export function toBillingInvoice(row: AgentBillingInvoiceRow): BillingInvoice {
  return {
    id: row.id,
    issuedAt: row.issued_at,
    description: row.description,
    amount: Number(row.amount),
    status: row.status,
    submittedAt: row.submitted_at ?? undefined,
    paymentReference: row.payment_reference ?? undefined,
    planId: row.plan_id ?? undefined,
    billingCycle: row.billing_cycle ?? undefined,
    reviewedAt: row.reviewed_at ?? undefined,
  };
}

export function toPaymentMethod(row: AgentBillingRow): SavedPaymentMethod | null {
  if (!row.payment_kind || !row.payment_detail) return null;
  const lastFour = row.payment_detail.replace(/[^0-9A-Za-z]/g, '').slice(-4) || '0000';
  return {
    id: `pm-${row.payment_kind}-${lastFour}`,
    kind: row.payment_kind,
    label: paymentMethodLabel(row.payment_kind),
    detail: row.payment_detail,
  };
}

export function toListingBoost(row: AgentBoostRow): ListingBoost {
  return {
    id: row.id,
    listingId: row.listing_id,
    packageId: row.package_id,
    startedAt: row.started_at,
    expiresAt: row.expires_at,
    status: row.status,
  };
}

export function toBoostRequest(row: AgentBoostRequestRow): BoostRequest {
  return {
    id: row.id,
    listingId: row.listing_id,
    packageId: row.package_id,
    amount: Number(row.amount),
    status: row.status,
    paymentReference: row.payment_reference ?? undefined,
    submittedAt: row.submitted_at ?? undefined,
    reviewedAt: row.reviewed_at ?? undefined,
    createdAt: row.created_at,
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

