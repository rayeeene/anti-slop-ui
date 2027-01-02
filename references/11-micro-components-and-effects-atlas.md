# 11 - Micro-Components, Effects Atlas, Brand Marks & Style Diversity

Load this reference when crafting atomic UI controls, interactive overlays, subtle animations, original SVG brand marks, or when breaking out of repetitive visual templates. All dimensions are **options and house preferences** unless explicitly linked to a W3C or OSS source.

---

## 1. Buttons & Micro-Actions

- **Core Variants:** Primary, Secondary, Ghost, Outline, Destructive, Split Button (primary action + chevron dropdown with independent accessible name and menu keyboard contract), Toggle/Segmented Pill, and Async Morph Button (`Idle -> Locked-Width Spinner -> Checkmark -> Undo` announcing state via `aria-live="polite"`).
- **Target Size (`24px` AA vs `44px` Advisory):**
  - **WCAG 2.5.8 AA minimum:** `24x24` CSS px (with inline, essential, user-agent, and 24px non-intersecting spacing exceptions).
  - **Advisory / WCAG 2.5.5 AAA:** `44x44` CSS px expanded hit area on touch and mobile controls. Never report a `24-43px` control as an AA failure.
- **Icon-Only Buttons:** Mandatory `aria-label` (or visually hidden text) plus delayed tooltip on hover/focus (`Esc` dismissible).
- **Hold-to-Confirm:** Provide a keyboard-operable button or standard confirmation dialog alternative so single-action and reduced-motion users are never locked out.
- **Copy-to-Clipboard Morph:** Swap icon with subtle `opacity + scale(0.85 -> 1)` in `150ms` (instant under reduced motion) and announce `Copied to clipboard`.
- **shadcn/ui `transition-all` Note:** Verified `2026-12-30`: `shadcn/ui` v4 `button.tsx` base classes include `transition-all`. Either patch it to `transition-[color,background-color,border-color,box-shadow,transform]` or explicitly document a library-primitive exemption via `// antislop-ignore-next-line transition-all -- vendored shadcn primitive`.

---

## 2. Dropdowns, Menus, Popovers, Selects & Comboboxes

Choose the right primitive and role before styling:
- **Action Menu / Context Menu:** `role="menu"` / `menuitem`, arrow-key roving focus, typeahead, `Esc` closes and returns focus.
- **Select / Searchable Combobox / Multi-Select:** `role="listbox"` / `combobox`, keyboard arrow navigation, `Home`/`End`, clear accessible label.
- **Popover / HoverCard:** Non-modal anchored panel; never trap keyboard focus; always provide a focus/click alternative to pointer hover (WCAG 1.4.13).

**Interaction Physics (`house preference` matching Radix / Base UI conventions):**
- Open on `mousedown` where fast pointer feel helps, **while keeping `click`, `Enter`/`Space`, `ArrowDown`, and touch working identically**.
- Origin-aware entrance starting at `scale(0.95)` (`150ms cubic-bezier(0.23, 1, 0.32, 1)` open, `100-120ms` close), `sideOffset: 6-8px`, collision flipping inside viewport.
- Never start tooltips/popovers at `scale(0)` (looks detached and sluggish).
- Use safe-triangle submenu grace geometry so diagonal pointer movement does not prematurely close child menus.
- Instant `0ms` item highlight fill on hover/keyboard active state; destructive actions separated by a `1px` divider at the bottom.

---

## 3. Form Micro-Controls

- **Switch / Toggle:** `36-40px x 20-22px` visual track with `>= 24px` interactive hit area (`44px` advisory on mobile), `role="switch"`, `aria-checked`, thumb slide `150ms`, non-color on/off cue (position + optional label).
- **Checkbox / Radio:** Include indeterminate (`-`) state for parent checkboxes; subtle SVG stroke-dashoffset check (`160ms`, instant under reduced motion); group radios in `<fieldset>` + `<legend>`.
- **Range Slider:** Live `tabular-nums` value readout during drag and keyboard arrow stepping; visible `:focus-visible` ring.
- **Date Picker / Range Calendar:** `7`-column `tabular-nums` grid, muted outside-month days, arrow-key grid navigation, clear start/end/in-range contrast.
- **OTP / 2FA Input:** Per-digit accessible labels, auto-advance, `Backspace` retreat, full-string paste support, `autocomplete="one-time-code"`.
- **Password Input:** Explicit show/hide eye toggle (`aria-pressed`), `autocomplete="current-password"` / `"new-password"`, quiet strength feedback. Never block pasting (WCAG 3.3.8).

---

## 4. Navigation Micro-Chrome & Feedback

