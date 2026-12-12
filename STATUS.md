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
| Buyer offers | Built | `src/components/OfferModal.tsx`, `src/pages/Offers.tsx`, `src/pages/OfferDetail.tsx`, `src/context/OffersContext.tsx` | Make-offer modal on listing detail (95% suggested price, terms, contact), `/offers` list split into In negotiation/Settled, and `/offers/:reference` tracker with as-asking breakdown, counter accept/decline, negotiation timeline, withdraw, and a simulated seller review. One active offer per lot. Accepted offers link into reservation checkout. Session-only; seeded demo offers. |
| Saved lots | Built | `src/context/FavoritesContext.tsx`, `src/pages/Favorites.tsx` | Session-only; badges and saved-lots page. |
| Compare lots | Built | `src/pages/Compare.tsx`, `src/context/CompareContext.tsx`, `src/components/CompareTray.tsx` | Up to 4 lots; toggles on cards and detail; floating tray; `/compare` table with best-value highlights, sticky labels, remove/clear, request viewing. Session-only. |
| Site visits | Built | `src/components/ViewingScheduler.tsx`, `src/pages/MyVisits.tsx` | Calendar, confirmation/statuses, My visits, calendar invite download. |
| Messages / inquiries | Built | `src/pages/Messages.tsx`, `src/context/MessagesContext.tsx`, `src/components/InquiryComposer.tsx` | Listing composer, `/messages` inbox + conversation view, unread badges, seeded demo thread, simulated advisor reply. Email shortcut remains `mailto:`. Session-only. |
| Notifications | Built | `src/pages/Notifications.tsx`, `src/context/NotificationsContext.tsx` | Bell + unread badge in navbar and account menu, `/notifications` inbox with All/Unread/type filters, mark-all-read, dismiss, empty states, seeded demo items. Viewing requests and inquiries push new alerts. Session-only. |
| Buying guide | Built | `src/pages/Guide.tsx` | Editorial `/guide` covering due diligence (6-point checklist), title types (TCT/OCT/tax declaration/free patent), closing fees table, 5-step purchase path, and pre-signing questions. Desktop sticky table of contents; linked from the footer Company column and desktop/mobile account menus. Static content, no state. |
| Buyer profile | Partial | `src/pages/Account.tsx`, `src/components/account/*` | Profile, preferences, security, visits, saved lots built. Offers live at `/offers`, reservation tracking at `/reservations`, inquiry history in Messages, and the buying guide at `/guide`. |
| Agent dashboard and listing management | Built | `src/pages/AgentDashboard.tsx`, `src/context/AgentListingsContext.tsx`, `src/components/ListingEditor.tsx`, `src/components/AgentListingStatusBadge.tsx` | Auth-guarded `/agent` workspace with portfolio stats, status tabs (All/Live/Drafts/Paused/Sold), per-listing views/inquiries/viewings, top performers, needs-attention nudges, and preview/edit/publish/pause/resume/mark-sold/delete actions. Editor validates and supports create (live or draft) plus edit. Seeded catalog-backed rows + one draft; catalog stays read-only. Session-only — resets on refresh. |
| Agent leads inbox | Built | `src/pages/AgentLeads.tsx`, `src/context/LeadsContext.tsx`, `src/components/LeadStatusBadge.tsx` | Auth-guarded `/agent/leads` inbox merging seeded leads with live viewings, offers, and session arrivals. Status chips (New/Contacted/Qualified/Closed) with counts, source filter, relative timestamps, mail/call/listing shortcuts, one-tap status advance with toast, and a simulated new-lead control. Entry points on the workspace header, desktop account menu, and mobile account menu. Session-only. |
| Agent verification, billing, boosts | Not started | — | Remaining agent-side scope. |
| Brand / logo | Built | `src/components/Logo.tsx`, `public/favicon.svg` | KSN vector mark in forest/sun palette, light/dark variants, favicon, updated copy. |
| Mobile app shell | Built | `src/components/mobile/*`, `src/lib/mobileShell.ts`, `src/components/Layout.tsx` | Below lg: bottom tab bar (Home/Explore/Saved/Visits/Account with live badges), compact sticky app header with back/title/notifications/theme, account hub menu, and a sticky CTA bar on listing detail. Home screen also has an interactive location pill with a town sheet, category tabs, and a horizontal featured-lots carousel with title-status pills. Announcement bar and footer are desktop-only; detail and message-thread screens hide the tab bar and use contextual headers. Desktop unchanged. |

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
| `/offers` | Your offers (in negotiation + settled) |
| `/offers/:reference` | Offer negotiation tracker |
| `/messages` | Advisor message threads (`?thread=<id>`) |
| `/notifications` | Notification center |
| `/compare` | Side-by-side lot comparison |
| `/guide` | Buying guide (static) |
| `/login`, `/signup` | Auth |
| `/account` | Buyer profile (tabs) |
| `/agent` | Agent workspace (listing management) |
| `/agent/leads` | Agent leads inbox |
| `*` | Not found |

