# KSN Property Finder — Feature Parity Matrix

Last updated: 2026-12-23. Status legend: **Built** · **Partial** · **Prototype (UI only)** · **Missing**.
"Backend" = shared Supabase implementation status at the end of Phase 3.

| # | Capability | Web | Flutter | Backend | Gap / work | Phase | Prio |
|---|---|---|---|---|---|---|---|
| 1 | Email/password signup & login | Built (policy, return path, confirm gate) | Built (shared Supabase, policy parity, return path) | Built | Done in Phase 2; live signup confirmation email pending allow-list/device check | — | P0 |
| 2 | Email confirmation + resend | Built (link, 30 s cooldown, expiry notices) | Partial (real resend + landing tracker + verify screen; device deep-link E2E unverified) | Built | Configure Supabase redirect allow-list `ksnpropertyfinder://auth-callback/confirm`; device QA | 2 | P0 |
| 3 | Password reset | Built (recovery link, guarded form, policy) | Partial (real request + guarded reset/expired views; device deep-link E2E unverified) | Built | Configure Supabase redirect allow-list `ksnpropertyfinder://auth-callback/recovery`; device QA | 2 | P0 |
| 4 | Google sign-in | Mock toast | Mock toast (role picker removed) | n/a | Intentionally unavailable on both clients | — | P2 |
| 5 | Roles & route guards | Built (`AgentRouteGate`, `AdminRouteGate`) | Built (session-driven go_router guards + recovery/confirm locks) | Built | Done in Phase 2 | — | P0 |
| 6 | Buyer → agent application + status | Built (`/become-agent` + events) | Missing | Built | Flutter apply form + status screens | 5 | P1 |
| 7 | Admin review | Built (`/admin/agents`) | n/a (web-only decision) | Built | none | — | — |
| 8 | Profile details + preferences | Built (persisted) | Built (persisted profile + preferences) | Built | Done in Phase 2 | — | P0 |
| 9 | Avatar upload | Built (Storage + RPC, 512² WebP) | Built (picker, 512² WebP prep, Storage + RPC; device permission QA pending) | Built | Done in Phase 2; verify real-device picker UX | — | P1 |
| 10 | Account security (password change, delete account) | Built | Built (re-auth password change, demo lock, delete confirmation) | Built | Done in Phase 2 | — | P1 |
| 11 | Listings catalogue | Built (DB, 10 active) | Built (shared Supabase active catalog; home/search/results/detail/map) | Built | Done in Phase 3 | — | P0 |
| 12 | Listing images | Local static assets | Built (resolver maps `/images/listings/*` → public `listing-photos/catalog/*`; network cards/hero/gallery) | Built (bucket + 43 catalog photos; rows still local URLs) | Done in Phase 3 for Flutter; rewrite `listings.images` → storage URLs after web check | 4 | P0 |
| 13 | Search / filters / sort | Built (q, city, type, maxPrice, area; 4 sorts; URL-synced) | Built (q, city, type, maxPrice, minArea; 4 sorts; active filter chips; parity unit tests) | Built (table) | Done in Phase 3 | — | P0 |
| 14 | Listings map | Built (MapLibre, clusters, focus, fallback) | Built (`flutter_map` + OpenFreeMap, price/town pins, focus/fit, barangay/town fallback; device-render QA pending) | Built (lat/lng) | Done in Phase 3; verify tiles/gestures on device | — | P1 |
| 15 | Listing detail | Built (tabs, gallery, loan calc, similar, actions) | Built (Overview/Location/Financing/Documents, gallery, calc 20/6.5/15, similar, schedule/inquiry) | Built | Done in Phase 3 | — | P0 |
| 16 | Saved lots | Built (Supabase, guest gate, badges) | Built (Supabase favorites, optimistic toggle, province tabs, guest gate) | Built | Done in Phase 3 | — | P0 |
| 17 | Compare lots | Built (local, max 4 + tray) | Prototype (fixed pairs) | Client-local | Flutter real compare up to 4 | 5 | P2 |
| 18 | Site visits (buyer) | Built (availability RPC, request/reschedule/cancel, .ics, tabs) | Built (availability RPC, request/reschedule/cancel, Upcoming/Past/Cancelled tabs, stale-date fix; no .ics download) | Built | Done in Phase 3; optional .ics parity | — | P0 |
| 19 | Site visits (agent) | Built (`/agent/visits`, RPCs, reschedule modal) | Missing | Built | Flutter agent visits screen | 5 | P1 |
| 20 | Messages / inquiries (buyer) | Built (threads, unread/read, 600 chars, quick prompts) | Built (real threads, unread/read sync, 600-char composer, quick prompts, bubble sides fixed) | Built | Done in Phase 3 | — | P0 |
| 21 | Messages / inquiries (agent) | Built (`/agent/messages`) | Partial (role-aware shared MessagesScreen with agent layout/reply; dedicated agent inbox shell pending) | Built | Flutter agent inbox screen | 5 | P1 |
| 22 | Notifications | Built (DB-triggered, filters, read/dismiss, badges, 30 s poll) | Built (DB rows, All/Unread, mark read/all, dismiss, badge, 30 s poll + Realtime; type chips pending) | Built | Done in Phase 3; optional type filter chips | — | P0 |
| 23 | Buying guide | Built (static editorial) | Prototype (local checklist) | n/a | Parity acceptable | — | P2 |
| 24 | Agent listings management | Prototype (session-only portfolio + validated editor) | Prototype (mock rows, toast no-ops) | Built (RPCs) | Web context swap; Flutter dashboard/listings/editor | 4/5 | P1 |
| 25 | Agent leads | Prototype (seeded + derived, session overrides) | Prototype (static 3 rows) | Built (tables/RPCs) | Web context swap; Flutter leads inbox | 4/5 | P1 |
| 26 | Offers | Prototype (session-only, counter/accept, reserve handoff) | Missing | Built (tables/RPCs) | Web context swap; Flutter offer flow + tracker | 4/5 | P1 |
| 27 | Reservations + tracker | Prototype (session-only, 3-step, ₱50k/30-day, 4 stages) | Prototype (1-screen ₱20k/7-day → static receipt) | Built (tables/RPCs) | Web context swap; Flutter checkout + tracker; align values | 4/5 | P1 |
| 28 | Agent verification | Prototype (session-only demo docs) | Missing | Built (admin-reviewed RPC) | Web context swap; Flutter screen | 4/5 | P2 |
| 29 | Agent billing | Prototype (session-only plans/invoices) | Prototype (plan toggle, fake receipts) | Built (tables/RPCs) | Web context swap; Flutter screen | 4/5 | P2 |
| 30 | Agent boosts | Prototype (session-only packages/stats) | Prototype (plans → success view) | Built (tables/RPCs) | Web context swap; Flutter screen | 4/5 | P2 |
| 31 | Splash / onboarding | None | Built | n/a | Flutter-only | — | — |
| 32 | Realtime refresh | Not configured | Built (listings/messages/notifications subscriptions when Supabase configured; 30 s poll fallback) | Built (publication + replica identity) | Flutter done in Phase 3; web wiring Phase 4 | 4 | P1 |

## Known web defects carried into scope
- `OffersContext` / `ReservationsContext` hold seeded demo data only for the demo buyer and reset per refresh; moving to DB removes per-user seeds.
- Web listing photos lose AVIF/WebP srcset if switched to storage URLs unless variants are uploaded separately (Phase 1 keeps local variants until the URL swap is verified).
- Phase 2 remaining external prerequisite: Supabase Auth redirect allow-list must include `ksnpropertyfinder://auth-callback/confirm` and `ksnpropertyfinder://auth-callback/recovery`; real-device deep-link E2E and photo-picker permission QA still pending.
- Phase 3 remaining: Flutter map/image/keyboard/deep-link device QA, web browser click-through of temp cross-client rows, notification type chips and visit .ics download are not ported, and `listings.images` DB rewrite stays Phase 4.
- Web working tree has uncommitted auth changes (`AuthContext`, `AuthLandingGate`, `agentApplications`, `authFlow`, `authErrors`, `supabase`, `AdminAgentApplications`, new `authStorage.ts`) — leave intact until owner commits.
