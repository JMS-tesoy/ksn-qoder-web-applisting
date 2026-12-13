# KSN Land Co. — Prototype Status

Last updated: 2026-12-12

UI/UX-only prototype for a Negros Island land marketplace. All data is local mock JSON; accounts, saved lots, and visits live in React context for the current browser session only. No backend, database, API, real auth, or persistence.

Design system reference: see [DESIGN.md](./DESIGN.md).

## Feature status

Legend: Built · Partial · Placeholder · Not started

| Area | Status | Where | Notes |
| --- | --- | --- | --- |
| Welcome / intro / role selection | Partial | `src/types.ts`, `src/context/AuthContext.tsx` | Profiles carry buyer/agent roles, enforced on agent routes. Signup still captures intent only; no buyer/agent picker. |
| Sign up / sign in | Built | `src/pages/Signup.tsx`, `src/pages/Login.tsx` | Mock email auth, buyer + agent demo accounts, guarded account route, role-gated agent routes. Google button is a mock action. |
| Email verification / resend / password reset | Placeholder | `src/pages/Signup.tsx`, `src/pages/Login.tsx` | Visual-only flows; no email sent. |
| Search, filters, sorting, grid/list | Built | `src/pages/Listings.tsx`, `src/lib/filters.ts` | URL-synced filters, sort, grid/list view, loading/empty states. |
| Map results | Built | `src/components/ListingsMap.tsx` | Custom SVG Negros map at `?view=map`: deterministic pins, preview card, zoom, layer toggles, favorites, skeleton. QA passed on desktop/mobile, light/dark; filters rescope pins. |
| Map on listing detail | Placeholder | `src/components/MapPlaceholder.tsx` | Stylized approximate-location graphic, not interactive. |
| Listing gallery and core details | Built | `src/pages/ListingDetail.tsx` | Gallery, price/area facts, agent card, similar listings. |
| Detail tabs + loan calculator | Built | `src/components/ListingTabs.tsx`, `src/components/LoanCalculator.tsx` | Accessible tabs (Overview/Location/Financing/Documents) with keyboard support; live amortization (down payment, term, rate). Financing is indicative only. |
| Reserve / checkout / purchase tracker | Built | `src/components/ReservationCheckout.tsx`, `src/pages/Reservations.tsx`, `src/pages/ReservationDetail.tsx`, `src/context/ReservationsContext.tsx` | 3-step mock checkout (contact, payment method, review) with ₱50k fee; `/reservations` list (In progress/History) and `/reservations/:reference` tracker with 4-stage timeline, documents checklist, payment schedule, simulated advisor updates, and cancel/release. Session-only; demo trackers seeded. |
| Buyer offers | Built | `src/components/OfferModal.tsx`, `src/pages/Offers.tsx`, `src/pages/OfferDetail.tsx`, `src/context/OffersContext.tsx` | Make-offer modal on listing detail (95% suggested price, terms, contact), `/offers` list split into In negotiation/Settled, and `/offers/:reference` tracker with as-asking breakdown, counter accept/decline, negotiation timeline, withdraw, and a simulated seller review. One active offer per lot. Accepted offers link into reservation checkout. Session-only; seeded demo offers. |
| Saved lots | Built | `src/context/FavoritesContext.tsx`, `src/pages/Favorites.tsx` | Session-only; badges and saved-lots page. |
| Compare lots | Built | `src/pages/Compare.tsx`, `src/context/CompareContext.tsx`, `src/components/CompareTray.tsx` | Up to 4 lots; toggles on cards and detail; floating tray; `/compare` table with best-value highlights, sticky labels, remove/clear, request a visit. Session-only. |
| Site visits | Built | `src/components/ViewingScheduler.tsx`, `src/pages/MyVisits.tsx` | Calendar, confirmation/statuses, My visits, calendar invite download. |
| Messages / inquiries | Built | `src/pages/Messages.tsx`, `src/context/MessagesContext.tsx`, `src/components/InquiryComposer.tsx` | Listing composer, `/messages` inbox + conversation view, unread badges, seeded demo thread, simulated advisor reply. Email shortcut remains `mailto:`. Session-only. |
| Notifications | Built | `src/pages/Notifications.tsx`, `src/context/NotificationsContext.tsx` | Bell + unread badge in navbar and account menu, `/notifications` inbox with All/Unread/type filters, mark-all-read, dismiss, empty states, seeded demo items. Visit requests and inquiries push new alerts. Session-only. |
| Buying guide | Built | `src/pages/Guide.tsx` | Editorial `/guide` covering due diligence (6-point checklist), title types (TCT/OCT/tax declaration/free patent), closing fees table, 5-step purchase path, and pre-signing questions. Desktop sticky table of contents; linked from the footer Company column and desktop/mobile account menus. Static content, no state. |
| Buyer profile | Partial | `src/pages/Account.tsx`, `src/components/account/*` | Profile, preferences, security, visits, saved lots built. Offers live at `/offers`, reservation tracking at `/reservations`, inquiry history in Messages, and the buying guide at `/guide`. |
| Agent dashboard and listing management | Built | `src/pages/AgentDashboard.tsx`, `src/context/AgentListingsContext.tsx`, `src/components/ListingEditor.tsx`, `src/components/AgentListingStatusBadge.tsx` | Agent-only `/agent` workspace with portfolio stats, status tabs (All/Live/Drafts/Paused/Sold), per-listing views/inquiries/viewings, top performers, needs-attention nudges, and preview/edit/publish/pause/resume/mark-sold/delete actions. Editor validates and supports create (live or draft) plus edit. Seeded catalog-backed rows + one draft; catalog stays read-only. Session-only — resets on refresh. |
| Agent leads inbox | Built | `src/pages/AgentLeads.tsx`, `src/context/LeadsContext.tsx`, `src/components/LeadStatusBadge.tsx` | Agent-only `/agent/leads` inbox merging seeded leads with live viewings, offers, and session arrivals. Status chips (New/Contacted/Qualified/Closed) with counts, source filter, relative timestamps, mail/call/listing shortcuts, one-tap status advance with toast, and a simulated new-lead control. Entry points on the workspace header and agent account menus. Session-only. |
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
| `/agent` | Agent workspace (listing management, agent only) |
| `/agent/leads` | Agent leads inbox (agent only) |
| `*` | Not found |

