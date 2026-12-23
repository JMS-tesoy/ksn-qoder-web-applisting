# KSN Property Finder — Verification Log

Evidence is recorded per phase. A phase is complete only with real test output (no compile-only claims).

## Phase 0 — Baseline (2026-12-23)

| Check | Command | Result |
|---|---|---|
| Web typecheck | `npm run lint` | Pass (0 errors) |
| Web build | `npm run build` | Pass (Vite built in ~17.7 s; existing chunk-size warning only) |
| Flutter analyze | `flutter analyze` | Pass — No issues found |
| Flutter tests | `flutter test` | Pass — 11/11 |
| Supabase migration state | `supabase migration list --linked` | 6/6 applied (20261219041956 … 20261220121000) |
| Data snapshot | `.qa-tmp/backup-data.mjs` → `supabase/backups/data_snapshot_20261223.json` | Captured: profiles 6, listings 10, favorites 6, viewings 1, inquiry_threads 1, inquiry_messages 1, notifications 5, agent_applications 1, agent_application_events 4, avatars 2 |
| Schema snapshot | `supabase db dump` | Blocked: Docker engine not running; schema state equals local migrations per `migration list` |

Notes:
- Web branch `flutter-app-ksn` had uncommitted auth changes before Phase 0; left untouched.
- Flutter repo has uncommitted launcher-icon/splash deletions; left untouched.

## Phase 1 — Backend extensions (2026-12-23)

| Check | Command | Result |
|---|---|---|
| Migration dry run | `supabase db push --linked --dry-run` | Listed 6 pending migrations |
| Migration apply | `supabase db push --linked` | Pass — 7 migrations applied (see list) |
| Migration state | `supabase migration list --linked` | 13/13 applied (6 baseline + 7 Phase 1) |
| Listing photos upload | `node scripts/migrate-listing-photos.mjs` | Pass — 43 JPGs uploaded to `listing-photos/catalog/`; public read HTTP 200 |
| Backend RPC tests | `node .qa-tmp/phase1-rpc-tests.mjs` | Pass — 13/13 groups, 150+ assertions (happy path, anon/cross-user denial, validation, RLS, Realtime) |
| Post-test state | service-role count check | Clean: offers 0, offer_events 0, reservations 0, agent_leads 0, overrides 0; listings back to 10; notifications 5; profiles 6; catalog objects 43; temp users removed |

Phase 1 migrations applied:
- `20261223100000_listing_photos_storage.sql` — `listing-photos` bucket (public, 5 MB, jpeg/png/webp); public read; owner-folder insert/update/delete restricted to active agents.
- `20261223101000_agent_listing_writes.sql` — `upsert_my_listing`, `set_my_listing_status` (draft→active, active→paused|sold, paused→active|sold), `delete_my_listing` (draft only); RPC-only writes.
- `20261223102000_offers.sql` — `offers`, `offer_events`, one active offer per listing; `submit_offer` (≥₱100k, ≤120% asking), `simulate_offer_review`, `respond_to_offer`, `withdraw_offer`.
- `20261223103000_reservations.sql` — `reservations` (₱50k fee, 30-day hold, one active per listing); `create_reservation`, `advance_reservation`, `cancel_reservation`.
- `20261223104000_agent_leads_and_services.sql` — `agent_leads`, `agent_lead_overrides`, `agent_verifications`, `agent_billing`, `agent_billing_invoices`, `agent_boosts`; `ensure_agent_services` + lead/verification/billing/boost RPCs.
- `20261223105000_realtime_publication.sql` — `listings`, `inquiry_messages`, `notifications`, `offers`, `reservations` added to `supabase_realtime` with replica identity full.
- `20261223106000_fix_boost_sequence.sql` — corrective: `agent_boost_seq` restarts at 2003 (seeded ids are BST-2001/2002).

