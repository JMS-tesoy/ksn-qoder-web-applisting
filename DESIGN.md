# KSN Property Finder — Design System

Last updated: 2026-12-26

> **Legacy note:** Sections 1–7 document the original cream/forest editorial exploration and are kept for history. The active tokens in `tailwind.config.js` and `src/index.css` match the companion Flutter app (`#1B4D3E` primary, Inter, stitch type scale). See **9. Mobile shell (Flutter-aligned)** for the current mobile system.

Reference for the visual language used across the prototype. Values are mirrored from `tailwind.config.js`, `src/index.css`, and the shared component styles; if code and this document disagree, the code wins.

## 1. Visual direction

**Warm editorial minimalism with quiet-luxury land-brand character.**

The interface should feel calm, local, trustworthy, and understatedly premium — closer to a boutique land advisory than a high-volume property portal.

What carries that feel:

- Cream paper backgrounds instead of stark white.
- Deep forest green as the brand anchor, with terracotta and sun as warm accents.
- Fraunces serif for display copy and Manrope for UI text.
- Large, warm photography with dark legibility gradients.
- Generous whitespace, oversized radii, and low-contrast borders.
- Fine topographic line motifs and wide-tracked uppercase micro-labels.

What to avoid:

- Metallic gold, pure black, or glossy beveled surfaces.
- Hard drop shadows or heavy borders.
- Decorative gradients unrelated to imagery or legibility.
- Serif body copy or all-caps paragraphs.

## 2. Color

### Core palette

| Token | Hex | Role |
| --- | --- | --- |
| `canvas` | `#F7F3EA` | Default page background |
| `canvas-50` | `#FCFAF6` | Lightest cream surface |
| `canvas-200` | `#EFE8DA` | Soft cream fill |
| `canvas-300` | `#E4DACA` | Cream border/track |
| `forest` | `#1D4634` | Primary brand, primary buttons, headings on light |
| `forest-700` | `#244635` | Primary button hover |
| `forest-950` | `#0E1C16` | Deepest green, text on pale green |
| `clay` | `#BC6745` | Warm secondary accent |
| `clay-light` | `#D98E6B` | Clay accent on dark backgrounds |
| `clay-dark` | `#9B4F33` | Accessible clay fill and text |
| `clay-700` | `#87452D` | Clay hover |
| `sun` | `#DFB35F` | Golden accent, dark-mode focus ring |
| `ochre` | `#8A6218` | Deep golden text/labels |
| `moss` | `#647A65` | Muted green labels |
| `sage` | `#AABAA0` | Soft green illustration fill |
| `sand` | `#EAE1D0` | Neutral warm fill |
| `ink` | `#18221B` | Default body text |
| `night` | `#0C1511` | Dark-mode page background |
| `night-card` | `#111D16` | Dark-mode card surface |
| `night-raised` | `#18261D` | Raised dark surface |
| `night-border` | `#28382D` | Dark-mode border |

### Forest ramp

`50 #F0F5F1 · 100 #DCE8DF · 200 #BBD1C1 · 300 #91B09D · 400 #65896F · 500 #456C52 · 600 #305641 · 700 #244635 · 800 #1D382C · 900 #172D24 · 950 #0E1C16`

### Semantic usage

- **Page:** cream `canvas`; dark mode `night`. White is reserved for cards and raised surfaces, not the page.
- **Primary action:** `forest` background with `canvas` text. In dark mode, invert to `forest-100` with `forest-950` text.
- **Secondary action:** `clay-dark` to meet contrast on white.
- **Accent details:** `sun` for ratings, highlights, and dark-mode focus; `clay` for eyebrow rules and warm emphasis.
- **Text:** full `ink` for headings and primary copy; `ink/70` for muted copy; `ink/60` for the lowest helper tier.
- **Borders:** 7% ink on light, 7% white on dark. Avoid solid gray borders.
- **Property-type dots:** Residential `forest-400`, Farm `sun`, Beachfront `sky-500`, Commercial `clay`, Hillside `moss`, Agricultural `lime-600`. The last two are Tailwind defaults, not brand tokens.

### Dark mode

Dark mode is a green-black inversion, not pure black:

- Page `#0C1511`, cards `#111D16`, raised surfaces `#18261D`, borders `#28382D`.
- Text flips to cream `canvas`.
- Primary buttons flip to pale green `forest-100` on `forest-950`.
- Focus outlines and slider accents switch from forest to `sun`.
- Clay accents shift to the lighter `clay-light` where needed for contrast.

