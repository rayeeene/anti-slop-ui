---
name: anti-slop-ui
description: Transforms vibecoded, AI-generated web interfaces into crisp, distinctive, zero-CLS production UIs with measurable engineering craft. Encodes the Nolan Method (study canon, lock grounded physics, mutate 1-2 product-native signatures) with two craft modes (Mode A Calm Precision SaaS/Utility UI and Mode B Cinematic 3-Act Flagships with Cinema Engine ES modules/GLSL shaders), brownfield Tailwind/shadcn safety, live URL Design DNA extraction (extract-dna.mjs), FFmpeg media prep (prep-media.mjs), live scroll FPS profiling (profile-motion.mjs), and Playwright DOM/CSS linter v2 (audit-slop.mjs). Use whenever the user asks to run anti-slop-ui, anti-slop, unslop, polish, redesign, audit, or eliminate AI slop in React, Next.js, Vue, Svelte, Tailwind, or HTML/CSS.
license: MIT
---

# `anti-slop-ui`

Generic cleanup only gets you to the next sterile template. `anti-slop-ui` bridges the gap to **two distinct peaks of craft**: **Mode A (Calm Precision Utility UI/UX)** where every spacing ratio, contrast rung, and `0ms` hover feels effortless, and **Mode B (Cinematic 3-Act Flagship Sites)** directed like a film with practical-effects honesty and one unforgettable interactive centerpiece.

## Core Philosophy: The Nolan Method

1. **Study the Canon, Mutate the Signature:** Measure proven structures first (`scripts/extract-dna.mjs <url>` or our empirical benchmarks). Lock the grounded physics, then **mutate 1 to 2 structural details** native to the product's world. Never clone a reference verbatim.
2. **Practical Effects Over Cheap CGI:** Reject neon glow blobs, fake 3D chrome, and gratuitous `whileInView` bounce spam. Anchor visuals in real `2x` UI captures, deterministic surface grain, restrained directional light, and at most 1 bounded interactive centerpiece.
3. **Anti-Same-Face Rule:** Universal physics (`4px/8px` grid, concentric radii, WCAG 2.2 / APCA contrast, two-speed hover, 8 states, zero-CLS) never change. Surface tint, type pairing, and accent volt ALWAYS come from the product's domain below.

## Two-Mode Selector

- **Mode A (Calm Precision UI/UX):** SaaS apps, dashboards, fintech tools, devtools, docs. Zero spectacle bloat, native 1:1 scroll, `0ms` instant list/row hover, `150-200ms` CTA deceleration, strict `4px/8px` density.
- **Mode B (Cinematic Flagship):** Creative studios, product launches, editorial brands. 3-Act film pacing (Opening Frame, Dark/Light Polarity Shift + Interactive Specimen, Monumental Afterimage), `1-2` polarity flips max, `1` bounded interactive centerpiece. Load [references/06-flagship-studio-craft.md](./references/06-flagship-studio-craft.md) and, when building scroll-directed scenes or shaders, [references/07-cinema-studio-engine.md](./references/07-cinema-studio-engine.md) + [templates/README.md](./templates/README.md).

## Domain-to-Direction Matrix

| Domain | Neutral Ramp (Base / Surface / Ink) | Accent Volt | Type Pairing | Signature |
| :--- | :--- | :--- | :--- | :--- |
| **DevTool Dark** | `#0C0D0F` / `#14161A` / `#F2F4F7` | `#5E6AD2` or `#FF5A1F` | `Geist` + `Geist Mono` | Keycaps, terminal stream |
| **Editorial Light** | `#FAF9F5` / `#F2F0E8` / `#191815` | `#9E3318` or `#1B4D3E` | `Newsreader` + `Inter` + `IBM Plex Mono` | Hairlines, index numerals |
| **Fintech / Utility** | `#F4F4F0` / `#ECECE6` / `#111618` | `#0F6B54` or `#1D4ED8` | `Inter` + `IBM Plex Mono` (`tabular-nums`) | Ledger, settlement pill |
| **Creative Studio** | `#F6F6F3` / `#ECEAE3` / `#141412` | `#C86A28` (single volt) | `Inter Tight` + `IBM Plex Mono` | Grounded plate, static grain |
| **Consumer Warm** | `#FDFBF7` / `#F4EFE6` / `#1F1B16` | `#B84A32` or `#2F6F4E` | `Plus Jakarta Sans` + `DM Mono` | Tactile flat-lay, warm rule |

## Build vs. Open-Source Component Rule