## Next up

All queued milestones are built. Remaining unbuilt scope (optional, needs picking):
- Listing verification, agent billing, and listing boosts

## Changelog

- 2026-12-12 — Navbar cleanup: the desktop account dropdown now holds only account-only destinations (Account overview, Agent workspace, Leads inbox, Offers, Notifications, Buying guide, Preferences, Sign out); My visits, Messages, and Saved were removed because they already sit in the navbar. Reservations stays in the menu only below xl, where its navbar link is hidden. "Favorites" renamed to "Saved" in the navbar and mobile account menu to match the tab and heart-save wording. 15 QA checks at 1280/1100/390; console errors 0.
- 2026-12-12 — Mobile home refresh: phones get a marketplace-style home — interactive location pill with a bottom-sheet town picker, category tabs (All/Residential/Farm/Beachfront/Commercial), a snap-scrolling featured-lots carousel (price, area, town, save heart, title-status pills "Clean TCT/OCT"), and a "See all" that carries the active city/type into `/listings`. Desktop home unchanged. 26 QA checks at 390×844 plus desktop regression; light/dark screenshots; console errors 0.
- 2026-12-12 — Mobile tab bar: the Browse tab is now **Explore** with a compass icon (same `/listings` route), removing the visual overlap with the Home hero search. Verified at 390×844; active states, hiding rules, and desktop nav unchanged.
- 2026-12-12 — Buying guide: static editorial `/guide` with due-diligence checklist, title-type cards, closing-fee table, five-step purchase path, and pre-signing questions. Sticky desktop contents rail, alternating editorial sections, closing CTA to browse or message an advisor. Linked from the footer Company column and desktop/mobile account menus. 23 QA checks on desktop/mobile; build clean; console errors 0.
- 2026-12-12 — Agent leads inbox: auth-guarded `/agent/leads` pulling seeded leads plus live viewings and offers into one pipeline. Status chips with counts, source filter, status advance (contacted → qualified → closed) with toast, simulated new leads, mail/call/listing shortcuts, and mobile-first rows. Entry points on the workspace header and desktop/mobile account menus. 30 QA checks on desktop/mobile; build clean; console errors 0.
- 2026-12-12 — Buyer offers: "Make an offer" modal on listing detail (95% suggested price, quick chips, cash/bank/installment, contact details), `/offers` list with In negotiation and Settled sections, `/offers/:reference` tracker with asking/offer/difference breakdown, seller counter accept/decline, negotiation timeline, withdraw with confirm, simulated seller review, and accepted-offer hand-off into reservation checkout. One active offer per lot; offers that close no longer block a new one. Navbar + mobile account menu entries and tab bar activation. 21 QA checks on desktop/mobile; build clean; console errors 0.
- 2026-12-12 — Mobile app shell: phones now get a native-style layout instead of a squeezed desktop site. Bottom tab bar with live badges, compact sticky app header, hide-on-mobile announcement bar and footer, sticky filter strip on listings, sticky reserve/price bar on listing detail, full-screen message threads with pinned composer, and compact headers across all account/agent pages. Auth pages gain a back-to-home link. Desktop verified unchanged. 51 QA checks at 390×844, 375×667, and 1440×900; console errors 0.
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
