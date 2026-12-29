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
- `listings.images` held local `/images/listings/...` paths at the end of Phase 1 (43 JPGs uploaded to `listing-photos/catalog/`, URL rewrite deferred); rewritten in Phase 4 after the web client's storage-URL handling was checked.
- Verification review is deliberately not agent-callable: the web demo "simulate review" controls were removed in Phase 4; admin-only review remains.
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

## Phase 4 — Web shared DB flows (2026-12-23)

| Check | Command | Result |
|---|---|---|
| Web typecheck | `pnpm lint` | Pass — 0 errors |
| Web build | `pnpm build` | Pass — built in 6.81 s (existing chunk-size warning only) |
| Web UI end-to-end QA | `run.js .qa-tmp/phase4-ui-qa.js` (Playwright skill runner, system Chrome headless, live dev server + hosted project) | Pass — 31/31 checks, 0 console/page errors |
| Backend row evidence | `node .qa-tmp/phase4-evidence.mjs` | Pass — rows/events/notifications match UI actions |
| Realtime probe | `node .qa-tmp/phase4-realtime-probe.mjs` | Pass — 6/6 `postgres_changes` streams received |
| Storage URL rewrite | `node scripts/migrate-listing-photos.mjs --rewrite` | Pass — 43 uploaded, public read 200, 10 listings rewritten |
| Storage/browser check | `node .qa-tmp/phase4-photo-check.js` (via Playwright skill runner) | Pass — 3/3; catalog/hero load Storage JPGs; agent edit/save persists |
| Cleanup | `node .qa-tmp/phase4-cleanup.mjs` | Removed QA rows; baseline verified |

What was implemented:
- Session/demo contexts moved to the shared backend: `src/context/AgentListingsContext.tsx`, `OffersContext.tsx`, `ReservationsContext.tsx`, `LeadsContext.tsx`, `AgentServicesContext.tsx`, backed by Phase 1 RPCs and RLS reads (`src/lib/db.ts`, `src/lib/agentServices.ts`). Fabricated seeded demo rows/currency were removed; signed-in users see only their persisted rows.
- Offers: submit, simulated advisor counter, accept/decline counter, and withdraw persist via `submit_offer`, `simulate_offer_review`, `respond_to_offer`, `withdraw_offer`; accepted offers hand off to reservation checkout.
- Reservations: checkout creates `KSN-R-*` rows (₱50,000 fee, 30-day hold) and the tracker advances/cancels through `create_reservation`, `advance_reservation`, `cancel_reservation`.
- Agent listings: create/edit/draft/publish/pause/resume/mark-sold/delete persist via listing RPCs; `ListingsContext` reloads active catalog on a `listings` Realtime channel and a `ksn:listings-changed` window event.
- Leads: stored leads, derived-lead overrides, status advance, and simulated new leads persist via `agent_leads` / `update_agent_lead_status` / `set_lead_override`; simulated lead advances forward only.
- Verification: document flags and submission persist (`toggle_verification_doc`, `submit_verification`); agent-side simulated approve/request-changes controls were removed (review is admin-only). Unused demo `fileName` metadata removed from `VERIFICATION_DOCS`.
- Billing and boosts: plan/cycle/payment-method changes, invoice payment, and boost start/end persist via their RPCs; defaults materialise through `ensure_agent_services`.
- Realtime: Phase 1 publication is consumed for listings, offers, reservations, notifications, and inquiry messages alongside polling; offers/reservations/notifications/listings events verified live.
- Listing photos: `listings.images` rewritten from `/images/listings/*` to public Storage URLs after backing up the previous arrays (`.qa-tmp/phase4-listings-images-backup.json`). Web renders absolute URLs as plain `<img>` (no local AVIF/WebP srcset for Storage URLs); Flutter's image helper already passes absolute URLs through.
- Fixed `src/components/ListingEditor.tsx`: HTML `step` values (price 1000, area 10) rejected seeded listings such as ₱5,212,350 or 11,503 m² during native form validation; both now use `step={1}` so existing listings can be edited.

UI QA evidence (31/31, zero console/page errors; refs in `.qa-tmp/phase4-ui-qa-result.json`):
- Buyer: offer A (`KSN-O-1052`) on `KSNOAC` submitted at ₱8,800,000 → advisor counter ₱9,010,000 → accepted; reservation `KSN-R-2490` created (bank, ₱50,000), advanced to due-diligence, then cancelled; offer B (`KSN-O-1053`) on `KSNA` at ₱4,800,000 → declined; offer C (`KSN-O-1054`) on `KSN01` at ₱9,000,000 → withdrawn; `/offers`, `/reservations`, and detail pages persisted across reloads; `/listings/ksn02?reserve=1` deep-link auto-opened checkout.
- Agent: draft `QA Draft Parcel` created, edited, and deleted across reloads; `QA Live Parcel` created live, appeared in the public catalog via Realtime, paused/resumed (public visibility hidden/visible), marked sold; lead `KSN-L-3104` (Paolo Benitez, `KSN02`, direct) simulated and advanced to contacted; verification docs attached and submitted (`in_review`); billing cycle switched to annual, plan to Starter, invoice `INV-20261217-01` paid, payment method updated to Card `•••• 4242`; boost started on `KSN02` (2 running) then ended (1 running); dashboard reflected all persisted states after reload.

Backend evidence (captured before cleanup):
- Offers: `KSN-O-1052` accepted (amount 9,010,000, responded_at set) with events "Offer submitted", "Advisor countered at ₱9,010,000", "Counteroffer accepted"; `KSN-O-1053` declined (4,800,000 / counter 5,010,000) with countered and declined events; `KSN-O-1054` withdrawn (9,000,000) with withdrawn event.
- Reservation `KSN-R-2490`: cancelled, bank method, fee 50000, contact Maria Santos, hold until 2027-01-22; notifications recorded creation, move to due-diligence, and cancellation.
- Listings/leads/services: QA listing `AGL-3014` sold; all 10 seeded listings active; lead `KSN-L-3104` contacted; verification `in_review` with all three docs true and `submitted_at` set; billing starter/annual/card `•••• 4242` (renewal 2027-01-07); invoice `INV-20261217-01` paid with `paid_at`; boosts `BST-2001` active (`KSNOAC`), `BST-2002` ended (`KSN01`), `BST-2005` ended (`KSN02`); offer and reservation notifications emitted to the agent.
- Realtime: both buyer and agent channels subscribed; buyer received `offers`, `reservations`, `notifications`; agent received `listings`, `offers`, `notifications`; missing streams: none.
- Storage rewrite verification: all 43 unique `listings.images` URLs return HTTP 200 from `listing-photos/catalog/`; no local `/images/` paths remain; public catalog rendered all 10 card photos and the detail hero from Storage URLs; editing `KSN01` in the agent UI saved through `upsert_my_listing` (RPC 200) with its Storage cover URL and persisted after reload. `KSN01.title_status` was restored to its seeded null value after the edit test.
- Cleanup: removed 3 QA offers (+events), 1 reservation, 1 QA listing, 1 QA lead, 1 QA boost, and 9 QA notifications. Verified baseline: 10 active listings (all Storage URLs), demo offers/reservations/leads/overrides empty, verification `action_required` with false docs and null timestamps, billing pro/monthly/gcash `•••• 0142` renewal 2027-01-07, invoice `INV-20261217-01` due with the two older invoices paid/null `paid_at`, boosts only `BST-2001`/`BST-2002`; earlier Phase 3 notifications preserved.

Not yet verified / remaining:
- Flutter UI wiring for offers, reservations, agent workspace/leads, verification, billing, and boosts remains Phase 5; the shared tables/RPCs are ready. Phase 4 actions were validated at the DB/RPC layer for cross-client compatibility, not clicked through in the Flutter UI.
- Web listing photos served from Storage use one JPG per image (responsive local AVIF/WebP variants are not available for absolute URLs).
- Agent verification remains flag-based (no file uploads) and has no admin review UI yet; boosts/billing remain demo-payment semantics with persisted records.

## Phase 5 — Flutter shared negotiation + agent services (2026-12-23)

### Milestone 1 — Buyer offers + reservations (2026-12-23)

| Check | Command | Result |
|---|---|---|
| Flutter analyze | `flutter analyze` | Pass — No issues found |
| Flutter tests | `flutter test` | Pass — 107/107 (80 prior + 11 negotiation unit/provider + 16 negotiation widget flows) |
| Live backend QA | `dart run .qa-tmp/phase5-qa.dart` | Pass — 25/25 checks against the hosted project through the Flutter repositories; temp buyer and rows cleaned up |
| Web untouched | no edits under `src/` or `supabase/migrations/` in this milestone | Pass — no new migrations, no web source changes |

