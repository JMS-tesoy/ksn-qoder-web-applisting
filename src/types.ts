export type PropertyType =
  | 'Residential Lot'
  | 'Farm Lot'
  | 'Beachfront'
  | 'Commercial Lot'
  | 'Hillside Lot'
  | 'Agricultural Land'
  | 'Vacant Land'
  | 'Coastal Land';

export type VerificationStatus = 'verified' | 'needs_verification';

export interface Agent {
  name: string;
  role: string;
  phone: string;
  email: string;
  avatar: string;
  license: string;
  responseTime: string;
}

export interface ListingAmenities {
  existing: string[];
  advertisedOrUnconfirmed: string[];
  planned: string[];
}

export interface Listing {
  id: string;
  slug: string;
  title: string;
  city: string;
  barangay: string | null;
  province: string;
  price: number | null;
  pricePerSqm: number | null;
  areaSqm: number;
  propertyType: PropertyType;
  description: string;
  features: string[];
  images: string[];
  agent?: Agent;
  featured: boolean;
  isNew: boolean;
  titleStatus?: string;
  zoning?: string;
  terrain?: string;
  roadAccess?: string;
  utilities?: string;
  view?: string;
  listedAt?: string;
  accessibility: string[];
  legalDetails: string[];
  financialDetails: string[];
  paymentTerms: string[];
  amenities: ListingAmenities;
  alternativeReportedValues: string[];
  verificationNotes: string[];
  verificationStatus: VerificationStatus;
  latitude?: number | null;
  longitude?: number | null;
}

export interface Location {
  city: string;
  province: string;
  tagline: string;
  description: string;
  image: string;
  coordinates: { x: number; y: number };
  heroImage?: string;
}

export interface Filters {
  query: string;
  cities: string[];
  types: PropertyType[];
  maxPrice: number;
  minArea: number;
}

export type ViewingStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled';

export interface Viewing {
  id: string;
  reference: string;
  listingId: string;
  buyerId: string;
  agentId?: string;
  dateKey: string;
  time: string;
  status: ViewingStatus;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  note: string;
  createdAt: string;
  rescheduledBy?: 'buyer' | 'advisor';
}

export type MessageAuthor = 'buyer' | 'advisor' | 'system';

export interface InquiryMessage {
  id: string;
  author: MessageAuthor;
  body: string;
  sentAt: string;
}

export interface InquiryThread {
  id: string;
  listingId: string;
  buyerId: string;
  agentId: string;
  createdAt: string;
  messages: InquiryMessage[];
  unread: number;
  advisorUnread: number;
  buyerName?: string;
}

export type NotificationType = 'listing' | 'visit' | 'message' | 'system';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  href?: string;
  audience?: AccountRole;
}

export type ReservationStatus =
  | 'reserved'
  | 'due-diligence'
  | 'payments'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'bank' | 'gcash' | 'card';

export interface Reservation {
  id: string;
  reference: string;
  listingId: string;
  buyerId: string;
  agentId: string;
  fee: number;
  method: PaymentMethod;
  status: ReservationStatus;
  reservedAt: string;
  holdExpiresAt?: string;
  buyer: {
    name: string;
    email: string;
    phone: string;
  };
}

export type AccountIntent = 'home' | 'investment' | 'farm' | 'browsing';

export type AccountRole = 'buyer' | 'agent';

export type AgentStatus = 'none' | 'pending' | 'active' | 'rejected' | 'suspended' | 'revoked';

export type AgentApplicationStatus = Exclude<AgentStatus, 'none'>;

export type AgentApplicationEventAction =
  | 'submitted'
  | 'resubmitted'
  | 'approved'
  | 'rejected'
  | 'suspended'
  | 'reinstated'
  | 'revoked';

export interface AgentApplicationEvent {
  id: string;
  applicationId: string;
  actorId?: string;
  action: AgentApplicationEventAction;
  note: string;
  createdAt: string;
}

export interface AgentApplication {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  serviceArea: string;
  agencyName: string;
  licenseNumber: string;
  experienceYears: number;
  specialties: PropertyType[];
  motivation: string;
  status: AgentApplicationStatus;
  decisionNote: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
  events: AgentApplicationEvent[];
}