- **Sliding Active Indicator:** Constant `font-weight: 500` across tabs (prevents width jitter); instant swap under `prefers-reduced-motion`.
- **Tooltips:** `700ms` initial delay / `300ms` skip delay across adjacent icons (Radix Tooltip defaults, verified `2026-12-30`), dismissible via `Esc`, focusable trigger parity.
- **Breadcrumbs, Pagination, Badges, Progress & Toasts:** Middle ellipsis on long breadcrumbs inside `<nav aria-label="Breadcrumb">`; `aria-current="page"` on active pagination button; non-clickable badges must not look like buttons; progress uses `role="progressbar"` with `aria-valuenow/min/max`; toast stack follows Sonner defaults (`356px`, max `3` visible, `45px` swipe threshold, `Undo` action, `aria-live="polite"`).

---

## 5. Micro-Animations, Layout-Animation Exception & Micro-Slop Ban

- **Tactile Press Detent:** `active:scale(0.97)` (`70ms`).
- **Directional Arrow Nudge:** `translateX(3px)` (`120ms`) on link/CTA hover and `:focus-visible` only (never lift the whole card).
- **NumberFlow / Digit Roll:** Vertically clipped `tabular-nums` roll; instant swap under reduced motion.
- **Specular Rim & Hairline Elevation:** `inset 0 1px 0 rgba(255,255,255,0.12)` + `0 0 0 1px` hairline ring; "borders that hide" on hover/focus parity.
- **Restrained Spotlight / Border Beam:** Max `1` focal container per view, low alpha (`<= 0.14` surface), gated behind `@media (hover: hover) and (pointer: fine)` and disabled under reduced motion.
- **Layout-Animation Exception (`grid-template-rows` / `grid-template-columns`):** Accordions animating `grid-template-rows: 0fr -> 1fr` (`260ms cubic-bezier(0.22, 1, 0.36, 1)`) trigger layout recalculation and are NOT compositor-only. Use them ONLY for isolated low-frequency disclosures with `prefers-reduced-motion` fallback (or opt into progressive `interpolate-size: allow-keywords`, Baseline **limited**).
- **Skeleton Shimmer:** Low-contrast directional sweep (`1.6-1.8s linear`) matching final box geometry (`0` CLS), static under reduced motion.
- **Micro-Slop Ban:** No bouncy `scale(1.15)` hover icons, no rainbow neon borders, no infinite pulsing CTAs, no `scale(0)` tooltips, no bold-on-hover tabs, no unguarded hover states on touch devices, no body-text emoji, no gradient-text headings, no blurred multi-hue blobs, no fake proof/scarcity.

### 5.5 Complete AI-Slop Anti-Pattern Catalog (Slop -> Fix)

Cross-checked against leading open-source anti-slop skills and design-engineering audits (`unslop`, `impeccable`, `frontend-design`):

| # | AI-Slop Tell | Why It Screams "Vibecoded" | Exact Fix |
| :--- | :--- | :--- | :--- |
| 1 | **Hero Eyebrow Pill** | Rounded capsule floating right above `<h1>` (`• New 2.0`, `• Introducing X`) | Remove it, or use quiet plain text only when announcing real news |
| 2 | **Pill Spam** | Every count, tag, meta string, and input wrapped in `rounded-full` | Use quiet `tabular-nums` mono text or small keycaps; reserve pills for interactive chips/CTAs |
| 3 | **Side-Stripe & Nested Cards** | `border-l-4 border-indigo-500` cards or rounded cards nested inside rounded cards | Single-level surface step + uniform quiet `1px` hairline (`6-10%` ink opacity) |
| 4 | **Colored Neon Glows & Glass Slop** | `shadow-[0_0_24px_rgba(139,92,246,0.5)]` or `backdrop-blur` on every card | Remove colored glows; use crisp neutral contact shadows and translucent alpha floors only on real overlays |
| 5 | **Decorative Motion Loops** | `animate-pulse`, `animate-ping`, `animate-bounce` on static badges/dots | Static indicators; reserve pulse strictly for genuine loading skeletons or real-time streams |
| 6 | **Copy Slop** | `Welcome back, Name!`, `!` in headings/buttons, `"Search anything..."`, `PRO / New` sparkles | Plain context titles (`October 2026`), calm punctuation, concise labels (`Search`) |
| 7 | **Cookie-Cutter Card Grids** | 3 identical equal-width boxes with icon + bold title + 1-line blurb, KPI sparkline filler | Vary grid proportions; stat cards show figure + label + baseline (`+12% vs last month`) |
| 8 | **Type Bloat** | Weights `800-900`, wide-tracked ALL-CAPS labels (`NAVIGATION`), negative tracking on `<= 13px` | Use `400-600` weight, sentence case, `0` to `+0.02em` tracking on small text |
| 9 | **Sparkle / Gradient-Tile Logos** | Purple rounded square with a star/sparkle icon + gradient wordmark | Flat monochrome geometric mark (`currentColor`) + solid display wordmark |
| 10 | **Swap-Name Template Test** | Swap the brand name and the entire page still fits a random competitor | Tie headline nouns, primary visual, and signature detail strictly to the product's world |