What was implemented (Flutter app only; no new backend migrations):
- Shared models (`lib/models/negotiation.dart`) for offers/events and reservations parsing the same rows/columns as the web, plus web-parity labels, 4 reservation stages, ₱50,000 fee, 10% down-payment rounding, and date formatting.
- Pure-Dart repositories (`lib/data/repositories/offers_repository.dart`, `reservations_repository.dart`) over the shared tables and RPCs (`submit_offer`, `withdraw_offer`, `simulate_offer_review`, `respond_to_offer`, `create_reservation`, `advance_reservation`, `cancel_reservation`) with buyer-scoped Realtime `watchChanges`.
- Riverpod providers (`lib/state/offers_providers.dart`, `reservations_providers.dart`): buyer lists, active counts, per-listing active offer/reservation lookups, action methods mapped to `KsnActionException` with the web error copy, 30 s refresh fallback and Realtime refresh.
- Offers screens (`lib/screens/buyer/offers_screens.dart`): Make offer (95 % suggested price, quick 85/90/95 % chips, amount bounds ₱100,000–120 % of asking, terms, contact prefilled from profile), My offers (Active/Settled tabs), Offer detail (asking/offer/difference breakdown, counter accept/decline, negotiation timeline, withdraw confirmation, simulated seller response, "Reserve this lot" handoff).
- Reservation screens (`lib/screens/buyer/reservation_screens.dart`): 3-step Reserve checkout (details with shared email/phone validation, payment method bank/GCash/card, review with ₱50,000 fee and acknowledgement), My reservations (Active/History tabs with 4-stage progress), Reservation detail (4-stage purchase tracker, documents checklist, illustrative payment schedule, held-parcel card, simulated advisor update, cancel/release).
- Routes/guards (`lib/router/app_router.dart`): `/property/:id/offer`, `/buyer/offers`, `/buyer/offers/:reference`, `/property/:id/reserve` (buyer checkout), `/buyer/reservations`, `/buyer/reservations/:reference`; `/buyer/offers*` and `/buyer/reservations*` protected; signed-out gates return to the intended route; legacy `/reservation-confirmed` redirects to `/buyer/reservations`. Removed the pre-Phase-5 placeholder Flutter reservation screens.
- Listing detail (`lib/screens/property/property_screens.dart`) switches the primary actions to "View reservation" / "View your offer" when the buyer has an active deal; profile (`lib/screens/buyer/buyer_account.dart`) adds My offers and live offer/hold counts. Narrow-layout guards keep cards, date rows and headers within 320 px at 1.3 text scale.

Live backend QA evidence (temporary confirmed buyer created via service role, then deleted; demo agent used only to read the shared rows and notifications):
- Offers: `submit_offer` parsed with its "Offer submitted" event; duplicate submit returned the same active offer; `fetchMine` and the demo agent both see the row; `simulate_offer_review` set a higher counter with event; `respond_to_offer` accept closed the offer with `responded_at` and "Counteroffer accepted"; withdrawing an accepted offer returned `OFFER_ALREADY_ACCEPTED`; a second offer was withdrawn with "Offer withdrawn" and a repeated withdraw was idempotent; the accepted offer carried 3 `offer_events` rows.
- Reservations: `create_reservation` persisted a `KSN-R-*` reference, ₱50,000 fee, GCash method, contact and a 30-day hold; duplicate create returned the same active hold; `fetchMine` and the demo agent see the row; `advance_reservation` walked due-diligence → payments → completed, with further advance/cancel rejected as `INVALID_STATE`; a second hold was cancelled (`Released`, closed) through `cancel_reservation`.
- Notifications: the demo agent received 10 QA notifications (new offers, accepted, withdrawn, new reservations, 3 reservation advances, cancelled); cross-client reads matched the buyer actions.
- Cleanup: temporary buyer deleted; offers, offer events and reservations for the temp buyer are gone; QA agent notifications removed; baseline verified (0 offers, 0 offer_events, 0 reservations, 8 notifications, 10 active listings, no `qa-flutter-phase5-*` users). A partial first QA run hit a transient connection reset mid-RPC; its temp rows and notifications were cleaned before the clean 25/25 run.

### Milestones 2–6 — Agent workspace, agent services, cross-client QA (2026-12-23)

| Check | Command | Result |
|---|---|---|
| Flutter analyze | `flutter analyze` | Pass — No issues found |
| Flutter tests | `flutter test` | Pass — 148/148 (107 prior + 28 agent-services model/provider + 13 agent workspace, listing editor, leads, verification, billing, boost, notification-routing and narrow-layout widget flows) |
| Live backend QA | `dart run .qa-tmp/phase5-qa.dart` | Pass — 89/89 checks against the hosted project through the Flutter repositories; temp buyer and QA rows cleaned up; baseline restored |
| Web untouched | no edits under `src/` or `supabase/migrations/` in Phase 5 | Pass — no new migrations, no web source changes |

What was implemented (Flutter app only; no new backend migrations):
- Agent models, repositories and Riverpod providers (`lib/models/agent_services.dart`, `lib/data/repositories/{agent_leads,agent_listings,agent_services}_repository.dart`, `lib/state/{agent_leads,agent_listings,agent_services}_providers.dart`) over the shared tables and RPCs (`ensure_agent_services`, `add_agent_lead`, `update_agent_lead_status`, `set_lead_override`, `toggle_verification_doc`, `submit_verification`, `change_billing_plan`, `update_payment_method`, `pay_invoice`, `start_boost`, `end_boost`, `upsert_my_listing`, `set_my_listing_status`, `delete_my_listing`), with Realtime refresh for agent listings/leads and signed-out/non-agent guards.
- Agent dashboard, listings and editor (`lib/screens/agent/agent_screens.dart`, `listing_editor_screens.dart`): live stats/shelf from the shared catalogue and workspace services; create/edit drafts, publish/pause/resume/sold, delete draft listings, and open publish/boost overlays. Listing editor validates the same title/city/barangay/price/area/type/title-status/photo rules as the web.
- Leads inbox (`lib/screens/agent/agent_leads_screen.dart`): stored leads plus leads derived from viewings/offers, forward-only status advance (new → contacted → qualified → closed), per-lead overrides, simulated lead that persists, source filtering and stage counts.
- Verification (`lib/screens/agent/agent_verification_screen.dart`): shared doc flags, incomplete submit blocked, submit moves status to `in_review` and locks edits; admin review remains web/DB-only (no file uploads).
- Billing (`lib/screens/agent/agent_billing_screen.dart`): plan/cycle switching (annual = 10 months), saved payment method with last-4 masking for card/bank/GCash, invoice list and idempotent pay.
- Boosts (`lib/screens/agent/agent_boost_screen.dart`): spotlight/featured/top packages (3/7/14 days), start on owned active listings, one active boost per listing, end/idempotent end and live active counts.
- Notification routing (`lib/router/navigation.dart` `notificationRoute`): buyer offer/reservation hrefs open the matching Flutter screens; agent negotiation notifications open the leads inbox. Offer decline after counter uses `Counteroffer declined` consistently on web/Flutter and notifications.
- Narrow-layout hardening for 320 px at 1.3 text scale: dashboard account pill, leads simulate/source rows, verification document rows (actions stack below details under 340 px), billing cycle toggle/invoice footers and boost headers/package rows; `NotificationsScreen` owns its list on a non-scrolling page.
- Widget/unit tests wrap screens in `Scaffold` (for Material ink), with 28 agent-services model/provider tests and 13 end-to-end agent widget flows.

Live backend QA evidence (89/89 checks; temporary confirmed buyer created via service role, demo agent `maya@ksnland.ph`, QA rows cleaned up afterwards):
- Offers: submit, duplicate submit returns existing, buyer/agent reads, counter, accept, withdraw-after-accept rejected (`OFFER_ALREADY_ACCEPTED`), decline-after-counter labelled `Counteroffer declined`, declined offer cannot be accepted (`OFFER_NOT_COUNTERED`), withdraw + idempotent withdraw, 3 `offer_events` rows; reservation handoff on the accepted-offer listing.
- Reservations: create, duplicate returns existing, buyer/agent reads, advance reserved → due-diligence → payments → completed, further advance/cancel rejected (`INVALID_STATE`), separate create/cancel path.
- Agent listings: create draft (`AGL-*`) → edit → publish active → appears in public catalog → pause hides → resume restores → sold final state (transitions rejected) → delete non-draft rejected; second draft created and deleted; rows verified in DB.
- Agent leads: add lead (`KSN-L-*`) persists and reads back, advance new → contacted → qualified → closed, regression/invalid status rejected; override contacted → qualified persists, regression/bad key rejected; DB rows verified.
- Verification: baseline `action_required` with docs unattached; incomplete submit rejected (`VERIFICATION_INCOMPLETE`); toggle all 3 docs; submit sets `in_review` + `submitted_at`; locked toggle and double submit rejected (`VERIFICATION_LOCKED`); DB row verified.
- Billing: baseline pro/monthly/gcash `•••• 0142`; invalid kind/reference rejected (`INVALID_PAYMENT_KIND`, `INVALID_REFERENCE`); Pro annual, Starter keeps annual when cycle omitted, Brokerage monthly; card → `•••• 4242`, bank reference → `•••• 5678`; pay due invoice, list shows paid, repeat pay idempotent, unknown invoice rejected (`INVOICE_NOT_FOUND`); DB row verified.
- Boosts: baseline `BST-2001` active / `BST-2002` ended; start top 14d (`BST-*`) on another owned listing → active count 2; already-active errors (`BOOST_ALREADY_ACTIVE`) for baseline and same listing; invalid package/missing listing rejected; DB active row; end → idempotent end → missing boost rejected (`BOOST_NOT_FOUND`); active count returns to 1; DB ended row.
- Notifications: agent receives new-offer, accepted, declined (`Counteroffer declined`), new-reservation, reservation-advance and cancelled notifications; QA agent notifications removed and baseline notification count preserved.
- Cleanup/baseline verified with service-role inspection: temp buyer deleted; offers 0, offer_events 0, reservations 0, agent_leads 0, agent_lead_overrides 0; 10 seeded active listings; notifications 9 preserved; profiles 6; viewings 1; agent verification `action_required` with false docs and null timestamps; billing pro/monthly/gcash `•••• 0142` renewal 2027-01-07; `INV-20261217-01` due with null `paid_at`, two older invoices paid/null `paid_at`; boosts `BST-2001` active featured on `KSNOAC`, `BST-2002` ended spotlight on `KSN01`.