- **Bespoke craft from `references/`:** Hand-craft product-defining components (hero specimens, tables, accordions, segmented switches, cards, nav chrome, canvases) using the exact spacing, radius, and motion math in `references/`.
- **Vetted free open-source primitives (MIT/Apache only):** For complex accessible primitives (dialogs, popovers, comboboxes, drawers, toasts, command palettes, menus), prefer what is already in the stack or lightweight OSS (`Radix UI`, `Base UI`, `shadcn/ui`, `React Aria`, `Ariakit`, `Sonner`, `Vaul`, `cmdk`), restyled strictly to the chosen Archetype's semantic tokens. Never ship unstyled defaults and never recommend paid UI kits.

## Brownfield / Existing Repo Safety Protocol

When working inside an existing codebase:
- **Detect first:** Check framework (Next.js/React/Vue/Svelte), Tailwind version (v3 vs v4), existing CSS variables/tokens, and component primitives (shadcn/Radix).
- **Map, do not clobber:** Apply `anti-slop-ui` rules onto the repo's existing token names and component layers. Never overwrite working business logic, routes, API calls, or data hooks.
- **Zero bloat:** Add zero unnecessary npm dependencies. Keep diffs surgical and reversible.

---

## 2-Phase Workflow

### Phase 1: Audit, Optional DNA Extraction, Direction & Pause

1. **Audit baseline:** Run the executable Playwright linter on desktop (`1440x900`) and mobile (`390x844`):
   ```bash
   node scripts/audit-slop.mjs <url-or-file>
   ```
2. **Optional Reference DNA (Nolan Method):** When the user shares a reference URL or wants gallery-grade benchmarking, extract its live physics before designing:
   ```bash
   node scripts/extract-dna.mjs <reference-url> --out dna.json
   ```
3. **Triage honestly:**
   - **Heavy slop (`<= 65/100`):** Run all 9 passes below.
   - **Light slop (`66-91/100`):** Polish mode; preserve brand identity and fix only flagged violations.
   - **Already craft (`>= 92/100`):** Report plainly, suggest 2-3 micro-refinements, and stop.
4. **Pick 1 Archetype + Lock Mode (`A` or `B`) + 5-Line Direction + Exclusions** (ban filler words: *clean, modern, sleek, minimal, premium*):
   - **Archetype (choose 1 of 6, never mix all):** `(1)` Warm Editorial / Serif Magazine, `(2)` Crisp DevTool / Terminal Bento, `(3)` Tactile Daylight / Hardware, `(4)` Swiss Typographic / Stark 0-4px Grid, `(5)` Product-First Peeking SaaS, `(6)` Dark Architectural Monolith.
   - **Product:** 1 plain sentence (what it does, for whom).
   - **Character:** 2-3 concrete words (e.g., `exact, dry, ledger-calm`).
   - **World / Material:** physical realm setting neutral tint and surface feel.
   - **Living Moments (1-2 max):** exact elements carrying richness (**max 1-2 signature craft motifs per site; never stack all 6**).
   - **Signature (1):** one subtle detail unique to this product (e.g., settlement dot, keycaps, index numeral).
   - **Explicit Exclusions (`>= 3` required):** list at least 3 signature patterns you will **NOT** use on this site (e.g., `No floating pill nav, no dark polarity flip, no + corner ticks, no cropped mega-footer`).
   - **Scroll-Beat Storyboard (Mode B only):** Write a 4-beat numeric sheet (`0%-18%` Opening Frame, `18%-45%` Act I->II Handoff, `45%-78%` Pinned Focal Stage, `78%-100%` Index & Afterimage) before coding HTML/CSS/shaders. See [references/07-cinema-studio-engine.md](./references/07-cinema-studio-engine.md).
5. **Pause for confirmation:** Present the baseline scorecard, Archetype, Mode, Direction, and Exclusions before editing. Skip the wait ONLY when explicitly told to proceed immediately.

### Phase 2: 9 Sequential Craft Passes