## 3. Typography

| Role | Family | Fallback |
| --- | --- | --- |
| Display | Fraunces Variable | Georgia, serif |
| UI/body | Manrope Variable | system-ui, sans-serif |

### Type scale

| Token | Size | Line height | Use |
| --- | --- | --- | --- |
| `micro` | 11px | 1.4 | Eyebrows, uppercase labels, map labels, fine print |
| `caption` | 12px | 1.5 | Metadata, small buttons, helper text |
| `body-sm` | 13px | 1.55 | Default UI copy, form text, card details |
| `body` | 15px | 1.6 | Long-form and primary body copy |

### Display rules

- Display headings are Fraunces, regular weight, with tight tracking from `-0.04em` to `-0.055em` and line heights around `0.91`–`1.03`.
- Home hero: `2.6rem` on mobile, `clamp(3.35rem, 7.8vw, 6.1rem)` from `sm`.
- Standard page H1: `2rem` mobile, typically `3.2rem`–`3.8rem` desktop.
- Section H2: roughly `2.5rem` → `3.15rem` on desktop.
- Section numbers and prices reuse the display face at large sizes.
- Italic Fraunces is reserved for editorial emphasis, e.g. “in the sun.”
- The `eyebrow` helper is 11px, bold, uppercase, `letter-spacing: 0.2em`, `line-height: 1`.
- Body copy never uses Fraunces.

## 4. Shape and elevation

### Radii

| Element | Radius |
| --- | --- |
| Buttons, badges, chips, avatars, pills | `9999px` (fully round) |
| Inputs and selects | `12px` (`rounded-xl`) |
| Dominant card radius | `1.6rem` (25.6px) |
| Compact cards | `1.2rem`–`1.5rem` |
| Large panels, empty states | `2rem`–`2.5rem` |
| Hero and gallery media | up to `2.75rem` |

`rounded-[1.6rem]` is the most common card radius. Avoid mixing in small 4–8px card corners; the language depends on soft, oversized curves.

### Buttons

All buttons are pill-shaped (`rounded-full`), semibold, with `letter-spacing: -0.01em`, a 300ms transition, and `active:scale-[0.985]`.

| Size | Height | Horizontal padding | Text |
| --- | --- | --- | --- |
| `sm` | 36px, with an invisible 44px hit area | 16px | `caption` (12px) |
| `md` | 44px | 20px | `body-sm` (13px) |
| `lg` | 52px | 28px | `body` (15px) |

Variants:

- **Primary:** forest fill, cream text, `shadow-sm`; hover `forest-700` + `shadow-md`. Dark mode: pale green fill, deepest green text, hover white.
- **Clay:** `clay-dark` fill, white text; hover `clay-700`.
- **Outline:** transparent, 15% ink border; hover forest border with a 4% forest wash.
- **Ghost:** text only; hover 5% ink wash.
- **White:** white surface, forest text, `shadow-sm`; dark mode uses `night-raised`.

Focus treatment: 2px forest ring with a 2px canvas offset; dark mode uses a sun ring with a night offset. Icon buttons are 44×44px circles with a required accessible label.

### Inputs

- Height 48px, `rounded-xl`, white surface or 4% white in dark mode.
- 10% ink border, 70% ink placeholder.
- Focus: forest border plus a 4px forest ring at 6% opacity; dark mode uses sun.
- Textareas share the same treatment, minimum height 108px, no resize.

### Shadows

| Token | Value | Use |
| --- | --- | --- |
| `soft` | `0 1px 2px rgba(24,34,27,.04), 0 8px 30px rgba(24,34,27,.06)` | Default cards and surfaces |
| `card` | `0 2px 4px rgba(24,34,27,.03), 0 18px 40px -12px rgba(24,34,27,.14)` | Hovered cards, raised panels |
| `lift` | `0 24px 60px -20px rgba(23,45,36,.35)` | Hero media, dropdowns, modals |

Elevation is border-first. The shared `.surface` is a white/night-card fill with a 7% border and `shadow-soft`; `shadow-card` appears on interaction or emphasis, and `shadow-lift` is reserved for floating or cinematic layers.

### Shared surfaces