export type AvatarTone = 'forest' | 'clay' | 'sun' | 'moss' | 'sage';

export type ContactPreference = 'email' | 'phone' | 'either';

export interface UserPreferences {
  propertyTypes: PropertyType[];
  minBudget: number;
  maxBudget: number;
  contactPreference: ContactPreference;
  viewingReminders: boolean;
  newListings: boolean;
  priceDrops: boolean;
  advisorNotes: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
  avatarTone: AvatarTone;
  avatarPath: string | null;
  memberSince: string;
  verified: boolean;
  role: AccountRole;
  agentStatus: AgentStatus;
  intent: AccountIntent;
  preferences: UserPreferences;
}

export type AgentListingStatus = 'active' | 'draft' | 'paused' | 'sold';

export type AgentVerificationStatus = 'action_required' | 'in_review' | 'verified';

export type AgentVerificationDocId = 'identity' | 'license' | 'authority';

export interface AgentVerificationFile {
  name: string;
  path: string;
  uploadedAt?: string;
}

export interface AgentVerification {
  status: AgentVerificationStatus;
  documents: Record<AgentVerificationDocId, boolean>;
  files: Partial<Record<AgentVerificationDocId, AgentVerificationFile>>;
  submittedAt?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export type BillingPlanId = 'starter' | 'pro' | 'brokerage';

export type BillingCycle = 'monthly' | 'annual';

export type BillingInvoiceStatus = 'paid' | 'due';

export interface BillingInvoice {
  id: string;
  issuedAt: string;
  description: string;
  amount: number;
  status: BillingInvoiceStatus;
  submittedAt?: string;
  paymentReference?: string;
  planId?: BillingPlanId;
  billingCycle?: BillingCycle;
  reviewedAt?: string;
}

export type PaymentMethodKind = 'gcash' | 'card' | 'bank';

export interface SavedPaymentMethod {
  id: string;
  kind: PaymentMethodKind;
  label: string;
  detail: string;
}

export type BoostPackageId = 'spotlight' | 'featured' | 'top';

export type BoostStatus = 'active' | 'ended';

export interface ListingBoost {
  id: string;
  listingId: string;
  packageId: BoostPackageId;
  startedAt: string;
  expiresAt: string;
  status: BoostStatus;
}

export type BoostRequestStatus =
  | 'pending_payment'
  | 'awaiting_verification'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export interface BoostRequest {
  id: string;
  listingId: string;
  packageId: BoostPackageId;
  amount: number;
  status: BoostRequestStatus;
  paymentReference?: string;
  submittedAt?: string;
  reviewedAt?: string;
  createdAt: string;
}

export type LeadSource = 'viewing' | 'offer' | 'inquiry' | 'direct';

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'closed';

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  listingId: string;
  source: LeadSource;
  status: LeadStatus;
  note: string;
  createdAt: string;
  lastTouchAt?: string;
  reference?: string;
}


export type OfferStatus = 'submitted' | 'countered' | 'accepted' | 'declined' | 'withdrawn';

export type OfferTerms = 'cash' | 'bank' | 'installment';

export interface OfferEvent {
  at: string;
  label: string;
  note?: string;
}

export interface Offer {
  id: string;
  reference: string;
  listingId: string;
  agentId?: string;
  buyerId?: string;
  amount: number;
  terms: OfferTerms;
  message: string;
  status: OfferStatus;
  createdAt: string;
  respondedAt?: string;
  counterAmount?: number;
  history: OfferEvent[];
  buyer: {
    name: string;
    email: string;
    phone: string;
  };
}

export interface AgentListing {
  id: string;
  title: string;
  city: string;
  barangay: string | null;
  province: string;
  propertyType: PropertyType;
  price: number | null;
  areaSqm: number;
  status: AgentListingStatus;
  views: number;
  inquiries: number;
  viewings: number;
  listedAt?: string;
  updatedAt: string;
  image?: string;
  description: string;
  titleStatus?: string;
  publicSlug?: string;
}
