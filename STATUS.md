# KSN Land Co. — Prototype Status

Last updated: 2026-12-12

UI/UX-only prototype for a Negros Island land marketplace. All data is local mock JSON; accounts, favorites, and viewings live in React context for the current browser session only. No backend, database, API, real auth, or persistence.

## Feature status

Legend: Built · Partial · Placeholder · Not started

| Area | Status | Where | Notes |
| --- | --- | --- | --- |
| Welcome / intro / role selection | Not started | — | No onboarding screen. Signup captures intent ("What brings you to KSN?"); no buyer/agent role choice. |
| Sign up / sign in | Built | `src/pages/Signup.tsx`, `src/pages/Login.tsx` | Mock email auth, demo account, guarded account route. Google button is a mock action. |
| Email verification / resend / password reset | Placeholder | `src/pages/Signup.tsx`, `src/pages/Login.tsx` | Visual-only flows; no email sent. |
| Search, filters, sorting, grid/list | Built | `src/pages/Listings.tsx`, `src/lib/filters.ts` | URL-synced filters, sort, grid/list view, loading/empty states. |
| Map results | Built | `src/components/ListingsMap.tsx` | Custom SVG Negros map at `?view=map`: deterministic pins, preview card, zoom, layer toggles, favorites, skeleton. QA passed on desktop/mobile, light/dark; filters rescope pins. |
| Map on listing detail | Placeholder | `src/components/MapPlaceholder.tsx` | Stylized approximate-location graphic, not interactive. |
| Listing gallery and core details | Built | `src/pages/ListingDetail.tsx` | Gallery, price/area facts, agent card, similar listings. |
| Detail tabs + loan calculator | Built | `src/components/ListingTabs.tsx`, `src/components/LoanCalculator.tsx` | Accessible tabs (Overview/Location/Financing/Documents) with keyboard support; live amortization (down payment, term, rate). Financing is indicative only. |
| Reserve / checkout / purchase tracker | Built | `src/components/ReservationCheckout.tsx`, `src/pages/Reservations.tsx`, `src/pages/ReservationDetail.tsx`, `src/context/ReservationsContext.tsx` | 3-step mock checkout (contact, payment method, review) with ₱50k fee; `/reservations` list (In progress/History) and `/reservations/:reference` tracker with 4-stage timeline, documents checklist, payment schedule, simulated advisor updates, and cancel/release. Session-only; demo trackers seeded. |
| Saved lots | Built | `src/context/FavoritesContext.tsx`, `src/pages/Favorites.tsx` | Session-only; badges and saved-lots page. |
| Compare lots | Built | `src/pages/Compare.tsx`, `src/context/CompareContext.tsx`, `src/components/CompareTray.tsx` | Up to 4 lots; toggles on cards and detail; floating tray; `/compare` table with best-value highlights, sticky labels, remove/clear, request viewing. Session-only. |
| Site visits | Built | `src/components/ViewingScheduler.tsx`, `src/pages/MyVisits.tsx` | Calendar, confirmation/statuses, My visits, calendar invite download. |
| Messages / inquiries | Built | `src/pages/Messages.tsx`, `src/context/MessagesContext.tsx`, `src/components/InquiryComposer.tsx` | Listing composer, `/messages` inbox + conversation view, unread badges, seeded demo thread, simulated advisor reply. Email shortcut remains `mailto:`. Session-only. |
| Notifications | Built | `src/pages/Notifications.tsx`, `src/context/NotificationsContext.tsx` | Bell + unread badge in navbar and account menu, `/notifications` inbox with All/Unread/type filters, mark-all-read, dismiss, empty states, seeded demo items. Viewing requests and inquiries push new alerts. Session-only. |
| Buyer profile | Partial | `src/pages/Account.tsx`, `src/components/account/*` | Profile, preferences, security, visits, saved lots built. Offers and buying-guide content missing. Reservation tracking lives at `/reservations`. Inquiry history lives in Messages. |
| Agent dashboard and listing management | Built | `src/pages/AgentDashboard.tsx`, `src/context/AgentListingsContext.tsx`, `src/components/ListingEditor.tsx`, `src/components/AgentListingStatusBadge.tsx` | Auth-guarded `/agent` workspace with portfolio stats, status tabs (All/Live/Drafts/Paused/Sold), per-listing views/inquiries/viewings, top performers, needs-attention nudges, and preview/edit/publish/pause/resume/mark-sold/delete actions. Editor validates and supports create (live or draft) plus edit. Seeded catalog-backed rows + one draft; catalog stays read-only. Session-only — resets on refresh. |
| Agent leads, verification, billing, boosts | Not started | — | Entire agent side pending. |
| Brand / logo | Built | `src/components/Logo.tsx`, `public/favicon.svg` | KSN vector mark in forest/sun palette, light/dark variants, favicon, updated copy. |

## Routes

| Path | Screen |
| --- | --- |
| `/` | Home |
| `/listings` | Listings (`?view=grid\|list\|map`) |
| `/listings/:slug` | Listing detail |
| `/favorites` | Saved lots |
| `/visits` | My visits |
| `/reservations` | Reservation list (in progress + history) |
| `/reservations/:reference` | Purchase tracker |
| `/messages` | Advisor message threads (`?thread=<id>`) |
| `/notifications` | Notification center |
| `/compare` | Side-by-side lot comparison |
| `/login`, `/signup` | Auth |
| `/account` | Buyer profile (tabs) |
| `/agent` | Agent workspace (listing management) |
| `*` | Not found |

## Next up

All queued milestones are built. Remaining unbuilt scope (optional, needs picking):
- Agent leads inbox, listing verification, billing, and boosts
- Buyer offers and buying-guide content in the account area

## Changelog

- 2026-12-12 — Agent workspace: auth-guarded `/agent` with portfolio stats, status tabs, per-listing metrics, top performers, needs-attention nudges, and preview/edit/publish/pause/resume/mark-sold/delete actions plus a validated listing editor (create live or draft, edit, photo/title-status choices). Seeded catalog-backed rows + one draft; session-only. Navbar account menu entry on desktop and mobile. Verified 36 checks on desktop/mobile, light/dark.
- 2026-12-12 — Reservations & purchase tracker: 3-step checkout from listing detail, `/reservations` list, `/reservations/:reference` tracker with 4-stage timeline, documents, payment schedule, simulated advisor updates, and cancel/release. Navbar + account menu entries, seeded demo trackers. Verified 47 checks on desktop/mobile, light/dark.
- 2026-12-12 — Notification center: navbar bell with unread badge, `/notifications` inbox with type filters, mark-all-read, dismiss, and push alerts from viewing requests and inquiries.
- 2026-12-12 — Map QA pass: pins/preview/toggles/zoom/empty/loading verified at desktop + mobile in light/dark; no fixes required.
- 2026-12-12 — Compare lots: card/detail toggles, floating tray (max 4), `/compare` table with best-value highlights and viewing requests.
- 2026-12-12 — Inquiry threads: listing composer, `/messages` inbox with unread badges, seeded conversation, simulated advisor replies.
- 2026-12-12 — Listing detail tabs (Overview/Location/Financing/Documents) with an amortization loan calculator.
- 2026-12-12 — KSN rebrand: vector logo, favicon, wordmark, titles, footer, auth copy, advisor email domain.
- 2026-12-12 — Listings map view added (`?view=map`) with skeleton state.
- 2026-12-12 — Status tracker created.

## Run

```powershell
npm install
npm run dev
npm run build
```

Demo account is pre-filled on the login screen; all session state resets on refresh by design.
