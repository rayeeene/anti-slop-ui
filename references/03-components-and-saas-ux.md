# Components, Tables, Forms, Overlays & Empirical SaaS UX

Load this file when building or auditing buttons, segmented tabs, cards, dense tables, charts, forms, modals, toasts, pricing pages, empty states, onboarding, or search.

> **Component Sourcing Rule:** Hand-craft product-defining components (hero specimens, tables, accordions, segmented switches, cards, nav chrome) directly from the exact geometry and motion math below. For complex accessible primitives (dialogs, popovers, comboboxes, drawers, toasts, command palettes, menus), reuse existing repo libraries or vetted 100% free MIT/Apache OSS (`Radix UI`, `Base UI`, `shadcn/ui`, `React Aria`, `Ariakit`, `Sonner`, `Vaul`, `cmdk`) restyled strictly to the chosen Archetype tokens. Never recommend paid UI kits. See the full matrix in [06-flagship-studio-craft.md](./06-flagship-studio-craft.md).

## 1. Concentric Border-Radius Math

Nested rounded corners must share one center point: `R_inner = max(0px, R_outer - padding - borderWidth)`. Never reuse equal radii on parent and child when `padding > 0`.

| Outer `R_outer` | Padding `P` | Required Inner `R_inner` | Typical Use |
| :--- | :--- | :--- | :--- |
| `24px` | `8-12px` | `16-12px` | Hero showcase bezel + `2x` media frame |
| `20px` | `8px` | `12px` | Outer device/ledger housing + crisp inner sheet |
| `16px` | `6px` | `10px` | Checkout/metric card + bottom rail |
| `14px` | `4-6px` | `10-8px` | Dropdown/popover shell + active row |
| `10px` | `3px` | `7px` | Segmented control track + sliding thumb |
| `9999px` | `3-4px` | `9999px` | Pill dock / marketing pill CTA |

```css
.outer-frame { --pad: 8px; --r-inner: 12px; padding: var(--pad); border-radius: calc(var(--r-inner) + var(--pad)); }
.inner-sheet { border-radius: var(--r-inner); }
```
Couple button radius smoothly to height: `calc(8px * (1 + (h/26 - 1) * 0.35))` (`4-6px` dense, `6-8px` standard, `10-12px` large; reserve `9999px` for pill CTAs and filter chips).

## 2. Buttons, Optical Trim & Control Specs

Align button and input heights identically on the `4px` grid (`horizontal:vertical` padding `2:1` to `2.5:1`).

| Token | Height | Padding (X x Y) | Icon | Icon Gap | Radius | Font |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `btn-xs` | `28px` | `8-10px x 4px` | `14px` | `4px` | `6px` or pill | `12px / 500`, `tabular-nums` |
| `btn-sm` | `32px` | `10-12px x 6px` | `14px` | `6px` | `6-8px` | `13px / 500` |
| `btn-md` | `36-40px` | `14-16px x 8px` | `16px` | `8px` | `6-10px` | `14px / 500` |
| `btn-lg` | `44-48px` | `18-24px x 12px` | `18px` | `8px` | `8-12px` or pill | `14-16px / 500` |

- **Optical icon compensation:** Shave `2-4px` off the icon side (`padding-left: 12px; padding-right: 16px` for a leading icon). Target `~1px` effective rendered SVG stroke.
- **In-place async & destructive morphs:** Lock button width (`grid-area: 1 / 1` stacked labels) + `aria-busy="true"` during submit. Replace modal delete confirmations with an inline horizontal morphing pill (`Delete? | Cancel | Confirm` + 4s `Undo`).
- **Control selection thresholds:**
  - `<5` options -> **Segmented control** (never dropdown)
  - `5-15` fixed -> **Select**
  - `>15` -> **Searchable combobox**
  - Multiple -> **Multi-select + removable chips**
  - Async server -> **Autocomplete**