Tested behaviours (all against the linked hosted project):
- Storage: anon/buyer uploads denied; active agent allowed only in own folder; public catalog read 200.
- Listings: anon/buyer denied; 11 validation errors; drafts hidden from anon/buyer; active public; duplicate-title slug suffix; draft delete only; cross-agent update/status denied; status transition rules enforced.
- Offers: validation (amount floor/120% cap, terms, 400-char message, contact), one active per listing (same buyer returns existing, other buyer blocked), midpoint counter rounded to ₱10k + event note, accept locks amount to counter, decline, withdraw (idempotent, blocked after accept), participant-only RLS.
- Reservations: validation, fee 50000, 30-day hold, one active per listing, stage progression (buyer and listing agent), terminal states, buyer-only cancel, participant-only RLS.
- Leads: add/validate, ownership of listing, forward-only status on stored leads and overrides, per-agent override isolation, own-row RLS.
- Verification: doc toggles, incomplete submit blocked, locked after submit; review is admin-only (`private.is_admin()`) — reject resets licence/authority, approve verifies; notifications emitted.
- Billing: plan/cycle validation, cycle preserved when omitted, payment method last-4 (spaces stripped), invoice pay idempotent, other agent/buyer isolation.
- Boosts: package durations (3/7/14 days), active-agent + own active listing, one active boost per listing, idempotent end, own-row RLS.
- Realtime: notification INSERT reached buyer; listing UPDATE (pause) reached agent — both via `postgres_changes` with RLS filters.

Phase 1 data notes:
- `ensure_agent_services()` materialised defaults for demo agent (`10ce02b8…`): 1 verification row (`action_required`), 1 billing row (pro/monthly/gcash `•••• 0142`), 3 invoices (`INV-20261217-01` due, `INV-20261123-01` paid, `INV-20261024-01` paid), 2 boosts (`BST-2001` active featured on `KSNOAC`, `BST-2002` ended spotlight on `KSN01`). Tests restored verification/billing/invoices to defaults afterwards.
- `listings.images` still holds local `/images/listings/...` paths: the 43 JPGs are uploaded to `listing-photos/catalog/`, but the URL rewrite (`--rewrite`) is deferred until the web client's storage-URL handling is verified in Phase 4 (local files keep AVIF/WebP srcset today).
- Verification review is deliberately not agent-callable: the web demo "simulate review" button must be removed/replaced with the admin RPC in Phase 4.
- Boost/listing/offer/reservation sequences advanced during tests; gaps in `AGL-*`/`BST-*` numbers are expected and harmless.

## Phase 2 — Flutter auth, session, guards, profile, avatar, security (2026-12-23)

| Check | Command | Result |
|---|---|---|
| Flutter analyze | `flutter analyze` | Pass — No issues found |
| Flutter tests | `flutter test` | Pass — 58/58 (11 existing widget + 13 auth policy + 7 avatar prep + 5 landing + 22 auth flow) |
| Live backend auth QA | `dart run .qa-tmp/phase2-auth-tests.dart` | Pass — 35/35 checks against the linked hosted project |
| Local config | `supabase.local.json` (gitignored) mapped from web `.env.local`; run with `--dart-define-from-file=supabase.local.json` | Pass — no secrets committed |

What was implemented:
- Shared backend client: `supabase_flutter` (PKCE, URI session detection), `SupabaseAuthService` over `profiles`, Storage `avatars`, and existing RPCs (`set_my_avatar`, `delete_my_account`); `UnconfiguredAuthService` fails closed when no `SUPABASE_URL`/`SUPABASE_ANON_KEY` is supplied.
- Web-parity validation and copy for email, PH phone, password checks/strength/errors, plus auth error mapping and protected demo-account lockout.
- Auth state machine (`AuthNotifier`): session restore, auth event handling, recovery/confirmation landings, link-expired notices, profile/preferences/avatar mutations, serialized avatar updates.
- GoRouter guards: signed-out protected routes redirect to `/auth?mode=login&redirect=…`; guest-only auth routes bounce signed-in users to their role home (or safe redirect); role areas enforced from session (`/agent` requires active agent; buyers kept out of `/agent`, active agents kept out of `/buyer` except `/profile/security`); recovery locks navigation to `/auth/reset-password`; confirmation landing locks to `/auth/account-verified`; legacy URLs preserved. Link-notice clearing is deferred out of the redirect build.
- Real auth screens: login/signup (no role picker, no fake Google picker), email verification + real resend with 30 s cooldown, forgot-password request, guarded reset-password + expired-link view, account-verified profile, password-updated overlay, auth-aware splash.
- Real account surfaces: profile (signed-out CTA + signed-in profile/avatar/prefs/stats/logout), edit profile (fields, avatar tone, intent, land types, budget range, contact preference, image picker → WebP prep → upload/remove), settings (persisted switches), account security (change password with re-auth, demo lockout, delete account confirmation, sign out); agent profile now exposes Account security + real Sign out.
- Avatar pipeline: magic-byte MIME check, 5 MB cap, dimension checks, EXIF bake, center-square crop, 512×512 lossy WebP, owner-scoped UUID v4 path; server RPC ownership/shape/mime enforcement validated live.
- Native deep-link config: Android `INTERNET` permission + `ksnpropertyfinder://auth-callback` VIEW intent filter; iOS `CFBundleURLTypes` + photo-library usage description.