1. **Spacing & Grid:** Snap padding, gaps, margins, and heights to `4px/8px`; enforce `outer pad >= inner pad`. Load [references/01-empirical-laws-and-layout.md](./references/01-empirical-laws-and-layout.md).
2. **Color & Surfaces:** Apply 3-tier semantic tokens (`<5%` tinted neutrals + 1 volt accent), kill `#000/#fff` halation, hue gradients, neon glows, and muddy shadows; add `1px` hairlines and rim-lit multi-layer shadows. Load [references/02-color-surfaces-and-type.md](./references/02-color-surfaces-and-type.md).
3. **Icons:** Replace decorative emojis on headings, buttons, or labels with inline SVG icons (`16-18px`, `~1px` effective stroke, inheriting text color).
4. **Copy:** Strip exclamation marks, greetings, em-dash spam, literal `->` (use inline SVG arrow), hype words (`supercharge`, `unlock`, `seamless`, `next-gen`, `elevate`, `revolutionize`, `game-changer`, `ai-powered`), and unverified claims.
5. **Typography:** Lock fluid `clamp()` scale, inverse `em` tracking (`-0.04em` display -> `0em` body -> `+0.08em` micro), `tabular-nums`, `text-wrap: balance/pretty`, single `<h1>`, no skipped heading levels, and `>= 16px` mobile inputs.
6. **Layout & Hierarchy:** Keep section order intact while fixing rhythm. Cap rounded `32-44px` panels and polarity flips (`<= 2` per page). On Mode B, direct Act I -> II -> III pacing.
7. **Components, A11y & SaaS UX:** Concentric radii (`R_inner = max(0, R_outer - pad - border)`), aligned heights (`32/36-40/44-48px`), constant-weight segmented tabs, zero-zebra sticky tables, semantic `<button>`/`<a>` roles + accessible names, 8 states, `>= 44x44px` mobile targets, and Baymard single-column forms. Load [references/03-components-and-saas-ux.md](./references/03-components-and-saas-ux.md).
8. **Visuals & Media:** Capture real UI at `2x` (`2880x1800`) lossless PNG; never AI-generate UI chrome, charts, text, or headshots. For scroll-scrubbed sequences or hero loops, run `node scripts/prep-media.mjs <input.mp4> --mode <sequence|web-video>`. Ground editorial plates with directional light and static `96x96` surface grain. Cap Canvas/WebGL DPR (`2` mobile / `1.5` desktop) with `IntersectionObserver` pause. Load [references/05-media-webgl-and-imagery.md](./references/05-media-webgl-and-imagery.md).
9. **Motion & Scroll Physics:** Delete `transition: all`, card hover lifts (`dY = 0px`), single-image hover zoom (`scale: 1`), and below-fold `whileInView` fade-up spam. Use two-speed hover (`0ms` rows vs `150-200ms` CTAs + `active:scale(0.97)`), `scrollbar-gutter: stable`, GPU-only transforms, and `prefers-reduced-motion` fallbacks. Load [references/04-motion-and-micro-physics.md](./references/04-motion-and-micro-physics.md).

---

## Mandatory Playwright Linter Loop (v2)

After Pass 9, run:

```bash
node scripts/audit-slop.mjs <url-or-file> --fold after-fold.png --mobile-shot after-mobile.png
node scripts/profile-motion.mjs <url-or-file>   # Mode B or animated builds
```

Pass criteria before reporting done:
- **Slop Score `>= 95/100`** (zero `FAIL` checks).
- **`0px` horizontal overflow** on both `1440x900` desktop and `390x844` mobile.
- **`0` WCAG 2.2 contrast fails, `0` console/image errors, valid heading ladder, and crisp Retina canvases.**
- **Motion check (Mode B / animated):** `CLS <= 0.05`, `0` blank canvases, smooth scroll FPS.
- Visually inspect captured screenshots before delivering the final report.

---

## Reference Router (Load ONLY What the Task Needs)

| File | Load ONLY When... |
| :--- | :--- |
| [references/01-empirical-laws-and-layout.md](./references/01-empirical-laws-and-layout.md) | Restructuring hero geometry, section cadence, grids, footers, app shells, or Z-layers |
| [references/02-color-surfaces-and-type.md](./references/02-color-surfaces-and-type.md) | Designing tokens, OKLCH contrast, shadows, glass floors, fluid type, or modern CSS baseline |
| [references/03-components-and-saas-ux.md](./references/03-components-and-saas-ux.md) | Building buttons, tabs, tables, charts, forms, modals, toasts, pricing, or empty states |
| [references/04-motion-and-micro-physics.md](./references/04-motion-and-micro-physics.md) | Tuning hover latency, Lenis/scroll runways, drawers, toasts, tooltips, or reduced-motion |
| [references/05-media-webgl-and-imagery.md](./references/05-media-webgl-and-imagery.md) | Capturing screenshots, writing photo prompts, grading grain/duotone, or building WebGL |
| [references/06-flagship-studio-craft.md](./references/06-flagship-studio-craft.md) | Directing **Mode B** flagships, Nolan mutations, static grain, dither canvases, or monumental footers |
| [references/07-cinema-studio-engine.md](./references/07-cinema-studio-engine.md) | **Mode B** scroll-beat storyboards, frame-sequence scrubbing, GLSL shaders, SplitText, or inertia drag |
| [references/08-pixlpin-section-patterns.md](./references/08-pixlpin-section-patterns.md) | Structuring heroes, features/workflows, testimonials, footers, navbars/mega-menus, bento grids, pricing, FAQs, or CTAs |
| [references/09-app-dashboard-and-shop-patterns.md](./references/09-app-dashboard-and-shop-patterns.md) | Building SaaS dashboards, tables, command bars, e-commerce catalogs/PDPs/carts/checkouts, auth, onboarding, or empty states |
| [templates/README.md](./templates/README.md) | Copying zero-dependency ES modules (`templates/modules/`) or GLSL shaders (`templates/shaders/`) for Mode B |
