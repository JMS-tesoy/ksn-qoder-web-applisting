import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import WebSocket from 'ws';
import { properties, toListing } from '../src/data/properties.ts';

const root = fileURLToPath(new URL('..', import.meta.url));

function loadEnv(file) {
  const text = readFileSync(file, 'utf8');
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index > 0) out[trimmed.slice(0, index)] = trimmed.slice(index + 1);
  }
  return out;
}

const env = loadEnv(root + '.env.seed');
const url = env.SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.seed');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
  realtime: { transport: WebSocket },
});

export const BUYER_DEMO = {
  email: 'maria@example.com',
  profile: {
    name: 'Maria Santos',
    phone: '+63 917 123 4567',
    location: 'Bacolod City, Negros Occidental',
    bio: 'Looking for a quiet ridge lot with room for a small garden and a long view of the island.',
    avatar_tone: 'forest',
    intent: 'home',
    member_since: '2026-08-18',
    preferences: {
      propertyTypes: ['Residential Lot', 'Vacant Land', 'Coastal Land'],
      minBudget: 2_500_000,
      maxBudget: 9_000_000,
      contactPreference: 'either',
      viewingReminders: true,
      newListings: true,
      priceDrops: false,
      advisorNotes: true,
    },
  },
  starterFavorites: ['KSN01', 'KSNA', 'KSNBL'],
};

export const AGENT_DEMO = {
  email: 'maya@ksnland.ph',
  profile: {
    name: 'Maya Villanueva',
    phone: '+63 917 555 0142',
    location: 'Bacolod City, Negros Occidental',
    bio: 'Senior Land Advisor at KSN Property Finder, stewarding hillside, farm, and coastal parcels across Negros Occidental.',
    avatar_tone: 'clay',
    intent: 'browsing',
    member_since: '2024-03-02',
    preferences: {
      propertyTypes: ['Residential Lot', 'Coastal Land'],
      minBudget: 2_000_000,
      maxBudget: 8_000_000,
      contactPreference: 'either',
      viewingReminders: true,
      newListings: true,
      priceDrops: false,
      advisorNotes: true,
    },
  },
};

async function ensureUser(demo, password) {
  const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw error;
  let user = data.users.find((item) => item.email?.toLowerCase() === demo.email.toLowerCase());

  if (!user) {
    const created = await supabase.auth.admin.createUser({
      email: demo.email,
      password,
      email_confirm: true,
      user_metadata: { name: demo.profile.name, phone: demo.profile.phone, intent: demo.profile.intent },
    });
    if (created.error) throw created.error;
    user = created.data.user;
  } else {
    const updated = await supabase.auth.admin.updateUserById(user.id, {
      password,
      email_confirm: true,
    });
    if (updated.error) throw updated.error;
  }
  return user;
}

async function upsertProfile(userId, profile, role, agentStatus) {
  const { error } = await supabase
    .from('profiles')
    .upsert(
      { id: userId, ...profile, role, agent_status: agentStatus, verified: false },
      { onConflict: 'id' },
    );
  if (error) throw error;
}

function listingRow(listing, agentId) {
  return {
    id: listing.id,
    slug: listing.slug,
    agent_id: agentId,
    title: listing.title,
    city: listing.city,
    barangay: listing.barangay,
    province: listing.province,
    price: listing.price,
    price_per_sqm: listing.pricePerSqm,
    area_sqm: listing.areaSqm,
    property_type: listing.propertyType,
    description: listing.description,
    features: listing.features,
    images: listing.images,
    featured: listing.featured,
    is_new: listing.isNew,
    title_status: listing.titleStatus ?? null,
    zoning: listing.zoning ?? null,
    terrain: listing.terrain ?? null,
    road_access: listing.roadAccess ?? null,
    utilities: listing.utilities ?? null,
    view: listing.view ?? null,
    listed_at: listing.listedAt ?? null,
    accessibility: listing.accessibility,
    legal_details: listing.legalDetails,
    financial_details: listing.financialDetails,
    payment_terms: listing.paymentTerms,
    amenities: listing.amenities,
    alternative_reported_values: listing.alternativeReportedValues,
    verification_notes: listing.verificationNotes,
    verification_status: listing.verificationStatus,
    latitude: listing.latitude ?? null,
    longitude: listing.longitude ?? null,
  };
}

async function main() {
  const agentPassword = env.AGENT_DEMO_PASSWORD || randomBytes(24).toString('base64url');
  const buyerPassword = env.BUYER_DEMO_PASSWORD || randomBytes(24).toString('base64url');
  const agentUser = await ensureUser(AGENT_DEMO, agentPassword);
  await upsertProfile(agentUser.id, AGENT_DEMO.profile, 'agent', 'active');

  const buyerUser = await ensureUser(BUYER_DEMO, buyerPassword);
  await upsertProfile(buyerUser.id, BUYER_DEMO.profile, 'buyer', 'none');

  const listings = properties.map(toListing);
  const { error: listingError } = await supabase
    .from('listings')
    .upsert(listings.map((listing) => listingRow(listing, agentUser.id)), { onConflict: 'id' });
  if (listingError) throw listingError;

  const { error: favoriteError } = await supabase
    .from('favorites')
    .upsert(
      BUYER_DEMO.starterFavorites.map((listingId) => ({
        user_id: buyerUser.id,
        listing_id: listingId,
      })),
      { onConflict: 'user_id,listing_id', ignoreDuplicates: true },
    );
  if (favoriteError) throw favoriteError;

  console.log(`Seeded agent ${AGENT_DEMO.email} (${agentUser.id})`);
  console.log(`Seeded buyer ${BUYER_DEMO.email} (${buyerUser.id})`);
  console.log(`Seeded ${listings.length} listings owned by the agent`);
  console.log(`Seeded ${BUYER_DEMO.starterFavorites.length} favorites for the buyer`);
  if (!env.AGENT_DEMO_PASSWORD || !env.BUYER_DEMO_PASSWORD) {
    console.log('Demo passwords were rotated to random values because env overrides were not set.');
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
