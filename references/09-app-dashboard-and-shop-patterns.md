# 09 - SaaS Dashboards, E-Commerce/Shop, Auth & Onboarding Patterns

Load this reference when building product interfaces: SaaS dashboards, analytics views, data tables, command palettes, e-commerce catalogs (PLP), product detail pages (PDP), cart drawers, checkouts, auth/login screens, empty states, or onboarding checklists. Rules distilled from 20 audited live app & shop patterns (56 total across `08` and `09`).

---

## 1. Dashboards & SaaS App UI (5 Patterns)

- **D1 - App Shell Proportions:** Fixed `220-248px` left sidebar (`18-22%` of `1280px`) with `1px` right divider (`#1F1F23` dark / `#E8E8EC` light) + `48-56px` slim top breadcrumb/search (`Cmd+K` pill) utility bar. Dense telemetry apps can switch to a `48px` icon rail + `280-320px` right inspector drawer (`Data | Visualisation` tabs). On mobile, collapse sidebar to a slide-over drawer and right inspector to a bottom sheet.
- **D2 - 3-Tier Surface Elevation & KPI Strip:**
  - Dark: canvas `#0A0B0E` to `#121212`, cards `#141519` to `#18181B`, `1px solid rgba(255,255,255,0.07)`, `10-12px` radius, `16px` grid gap.
  - Light: canvas `#F7F8FA` or `#FFFFFF`, `1px #EAECEF` borders.
  - Top KPI strip: `3-4` equal cards (`16-20px` pad) pairing `11-12px` uppercase label, `24-32px` `tabular-nums` metric, semantic delta pill (`+18.2%` / `-8.5%`), and 1 micro-affordance (spark-bars or corner icon chip). Collapses to `2x2` on mobile.
- **D3 - Single-Focus Charts (Zero Rainbow Clutter):** Mute inactive bars in `#242426` and highlight ONLY the active/peak period in 1 accent color; or use monochrome square dot-matrix histograms with crisp floating white callout tooltips (`tabular-nums`). Pair `2/3` time-series with `1/3` horizontal conversion funnel (`15% -> 8% -> 4% -> 1.89%`).
- **D4 - Dense Table Toolbar Chrome:** Place a `40px` toolbar (`Search...`, `Category`, `Tags`, `Filters`) directly above `44-48px` rows with `1px` bottom borders, leading selection checkboxes, sortable chevrons, inline status toggles, and right-aligned `tabular-nums` currency columns. On mobile, enable horizontal scroll with frozen first column.
- **D5 - 3-Pane Workspace + Keyboard Command Bar:** `220px` nav + `~55%` document canvas + `280px` right property key-value inspector, paired with a `560px` `Cmd+K` palette showing right-aligned chord shortcuts (`D`, `P`, `G S`, `G T`) and a `Navigate / Execute / Close esc` footer bar.

---

## 2. E-Commerce & Shop Essentials (5 Patterns)

- **S1 - Catalog Grids (PLP):** Choose one structure:
  - *Gallery Catalog:* `~180px` sticky left category text rail (`12-13px`, active dot) + borderless `4-col` `3:4` warm-tinted product cards (`12px` gap, 2-line caption with price, top-right context toggle such as `Light` dimmer + `View: S M L` column scaler).
  - *Filter-Chip Grid:* Horizontal category pills with superscript item counts (`Tech 116`, `Workspace 135`) above a `3-col` `1:1` `16px`-radius `#F7F7F7` card grid with top-right north-east arrow indicator.
  - Mobile collapses both to `2-col` (`8px` gap).
- **S2 - In-Grid Quick-Add & Frosted Bundle Overlay:** Reduce PDP round-trips with either:
  - A `44-48px` circular floating quick-add bag icon pinned bottom-right that morphs smoothly to confirmation in place.
  - A frosted glass card overlay (`backdrop-filter: blur(18px)`, `12px` radius, corner crop reticles) holding an inline `- 00 +` stepper + primary CTA over editorial drop/bundle photography.
- **S3 - Architectural Product Detail Page (PDP):** 3-zone desktop layout: left `56px` vertical thumbnail rail (`1:1` views, `8px` gap), `~60%` centered hero object photo, and right `~280px` structured specification sheet (`Material`, `Finish`, `Dimensions`, `Weight`, `Origin`, `Price` in `12px` label-left / value-right `1px #F0F0F0` rows) anchored by a full-width dark `#181818` primary CTA. Mobile converts thumbnails into a horizontal swipeable gallery above the spec table.
- **S4 - Slide-Out Cart Drawer:** Right-aligned `380-420px` sheet (`100vw` on mobile) with `YOUR CART (N)` header + close button, top emerald free-shipping progress bar, scrollable line-item list (`64x64px` thumbnail, uppercase mono variant, `- 1 +` stepper, `1px #EBEBEB` row dividers), and a sticky bottom bar holding `TOTAL`, full-width `SECURE CHECKOUT`, and payment trust badges.
- **S5 - Focused Multi-Step Checkout:** Side-by-side `400px` step cards (`16px` radius, `1px` border). Step 1: 3-up segmented option boxes + vertical radio tier rows with right-aligned price badges. Step 2: mono-uppercase summary lines with upper-right edit icon, pill payment method tabs (`CARD`, `CRYPTO`, `ACH`) above a single focused provider box, and muted `11px` legal fine print below.

---

## 3. Auth, Empty States & Onboarding (3 Patterns)

- **A1 - Split Auth / Login (`50/50` Light or `40/60` Dark):** Center a `360px` form column (3-up `40px` OAuth icon buttons or single GitHub SSO, `OR` hairline divider, labeled Email/Password with `Forgot password?` aligned inline opposite `Password` label, crisp high-contrast submit button, inline validation feedback). Pair with a quiet `#F3F3F1` two-tone quote card or dark brand panel holding the theme toggle, never abstract gradient blobs. Stack cleanly on mobile.
- **A2 - Empty States (4-Element Rule):** Surround exactly 4 elements with `>= 60%` open canvas:
  1. `~120px` monochrome `1px`-stroke line illustration.
  2. Concise 3-word `20px` heading (`No data yet`).
  3. 2-line `13px` muted helper (`max-w: 280px`).
  4. Single pill `+ Action` button (`>= 44px` tap height on mobile).
- **A3 - Inline Onboarding Checklist:** Centered `~540px` stack grouped into `3` short sections of `48px` pill-rounded rows (`10px` radius, `1px #EAECEF`, `8px` gap). Each row shows a left completion check/spinner, `13-14px` title, right-aligned `Ready` status pill when done, and inline accordion expansion so users finish setup without navigating away.

## Visual Appendix

- **Local MIT Manifest:** `references/screenshots/INDEX.json` (gallery: `references/screenshots/index.html`)
- **Visual Anchor (`https://pixlpin.com/`):** Marked `captureRequired` in `references/screenshots/INDEX.json` (third-party gallery not redistributed). Run `node scripts/capture-refs.mjs --refs 09-app-dashboard-and-shop --out references/screenshots` locally when designing dashboards or shops.
- **Observe:** compact `0ms` table/list rows, 4-element empty states with open whitespace, and restrained inline onboarding checklists.

## Sources & Method

Access date: `2026-12-30`. All numeric dimensions are `observed snapshot` / `house preference` options.

- Pixlpin app & shop library: https://pixlpin.com/ (`observed snapshot`, 2026-12-30)
- Baymard checkout usability: https://baymard.com/blog/ecommerce-checkout-usability (`research`)
- W3C WCAG 2.2 AA (forms, targets, auth): https://www.w3.org/TR/WCAG22/ (`standard`)