- Listing grid cards have no outer card shell: image at 4:3 with `1.6rem` radius, content below, price separated by a top border.
- Listing list rows use a bordered `1.75rem` card with `shadow-soft`, lifting slightly on hover.
- Empty states use a `2rem` panel, soft shadow, and theme-aware topographic illustration.
- Badges are pill-shaped, often with a translucent dark or light fill and backdrop blur over imagery.

## 5. Layout and spacing

### Container and shell

- Max content width: `1360px` via `.container-wide`.
- Gutters: 16px mobile, 32px tablet (`sm`), 48px desktop (`lg`).
- Desktop navbar: 72px sticky with backdrop blur.
- Mobile app header: 52px sticky, below `lg`.
- Mobile tab bar: minimum 56px plus safe-area inset, fixed bottom, hidden at `lg` and above.
- The tab bar hides on auth pages, listing detail, and message threads; those screens use contextual headers and sticky action bars instead.
- Desktop keeps the full navbar and footer; mobile hides the announcement bar and footer.

### Spacing rhythm

- Home editorial sections: 40px mobile, 80px tablet, 96px desktop vertical padding.
- Listing grids: 24px column gap, 40px row gap.
- Standard panel padding: 20px mobile, 24px tablet, 28px desktop.
- Common internal gaps: 8px, 12px, 16px, 20px, 24px.
- Sidebar widths: listings filters 276px → 290px at `xl`; detail and tracker rails 370px; agent dashboard rail 320px.
- Sticky detail rail offset: 92px from the top.

Use a 4px base unit. Keep headings closer to their supporting copy than to the previous block.

## 6. Page compositions

### Home

1. Split hero: headline, supporting copy, three-field search panel, and trust row on the left; large photographic showcase card with overlays and a “Verified before listing” floating card on the right. Stacks on mobile.
2. Four-column market stat strip.
3. Featured properties: 3-column grid on desktop; category tabs plus horizontal snap carousel on mobile.
4. Dark forest location panel with four photographic location tiles.
5. Editorial trust split: portrait image beside three numbered standards.
6. Dark seller CTA split with farmland photography and a testimonial.

### Listings

- Header band with breadcrumb, eyebrow, H1, and intro.
- Filters sidebar (276–290px) plus results toolbar and grid.
- Result grid: 1 column mobile, 2 at `sm`, 3 at `xl`; alternate list view and map view.
- Mobile replaces the sidebar with a sticky filter strip and drawer.

### Listing detail

- Badges, H1, location, listing date, and listing ID.
- Full-width gallery.
- Two-column body: tabbed content on the left, sticky advisor/price/CTA rail (370px) on the right.
- Tabs: Overview, Location, Financing, Documents.
- Similar listings in a 3-column grid.
- Mobile: swipeable gallery plus a sticky price/reserve bar.

### Reservation and offer trackers

- Same editorial header, then a wide tracker column plus a 370px sticky summary rail.
- Stage timelines, document checklists, payment schedules, and negotiation history use bordered cards and pill status badges.

### Account

- Summary-led account hub with profile, preferences, security, visits, and saved-property sections.
- Forms use the shared 48px input treatment and pill actions.

### Agent workspace

- Signed-in header with a “New listing” CTA.
- Four portfolio stat cards.
- Main listing table plus a 320px sidebar for top performers and needs-attention items.
- Status tabs and row actions use compact pill controls and badges.

### Auth

- Split-screen: photographic brand panel on one side, focused form on the other.
- Stacks on mobile; includes a back-to-home link.

### Buying guide

- Editorial article layout with a sticky desktop table of contents, alternating sections, finance/title tables, and a closing CTA.

## 7. Motion

| Token | Behavior |
| --- | --- |
| `fade-up` | 0.7s `cubic-bezier(.22,1,.36,1)`, 18px rise |
| `fade-in` | 0.4s ease |
| `scale-in` | 0.25s ease-out, 0.96 → 1 |
| `sheet-up` | 0.35s `cubic-bezier(.22,1,.36,1)` |
| `slide-in-right` | 0.35s `cubic-bezier(.22,1,.36,1)` |
| `float` | 5s ease-in-out loop, 8px travel |
| `shimmer` | 1.8s infinite skeleton sweep |

Motion is restrained: entrances and sheets, not continuous decoration. `prefers-reduced-motion` collapses animations, transitions, and smooth scrolling to near-zero duration.

## 8. Implementation map

