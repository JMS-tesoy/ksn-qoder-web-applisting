import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import WebSocket from 'ws';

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

const [action, rawEmail] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();

if (!['grant', 'revoke'].includes(action) || !email) {
  console.error('Usage: npm run admin:grant -- <email> | npm run admin:revoke -- <email>');
  process.exit(1);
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

async function findUserByEmail(target) {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const match = data.users.find((user) => user.email?.toLowerCase() === target);
    if (match) return match;
    if (data.users.length < 200) break;
  }
  return null;
}

async function main() {
  const user = await findUserByEmail(email);
  if (!user) {
    console.error(`No Supabase Auth user found for ${email}. Create the account first, then run this again.`);
    process.exit(1);
  }

  const nextMetadata = { ...(user.app_metadata ?? {}) };
  if (action === 'grant') nextMetadata.ksn_role = 'admin';
  else delete nextMetadata.ksn_role;

  const { error } = await supabase.auth.admin.updateUserById(user.id, {
    app_metadata: nextMetadata,
  });
  if (error) throw error;

  console.log(
    action === 'grant'
      ? `Granted admin access to ${email}. Sign out and back in to refresh the session claim.`
      : `Revoked admin access from ${email}. Sign out and back in to refresh the session claim.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
