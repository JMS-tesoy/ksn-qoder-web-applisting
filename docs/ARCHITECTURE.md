# KSN Property Finder — Shared Platform Architecture

Last updated: 2026-12-23

## 1. Existing architecture (audit baseline)

### Web client (`ksn-qoder-web-applisting`)
- React 18 + TypeScript + Vite + Tailwind, `react-router-dom` routes in `src/App.tsx`.
- Supabase JS client (`src/lib/supabase.ts`), typed row mappers in `src/lib/db.ts`.
- Supabase project `ksn-property-finder` (`vfbhmxbzjevfpsugvtfc`, `ap-southeast-1`), production at `https://ksn.tesoy.online`.
- Applied migrations (13; audit baseline 6 + Phase 1 agent workspace 7):
  - `20261219041956_buyer_core_schema.sql` — `profiles`, `listings`, `favorites`, `viewings`, `inquiry_threads`, `inquiry_messages`, `notifications`; RLS; visit/inquiry RPCs; notification triggers.
  - `20261219045820_agent_live_flows.sql` — agent-side visits/inquiries.
  - `20261219060000_account_self_delete.sql` — `delete_my_account` RPC.
  - `20261220090000_agent_onboarding_workflow.sql` — `agent_status`, `agent_applications`, `agent_application_events`, application/admin RPCs, `is_active_agent()` gating on agent-side data/RPCs.
  - `20261220120000_profile_avatars.sql` + `20261220121000_profile_avatars_select_own.sql` — `avatars` bucket + `set_my_avatar` RPC.
  - `20261223100000_listing_photos_storage.sql` — `listing-photos` bucket (public read, active-agent owner writes).
  - `20261223101000_agent_listing_writes.sql` — `upsert_my_listing`, `set_my_listing_status`, `delete_my_listing`.
  - `20261223102000_offers.sql` — `offers`, `offer_events`, offer RPCs (one active per listing).
  - `20261223103000_reservations.sql` — `reservations`, reservation RPCs (₱50k / 30-day hold, one active per listing).
  - `20261223104000_agent_leads_and_services.sql` — `agent_leads`, `agent_lead_overrides`, `agent_verifications`, `agent_billing`, `agent_billing_invoices`, `agent_boosts`; `ensure_agent_services` + RPCs; verification review is admin-only.
  - `20261223105000_realtime_publication.sql` — Realtime publication for `listings`, `inquiry_messages`, `notifications`, `offers`, `reservations` with replica identity full.
  - `20261223106000_fix_boost_sequence.sql` — boost id sequence restart after seeded ids.
- Security model: RLS on every table; privileged logic in `private` schema SECURITY DEFINER functions exposed through narrow `public` SECURITY INVOKER wrappers with explicit grants; role guard trigger on `profiles.role/agent_status/verified`; admin = JWT `app_metadata.ksn_role = 'admin'`.

### Flutter client (`ksn_stitch_design_12_06_2026`)
- Flutter 3.41 / Dart SDK ^3.11.5, `flutter_riverpod`, `go_router`, `google_fonts`, `intl`.
- 15 Dart files (~8.6k lines): `router/app_router.dart` (~47 routes), `screens/{auth,buyer,property,agent}`, `widgets/ksn_*`, `state/providers.dart`, `models/models.dart`, `data/mock_data.dart`.
- No networking, auth, storage, or persistence dependencies. All data is mock. `roleProvider` is in-memory.

### Weaknesses found
1. **Flutter has no backend connection at all** — no auth, no RLS enforcement, open agent routes, mock-only data and confirmations.
2. **Flutter mock interactions diverge from web behaviour** — search query discarded, Home chips don't filter, painted map with 3 fixed pins, schedule date stale on month change, reserve ₱20k / 7-day vs web ₱50k / 30-day, messages local with inverted bubble sides, dashboard filter hides the review lot, fake OTP/reset.
3. **Web session-only flows** — offers, reservations, agent listing edits/statuses, lead overrides, verification, billing, boosts reset on refresh. They cannot be shared across clients as-is.
4. **Listing photos are web-local static assets** (`public/images/listings/*`) — not reachable from Flutter or other clients.
5. **No cross-client live refresh** — Supabase Realtime publication is not configured for messages/notifications/listings; web polls notifications only.
6. **No shared contract doc or cross-client tests** — parity was maintained by hand.