| Concern | Source |
| --- | --- |
| Colors, fonts, type scale, shadows, keyframes | `tailwind.config.js` |
| Base background, focus ring, container, eyebrow, surface, sliders | `src/index.css` |
| Button variants and sizes | `src/components/Button.tsx` |
| Icon button shape and focus | `src/components/IconButton.tsx` |
| Input, textarea, and label classes | `src/components/FormStyles.ts` |
| Listing card composition | `src/components/ListingCard.tsx` |
| Section heading rhythm | `src/components/SectionHeading.tsx` |
| Empty-state art | `src/components/EmptyState.tsx` |
| Property-type dot colors | `src/lib/property.ts` |

### Rules of thumb

1. Use theme tokens, not raw hex, in new components. Raw hex belongs only in base CSS where Tailwind utilities cannot reach.
2. Keep all interactive controls pill-shaped and at least 44px tall or wide for touch.
3. Prefer borders and spacing over shadows; when elevation is needed, use `soft` → `card` → `lift` in that order.
4. Keep metadata at 11px or larger and body copy at 13px or larger.
5. Use Fraunces only for display, prices, and editorial emphasis; Manrope handles everything functional.
6. Preserve the cream/forest identity in light mode and the green-black identity in dark mode. Do not introduce pure black or generic gray palettes.
7. Reuse `container-wide`, `eyebrow`, `surface`, `text-muted`, and the shared form/button styles before writing new utility strings.

## 9. Mobile shell (Flutter-aligned)

The web mobile shell (below `lg`, i.e. `<1024px`) mirrors the companion Flutter app's visual language while keeping the web app's routes, data and desktop layout unchanged. Flutter reference: `lib/theme/app_theme.dart`, `lib/widgets/ksn_widgets.dart`, `lib/widgets/ksn_dock.dart`.

### Token parity

`src/index.css` and `tailwind.config.js` already carry the Flutter palette and type scale: primary `#1B4D3E`, primary-container `#BAEED9`, secondary-container `#F1DEB8`, surface `#FFFFFF`, surface-low `#F6F7F4`, surface-container `#EDEEEB`, outline-variant `#C0C9C3`, error `#BA1A1A`, Inter type scale (`headline-*`, `title-md`, `body-*`, `label-*`), `shadow-dock`, `shadow-sheet`, `duration-tap` (120ms), `ease-stitch`. The web app keeps its dark mode by re-mapping the same semantic CSS variables under `.dark`; new mobile components must use semantic tokens only (no raw hex, no `bg-white`/`text-white`).

### Component mapping

Class strings live in `src/lib/ksnMobile.ts`; `src/components/mobile/MobileSheet.tsx` wraps `Dialog`.

| Flutter widget | Web equivalent | Notes |
| --- | --- | --- |
| `KsnCard` | `ksnCard` | 16px radius, 1px `outline-variant` border, `bg-surface`, no shadow |
| `KsnChip` | `ksnChip(selected)` | Full-round pill; selected solid primary + white text; unselected surface + hairline |
| `KsnPill` | `ksnPill(tone)` | Green container (default), sand, error; `label-sm` |
| `KsnListRow` tile | `ksnListTile` | 40px rounded-xl `bg-primary-container` icon tile |
| `KsnNotice` | `ksnNotice(tone)` | Info/success/error banner, rounded-xl |
| `KsnSectionHeader` | `ksnSectionHeader` | `headline-sm` title + primary "See all" |
| `KsnEmptyView` | `ksnEmptyView` | Dashed hairline container, 36px outline icon |
| `KsnTextField` | `ksnInput` | 48px filled `bg-surface-container`, 12px radius, primary focus ring |
| `showKsnSheet` / `KsnSheetHandle` | `MobileSheet` | 24px top radius, grab handle, hairline border, `bg-deep/60` scrim |
| `KsnFloatingDock` | `MobileTabBar` | Floating pill dock: 16px side inset, 12px bottom + safe area, 24px radius, `shadow-dock`; active tab = primary pill with 12px radius and white icon/label; 8px error dot badges |

### Layout rules

- Mobile header stays 52px tall (sticky, `bg-surface` + hairline border, `pt-safe`); title is `headline-sm` truncated; icon buttons are 40px circles with 20px lucide icons.
- The floating dock occupies `12px + 62px + env(safe-area-inset-bottom)` from the bottom. Offsets share CSS variables in `:root`: `--mobile-dock-clearance` (main bottom padding), `--mobile-dock-stack` (CompareTray), `--mobile-dock-toast` (toasts). Footer padding already clears the dock.
- Tab destinations, labels, `aria-label`s (including counts), `aria-current`, guest/signed-in tab sets, and `MobileBottomBar` / thread-hiding rules are unchanged apart from the Explore consolidation below.
- Keep lucide-react icons (outlined, 20px, 1.8 stroke) as the web equivalents of Flutter's Material outlined icons.

