// Uploads catalog listing photos to the shared `listing-photos` bucket.
// Usage:
//   node scripts/migrate-listing-photos.mjs            upload only (additive)
//   node scripts/migrate-listing-photos.mjs --rewrite  also point listings.images at storage URLs
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

globalThis.WebSocket = ws;

const root = process.cwd();
const env = Object.fromEntries(
  readFileSync(join(root, '.env.seed'), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line && !line.startsWith('#') && line.includes('='))
    .map((line) => {
      const index = line.indexOf('=');
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    }),
);

const url = env.SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.seed');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
const rewrite = process.argv.includes('--rewrite');
const dir = join(root, 'public', 'images', 'listings');
const files = readdirSync(dir).filter((name) => /\.jpe?g$/i.test(name));
const prefix = `${url}/storage/v1/object/public/listing-photos/catalog/`;

let uploaded = 0;
for (const name of files) {
  const body = readFileSync(join(dir, name));
  const { error } = await supabase.storage
    .from('listing-photos')
    .upload(`catalog/${name}`, body, { contentType: 'image/jpeg', upsert: true });
  if (error) throw new Error(`${name}: ${error.message}`);
  uploaded += 1;
}
console.log(`uploaded ${uploaded} photos to listing-photos/catalog/`);

const probe = await fetch(`${prefix}${files[0]}`);
console.log(`public read ${probe.status} for catalog/${files[0]}`);

if (rewrite) {
  const { data: listings, error } = await supabase.from('listings').select('id, images');
  if (error) throw new Error(error.message);
  let changed = 0;
  for (const listing of listings ?? []) {
    const images = (listing.images ?? []).map((src) =>
      src.startsWith('/images/listings/') ? prefix + src.slice('/images/listings/'.length) : src,
    );
    if (JSON.stringify(images) === JSON.stringify(listing.images ?? [])) continue;
    const { error: updateError } = await supabase
      .from('listings')
      .update({ images })
      .eq('id', listing.id);
    if (updateError) throw new Error(`${listing.id}: ${updateError.message}`);
    changed += 1;
  }
  console.log(`rewrote images on ${changed} listings`);
}
