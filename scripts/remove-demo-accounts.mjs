// Deletes the prototype demo accounts and everything they own.
//
//   node scripts/remove-demo-accounts.mjs            dry run + backup snapshot
//   node scripts/remove-demo-accounts.mjs --yes      back up, then delete
//
// Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.seed. Uses the
// service role, so it must only ever be run locally by the project owner.
// A JSON snapshot of every row inspected is written to .qa-tmp/backups/
// before anything is deleted.

import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import WebSocket from 'ws';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = join(root, '.env.seed');
if (!existsSync(envFile)) {
  console.error('Missing .env.seed with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}
function loadEnv(file) {
  const out = {};
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index > 0) out[trimmed.slice(0, index)] = trimmed.slice(index + 1);
  }
  return out;
}
const env = loadEnv(envFile);
const url = env.SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
  process.exit(1);
}

const DEMO_EMAILS = ['maria@example.com', 'maya@ksnland.ph'];
const apply = process.argv.includes('--yes');

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
  realtime: { transport: WebSocket },
});

function fail(step, error) {
  console.error(`\n${step} failed: ${error?.message ?? error}`);
  process.exit(1);
}

async function listAllAuthUsers() {
  const users = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) fail('Listing auth users', error);
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }
  return users;
}

function chunk(list, size = 100) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

async function selectRows(table, applyFilters) {
  const rows = [];
  for (const filters of applyFilters) {
    const { data, error } = await filters(supabase.from(table).select('*'));
    if (error) {
      if (error.code === '42P01' || /could not find the table/i.test(error.message)) return [];
      fail(`Reading ${table}`, error);
    }
    rows.push(...(data ?? []));
  }
  return rows;
}

async function listFolder(bucket, prefix) {
  const { data, error } = await supabase.storage.from(bucket).list(prefix, { limit: 1000 });
  if (error) {
    if (/not found/i.test(error.message)) return [];
    fail(`Listing storage ${bucket}/${prefix}`, error);
    return [];
  }
  const paths = [];
  for (const item of data ?? []) {
    if (item.id === null) {
      paths.push(...(await listFolder(bucket, `${prefix}/${item.name}`)));
    } else {
      paths.push(`${prefix}/${item.name}`);
    }
  }
  return paths;
}