## 2. Target shared architecture

```
Flutter app (supabase_flutter, PKCE)     React web app (@supabase/supabase-js)
              \                                     /
               \____  Supabase project (reused) ____/
                      Auth (email/password, links, recovery)
                      Postgres + RLS + private/public RPCs
                      Storage: avatars, listing-photos
                      Realtime: listings, inquiry_messages, notifications, offers, reservations
```

### Principles
- **One identity**: Supabase Auth (`auth.users`) → `profiles` (role buyer/agent, agent_status, preferences, avatar_path).
- **One authorization model**: RLS + SECURITY DEFINER `private.*` RPCs wrapped by `public.*`; every new write path ships with anon/cross-user denial tests.
- **One data source**: both clients read the same tables; writes go through the same RPC names.
- **One media store**: avatars + listing photos in Supabase Storage (`avatars`, `listing-photos`), referenced by public URL in rows.
- **Migrations**: additive only; one concern per file; never edit applied migrations; every migration documented with rollback notes in its header.
- **Refresh strategy**: Realtime subscriptions for listings, messages, notifications, offers, reservations (RLS-scoped) plus focus/pull-to-refresh and the web's 30s notification poll as fallback.

### Domain ownership
- **Shared Postgres**: profiles, listings, favorites, viewings, inquiry_threads/messages, notifications, offers(+events), reservations, agent_leads + lead overrides, agent_verifications, agent_billing(+invoices), agent_boosts, agent_applications(+events).
- **Client-local**: compare selection (session, max 4), filters/sort/view (URL on web, in-memory on Flutter), UI state.
- **Server-only**: role/agent_status/verified changes, application review, listing writes, offer/reservation transitions, visit transitions, verification/billing/boost state.

### Reconciliation rules (web wins)
- Reserve fee ₱50,000, 30-day hold; visit slots 09:00/10:30/13:00/14:30/16:00 PHT, next-day..+75 days, Sundays closed, agent-wide conflict block.
- Password policy: 10–72 chars, upper/lower/digit/symbol, no personal tokens, no common fragments (`src/lib/password.ts`).
- Listing filters `q, city, type, maxPrice, area`; sort `newest | price-asc | price-desc | area-desc`; compare max 4; messages max 600 chars; offers 95% suggestion, ≥₱100k, ≤120% asking; boost packages 499/1199/2499; billing plans 0/1499/3999.
- Admin remains web-only; Flutter surfaces own application status only.

## 3. Database & auth strategy
- Reuse project `vfbhmxbzjevfpsugvtfc`; no new database or auth provider.
- Flutter uses `supabase_flutter` with PKCE deep links (`ksnpropertyfinder://` or app link) for confirmation and recovery; same policy validation client-side and server-side.
- Role gates: web `AgentRouteGate`/`AdminRouteGate`; Flutter `go_router` redirect checking `profiles.role`/`agent_status` and the same `is_active_agent` semantics.
- Backups before each migration batch (`supabase/backups/`, gitignored); restore procedure: re-apply migrations in order on a fresh project, then restore the data snapshot.

## 4. Phase map
- Phase 0: baseline, backup, docs (this file, `FEATURE_PARITY.md`, `VERIFICATION.md`).
- Phase 1: additive backend migrations (listing photos, agent listing writes, offers, reservations, leads, agent services, realtime) + backend tests.
- Phase 2: Flutter auth/session/guards/profile.
- Phase 3: Flutter catalog/buyer core on shared DB + real map.
- Phase 4: web contexts moved onto shared RPCs.
- Phase 5 (done 2026-12-23): Flutter shared negotiation + agent services — buyer offers/reservations, agent dashboard/listings/editor, leads/overrides, verification, billing, boosts, and notification routing wired to shared Supabase RPCs.
- Phase 6: security/reliability hardening.
- Phase 7: cross-client end-to-end verification report.