### Desktop protection

All Flutter-parity styling is scoped to mobile components (`lg:hidden`) or added with `max-lg:` prefixes. Shared base classes that render at `>=1024px` must stay unchanged; verify with 1024px/1280px screenshot diffs before each commit.

### Applied screens (2026-12-26)

Delivered in eight commits on `matching-the-flutter-app-screen-into-the-mobile-shell-web-app`, followed by a home layout rebuild; each phase was QA'd at 390×844 and 320×700 (light + dark) and pixel-diffed at 1024/1280 against the pre-phase baseline.

1. Primitives & shell (`src/lib/ksnMobile.ts`, floating `MobileTabBar`, `MobileAppHeader`, dock clearance variables, `.dark` re-maps of the semantic tokens).
2. Home mobile sections (location pill + town sheet, category tabs, featured-lots carousel, section headers, hairline cards).
3. Listings, map & filter sheet (sticky toolbar, `max-lg` bottom-sheet filters, active chips, map pins/preview/sheet restyle, skeletons).
4. Listing detail & sheets (gallery/lightbox, mobile tab strip, `max-lg:bg-surface` panels, inquiry/offer/reservation/schedule sheets, `MobileBottomBar` clearance).
5. Account, messages & buyer pages (profile header with 72px avatar, list-tile account menu, message list/thread treatment, favorites/offers/reservations/notifications/visits/offer/reservation detail/compare/guide).
6. Auth screens (AuthShell panel `rounded-2xl` p-5, segmented Sign up/Log in switch, green location pill, `headline-md` mobile headings, filled inputs, 52px CTA; `FormStyles.ts` and auth logic untouched).
7. Agent workspace & admin mobile (`max-lg:bg-surface` hairline cards across dashboard/leads/offers/reservations/visits/messages/verification/billing/boosts, stat notes visible on mobile, 52px mobile CTAs, agent access/reschedule primitives, admin tabs as segmented control; desktop and admin tables unchanged).
8. Home layout rebuild (post-phase, 2026-12-26): new `src/components/mobile/HomeMobile.tsx` (`lg:hidden`) mirrors the newer Flutter home — top row (sand "Negros Oriental" location pill + theme toggle + notifications bell / sign-in), filled search bar + filter button, category tabs (All Land / Beachside / Farmland / Commercial), "Featured KSN lots" snap carousel (`HomeFeaturedCard`, verification/title-status pill + heart), "Browse by area" city chips (filter in place) + barangay links, "More KSN listings" compact rows with price + property pill, and the "Verified listing agency" card. The mobile app header is hidden on `/`; the filter button links to `/listings?filters=1`, which opens the existing filter sheet and clears the param on close. Desktop Home is wrapped in `hidden lg:block` and stays pixel-identical.

9. Explore consolidation (2026-12-26): mobile Home and Explore were redundant, so the mobile shell has one Explore screen. `MobileTabBar` carries a single "Explore" tab (`/`, compass icon) instead of Home + Explore — 3 tabs for guests (Explore / Guide / Account), 4 signed in (Explore / Saved / Visits / Account). `HomeMobile.tsx` owns inline search, category chips, the location pill, browse-by-area city/barangay chips, the filter sheet (`FilterSidebar` in `Dialog`, shared URL params `q` / `city` / `type` / `maxPrice` / `area`, active-filter badge), the empty state with reset, and the agency card reset; "See all" / "View all" and mobile `/listings` links are gone. `src/components/ListingsRoute.tsx` renders `Listings` at `lg+` and redirects mobile to `/` carrying the filter params; `mobileShell.ts` has no `/listings` title. Mobile detail hero back (`MobileGalleryHero`) and `MobileAppHeader` back buttons prefer history back (`history.state.idx > 0`) so Explore filters survive a detail round-trip. Desktop Home and `/listings` are unchanged.

Dark mode stays on the semantic tokens; light-only Flutter treatments (e.g. white hairline cards) resolve through `max-lg:bg-surface` and `.dark` variables rather than raw hex.