### Milestone 7 — Buyer → agent application + status (2026-12-23)

| Check | Command | Result |
|---|---|---|
| Flutter analyze | `flutter analyze` | Pass — No issues found |
| Flutter tests | `flutter test` | Pass — 165/165 (148 prior + 3 model/error mapping + 5 provider + 9 widget, flow and narrow-layout tests) |
| Live backend QA | `dart run .qa-tmp/agent_application-qa.dart` | Pass — 22/22 checks against the hosted project through the Flutter repository and shared onboarding RPCs; temp applicant and reviewer cleaned up |
| Web untouched | no edits under `src/` or `supabase/migrations/` in this milestone | Pass — no new migrations, no web source changes |

What was implemented (Flutter app only; no new backend migrations):
- Shared model (`lib/models/agent_application.dart`): application record and nested event history parsing the same rows/columns as the web; specialty options, status/heading/event labels, decision-note handling, event sorting and timestamp formatting matching the web `agentApplications.ts` copy.
- Repository and provider (`lib/data/repositories/agent_applications_repository.dart`, `lib/state/agent_application_providers.dart`): own-application read via `agent_applications` + `agent_application_events` under RLS, and submit/resubmit through `submit_agent_application`; state refresh plus profile refresh after submission. Mapped onboarding error copy added to `lib/data/repositories/repo_errors.dart` (`APPLICATION_PENDING`, `ALREADY_AGENT`, `APPLICATION_LOCKED`, validation and review codes).
- Application screen (`lib/screens/buyer/agent_application_screen.dart`): status card per state (`pending`, `active`, `rejected`, `suspended`, `revoked`), reviewer note, submitted-details record, application history timeline, how-review steps, prefill from profile or prior rejected application, web-parity validation order/copy, specialty chips, experience bounds, motivation counter/2,000-char cap, consent checkbox, inline error notice and success toast; load-error retry; active applications link to the agent workspace. Reapply is offered only after `rejected`; suspended/revoked/active records hide the form.
- Routing and entry points: `/become-agent` route protected for signed-out users (returns to `/become-agent` after sign-in), pending-agent `/agent/*` guard unchanged, `notificationRoute` maps `/become-agent`; buyer Profile adds an Advisor application card after Activity & alerts with state-specific copy/actions (`Become an agent`, `View application status`, `Review note and reapply`, `View application record`, `Open agent workspace`).
- Narrow-layout hardening: `KsnChip` and `KsnPill` gained an opt-in `wrapLabel` so long labels (specialties, "Changes requested") wrap within 320 px at 1.3 text scale without affecting horizontally scrolling chip rows.

Live backend QA evidence (22/22 checks; temporary confirmed applicant and temporary admin reviewer created via service role with `app_metadata.ksn_role = admin`, both deleted afterwards; demo accounts untouched):
- New applicant has no record; invalid motivation is rejected by the RPC and mapped to the web copy without creating a row.
- Submit trims fields, stores the account email, dedupes/sorts specialties, creates a `submitted` event, and moves the profile to `agent_status = pending` while keeping `role = buyer`; a second pending submit maps to `APPLICATION_PENDING`.
- Admin `review_agent_application` rejection sets status/note and emits the `rejected` event; applicant reapply returns to pending, clears the decision note, saves the requested licence change, and appends `resubmitted`.
- Admin approval sets status `active`, records the `approved` event, upgrades the profile to `role = agent` / `agent_status = active`, and emits the "Agent application approved" notification with href `/agent`; a later submit maps to `ALREADY_AGENT`.
- Cleanup removed temp notifications, the application/events row, and both temp users.

Not yet verified / remaining after Milestone 7:
- Admin review remains web/DB-only by design; Flutter has no review UI.
- Live device/emulator click-through of the Flutter application form and status screen against the hosted backend was not run (widget tests use a fake repository; live QA exercises the real repository/RPC data paths).

### Milestone 8 — Dedicated agent visits screen (2026-12-24)

| Check | Command | Result |
|---|---|---|
| Flutter analyze | `flutter analyze` | Pass — No issues found |
| Flutter tests | `flutter test` | Pass — 178/178 (165 prior + 13 new model/error, provider, widget-flow, routing and narrow-layout tests) |
| Live backend QA | `dart run .qa-tmp/agent_visits-qa.dart` | Pass — 31/31 checks against the hosted project through the Flutter repositories and shared viewing RPCs; temp agent, temp buyer, temp listing, visits and notifications cleaned up |
| Web untouched | no edits under `src/` or `supabase/migrations/` in this milestone | Pass — no new migrations, no web source changes |

What was implemented (Flutter app only; no new backend migrations):
- Visit helpers (`lib/data/visits.dart`): agent filtering and status/date sorting, action guards matching the web (`requested` → confirm; `confirmed` → complete; active → reschedule/cancel), uppercase status labels including advisor-reschedule copy (`New time proposed` / `Time updated`).
- Repository and provider (`lib/data/repositories/viewings_repository.dart`, `lib/state/visits_providers.dart`): added `update_viewing_status` support plus provider `confirm` and `complete` actions; existing `cancel` and `reschedule` reused; all actions refresh state and map errors to readable viewing copy.
- Agent visits screen (`lib/screens/agent/agent_visits_screen.dart`): `KsnPage` with Requested/Confirmed/Completed stats, awaiting-confirmation pill, status filter chips with counts, Requests section, loading/error/empty states, and visit cards with listing thumb/fallback, status badge, reference, date/time/relative day, contact copy actions, buyer note, and view-listing link. Confirm runs directly; complete and cancel use confirmation dialogs; reschedule opens an advisor sheet that mirrors web behavior (current/selected/available/taken slot states from live availability, Sundays closed, Save disabled until a different available slot is chosen, blank contact fields preserve existing buyer details). Success and action errors use KSN toasts.
- Reschedule sheet: monthly calendar clamped to the bookable window with `agent-reschedule-day-*` cells and a two-column slot grid (`agent-reschedule-slot-*`), loading/error/retry states for availability, and stacked full-width footer actions.
- Routing and entry points: added `/agent/visits` route (already behind the existing agent route guard) and mapped agent visit notifications to `/agent/visits`; agent dashboard visit tool, needs-attention chip, and next-viewing action now open the dedicated visits screen instead of leads.
- Narrow-layout hardening: status badge and date/time meta rows wrap under 320 px at 1.3 text scale without overflow.

Live backend QA evidence (31/31 checks; temporary active agent and buyer created via service role, temporary active listing created through `upsert_my_listing`, all cleaned up afterwards; demo accounts untouched):
- New listing exposes all QA slots; buyer `request_viewing` creates a requested visit for the temp agent listing and the active slot disappears from `available_slots`; agent receives "New visit request" with href `/agent/visits` and buyer receives "Visit request received" with href `/visits`.
- Agent confirm moves requested → confirmed and notifies the buyer ("Visit confirmed", `/visits`); advisor reschedule of the confirmed visit keeps status `confirmed`, sets `rescheduled_by = advisor`, preserves blank contact fields/note, frees the old slot and holds the new slot, and notifies the buyer once ("Visit time updated") without duplicating confirm; complete moves confirmed → completed, notifies the buyer ("Visit completed"), and returns the slot to availability.
- Agent reschedule of a requested visit keeps status `requested` and sets `rescheduled_by = advisor`; invalid transitions (complete while requested, confirm/cancel after completed) map to "This visit can no longer be changed."; buyers cannot call the agent status RPC ("We could not find that visit.").
- Agent cancel of a confirmed visit moves it to cancelled and notifies the buyer ("Visit cancelled", `/visits`); buyer self-cancel still works and does not add another cancellation notification; agent participant RLS returns all three visits sorted for the dashboard screen while buyer RLS still returns only own visits.
- Cleanup removed temp viewings, listing, notifications and both temp users; verification reads returned empty for all temp rows.

Not yet verified / remaining after Milestone 8:
- Live device/emulator click-through of the Flutter agent visits screen and reschedule sheet against the hosted backend was not run (widget tests use a fake repository; live QA exercises the real repository/RPC data paths).