Live backend QA evidence (temporary confirmed account created via service role, then deleted; demo accounts read-only except blocked-delete check):
- Demo buyer `maria@example.com` signs in, restores/refreshes profile; password change blocked locally; reset/resend are no-ops; backend `delete_my_account` returns `DEMO_ACCOUNT_PROTECTED` and profile remains.
- Demo agent `maya@ksnland.ph` signs in and maps to active agent role; password change blocked locally.
- New account profile derives from the shared trigger (name/phone/intent defaults); profile + preferences persist; cross-profile update blocked by RLS (demo name unchanged); avatar RPC rejects another owner's path (`42501`).
- Avatar upload → public URL HTTP 200 → replace cleans old object (admin storage list + cache-busted origin check) → remove clears profile and deletes object.
- Wrong current password rejected; password change succeeds, global sign-out makes old password fail and new password sign in; `deleteAccount` removes session, profile row and rejects later sign-in.
- Test temp user removed; demo buyer profile name unchanged; no production rows mutated.

Not yet verified / external prerequisites:
- **Deep-link E2E on a device is unverified.** Supabase Auth → URL Configuration → Redirect URLs must allow `ksnpropertyfinder://auth-callback/confirm` and `ksnpropertyfinder://auth-callback/recovery`. The management API/CLI allow-list was not available here, and no emulator/physical device run was performed (iOS impossible on Windows). Landing routing itself is covered by unit/widget tests.
- **Signup confirmation email dispatch is not live-tested** to avoid sending real email / consuming shared-project email quota; temp users were confirmed via service role. Client validation, confirmation-required navigation, and resend UI/copy are covered by widget tests.
- **Device UI/photo picker permission flows are unverified** beyond widget tests; no real-device rendering or `image_picker` permission prompt was exercised.
- Public avatar URLs are CDN-cacheable for the uploaded 300 s `cacheControl`; deletion removes the Storage object (verified via admin list and cache-busted origin), but a previously fetched public URL may still serve a cached response until expiry.

## Phase 3 — Flutter shared catalog + buyer core (2026-12-23)

| Check | Command | Result |
|---|---|---|
| Flutter analyze | `flutter analyze` | Pass — No issues found |
| Flutter tests | `flutter test` | Pass — 80/80 (12 widget with fake repositories + 21 catalog/schedule/model/geo parity + existing auth suites) |
| Live backend catalog/buyer QA | `dart run .qa-tmp/phase3-qa.dart` | Pass — 32/32 checks against the linked hosted project; temp buyer and rows cleaned up |
| Web untouched | no edits under `src/` or `supabase/migrations/` in this phase | Pass — no new migrations, no web source changes |
| Local config | `supabase.local.json` (gitignored) mapped from web `.env.local` | Pass — no secrets committed |