- **Segmented tabs:** Track `height: 36px` (`32px` compact), `padding: 3px`, `border-radius: 10px`. Active thumb `height: 30px`, concentric `7px`, `transform 260ms cubic-bezier(0.22, 1, 0.36, 1)`. **Keep `font-weight` constant (`500`) across active/inactive states** so widths never shift.
- **Floating pill dock:** Height `44-48px`, `padding: 4px`, items `36px` tall (`0 12-14px`), `4-5` concise single-word links max.
- **`shadcn/ui` v4 baseline constants:** `Button` (`xs: h-6`, `sm: h-8`, `default: h-9`, `lg: h-10`), `TabsList` (`h-9 p-[3px] rounded-lg`), `TableHead` (`h-10 px-2`), `CommandList` (`max-h-[300px]`), `Sheet` (`max-w-sm` `384px`, `duration-500` open / `duration-300` close). Use `data-slot` contracts for composite overrides.

## 3. Overlay Escalation Ladder

Always choose the quietest pattern that solves the task:
1. **Shared Tooltip:** Single persistent capsule gliding horizontally across toolbar icons (`700ms` open / `300ms` skip delay on standalone Radix tooltips; dismissible per WCAG 1.4.13).
2. **Popover:** Trigger-anchored filters/pickers (`modal=false`, outside-click/`Esc`, never nest popovers).
3. **Collapsing Toast Stack:** `356px` wide, max `3` visible, `4000ms` lifetime, `Undo` support, swipe `>=45px` or `v > 0.11`. Front card `scale(1)`; trailing cards peek at `scale(0.95)` / `scale(0.90)`.
4. **Banner:** Persistent page-level outage/billing strip until resolved.
5. **Drawer / Sheet:** Side panel (`384px` desktop) keeping parent table visible; asymmetric `500ms` open / `300ms` close.
6. **Modal:** `400px` confirm, `560-640px` form, `768-900px` wizard; `12-20px` radius, `24px` X pad, focus trap + `Esc`, close target `>= 44x44px` hit area on mobile.
7. **Destructive Confirm Dialog:** Permanent actions only; name exact object + specific verb (`"Delete invoice"`, never `"OK"`).

## 4. The 8-State Interactive Matrix & Hit-Target Expansion

Every interactive control must explicitly define all 8 states:
1. **`default`:** Clear affordance distinct from static badges; borders/icons `>= 3:1`, labels `>= 4.5:1`.
2. **`hover`:** Wrapped in `@media (hover: hover)` only; preserve `>= 3:1` contrast.
3. **`focus-visible`:** Keyboard-only `>= 2px` ring + `2px` offset (`box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--ring)`), never suppressed with bare `outline: none`.
4. **`active`:** Tactile press (`scale(0.97)`, `70-100ms`) on pointer down and `Enter`/`Space`.
5. **`disabled`:** Reduced contrast + `cursor: not-allowed` (use `aria-disabled="true"` + tooltip when explaining why).
6. **`loading`:** Locked width, inline spinner/skeleton, `aria-busy="true"`.
7. **`error`:** Never color alone: `>= 3:1` red border + icon + inline fix bound via `aria-describedby` + `aria-invalid="true"`.
8. **`empty`:** Format hint on inputs; concise explanation + 1 verb CTA on views/tables.

Hit targets: `>= 24x24px` WCAG AA minimum; `>= 44x44px` touch/icon baseline via pseudo-element expansion (`.icon-btn::before { content: ""; position: absolute; inset: -10px; }`).

## 5. Dense Hairline Tables, Interactive Showcases & Monochrome Charts