Not yet verified / remaining after Phase 5:
- Live device/emulator click-through of Flutter offer, reservation, agent workspace/listings/editor/leads/visits/verification/billing/boost and agent-application screens against the hosted backend (widget tests use fake repositories; live QA above exercises the real repositories/providers' data paths).
- Flutter Realtime subscriptions (offers/reservations/agent listings/agent leads) were not re-probed from a live Flutter client; backend publication/replica identity was verified in Phase 4.
- Still not ported to Flutter: real Compare (up to 4), a dedicated agent inbox shell, notification type filter chips, site-visit `.ics` download, and optional verification file uploads/admin review UI.

## Production conversion milestone A — offer/reservation workflows + demo purge (2026-12-24)

| Check | Command | Result |
|---|---|---|
| Migration dry run | `supabase db push --dry-run` | Pass — listed only `20261224100000_production_offer_reservation_workflows.sql` |
| Migration apply | `supabase db push` | Pass — 14/14 applied; schema reload notified |
| Live backend QA | `node .qa-tmp/negotiation-qa.mjs` | Pass — 40/40 checks with temporary agent/buyer accounts; cleanup `offers=0 reservations=0 listings=0` |
| Web typecheck + build | `pnpm run lint`, `pnpm run build` | Pass — no TS errors; Vite built in ~6.6 s (existing chunk-size warning only) |
| Flutter analyze | `flutter analyze` | Pass — No issues found |
| Flutter tests | `flutter test` | Pass — 331/331 |
| Demo purge | `node scripts/remove-demo-accounts.mjs --yes` | Pass — deleted demo users `maria@example.com`, `maya@ksnland.ph` and owned rows; backup at `.qa-tmp/backups/demo-accounts-2026-12-24T13-04-33-941Z.json` |
| Post-purge inspection | `.qa-tmp/verify-clean.mjs`, `.qa-tmp/inspect-left.mjs` | Remaining auth users are the real owner account (`lubotsoyte4@gmail.com`, active agent) and three `ksnpropertyfinder+*` test buyers; remaining rows: 3 fabricated invoices + 3 notifications owned by the owner account; 0 listings/offers/reservations/visits/threads/favorites/boosts |

What was implemented:
- Backend migration 14: `private.agent_respond_to_offer` (+ public wrapper) with active-advisor checks, accept from `submitted` only, active-reservation guard (`RESERVATION_ACTIVE`), `unique_violation` → `LISTING_UNDER_OFFER`, counter bounds (`INVALID_COUNTER`), decline and accepted-offer release with `Accepted offer released` event; `expire_stale_reservations` (+ public wrapper) cancelling past-hold reservations and notifying buyer `/reservations/<ref>` and agent `/agent/reservations`; revised `submit_offer`, `withdraw_offer`, `respond_to_offer`, `create_reservation`, `advance_reservation` (advisor-only `ADVISOR_ONLY`), `cancel_reservation` (counterparty notifications); dropped `simulate_offer_review`; partial unique index `offers_one_accepted_per_listing_idx`.
- Web: new `/agent/offers` (`AgentOffers.tsx`) and `/agent/reservations` (`AgentReservations.tsx`); `OffersContext`/`ReservationsContext` now call the new RPCs, run the expiry sweep before fetch, expose `loadError`/`refresh`/`agentReservations`, and map all new error tokens; simulate controls removed from buyer/agent offer, reservation, and leads surfaces; demo account special-casing removed from `AuthContext`, `authErrors`, `invite`, `AccountSecurity`; deleted `src/lib/demoAccounts.ts`, `scripts/seed-supabase.mjs`, `src/data/properties.ts`; removed `seed` package script; Home copy/testimonials de-fabricated; nav/account menus link the new advisor pages.
- Flutter: new `agent_offers_screen.dart` and `agent_reservations_screen.dart`; repositories updated (`agentRespondToOffer`, `fetchForAgent`, `expireStale`, `watchAgentChanges`), realtime/provider wiring for advisor reservations, simulate offer/lead/verification paths removed, demo email protections removed from `auth_errors.dart`/`auth_service.dart`, routes and notification routing updated, tests updated/added.

Live QA coverage (40 checks): offer submit + agent notification `/agent/offers`; buyer denied `agent_respond_to_offer` (`AGENT_ACCESS_REQUIRED`); counter below buyer offer and above 120% rejected (`INVALID_COUNTER`); valid counter + buyer notification `/offers/<ref>`; competing offer blocked while countered; buyer accepts counter; new offer and competing reservation blocked under accepted offer (`LISTING_UNDER_OFFER`); agent releases accepted offer with release event; buyer2 offer after release; reservation create; buyer offer while reserved (`LISTING_RESERVED`); second reservation blocked (`RESERVATION_ALREADY_ACTIVE`); agent accept while another buyer holds (`RESERVATION_ACTIVE`); buyer advance denied (`ADVISOR_ONLY`); unrelated buyer advance (`RESERVATION_NOT_FOUND`); advisor advances due-diligence → payments → completed with buyer notification; completed advance (`INVALID_STATE`); agent cancel (buyer notified) and buyer cancel (agent notified); expired hold swept by `expire_stale_reservations` with buyer + agent notifications; `simulate_offer_review` no longer exists; agent declines submitted offer; suspended agent listings hidden (`LISTING_NOT_FOUND`) and respond denied (`AGENT_ACCESS_REQUIRED`).

Not yet verified / remaining:
- Production web bundle at https://ksn.tesoy.online still serves the pre-milestone build; the old simulate button will fail against the changed RPCs until a web redeploy is authorized. Flutter app release also not rebuilt/redeployed.
- The 3 leftover fabricated invoices on `lubotsoyte4@gmail.com` are cleared by the drafted manual-payment migration (which deletes prior fixture invoices/boosts) once approved and pushed.
- Live-device click-through of new advisor offer/reservation screens has not been run.

## Production conversion milestone B — manual payment verification (2026-12-24)

| Check | Command | Result |
|---|---|---|
| Migration dry run | `supabase db push --dry-run` (debug rerun) | Pass — listed only `20261224101000_production_manual_payment_billing.sql` |
| Migration apply | `supabase db push` | Pass — 15/15 applied; schema reload notified |
| Live backend QA | `node .qa-tmp/billing-qa.mjs` | Pass — 58/58 checks with temp agent, second agent, admin and 3 temp listings; cleanup verified (invoices 0, boosts 0, requests 0, listings 0); owner's 3 prototype invoices cleared |
| Web typecheck + build | `pnpm run lint`, `pnpm run build` | Pass — no TS errors; Vite built (existing chunk-size warning only) |
| Flutter analyze | `flutter analyze` | Pass — No issues found |
| Flutter tests | `flutter test` | Pass — 334/334 |

What was implemented:
- Backend migration 15: `agent_boost_requests` (own + admin SELECT RLS, one open request per listing) and admin read policies on billing/invoice/boost tables; `submit_invoice_payment` / `review_invoice_payment` (approval marks paid, extends `renewal_on` by cycle, notifies "Payment confirmed"; rejection clears reference and notifies "Payment not verified"); `request_boost` / `submit_boost_payment` / `cancel_boost_request` / `review_boost_payment` (boost activates only on admin approval for 3/7/14 days; notifications "Boost is live" / "Boost payment not verified"); dropped `pay_invoice`/`start_boost`; nullable saved payment method with placeholder cleared; new agents default Starter/monthly/null; existing prototype invoices and boosts deleted.
- Web: `AgentServicesContext` loads `agent_boost_requests`, exposes `refresh` (window focus) and new RPC actions, maps `BOOST_REQUEST_OPEN`/`INVALID_RESPONSE`/neutral `ADMIN_REQUIRED`; `AgentBilling` manual reference dialog, status badges (Due/Awaiting verification/Paid), split banners, nullable reminder state, truthful copy; `AgentBoosts` request-first flow with payment-request queue (submit/update reference, cancel, closed history), open-request blocking, no simulated metrics/prototype copy; new `/admin/payments` (`AdminPayments.tsx`, `lib/adminPayments.ts`, `AdminSectionTabs.tsx`) with pending invoice/boost queues, approve/reject confirmation modal, agent/listing context, recent decisions; admin nav and mobile menu links; `AgentDashboard` simulated-boost copy removed.
- Flutter: nullable billing payment fields + `SavedPaymentMethod.fromBilling`; invoice verification fields and Due/Awaiting/Paid UI; `AgentBoostRequest` model and state; repository/provider `submitInvoicePayment`, `fetchBoostRequests`, `requestBoost`, `submitBoostPayment`, `cancelBoostRequest`, `refresh`; shared `showPaymentReferenceSheet` (4–64 char validation); billing/boost screens request-first + payment queue + pull-to-refresh; dashboard copy/boost metric cleanup; updated fake repositories and tests.

Live QA coverage (58 checks): new agent defaults starter/monthly with null payment and no fabricated invoices/boosts/requests; `pay_invoice` and `start_boost` removed; plan validation; pro monthly invoice (₱1,499, `INV-YYYYMMDD-NNNN`, pro/monthly) creation; payment reference validation/ownership; agent submit sets reference+submitted_at while status stays due; non-admin review denied; admin approval marks paid, sets reviewer, extends renewal by 1 month, notifies `/agent/billing`; paid invoice cannot be resubmitted/re-reviewed; annual brokerage invoice ₱39,990; admin rejection clears reference/submitted_at, keeps due, notifies `/agent/billing`, then resubmission approves and extends renewal by 12 months; payment method validation/masking; boost package validation, ownership and active-listing checks; request returns pending_payment (₱1,199 featured) with no active boost; duplicate open request (`BOOST_REQUEST_OPEN`) and active-boost blocks; boost reference validation, non-owner denied, submit → awaiting_verification; non-admin review denied; approving activates featured boost for 7 days, sets reviewer and notifies `/agent/boosts`; ending boost; pending and awaiting requests can be cancelled, cancelled requests cannot be paid/reviewed; re-request after cancellation; reject leaves no boost and notifies `/agent/boosts`; re-request after rejection; RLS isolation for other agents and admin visibility.

Not yet verified / remaining:
- Production web bundle at https://ksn.tesoy.online still serves the pre-milestone build; billing/boost UI and `/admin/payments` are not live until a web redeploy is authorized. Flutter app release not rebuilt.
- Live-device click-through of the updated billing/boost screens was not run (unit/widget tests cover new flows; live QA exercises the real RPCs).
- Owner account `lubotsoyte4@gmail.com` remains on legacy `pro`/monthly with null payment method and no invoice; reset to `starter` if not intended as a comp plan.

## Production conversion milestone C — seller requests + prototype cleanup (2026-12-24)

| Check | Command | Result |
|---|---|---|
| Migration apply (16) | `supabase db push` | Pass — `20261224102000_production_seller_requests.sql` applied |
| Migration apply (fix 17) | `supabase db push` | Pass — `20261224103000_fix_seller_request_anon_execution.sql` applied after QA caught anon lacking `private` schema usage |
| Live backend QA | `node .qa-tmp/seller-requests-qa.mjs` | Pass — 26/26 checks with temp buyer, admin and anon client; cleanup verified (`seller_requests` 0, profiles 4, auth users 4, listings/offers/reservations/boosts/invoices/requests 0, notifications 3) |
| Web typecheck + build | `pnpm run lint`, `pnpm run build` | Pass — no TS errors; Vite built (existing chunk-size warning only) |
| Flutter analyze | `flutter analyze` | Pass — No issues found |
| Flutter tests | `flutter test` | Pass — 334/334 |

What was implemented:
- Backend migrations 16–17: `seller_requests` table (RLS admin-only SELECT; no direct anon/authenticated table access; indexes on created/status); `private.submit_seller_request` validation/trimming with optional `user_id` from `auth.uid()`; public `submit_seller_request` wrapper made `SECURITY DEFINER` so anonymous visitors can submit without `private` schema usage; admin-only `update_seller_request` accepting `new`/`contacted`/`closed` and maintaining `handled_by`/`handled_at`.
- Web: `SellerModal` now submits real requests (prefilled from signed-in profile, busy/error/success states, no fake preview copy); new `src/lib/sellerRequests.ts` and `src/pages/AdminRequests.tsx` at `/admin/requests` (stats, All/New/Contacted/Closed filters, tel links, notes, contacted/closed/reopen actions with busy and error handling); `AdminSectionTabs` gained Land requests; admin nav and mobile menu links added; `App.tsx` route behind `AdminRouteGate`. Removed remaining prototype wording across `AccountProfile` (demo Verify buttons removed; email status is read-only, mobile has no fake verify), `AccountPreferences`, `ListingTabs`, `Navbar`, `AgentApplication`, `AgentVerification`, `Home`, and `ListingDetail`; listing verification/status labels now state seller-advertised details are not independently verified instead of “prototype”.
- Flutter: `agent_verification_screen.dart` copy rewritten to truthfully describe the review-based document checklist (no prototype wording). No Flutter seller form exists; intake/admin follow-up is web-only.

Live QA coverage (26 checks): anonymous and signed-in submission; trimmed stored fields; optional `user_id` linkage; status starts `new`; validation rejections for name (blank/1-char/125-char), phone (short/letters), city, land type, area, notes > 500; 500-char notes accepted; anon read denied; regular buyer sees no requests; anon/buyer cannot update status; admin sees all requests; invalid status rejected; admin transitions new → contacted → closed → reopened with handler fields set/cleared; unknown request id rejected.

Not yet verified / remaining:
- Production web bundle at https://ksn.tesoy.online still serves the pre-milestone build; seller form, `/admin/requests`, `/admin/payments`, and cleaned copy are not live until a web redeploy is authorized.
- Live-device click-through of Flutter screens (including updated verification copy) and browser click-through of `/admin/requests` after redeploy were not run; live QA exercised the real RPCs and RLS.
- Flutter Phase 5 leftovers remain (real Compare, dedicated agent inbox shell, notification type chips, `.ics` download, verification uploads/admin UI); secret hygiene and remaining test-account decisions are still open.

## Mobile app shell route coverage and chrome fixes (2026-12-26)

| Check | Command | Result |
|---|---|---|
| Web typecheck | `pnpm run lint` | Pass — no TS errors |
| Web build | `pnpm run build` | Pass — Vite built (existing chunk-size warning only) |
| Mobile shell browser QA | `.qa-tmp/mobile-shell-verify.py` (Playwright, temp buyer/agent/admin accounts) | Pass — 120/120 checks at 390px and 320px, zero console errors; temp accounts deleted (`qa-shell-*` users 0, QA profiles 0) |
| Desktop regression | same script at 1280×900 | Pass — mobile header/tab bar hidden, desktop navbar visible |

What was implemented:
- `src/lib/mobileShell.ts`: route metadata for `/agent/billing`, `/become-agent`, `/admin/agents`, `/admin/payments`, and `/admin/requests` (titles and contextual back links); unknown paths return a "Page not found" header back to `/`; exported `shouldHideAppHeader` for the auth routes; `shouldHideTabBar` hides chrome for `/forgot-password`, `/reset-password`, `/confirm-email` and for agent threads (`/agent/messages?thread=`).
- `MobileAppHeader`: uses `shouldHideAppHeader` so all auth screens render only the AuthShell chrome.
- `MobileTabBar`: Account tab includes `/become-agent` and `/admin` in its active area, renders as a `Link` with `aria-current="page"` across the whole account/agent/admin area, and the Visits aria label now matches the displayed visit badge instead of the reservation count.
- `MobileAccountMenu` / `Navbar`: the agent "Reservations" entry is now "Agent reservations" (removing the duplicate label/key with the buyer "Reservations" row) and account-menu links are keyed by route.

Not yet verified / remaining:
- Production web bundle was redeployed on 2026-12-26 via `vercel deploy --prod`: https://ksn.tesoy.online serves `assets/index-CC1UWYEf.js` (HTTP 200; bundle contains "Agent reservations" and "Page not found").
- Live-device/auth-session browser testing of message threads with real rows was not part of this pass (chrome visibility was verified through the shared route rules and `?thread=` URL behavior).

## Navbar dead-code cleanup (2026-12-26)

| Check | Command | Result |
|---|---|---|
| Web typecheck | `pnpm run lint` | Pass — no TS errors |
| Web build | `pnpm run build` | Pass — Vite built (existing chunk-size warning only) |
| Navbar browser QA | `.qa-tmp/navbar-cleanup-verify.py` (Playwright, temp buyer account) | Pass — 39/39 checks at 390px, 1024px, and 1280px, zero console errors; temp accounts deleted (`qa-shell-*` profiles left 0) |

What was implemented:
- `src/components/Navbar.tsx`: removed the unreachable mobile drawer (`#mobile-menu` panel, hamburger toggle button, `menuOpen` state and its resets in the sign-out handler and route-change effect) and the mobile-only `lg:hidden` controls inside the `hidden lg:contents` root (saved heart icon link, mobile account avatar link, mobile sign-in icon link). Dropped the unused `ArrowUpRight`, `Heart`, `Menu`, and `X` imports and simplified responsive classes that only took effect below `lg` (announcement link, desktop nav link row, sign-in link, "List your land" button, account wrapper). Desktop navbar and account dropdown behavior are unchanged.

Not yet verified / remaining:
- Production web bundle was redeployed on 2026-12-26 via `vercel deploy --prod`: https://ksn.tesoy.online serves `assets/index-CC1UWYEf.js` (HTTP 200; bundle has no `mobile-menu` string).

## Mobile shell Flutter parity — Phases 1–8 (2026-12-26)

Branch: `matching-the-flutter-app-screen-into-the-mobile-shell-web-app` (base `b0a9084`). Presentation-only: routes, data, RPCs, forms, auth logic and desktop (`>=1024px`) layouts unchanged; all Flutter-parity styling is `lg:hidden` mobile components or `max-lg:` variants. No push/deploy performed. Dev server `http://127.0.0.1:5173`; Playwright via system Chrome headless and Python 3.10; `pnpm` (`/d/pnpm/bin/pnpm`) for lint/build. Before/after screenshots live in gitignored `.qa-tmp/`.

| Phase | Commit | Scope |
|---|---|---|
| 1 | `7f81431` | Flutter-aligned primitives, floating dock, header restyle, dock clearance variables |
| 2 | `d62029e` | Flutter-aligned Home mobile sections |
| 3 | `7967c94` | Flutter-style listings, map and filter sheet |
| 4 | `44e1c45` | Flutter-style listing detail and sheets |
| 5 | `09f080d` | Flutter-style account, messages and buyer pages |
| 6 | `b5b41d3` | Flutter-style auth screens |
| 7 | `e05461b` | Flutter-style agent workspace and admin mobile |
| 8 | docs commit | DESIGN.md, STATUS.md, VERIFICATION.md + final regression |

### Phase 1 — Primitives, floating dock, header

| Check | Command | Result |
|---|---|---|
| Web typecheck | `pnpm run lint` | Pass — 0 errors |
| Web build | `pnpm run build` | Pass — existing chunk-size warning only |
| Dock clearance / safe area | `.qa-tmp/phase1-clearance.py` on `/`, `/listings`, detail, message thread at 320/390 | Pass — nav height 64px at 16px side inset, `--mobile-dock-clearance` padding, footer clears dock, tab bar hidden on detail/thread |
| Visual baseline | `home-shots.py`, `.qa-tmp/phase1-bottom-shots.py` | Screenshots `.qa-tmp/before/`, `.qa-tmp/after-phase1/{390,320,1024,1280}/` |
| Desktop | 1024/1280 screenshots vs `.qa-tmp/before/` | Only hero-photo animation pixels differ |

### Phase 2 — Home mobile sections

| Check | Command | Result |
|---|---|---|
| Web typecheck + build | `pnpm run lint`, `pnpm run build` | Pass |
| Home QA | `.qa-tmp/phase2-qa.py` (390/320/1024/1280; location pill sheet, category tabs, featured carousel, search submit, overflow, dark) | Pass — 28/28 checks; console errors none |
| Saved persistence | `.qa-tmp/phase2-fav.py` (buyer heart toggle, reload, unsave) | Pass |
| Desktop diff | 1024/1280 guest home vs `.qa-tmp/before/` | Same photo-animation region only; no layout change |

Screenshots: `.qa-tmp/after-phase2/{390,320,1024,1280}/`.

### Phase 3 — Listings, map & filter sheet

| Check | Command | Result |
|---|---|---|
| Web typecheck + build | `pnpm run lint`, `pnpm run build` | Pass |
| Listings/map QA | `.qa-tmp/phase3-qa.py` — 390×844, 320×700, dark, desktop 1024×800/1280×900 (filter sheet, active chips, list/grid, pins, preview, expand, MapLibre) | Pass — 75/75 checks; console errors none |
| Desktop diff | `desktop-listings-*`, `desktop-map-*`, `desktop-map-drawer-*` at 1024/1280 | Unchanged |

Screenshots: `.qa-tmp/after-phase3/` (`listings-filter-sheet.png`, `filter-sheet-320-top/bottom.png`, `listings-filtered-{390,320}.png`, `map-{390,320}.png`, `map-expanded-{390,320}.png`, `listings-dark-390.png`, `filter-sheet-dark-390.png`, `desktop-*`).

### Phase 4 — Listing detail & sheets

| Check | Command | Result |
|---|---|---|
| Web typecheck + build | `pnpm run lint`, `pnpm run build` | Pass |
| Detail QA | `.qa-tmp/phase4-qa.py` — 390/320, dark, lightbox, inquiry/offer/reserve/schedule sheets, desktop 1024/1280 on listing `ksn01` | Pass — 118/118 checks (two pre-existing guest `POST /rest/v1/rpc/available_slots` 401 console errors handled by `useListingAvailability`; hook/modal untouched) |
| Desktop diff | `desktop-detail-1024/1280.png` | Unchanged |

Screenshots: `.qa-tmp/after-phase4/` (`detail-390-top/mid/bottom.png`, `detail-320-top/bottom.png`, `detail-lightbox-390.png`, `sheet-{inquiry,offer,reserve-guest,schedule}-390.png`, `detail-dark-390.png`, `desktop-detail-{1024,1280}.png`).

### Phase 5 — Account, messages & buyer pages

| Check | Command | Result |
|---|---|---|
| Web typecheck + build | `pnpm run lint`, `pnpm run build` | Pass |
| Buyer pages QA | `.qa-tmp/phase5-qa.py` — account profile/menu/preferences/security, favorites, messages list/thread composer, compare, visits, offers, reservations, notifications, offer/reservation detail, guide, agent messages; 390/320, dark, desktop 1024/1280 | Pass — 158/158 checks; console errors none |
| Desktop diff | account, messages, favorites, compare and desktop screenshots per route at 1024/1280 | Unchanged (messages list full-height card and dark avatar placeholder tones confirmed pre-existing) |

Screenshots: `.qa-tmp/after-phase5/` (`account-390-top/menu/preferences.png`, `account-dark-390.png`, `account-{1024,1280}.png`, `agent-messages-390.png`, `compare-390-populated.png`, plus route screenshots, dark and desktop sets).

### Phase 6 — Auth screens

| Check | Command | Result |
|---|---|---|
| Web typecheck + build | `pnpm run lint`, `pnpm run build` | Pass |
| Auth matrix QA | `.qa-tmp/phase6-qa.py` — login/signup/forgot/confirm/reset at 390×844, 320×700, dark 390, desktop 1024/1280 (segmented switch, green pill, `headline-md` mobile h1 24px, 52px CTA, focus order, JS validation alerts, wrong-password error mapping, redirect `from` state) | Pass — 144/144 checks; console errors none (intentional Supabase 400 on wrong-password test excluded) |
| Desktop diff | Login/signup/forgot/confirm/reset at 1024/1280 vs `.qa-tmp/before-phase6/` | Identical (≤50 anti-alias pixels, threshold channel sum >30) |

Screenshots: baseline `.qa-tmp/before-phase6/`; after `.qa-tmp/after-phase6/` (`login/signup/forgot/confirm/reset-{390,320}.png`, `login-error-{390,320}.png`, `login-dark-390.png`, `signup-dark-390.png`, `{login,signup,forgot,confirm,reset}-{1024,1280}.png`).

### Phase 7 — Agent workspace & admin mobile

| Check | Command | Result |
|---|---|---|
| Web typecheck + build | `pnpm run lint`, `pnpm run build` | Pass — Vite 13.59 s, existing chunk warning only |
| Agent/admin matrix QA | `.qa-tmp/phase7-qa.py` — agent `/agent`, `/agent/leads`, `/agent/messages`, `/agent/offers`, `/agent/reservations`, `/agent/visits`, `/agent/verification`, `/agent/billing`, `/agent/boosts`, `/become-agent`; admin `/admin/agents`, `/admin/payments`, `/admin/requests`; 390×844 and 320×700; dark 390; desktop 1024×800/1280×900 | Pass — 234/234 checks; console errors none (first run 219/234 exposed a 320px dashboard tool-grid min-width overflow and 44px mobile CTAs; fixed with `grid-cols-1 min-w-0` and `max-lg:h-[52px]`, then 234/234) |
| Desktop diff | All 13 routes at 1024/1280 vs `.qa-tmp/before-phase7/` | Identical |

Screenshots: baseline `.qa-tmp/before-phase7/`; after `.qa-tmp/after-phase7/` (`<route>-{390,320}.png` full-page for 10 agent + 3 admin routes, `<route>-{1024,1280}.png`, `{dashboard,billing,verification,offers}-dark-390.png`).

### Phase 8 — Docs & final regression

| Check | Command | Result |
|---|---|---|
| Web typecheck | `pnpm run lint` | Pass — 0 errors |
| Web build | `pnpm run build` | Pass — Vite 15.48 s, existing chunk-size warning only |
| Mobile shell suite | `.qa-tmp/mobile-shell-verify.py` (guest/buyer/agent/admin; 390/320 + 1280 desktop regression) | Pass — 120/120 checks; console errors none (cleared 6 favorites left on the temp QA buyer by Phase 5 QA so Saved count matched the fresh-account baseline) |
| Mobile home check | `.qa-tmp/mobile-home-check2.py` (local 390/320 + production read-only) | Pass — overflow 0 at 390/320; no console errors; pill/tabs/carousel/search interactions intact; dark mode active. "Broken" list = hidden duplicate/off-screen lazy images (height 0 or off-screen carousel slides); affected Storage URLs return HTTP 200 |
| Auth matrix | `.qa-tmp/phase6-qa.py` | Pass — 144/144; console errors none |
| Agent/admin matrix | `.qa-tmp/phase7-qa.py` | Pass — 234/234; console errors none |
| Dark mode | Included in shell/auth/agent matrices at 390 (`login-dark-390`, `signup-dark-390`, `dashboard/billing/verification/offers-dark-390`) | Pass — `html.dark` active, no overflow, token-based colors |
| Temp QA cleanup | `node .qa-tmp/mobile-shell-accounts.mjs cleanup` + `.qa-tmp/verify-qa-cleanup.mjs`, `.qa-tmp/verify-qa-rows-owner.mjs` | Pass — 3 temp accounts deleted; QA profiles 0; `qa-shell-*`/`@ksn.test` auth users 0; remaining rows belong to real accounts only |
| Production | Not touched | No push, no deploy; live bundle remains `assets/index-CC1UWYEf.js` |

Rollback: per-phase commits above on the feature branch; `git revert <sha>` restores the previous known-good state. Production was never touched by this work.

### Post-phase — Mobile home Flutter layout rebuild (2026-12-26)

| Check | Command | Result |
|---|---|---|
| Web typecheck | `pnpm run lint` | Pass — 0 errors |
| Web build | `pnpm run build` | Pass — Vite 16.08 s, existing chunk-size warning only |
| Mobile home QA | `.qa-tmp/home-flutter-qa.py` — 390×844 and 320×700 light + dark: top row pill/search/filter/theme/sign-in, header hidden on `/`, category tabs (Beachside/Farmland), city chip filter, barangay link `/listings?q=Bunga`, location sheet select/reset, search submit `/listings?q=Bacong`, filter button opens sheet at `/listings?filters=1` and clears param on close, dark mode tokens, overflow, lazy images, bottom dock | Pass — overflow 0 (`sw == vw`) at 390/320; zero console/page errors (React Router v7 future-flag warnings only); featured rail first card aligns 16px (`scroll-pl-4`); lazy slides/desktop duplicates not loaded until visible (Storage URLs HTTP 200) |
| Desktop diff | `.qa-tmp/home-flutter/desktop-{1024,1280}-top.png` vs `.qa-tmp/after-phase2/{1024,1280}/guest-home.png` | Identical — 0 changed pixels at 1024×900 and 1280×900 |
| Interactions verified | Beachside (1 featured + 1 more, `See all` → `?type=Coastal+Land%2CBeachfront`), Farmland (1), Dauin chip (9, pill updates, See all → `?city=Dauin`), Bacong sheet (1, More hidden), agency card shows 10 active listings | Pass |

Screenshots: `.qa-tmp/home-flutter/` (`390-light-top/full`, `390-dark-top/full`, `390-beachside`, `390-dauin`, `390-bacong`, `390-location-sheet`, `390-filter-sheet`, `320-top/full`, `desktop-{1024,1280}-top/full`).

### Post-phase — Mobile Explore consolidation (2026-12-26)

Mobile Home and Explore were merged into one Explore screen: single Explore dock tab, inline search/category/city/barangay/filter-sheet on `/`, and `/listings` removed on mobile (redirects to `/` with filter params carried).

| Check | Command | Result |
|---|---|---|
| Web typecheck | `pnpm run lint` | Pass — 0 errors |
| Web build | `pnpm run build` | Pass — Vite 15.55 s, existing chunk-size warning only |
| Mobile Explore QA | `.qa-tmp/explore-consolidation/mobile-qa.py` — 390×844 and 320×700: dock tabs (guest: Explore/Guide/Account; no Home, no `/listings`), inline search (`?q=`), category chips (`?type=`, active state), filter sheet live count + apply + badge + reset + close, location pill (`?city=` then clear), browse-by-area city and barangay toggles, empty state + reset, agency card reset, no See all/View all, `/listings` redirects (`?type=`, `?city=`, `?q=`, stripped `filters/view/sort`), footer "Coastal Properties" → `/?type=Coastal+Land`, card → detail → back with filters preserved, dock hidden on detail, dark mode, overflow, console errors | Pass — 91/91 checks; zero console errors; no horizontal overflow |
| Signed-in dock | `.qa-tmp/explore-consolidation/signed-in-check.py` with temp QA buyer at 390/320 (`node .qa-tmp/mobile-shell-accounts.mjs create` / `cleanup`) | Pass — Explore / Saved / Visits / Account tabs, not clipped (86px/68px each), no overflow, no console errors; 3 temp accounts deleted and QA profiles 0 |
| Desktop diff | `home-{1024,1280}.png`, `listings-{1024,1280}.png` vs pre-change baseline (`before2` vs `after5`) | Unchanged — Home 1280 pixel-identical, Home 1024 and Listings 1024/1280 differ only in lazy-loaded card image state; desktop Listings renders "Land across Negros." with sidebar, desktop Home unchanged |
| Production | Not touched | No push, no deploy |

Screenshots: `.qa-tmp/explore-consolidation/mobile/` (`explore-390-01-explore.png`, `02-beachside`, `03-sheet`, `04-empty`, `05-dark`, `signedin-390.png`) and desktop captures in `.qa-tmp/explore-consolidation/`.

### Post-phase — Mobile Edit profile fixes (2026-12-26)

| Check | Command | Result |
|---|---|---|
| Web typecheck | `pnpm run lint` | Pass — 0 errors |
| Web build | `pnpm run build` | Pass — Vite 14.95 s, existing chunk-size warning only |
| Mobile Edit profile QA | `.qa-tmp/explore-consolidation/edit-profile-verify.py` — 390×844 (mobile buyer/agent/admin) + 1280×900: plain `/account` stays at top; hero Edit profile button, Account menu row link and direct `/account?tab=profile` all land on the Profile tab bar (`top` 68px under header); tapping a visible tab does not jump; preview card shows Buyer / Agent / Admin; Remove-photo modal overlay computed z-index 130 above the toast; desktop Edit profile keeps scroll position 0 | Pass — 13/13 checks, zero console errors |
| Photo flow | `.qa-tmp/explore-consolidation/edit-profile-photo.py` + `edit-profile-flow.py` — 390 and 320: upload JPEG → preview → Save photo → Remove photo modal (Keep photo / Remove photo) → removed back to initials; phone validation alert; save persists after reload; Reset changes; intent grid fits at 320; dark mode tokens | Pass — no overflow, no console errors; modal not covered by toast after fix |
| Desktop | Account at 1280: Edit profile switches tab without scrolling; profile form renders | Unchanged |
| Temp QA cleanup | `node .qa-tmp/mobile-shell-accounts.mjs cleanup` | Pass — QA profiles 0 |
| Production | Not touched | No push, no deploy |

Screenshots: `.qa-tmp/explore-consolidation/edit-profile/` (`390-profile-full.png`, `320-form-top.png`, `320-form-dark.png`, `fixed-390-after-edit-click.png`, `fixed-390-remove-modal.png`, `agent-390-aside.png`).

## Hosted migration — workflow race-condition hardening (2026-12-29)

| Check | Command | Result |
|---|---|---|
| Checksum | `sha256sum supabase/migrations/20261228000000_fix_workflow_race_conditions.sql` | Pass — `39b920a766b5c643b38c01d3b4b7893dff77dff60a3dcd29cfc3c398d3ee261e` |
| Migration list before | `pnpm dlx supabase@latest migration list --linked` | Pass — 17 applied on both sides; only `20261228000000` local-only |
| Dry run | `pnpm dlx supabase@latest db push --dry-run --remote` | Pass — listed only `20261228000000_fix_workflow_race_conditions.sql` |
| Migration apply | `pnpm dlx supabase@latest db push --remote --yes` | Pass — `20261228000000_fix_workflow_race_conditions.sql` applied |
| Migration list after | `pnpm dlx supabase@latest migration list --linked` | Pass — 18/18 applied on hosted |
| Tracking row | `pnpm dlx supabase@latest db query --remote --read-only "select version from supabase_migrations.schema_migrations where version = '20261228000000';"` | Pass — returned `20261228000000` |
| Live function definitions | `pg_get_functiondef` query for `private` `submit_offer`, `respond_to_offer`, `agent_respond_to_offer`, `create_reservation`, `request_viewing`, `upsert_my_listing` | Pass — `for update` locks on submit/reservation/agent-response/offer-response (2 each); `LISTING_RESERVED` in `submit_offer` and `respond_to_offer`; `LISTING_UNDER_OFFER` and idempotent buyer returns present; `request_viewing` slot guard; `upsert_my_listing` slug base and suffix retry markers present |

What was implemented:
- Migration `20261228000000_fix_workflow_race_conditions.sql`: listing-level `FOR UPDATE` locks in `submit_offer`, `create_reservation`, `agent_respond_to_offer`, and `respond_to_offer`; idempotent duplicate submits for offers/reservations/viewings; missing `LISTING_RESERVED` guard in `respond_to_offer`; slug retry on `unique_violation` in `upsert_my_listing`.
- `supabase/config.toml`: replaced unsupported `[inbucket]` with `[local_smtp]` for current Supabase CLI compatibility.

Warnings:
- `--linked` is deprecated; the CLI recommends `--remote`.
- Deprecated Auth config warnings remain for `auth.email.enable_signup` and `auth.sms.enable_signup`.
- No schema reload notification was reported by the CLI output.

## Hosted migration — reservation precedence (2026-12-29)

| Check | Command | Result |
|---|---|---|
| Checksum | `sha256sum supabase/migrations/20261229000000_reservation_precedence.sql` | Pass — `af43af6e6c3cec4852b74e50bc1a6d21411302e279ea43bf7ee0e69adb009203` |
| Migration apply | `pnpm dlx supabase@latest db push --remote --yes` | Pass — `20261229000000_reservation_precedence.sql` applied |
| Remote tracking | `migration list --linked` / `supabase_migrations.schema_migrations` query | Pass — version `20261229000000` present on hosted `ksn-property-finder` (`vfbhmxbzjevfpsugvtfc`) |
| Live function definitions | `pg_get_functiondef` checks on `private.create_reservation` and `private.close_competing_pending_offers` | Pass — both present; `create_reservation` calls the closure helper |
| Live race matrix | `node .qa-tmp/race-matrix-qa.mjs` | Pass — 26/26, including competing-offer closure, same-buyer offer staying active, offer-submit vs reservation, and concurrent accept/counter-accept vs reservation; cleanup reported 0 remaining QA users and 0 listings |

What was implemented:
- Migration `20261229000000_reservation_precedence.sql`: adds `private.close_competing_pending_offers(p_listing_id, p_reservation_buyer)` and updates `private.create_reservation` to call it after inserting a reservation. Competing buyers' `submitted`/`countered` offers move to `declined`, write an `offer_events` entry labelled `Offer closed - listing reserved`, and notify the buyer (`/offers/<reference>`); the same buyer's pending offer remains active. Existing overlapping reservations are backfilled and the schema cache is reloaded.
- Race matrix updated for reservation-precedence behavior; the four earlier assertions that expected `RESERVATION_ACTIVE` / `LISTING_RESERVED` now verify `OFFER_NOT_SUBMITTED` / `OFFER_NOT_COUNTERED` plus the offer's `declined` state, closure event, and notification (or the `LISTING_UNDER_OFFER` outcome when the accept wins the race).

## Client error mappings — workflow codes (2026-12-29)

| Check | Command | Result |
|---|---|---|
| Web mappings | `src/context/AgentListingsContext.tsx`, `src/context/ViewingsContext.tsx` | Added `LISTING_CREATE_CONFLICT` (listing create), `INVALID_SLOT` and `LISTING_NOT_FOUND` (viewing); existing offer/reservation workflow mappings retained |
| Flutter mappings | `lib/data/repositories/repo_errors.dart`, `test/agent_visits_test.dart`, `test/agent_services_test.dart` | Added `LISTING_CREATE_CONFLICT` to `_agentListingCodes` and `INVALID_SLOT` / `LISTING_NOT_FOUND` to `_viewingCodes`, with test expectations |
| Web checks | `pnpm lint`, `pnpm build` | Pass — 0 lint errors; build passes with existing chunk-size warning only |
| Flutter targeted checks | `flutter test test/negotiation_test.dart test/agent_visits_test.dart test/agent_services_test.dart` | Pass — all targeted tests green (`agent_services_test.dart` 30/30) |

## Flutter overflow fix — AgentLeadsScreen (2026-12-29)

| Check | Command | Result |
|---|---|---|
| Failure | `flutter test` (`test/agent_flow_test.dart`) | Before fix: `RenderFlex overflowed by 3.6 pixels on the right` in `lib/screens/agent/agent_leads_screen.dart:443` (lead name + relative timestamp row at narrow width / 1.3 text scale) |
| Fix | `lib/screens/agent/agent_leads_screen.dart` | Timestamp wrapped in `ConstrainedBox(maxWidth: MediaQuery.sizeOf(context).width * 0.4)` with `maxLines: 1` and `TextOverflow.ellipsis` |
| Flutter analyze | `flutter analyze` | Pass — `No issues found!` |
| Flutter full suite | `flutter test` | Pass — 334/334 tests |

## Production deploy — mobile shell Flutter parity (2026-12-29)

Branch `matching-the-flutter-app-screen-into-the-mobile-shell-web-app` @ `f4f1e6c` (11 commits after `b0a9084`, already pushed to `origin`) deployed to Vercel production `ksn-property-finder` (no Git link; manual CLI deploy from a clean tree). Hosted migrations `20261228000000` and `20261229000000` were already applied, so the deploy brings the live client in sync with the live DB.

| Check | Command | Result |
|---|---|---|
| Pre-flight | `git status --short`, `git fetch origin`, rev-parse | Pass — clean tree; HEAD == origin branch == `f4f1e6c` |
| Lint | `pnpm lint` | Pass |
| Build | `pnpm build` | Pass — local bundle `assets/index-CD5ISolz.js` (existing chunk-size warning only) |
| Vercel link | `vercel project inspect ksn-property-finder` | No Git repository section — manual CLI deploy |
| Deploy | `vercel deploy --prod --yes` | Pass — production `https://ksn-property-finder-7pp8s6i4b-fxjoel237-5946s-projects.vercel.app`, aliased `https://ksn.tesoy.online`; remote build emitted the same `assets/index-CD5ISolz.js` |
| Live bundle match | `curl -s https://ksn.tesoy.online/`, `curl -s --compressed .../assets/index-CD5ISolz.js`, `sha256sum` | Pass — HTML references `assets/index-CD5ISolz.js`; live file SHA-256 `dc52d769a0ca554939b31a682a102781e8ceabde0ba424a66ba67e321618f2e7` == local `dist` build |
| Live markers | grep served bundle | Pass — `Explore land` ×2 (single Explore tab), `Pick one of the available visit times.` ×1 (`INVALID_SLOT` mapping) |
| Routes | `curl -o /dev/null -w '%{http_code}'` for `/`, `/listings`, `/guide`, `/login` | Pass — all 200 (SPA rewrite) |
| Mobile smoke (guest, 390×844) | `.qa-tmp/ship-smoke2.py` (Playwright, system Chrome) | Pass — Flutter-layout home, dock has a single Explore tab (no Home), search bar, "Browse by area", no horizontal overflow, filter sheet opens from home, `/listings` redirects to `/`, zero app console errors |
| Mobile dark | same script with `prefers-color-scheme: dark` | Pass — `html.dark` applies, zero console errors; screenshot `.qa-tmp/ship-smoke-home-390-dark.png` |
| Desktop smoke (1280×900) | same script | Pass — Home + `/listings` render, `/listings` stays on `/listings`, zero app console errors; screenshots `.qa-tmp/ship-smoke-home-1280.png`, `.qa-tmp/ship-smoke-listings-1280.png` |
| Release record | `git commit`, push parity branch, fast-forward `Web-app-mobile-shell` + push | See branch state below |

Warnings / environment notes:
- This machine's network intermittently resets/throttles Vercel asset downloads (curl truncation, Chrome `ERR_CONNECTION_RESET`); Chrome needed `--disable-quic` for reliable live loads and the smoke script retries transient resets. Retried requests always returned the byte-identical bundle and routes were 200 throughout — network-side, not site-side.
- No QA accounts created; guest flows only (hosted DB already QA'd on 2026-12-29).
- Rollback: promote the previous production deployment (`assets/index-CC1UWYEf.js`) in Vercel, or `git revert` per phase.

## Flutter Phase 5 leftovers — chips, .ics, compare, agent inbox (2026-12-29)

Branch `importing-content` in the Flutter repo (`KSN_stitch_design_12_06_2026`), four commits after `a20f5b4`, not pushed. No web app code, migration, or deploy changes.

| Item | Commit | What landed |
|---|---|---|
| 1. Notification type chips | `e57ad06` | Type filter chips (Visits, Listings, Messages, System) alongside All/Unread in `lib/screens/buyer/buyer_discovery.dart`; `test/agent_flow_test.dart` coverage |
| 2. Site-visit `.ics` | `7d6700d` | `share_plus` dependency, `lib/data/visit_invite.dart` generating ICS in the web invite format, Share-sheet calendar action on booking confirmation and active visit cards (`buyer_account.dart`, `property_screens.dart`); `test/visit_invite_test.dart` + widget tests |
| 3. Real Compare up to 4 | `d5175a5` | `lib/state/compare_providers.dart`, `lib/widgets/ksn_compare.dart`, compare tray in `ksn_dock.dart`, compare entry points on cards/detail/account, `/compare-lots` route (`app_router.dart`, `navigation.dart`); `test/compare_test.dart`, widget and route-matrix tests |
| 4. Dedicated agent inbox | `fab61ef` | New `lib/screens/agent/agent_inbox_screen.dart` at `/agent/inbox` (advisor thread list, conversation pane, listing strip, 600-char reply composer, mark-read), shared `agentThreadsProvider`/`advisorUnreadMessagesProvider` in `messages_providers.dart`, `InquiryThread.copyWith(advisorUnread)`, dashboard/dock wiring, legacy `/agent/messages` → `/agent/inbox` redirects; `test/agent_inbox_test.dart` + updated route/navigation tests |

| Check | Command | Result |
|---|---|---|
| Server RPCs | `supabase/migrations/20261220090000_agent_onboarding_workflow.sql` (`private.mark_thread_read`, `private.send_message`) | Confirmed the existing RPCs already branch on the advisor side (active-agent check) — no migration needed for the inbox |
| Flutter analyze | `flutter analyze` | Pass — `No issues found!` |
| Flutter full suite | `flutter test` | Pass — 369/369 tests (baseline 334 before Item 1; 345 after `.ics`, 359 after Compare, 369 after the inbox) |
| Route matrix | `test/route_matrix_test.dart` | `/compare-lots` and `/agent/inbox` guards covered (signed-out → login, buyer → buyer home for `/agent/inbox`, active agent stays); legacy `/agent/messages?thread=` redirects checked for all roles |
| Advisor unread state | `test/agent_inbox_test.dart` | Unit test verifies `agentThreadsProvider` filters to the agent's threads and `markRead(threadId, advisor: true)` clears only `advisorUnread`, leaving buyer `unread` intact |
| Docs | `docs/FEATURE_PARITY.md`, `STATUS.md` | Rows 17, 18, 21, 22, 28 and remaining lists updated |

Not verified / pending:
- Live device QA: Android share sheet for `.ics`, compare tray and `/compare-lots` on device, agent inbox (open/mark-read/reply) against the hosted backend — all covered by widget/unit tests and fake repositories only so far.
- Optional Item 5 (verification file uploads + admin review UI) was deferred and is not implemented.