What was implemented (Flutter app only; no new backend migrations):
- Shared data models (`lib/models/listing.dart`) for listings, viewings, inquiry threads/messages and notifications, parsing the same columns the web reads; `SupabaseConfig.listingPhotoUrl` maps `/images/listings/<file>` to the public `listing-photos/catalog/<file>` Storage URL (absolute URLs pass through).
- Pure-Dart repositories under `lib/data/repositories/` over the existing tables and RPCs (`available_slots`, `request_viewing`, `reschedule_viewing`, `cancel_viewing`, `send_inquiry`, `send_message`, `mark_thread_read`, plus own-row `notifications`/`favorites`). No service-role key in the client.
- Riverpod providers (`lib/state/{listings,favorites,visits,messages,notifications}_providers.dart`): active catalog, optimistic favorite toggle with guest gate, visit lifecycle, threads/unread/read, notifications, and Realtime subscriptions (listings/messages/notifications) with 30 s polling fallback only when a live Supabase client is configured.
- Web-parity rules ported and unit-tested: filter/sort (`q`, `city`, `type`, `maxPrice`, `minArea`; newest/price-asc/price-desc/area-desc; price bounds 1M–20M, area options), visit schedule (5 slots, next-day to +75 days, Sundays closed, formatters), loan calculator defaults (20 % DP, 6.5 %, 15 years), 600-char composer cap, quick prompts, advisor fallback label "KSN advisory desk".
- Rewired buyer surfaces: Home, Search/Filter sheet/Results (typed query, real counts, sort, active filter chips), Map view and listing Location tab (`flutter_map` + OpenFreeMap tiles, town/price pins, focus/fit, exact `latitude`/`longitude` override with deterministic barangay/town fallback), Listing detail (Overview/Location/Financing/Documents, real specs, gallery, financing calculator), Saved lots (DB favorites, province tabs, guest gate), Site visit scheduler/confirmation, My Site Visits (Upcoming/Past/Cancelled, reschedule sheet, cancel), Messages (real threads, bubble sides fixed, read marking, thread switcher), Inquiry composer, Notifications (All/Unread, mark read/all, dismiss, badge), Profile stats/activity from live providers, and truthful Reservation screens (₱50,000 / 30-day escrow values; online reservations not offered in app yet). Compare entry point hidden; mock data remains only for screens deferred to Phases 4–5.

Live backend QA evidence (temporary confirmed buyer created via service role, then deleted; demo agent used for agent-side RPCs on an active demo listing):
- Active shared catalog loads and parsed rows are non-empty; a catalog photo path resolves to a public Storage URL returning HTTP 200.
- Favorite add/remove persists for the buyer and the row is visible in the shared `favorites` table.
- `available_slots` returns only in-window, non-Sunday slots from the web slot list; `request_viewing` frees no longer offered slot; `reschedule_viewing` returns to `requested` and swaps slot availability; `update_viewing_status` confirmed by the demo agent is seen as confirmed by the buyer; buyer `cancel_viewing` marks cancelled and frees its slot.
- `send_inquiry` creates a thread and message; the demo agent sees the thread, replies via `send_message`; buyer sees the advisor reply with unread count, `mark_thread_read` clears unread, and a buyer `send_message` follow-up persists with advisor unread.
- Buyer notifications load from the shared table; single read, mark-all-read, and dismiss all persist.
- Cleanup verified: temporary profile, favorites, threads and viewings are gone after account deletion.

Cross-client scope verified at the data/RPC layer (the same tables and RPCs the web client reads and writes): favorite row for web `/favorites`, agent-visible/repliable inquiry for web `/agent/messages`, and agent-confirmed visit for web `/agent/visits` reflected as confirmed in Flutter. A manual browser click-through of `/favorites`, `/agent/messages`, and `/agent/visits` against this temp account was not performed; that remains manual QA when the web app is next run against the hosted project.

Not yet verified / remaining:
- Real-device/emulator rendering of Flutter map tiles, image loading, keyboard behavior, and deep links (covered by widget/unit tests and live backend calls only).
- Notifications type-filter chips from the web inbox are not ported yet (All/Unread tabs are live).
- Site visit calendar invite (.ics) download from the web is not ported to Flutter.
- `listings.images` still stores web-local `/images/listings/*` paths; Flutter resolves them, and the DB rewrite to Storage URLs remains Phase 4.
- Agent workspace/leads/application and offers/reservations/verification/billing/boosts remain prototype on Flutter (Phases 4–5).

## Phase 4+ — pending