- **Zero-zebra B2B tables:** Drop zebra striping and vertical dividers. Use `1px` horizontal hairlines, `40-48px` sticky `<thead>` (`position: sticky; top: 0`), `52-60px` body rows, fixed sort column widths, two-line stacked identity cells, right-aligned `tabular-nums` numbers, `text-overflow: ellipsis` + tooltip, and row action icons fading `45% -> 100%` on `:hover`/`:focus-within`.
- **35/65 zero-CLS interactive showcase:** Left rail stacks 3-4 hairline rows expanding via `grid-template-rows: 0fr -> 1fr` (`280ms`, deliberate layout-animation exception; disable under `prefers-reduced-motion: reduce`); right stage locks `min-height: 360px` (`0px` CLS) with live input -> status capsule -> output artifact. Add an inline `Preview | Code` toggle with zero route jump.
- **Single-KPI card:** 1 muted label, 1 bold `tabular-nums` figure, 1 comparison baseline (`+12% vs last month`, never bare `+12%!`), 3 hairline breakdown rows (`count` + signed `delta` right-aligned). **Zero decorative sparklines, mini-bars, or icons added just to fill empty space.**
- **No Pill Spam & Quiet Meta:** Never wrap every count, category, status, or timestamp in glowing `rounded-full` pills. Use quiet `tabular-nums` monospace text or plain `6px` chips; reserve full pills for interactive toggles, filters, or primary CTAs when the Theme calls for them.
- **No Side-Stripe or Nested Cards:** Ban `border-l-4` colored accent stripes on cards and ban card-inside-card nesting. Group content with spacing and single `1px` hairlines (`6-10%` ink opacity).
- **Minimalist charts:** Strip outer boxes and vertical spines; keep `6-12%` horizontal guides, sparse endpoint ticks, `1px` ink line + 1 accent dot, vertical hover crosshair + compact `tabular-nums` readout.

## 6. Latency Thresholds, 4-State Resilience & Baymard Forms

- **NN/g latency thresholds:** `<= 100ms` instant (no spinner); `100-400ms` delay spinners `200-400ms`; `1-10s` layout-matched skeletons; `> 10s` determinate `%` + ETA + cancel.
- **4 mutually exclusive states:** (1) Initial fetch -> Skeleton (0 CLS); (2) Action -> Locked-width button spinner; (3) 0 records -> Actionable Empty State; (4) Failure -> Error Banner + Retry.
- **Baymard web forms:** Single column (only exceptions: `City / State / ZIP`, `MM/YY + CVV`). Permanent labels `4-8px` above inputs; placeholders for format hints only; mark both `*` required and `(optional)`; size inputs to expected length. Validate on `blur`/submit (never mid-keystroke), clear errors live on fix, accept messy formats silently, preserve valid input, auto-focus first error.

## 7. Empirical SaaS UX Benchmarks (Pricing, Empty States, Onboarding, Search)

- **Pricing & cancellation (164 paywalls):** `<= 4` tiers/interval (`65%` show Free beside paid); honest annual savings (`17-30%`, median `30%`) broken down monthly + `"billed annually"`; highlight `1` recommended tier; print `"$0 due today"` + exact charge date on trials (`14 days` median). Cancel flows skip blocking exit surveys, print exact access end date, and use explicit labels (`"Keep renewal on"` vs. `"Cancel renewal"`).
- **Empty states (124 apps):** First-use: ~4-word title, ~15 words total (never `"Oops"`), faint preview + `1` verb CTA. Filtered-empty: echo active filters, state hidden count, and offer 1-click `"Clear Filters"`.
- **Onboarding (63 flows):** Skip welcome carousels; offer SSO, show step progress, drop directly into a real workspace with sample data and a skippable checklist (pre-seed Step 1). Coach marks: non-dimming pinned tips (~8 words, `>= 24x24px` close, `3-4` steps max).
- **Search & filters (observed pattern summary):** Median `5` autocomplete suggestions, typed group headings with counts, bold the **untyped completion suffix**. Present filters inline or in side panels with live apply counts (`"Show 4 items"`), never blocking mobile bottom sheets.

## Sources & Method

Access date: `2026-12-30`. Numeric ranges in Section 7 are **observed snapshot / house preference** guidance unless explicitly linked to a primary study.

- NN/g Response Times (0.1s / 1.0s / 10s limits): https://www.nngroup.com/articles/response-times-3-important-limits/ (`research`)
- Baymard Institute Form UX Research: https://baymard.com/blog/ecommerce-checkout-usability (`research`)
- Pixlpin pattern library (paywalls, empty states, onboarding, search): https://pixlpin.com/ (`observed snapshot`, 2026-12-30)
- `shadcn/ui` v4 `button.tsx` (`transition-all` base class note; patch to explicit properties or exempt): https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/button.tsx (`measured`, 2026-12-30)
