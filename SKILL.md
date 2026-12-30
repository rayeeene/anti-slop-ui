---
name: anti-slop-ui
description: Transforms vibecoded, AI-generated web interfaces into crisp, distinctive, zero-CLS production UIs with measurable engineering craft. Runs a 2-phase workflow (Audit + 5-line Creative Direction + Pause, then 9 sequential craft passes) backed by an executable Playwright DOM/CSS linter scoring desktop and mobile out of 100. Use whenever the user asks to run anti-slop-ui, anti-slop, unslop, polish, redesign, audit, or eliminate AI slop in React, Tailwind, HTML/CSS, SaaS dashboards, or landing pages (purple blobs, gradient text, emoji labels, card hover lift, transition: all, pure #000/#fff halation, uneven spacing, or broken mobile layouts).
license: MIT
---

# `anti-slop-ui`

Vibecoded UI fails in predictable ways: every surface glows, every label wears an emoji, spacing drifts off grid, cards bounce on hover, and hype copy shouts. Removing slop alone only lands you on the next sterile template. `anti-slop-ui` enforces empirical engineering physics AND derives a distinct, product-authentic creative direction for every screen.

## Core Philosophy

1. **Quiet Chrome + 1 to 2 Living Moments:** Keep `95%+` of the interface calm, hairline-ruled, and neutral. Concentrate color, depth, texture, and motion into 1 or 2 memorable product moments.
2. **Anti-Same-Face Rule:** Universal physics (4px grid, concentric radii, contrast floors, two-speed hover, 8 states, zero-CLS, form hygiene) never change. Surface tint, typeface pairing, and accent volt ALWAYS come from the product's domain below.
3. **Verify Real Pixels, Never Guess:** Run `scripts/audit-slop.mjs` on desktop (`1440x900`) and mobile (`390x844`) after every rebuild. Never ship blind.

## Domain-to-Direction Matrix

Pick the row closest to the product's real world (never recycle one default palette across unrelated apps):

| Domain | Neutral Ramp (Base / Surface / Ink) | Accent Volt | Type Pairing | Primary Signature |
| :--- | :--- | :--- | :--- | :--- |
| **DevTool Dark** | `#0C0D0F` / `#14161A` / `#F2F4F7` | `#5E6AD2` or `#FF5A1F` | `Geist` + `Geist Mono` | Keycaps, live terminal stream |
| **Editorial Light** | `#FAF9F5` / `#F2F0E8` / `#191815` | `#9E3318` or `#1B4D3E` | `Newsreader` + `Inter` + `IBM Plex Mono` | Hairline rules, index numerals |
| **Fintech / Utility** | `#FAFBF9` / `#F2F4F2` / `#111412` | `#0F4C3A` or `#1D4ED8` | `Inter` + `IBM Plex Mono` (`tabular-nums`) | Dense ledger, reconciliation pill |
| **Creative Studio** | `#F7F7F4` / `#EFECE4` / `#14120B` | `#C86A28` (single warm volt) | `Inter Tight` + `IBM Plex Mono` | Architectural plate, subtle grain |
| **Consumer Warm** | `#FDFBF7` / `#F4EFE6` / `#1F1B16` | `#B84A32` or `#2F6F4E` | `Plus Jakarta Sans` + `DM Mono` | Tactile flat-lay, warm hairline |

---

## 2-Phase Workflow

### Phase 1: Audit, Creative Direction & Pause

1. **Inspect what users see:** Locate source files. If the screen runs locally or is a standalone HTML file, run:
   ```bash
   node scripts/audit-slop.mjs <url-or-file>
   ```
2. **Triage honestly:**
   - **Heavy slop** (`<= 65/100` or widespread color, type, spacing, motion, and copy violations): run all 9 passes in Phase 2.
   - **Light slop** (`66-89/100`): polish mode. Keep existing brand identity, fix only flagged violations.
   - **Already craft** (`>= 90/100`): say so plainly, suggest 2 to 3 micro-refinements at most, and stop.
3. **Write the 5-line Direction** derived strictly from the product (ban filler words: *clean, modern, sleek, minimal, premium*):
   - **Product:** 1 plain sentence (what it does, for whom).
   - **Character:** 2 to 3 concrete words (e.g., `exact, dry, ledger-calm`).
   - **World / Material:** physical realm setting neutral tint and surface feel.
   - **Living Moments (1 to 2):** exact elements carrying richness (e.g., live filterable table, monochrome chart, grounded photo plate).
   - **Signature (1):** one subtle detail unique to this product (e.g., settlement status dot, keycaps, monospace reference ID).
4. **Pause for confirmation:** Show the baseline audit scorecard and 5-line Direction to the user and wait before editing. Skip the pause ONLY when the user explicitly told you to execute immediately.

### Phase 2: 9 Sequential Craft Passes

Finish each pass across the entire screen before moving to the next:

1. **Spacing & Grid:** Snap all padding, gaps, margins, and control heights to the `4px/8px` grid; enforce `outer pad >= inner pad`. Load [references/01-empirical-laws-and-layout.md](./references/01-empirical-laws-and-layout.md).
2. **Color & Surfaces:** Apply 3-tier semantic tokens (`<5%` tinted neutrals + 1 accent volt), kill pure `#000000` / `#FFFFFF` halation, hue gradients, neon glows, and muddy drop shadows; add `1px` hairlines and multi-layer shadows / dark top rim highlights. Load [references/02-color-surfaces-and-type.md](./references/02-color-surfaces-and-type.md).
3. **Icons:** Replace every decorative emoji on headings, buttons, or labels with inline SVG line icons from one set (`16-18px`, `~1px` effective rendered stroke, inheriting text role color).
4. **Copy:** Strip exclamation marks, greetings, em-dash spam, literal `->` (use inline SVG arrow), hype words (`supercharge`, `unlock`, `seamless`, `next-gen`, `elevate`, `revolutionize`, `game-changer`, `ai-powered`), and unverified claims (`10x faster`, `10,000+ teams`). Write plain, specific headlines with no trailing periods on short strings.
5. **Typography:** Lock fluid `clamp()` display-to-micro scale, inverse `em` tracking (`-0.04em` display -> `0em` body -> `+0.08em` micro), `tabular-nums` on every metric/table, `text-wrap: balance` (`h1-h3`) / `pretty` (`p`), and `>= 16px` mobile inputs.
6. **Layout & Hierarchy:** Keep section order intact while fixing rhythm. Prefer `35/50` peeking product hero, asymmetric split, or monumental hairline band over centered stacked card templates. Cap rounded `32-44px` panels and polarity flips (`<= 2` per page).
7. **Component Details & SaaS UX:** Enforce concentric border radii (`R_inner = max(0, R_outer - pad - border)`), aligned heights (`32/36-40/44-48px`), constant font-weight segmented tabs, zero-zebra sticky-header tables, 8 interactive states, `>= 44x44px` mobile hit targets, 4 mutually exclusive resilience states, and Baymard single-column forms. Load [references/03-components-and-saas-ux.md](./references/03-components-and-saas-ux.md).
8. **Visuals & Media:** Capture real UI at `2x` (`2880x1800`) lossless PNG; never AI-generate UI chrome, charts, text, or headshots. Ground any editorial plates on real surfaces with directional light and micro-grain. Guard WebGL loops with `DPR <= 2`, `30fps` throttle, and `IntersectionObserver` pause. Load [references/05-media-webgl-and-imagery.md](./references/05-media-webgl-and-imagery.md).
9. **Motion & Scroll Physics:** Delete `transition: all`, card hover lifts (`dY = 0px`), single-image hover zoom (`scale: 1`), and below-fold `whileInView` fade-up spam. Use two-speed hover (`0ms` rows/chrome vs `150-200ms` CTAs + `active:scale(0.97)`), `scrollbar-gutter: stable`, GPU-only `transform`/`opacity`/`clip-path`, and full `prefers-reduced-motion` fallbacks. Load [references/04-motion-and-micro-physics.md](./references/04-motion-and-micro-physics.md).

---

## Mandatory Playwright Linter Loop

After Pass 9, run the executable linter:

```bash
node scripts/audit-slop.mjs <url-or-file> --screenshot demo-after.png
```

Pass criteria (do NOT report done until every box clears):
- **Slop Score `>= 92/100`** (zero `FAIL` checks).
- **`0px` horizontal overflow** on both `1440x900` desktop and `390x844` mobile.
- **`0` console errors, `0` uncaught page errors, `0` broken images.**
- Visually inspect the captured screenshot (desktop + mobile if changed) before delivering a concise report of the Direction, changes per pass, and exact before/after scorecard.

---

## Reference Router (Load ONLY What the Task Needs)

| File | Load ONLY When... |
| :--- | :--- |
| [references/01-empirical-laws-and-layout.md](./references/01-empirical-laws-and-layout.md) | Restructuring hero geometry, section cadence, grids, footers, app shells, or Z-layers |
| [references/02-color-surfaces-and-type.md](./references/02-color-surfaces-and-type.md) | Designing tokens, dark/light contrast, shadows, glass floors, fluid type, or kinetic text |
| [references/03-components-and-saas-ux.md](./references/03-components-and-saas-ux.md) | Building buttons, tabs, tables, charts, forms, modals, toasts, pricing, empty states, or search |
| [references/04-motion-and-micro-physics.md](./references/04-motion-and-micro-physics.md) | Tuning hover latency, Lenis/scroll runways, drawers, toasts, tooltips, or reduced-motion |
| [references/05-media-webgl-and-imagery.md](./references/05-media-webgl-and-imagery.md) | Capturing screenshots, writing editorial image prompts, grading grain/duotone, or building WebGL |