async function main() {
  console.log('Scanning for demo accounts:', DEMO_EMAILS.join(', '));
  const authUsers = await listAllAuthUsers();
  const demoUsers = authUsers.filter((user) =>
    DEMO_EMAILS.includes((user.email ?? '').trim().toLowerCase()),
  );
  const demoIds = demoUsers.map((user) => user.id);
  if (demoIds.length === 0) {
    console.log('No demo auth users found; nothing to do.');
    return;
  }
  console.log(
    'Found:',
    demoUsers.map((user) => `${user.email} (${user.id})`).join(', '),
  );

  const inIds = (column) => (query) => query.in(column, demoIds);
  const inListingIds = (column, listingIds) => (query) =>
    listingIds.length ? query.in(column, listingIds) : query.in(column, ['__none__']);

  const listings = await selectRows('listings', [inIds('agent_id')]);
  const listingIds = listings.map((row) => row.id);

  const [
    profiles,
    offers,
    reservations,
    viewings,
    threads,
    favorites,
    notifications,
    agentLeads,
    leadOverrides,
    verifications,
    billing,
    invoices,
    boosts,
    boostRequests,
    applications,
    applicationEvents,
  ] = await Promise.all([
    selectRows('profiles', [inIds('id')]),
    selectRows('offers', [
      inIds('buyer_id'),
      inIds('agent_id'),
      inListingIds('listing_id', listingIds),
    ]),
    selectRows('reservations', [
      inIds('buyer_id'),
      inIds('agent_id'),
      inListingIds('listing_id', listingIds),
    ]),
    selectRows('viewings', [
      inIds('buyer_id'),
      inIds('agent_id'),
      inListingIds('listing_id', listingIds),
    ]),
    selectRows('inquiry_threads', [
      inIds('buyer_id'),
      inIds('agent_id'),
      inListingIds('listing_id', listingIds),
    ]),
    selectRows('favorites', [inIds('user_id'), inListingIds('listing_id', listingIds)]),
    selectRows('notifications', [inIds('user_id')]),
    selectRows('agent_leads', [inIds('agent_id'), inListingIds('listing_id', listingIds)]),
    selectRows('agent_lead_overrides', [inIds('agent_id')]),
    selectRows('agent_verifications', [inIds('agent_id')]),
    selectRows('agent_billing', [inIds('agent_id')]),
    selectRows('agent_billing_invoices', [inIds('agent_id')]),
    selectRows('agent_boosts', [inIds('agent_id'), inListingIds('listing_id', listingIds)]),
    selectRows('agent_boost_requests', [
      inIds('agent_id'),
      inListingIds('listing_id', listingIds),
    ]),
    selectRows('agent_applications', [inIds('user_id')]),
    selectRows('agent_application_events', [inIds('actor_id')]),
  ]);

  const threadIds = threads.map((row) => row.id);
  const messages = await selectRows('inquiry_messages', [
    inIds('sender_id'),
    inListingIds('thread_id', threadIds),
  ]);

  const offerEvents = await selectRows(
    'offer_events',
    offers.length
      ? [(query) => query.in('offer_id', offers.map((row) => row.id))]
      : [],
  );

  const storageTargets = [];
  for (const id of demoIds) {
    for (const [bucket, prefix] of [
      ['listing-photos', id],
      ['avatars', id],
    ]) {
      const paths = await listFolder(bucket, prefix);
      for (const path of paths) storageTargets.push({ bucket, path });
    }
  }

  const backup = {
    createdAt: new Date().toISOString(),
    emails: DEMO_EMAILS,
    authUsers: demoUsers.map(({ id, email }) => ({ id, email })),
    storageTargets,
    counts: {
      profiles: profiles.length,
      listings: listings.length,
      offers: offers.length,
      offerEvents: offerEvents.length,
      reservations: reservations.length,
      viewings: viewings.length,
      threads: threads.length,
      messages: messages.length,
      favorites: favorites.length,
      notifications: notifications.length,
      agentLeads: agentLeads.length,
      leadOverrides: leadOverrides.length,
      verifications: verifications.length,
      billing: billing.length,
      invoices: invoices.length,
      boosts: boosts.length,
      boostRequests: boostRequests.length,
      applications: applications.length,
      applicationEvents: applicationEvents.length,
    },
    rows: {
      profiles,
      listings,
      offers,
      offerEvents,
      reservations,
      viewings,
      threads,
      messages,
      favorites,
      notifications,
      agentLeads,
      leadOverrides,
      verifications,
      billing,
      invoices,
      boosts,
      boostRequests,
      applications,
      applicationEvents,
    },
  };

  const backupDir = join(root, '.qa-tmp', 'backups');
  mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = join(backupDir, `demo-accounts-${stamp}.json`);
  writeFileSync(backupPath, JSON.stringify(backup, null, 2));
  console.log('Backup snapshot:', backupPath);
  console.log('Rows to delete:', JSON.stringify(backup.counts, null, 2));
  if (storageTargets.length) {
    console.log('Storage objects to delete:', storageTargets.length);
  }

  if (!apply) {
    console.log('\nDry run only. Re-run with --yes to delete these rows and auth users.');
    return;
  }

  const deleteIn = async (table, column, values) => {
    for (const part of chunk([...new Set(values)])) {
      const { error } = await supabase.from(table).delete().in(column, part);
      if (error) fail(`Deleting ${table}`, error);
    }
  };

  // Child rows with restricting foreign keys go first.
  await deleteIn('offers', 'id', offers.map((row) => row.id));
  await deleteIn('reservations', 'id', reservations.map((row) => row.id));
  await deleteIn('viewings', 'id', viewings.map((row) => row.id));
  await deleteIn('inquiry_threads', 'id', threadIds);
  await deleteIn('favorites', 'user_id', demoIds);
  if (listingIds.length) {
    await deleteIn('favorites', 'listing_id', listingIds);
    await deleteIn('agent_leads', 'listing_id', listingIds);
  }
  await deleteIn('agent_leads', 'id', agentLeads.map((row) => row.id));
  await deleteIn('agent_boosts', 'id', boosts.map((row) => row.id));
  await deleteIn('agent_boost_requests', 'id', boostRequests.map((row) => row.id));
  await deleteIn('listings', 'id', listingIds);
  await deleteIn('notifications', 'user_id', demoIds);
  await deleteIn('profiles', 'id', demoIds);

  for (const bucket of ['listing-photos', 'avatars']) {
    const paths = storageTargets.filter((t) => t.bucket === bucket).map((t) => t.path);
    for (const part of chunk(paths)) {
      const { error } = await supabase.storage.from(bucket).remove(part);
      if (error) fail(`Removing ${bucket} objects`, error);
    }
  }

  for (const user of demoUsers) {
    const { error } = await supabase.auth.admin.deleteUser(user.id);
    if (error) fail(`Deleting auth user ${user.email}`, error);
    console.log(`Deleted auth user ${user.email} (${user.id})`);
  }

  console.log('\nDemo accounts and owned rows deleted.');
  console.log('Remember to rotate/disable any demo passwords that were shared elsewhere.');
}

main().catch((error) => fail('Demo cleanup', error));