---

## 6. Original SVG Brand-Mark & Wordmark Hygiene

Avoid generic AI-generated icons (random sparkle stars, purple hexagons, plain concentric circle-dots, or tilted stock triangles). When a project needs a simple placeholder or starter mark:
1. **Product-Grounded Geometry:** Derive 2-3 clean geometric primitives from the product's actual domain function (grid, node, aperture, waveform, fold, column) rather than abstract tech clichés.
2. **Integer `viewBox` & Crisp Strokes:** Author on a clean integer square (`viewBox="0 0 24 24"` or `0 0 32 32`), consistent stroke weight or solid fill, zero embedded raster images, zero messy float coordinates.
3. **Single-Color `currentColor` Polarity:** Ensure the mark reads cleanly in pure monochrome on both light and dark surfaces before adding any accent.
4. **48 / 24 / 16px Legibility Check:** Verify silhouette clarity at favicon scale (`16px`). Cut any tiny interior lines that blur into mud below `24px`.
5. **Wordmark Discipline:** Pair with tight-tracked display/grotesk/serif text set with deliberate optical spacing; keep brand mark and wordmark vertically optically centered.

---

## 7. Style Diversity Matrix (Avoid Same-Face Templates)

Surface grain, floating pill navs, and dark architectural bentos are **optional choices**, never defaults. Vary style families intentionally across projects:

| Style Family | Surface & Texture | Button Chrome | Nav & Footer | Best Fit |
| :--- | :--- | :--- | :--- | :--- |
| **Flat Architectural Paper** | Matte `#FAF9F5` / `#FFFFFF`, `0` grain, `1px` rules | Crisp `4px` solid ink or accent | `56px` hairline topbar + compact colophon | Editorial, SaaS docs, legal, fintech |
| **Tactile Daylight** | Warm linen/stone, soft contact shadow, `0` dark slabs | `8px` warm solid pill, tactile detent | Transparent-to-solid bar + calm 3-col footer | Hardware, consumer, studios |
| **Crisp DevTool Utility** | Cool neutral light or `#0D1014`, `0` blur blobs | `6px` crisp bordered + subtle top bevel | `48-56px` sticky bar + `Cmd+K` + hairline grid footer | CLIs, APIs, observability, devtools |
| **Swiss Stark Grid** | Matte stark white/charcoal, `0-2px` sharp corners | `0-2px` rectangular high-contrast | Fixed micro edge bar + enclosed table footer | Research, typography, architecture |
| **Atmospheric Monolith** | Polarity flip + optional `96x96` static grain | Rounded pill (`999px`) | Floating pill nav + monumental footer | Select `Experience` launch flagships |

---

## Visual Appendix

- **Local MIT Manifest:** `references/screenshots/INDEX.json` (gallery: `references/screenshots/index.html`)
- **Visual Anchors (`captureRequired`):** `https://base-ui.com/` and `https://component.gallery/` (run `node scripts/capture-refs.mjs --refs 11-micro-components-and-effects --out references/screenshots` locally when auditing atomic control chrome).
- **Observe:** tactile surface states, concentric radii, focus rings, and zero-CLS tab switching.

## Sources & Method

Access date: `2026-12-30`.

- W3C WCAG 2.2 Target Size Minimum (2.5.8) & Content on Hover or Focus (1.4.13): https://www.w3.org/TR/WCAG22/ (`standard`)
- Radix UI Primitives (Tooltip default delays 700/300ms): https://github.com/radix-ui/primitives (`measured`, 2026-12-30)
- Base UI Components: https://base-ui.com/ (`observed snapshot`, 2026-12-30)
- React Aria (Adobe): https://react-spectrum.adobe.com/react-aria/ (`observed snapshot`, 2026-12-30)
- Sonner source constants: https://github.com/emilkowalski/sonner (`measured`, 2026-12-30)
- shadcn/ui v4 `button.tsx` (`transition-all` conflict verified): https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/button.tsx (`measured`, 2026-12-30)
- Rauno Freiberg Interface Guidelines: https://interfaces.rauno.me/ (`observed snapshot`, 2026-12-30)
- Emil Kowalski Design Engineering: https://emilkowal.ski/ (`observed snapshot`, 2026-12-30)
- Component Gallery: https://component.gallery/ (`observed snapshot`, 2026-12-30)