## Next up

Milestone 1 (readability and foundations) is built. Milestones 2–4 are queued for separate review:
- Truthful state and one decisive buyer journey
- Clearer IA, onboarding intent, and component consolidation
- Feature completion and final polish (verification, billing, boosts)

## Changelog

- 2026-12-12 — Image delivery and loading latency: added 480/960/1280 WebP variants for all 24 catalog photos and wired `srcset`/`sizes` through `PropertyImage`, the gallery, map previews, compare tray, editor thumbnails, and every listing/account/agent card; above-the-fold images now load eagerly with high fetch priority and no fade, and cached images no longer wait on a missed load event. On Slow 4G, mobile listing detail drops from 1.54 MB to 0.12 MB (slowest image 8.5 s → ~1.3 s) and mobile home from 2.67 MB to 0.24 MB; desktop detail now loads 0.16 MB and desktop home 0.29 MB. Production audit: 0 failed or unloaded images across public and signed-in mobile screens, 0 console errors.
- 2026-12-12 — Readability and foundations (Milestone 1): added an 11px/12px/13px/15px type scale and swept all arbitrary small text onto it; raised contrast floors for metadata and helper copy; added a base focus ring plus shared `Dialog` (focus trap, Escape, scroll lock, focus restore) and 44px `IconButton`; made empty-state art theme-aware and fixed clay fills for AA. Unified vocabulary to **Saved**, **Visit**, and **Browse listings**, added one `SessionNote`, moved buyer copy to "KSN advisor", and removed "Demo steward"/prototype-workspace leaks from the agent UI. Expanded hit areas on card save/compare, compare remove, calendar arrows, gallery controls, filter close, notification dismiss, listing search clear, map save, toast dismiss, and home featured save; fixed escaped class strings that had prevented those `::after` hit areas from compiling. Raised map SVG labels to 11px. At 360px, stopped the bottom tab bar's min-content width from forcing a 386px layout (`min-w-0`), reflowed the Saved stat strip to two columns with the average on its own row, and simplified the compare tray to "N of 4" with thumbnails hidden below `sm`. Verified with lint/build, 80 page/viewport/theme combinations at 1440/768/390 in light/dark, and a 10-screen signed-in sweep at 360: zero console errors, zero horizontal overflow, 44px targets measured, and dialogs trap/restore focus.
- 2026-12-12 — Agent access control: profiles now carry a buyer/agent role. The buyer demo (Maria Santos) and all new sign-ups are buyers; a new seeded agent demo (Maya Villanueva, maya@ksnland.ph) owns the workspace. `/agent` and `/agent/leads` sit behind a shared route gate: signed-out visitors go to sign-in with a return path, buyers get a branded access-required screen with a one-click switch to the agent demo, and agent-only links disappear from the navbar, mobile drawer, and account menu for buyers. Session-only. 55 QA checks at desktop/390px in light/dark; lint and build clean; console errors 0.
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

Buyer and agent demo accounts are available on the login screen; all session state resets on refresh by design.
