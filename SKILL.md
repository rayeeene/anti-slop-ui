---
name: anti-slop-ui
description: Evidence-backed web UI/UX engineering skill with 4 contextual modes (Operate, Persuade, Read, Experience), 6 surgical sub-commands (audit, polish, bolder, quieter, harden, distill), DESIGN.md memory, a zero-dep static linter (lint-static.mjs), Playwright + axe-core v3 auditor (audit-slop.mjs) with 6 hard gates (honesty, accessibility, contrast, reflow, runtime, content), lab motion/INP profiler (profile-motion.mjs), Design DNA token extractor (extract-dna.mjs), and FFmpeg media prep (prep-media.mjs). Use whenever the user asks to run anti-slop-ui, anti-slop, unslop, polish, redesign, audit, harden, or improve UI in React, Next.js, Vue, Svelte, Tailwind, or HTML/CSS.
license: MIT
---

# `anti-slop-ui`

An open-source UI/UX engineering workflow pairing honest hard gates (proof, accessibility, contrast, reflow, runtime, content) with calibrated visual-craft guidance. Automated tools catch only a subset of issues; manual keyboard, screen-reader, visual, and factual claim reviews remain mandatory.

## 4 Contextual Modes

- **`Operate`** (SaaS apps, dashboards, settings, AI workspaces, data tables): Calm density, `0ms` list hover, zero spectacle.
- **`Persuade`** (Landing pages, pricing, e-commerce): Clear hierarchy, peeking real product proof, conversion ergonomics. Every factual claim must be sourced or marked fictional.
- **`Read`** (Docs, blogs, changelogs, research): `65ch` measure, skip links, typography-led calm.
- **`Experience`** (Studios, launch flagships, showcases): 3-Act film pacing, Scroll-Beat Storyboard, Nolan Mutation Method (study canon, mutate 1-2 product-native signatures), max 1-2 motifs. Scroll-budget checks apply here only.

### Anti-Wireframe Floor & Anti-Single-Studio-Clone Law (`Persuade` & `Experience` Modes)

Clean hygiene is the floor, never the ceiling. Equally important: **never default to one recurring dark-monolith formula** (dark obsidian + warm cream + `36px` rounded polarity slabs + italic serif H1 accent + `96x96` grain + floating pill nav + 3D/Bayer/ASCII canvas + cropped monumental dark wordmark). Polarity flips, `36px` shoulders, grain, italic serif accents, 3D/ASCII canvases, pill navs, and monumental wordmarks are **strictly optional archetype choices**, never universal defaults. Enforce:
1. **Archetype-Native Typography:** Follow the picked Theme's `fontPair` and voice (grotesk + mono, editorial serif + sans, stark neo-grotesk poster, or technical monospace). Do NOT inject italic serif accent words into every H1; if used at all on an editorial theme, cap at `<= 1-2` moments per page.
2. **Spatial Scale & Polarity Discipline:** Use generous `120px-160px` desktop section padding and `1280-1360px` inner grids. Keep single-polarity themes (`alabaster-devtool`, `botanical-daylight`, `warm-editorial-linen`, `swiss-ochre-grid`, `hardware-glass-atelier`, `high-contrast-poster`, `nordic-slate-ledger`, `tactile-ceramic`) cleanly single-polarity. Only when a picked theme or concept explicitly uses a polarity flip or full-bleed dark finale must that band own `100vw` edge-to-edge instead of floating in wide empty side gutters.
3. **Ban Template-Section Autopilot & the "Text-Left + 3D-Right" Hero Reflex:** Never default to `50/50 Hero -> 3-card features -> 3-card pricing -> FAQ -> floating CTA`, and never default to text on the left with a spinning 3D object on the right. Match hero geometry strictly to the reference's `layout.hero.composition` or the picked `H1`-`H20` blueprint (stacked headline over full-width product showcase, centered editorial photo, stark typographic poster, exposed Swiss grid, or asymmetric split).
4. **Craft Depth, Mode-Matched Module Budget & Zero Toy-Mockup Copy:** Deliver real visual weight matching the picked Hero/Effect (real `2x` product UI, grounded photography, optical shaders, or interactive specimens, never weak 40-line throwaway boxes). Copy/import only the modules actually needed (never dump unused files): **`Operate`/`Read`: `0-1`**, **`Persuade`: `0-3`**, **`Experience`: `2-5`** choreographed modules (`0` canvas modules when a reference has `canvasCount: 0` or calm UI/photo proof fits better). **Anti-Clone != Anti-Life:** never strip smooth wheel physics (`enableWheelSmoothing: true` in `Experience`), solid-lit WebGL2 mass (`webgl-monolith.js`), grounded photography from `public/`/`images/`, sticky scroll storytelling, or crisp high-contrast brand lockups just to coast to an easy CLI pass. Never plaster amateur `"Standalone design mockup"` / `"Local form only"` banners in UI copy; satisfy `data-fictional="true"` with concise, product-grade captions (`Sample inspect`, `Demo dataset`). For standalone HTML files opened via `file://`, inline JS cleanly or serve over HTTP so `<script type="module">` never fails silently on CORS. When a 3D/point-cloud centerpiece IS chosen, use real 3D projection, directional lighting, depth sorting, and transparent alpha/radial blending (`alpha: true` or `destination-in`). Every animation must serve directed physical/optical motion, never random `fade-up` spam or 2D hops.
5. **Theme-Matched Footer Architecture:** Match the picked Footer archetype (`F1`-`F16`) and Theme polarity (compact colophon, Swiss `1px` table grid, 4-column utility directory, or full-bleed finale); never glue an orphan floating dark pre-footer box above a disconnected footer and never force a cropped dark monumental wordmark onto light, utility, or editorial sites.
6. **Real Media Discipline & Anti-Crude-SVG Rule:** Where photography, atmospheric backdrops, or real imagery belongs, never leave a dead solid-color rectangle: use image generation if available, capture real `2x` product screenshots, or source verified `HTTP 200` commercial-free photography matching the palette. Restrict inline `<svg>` strictly to simple geometric brand marks, hairlines/dividers, or tiny micro-glyphs; never hand-code complex scenes, characters, or illustrations in raw inline SVG (use `Lucide`, `Phosphor`, or `Tabler` for UI icons and real media or Canvas/WebGL modules for rich visuals).
7. **Zero Silent Font Fallbacks, Zero Dead Chrome, Non-Empty Initial HTML & Mobile Fold Ergonomics:** Verify every declared web `font-family` actually loads (`document.fonts` / valid `@import`, `<link>`, or local `@font-face`). Render meaningful initial HTML inside code blocks, tables, and visual panes so pages never appear blank before JS executes or on `file://` (never leave empty solid-color visual placeholder boxes). Every visible button, tab, toggle, or demo input must execute real choreographed state feedback (no dead `href="#"` or no-op `onClick` controls). On `390px`/`360px`/`320px`, Hero H1 and primary CTA must remain cleanly visible above the fold without an oversized canvas pushing the CTA offscreen.
8. **AI-Slop Tell Ban & Swap-Name Template Test:** Never ship competitor-flagged AI-slop tells: pill badges floating directly above `<h1>` (`• Introducing X 2.0`), decorative pill spam on counts/meta (`>= 8` non-interactive pills -> use quiet mono text or keycaps), side-stripe accent cards (`border-l-4`) or card-in-card nesting, colored neon glow `box-shadow`s or frosted glass blur spam, decorative `animate-pulse`/`ping`/`bounce`, greeting headlines (`Welcome back, Name!`) / `!` in headings & buttons / sparkle badges / `"Search anything..."` placeholders, equal 3-card feature monotony or KPI sparkline clutter, bloated `800-900` weights / wide-tracked ALL-CAPS labels / negative tracking on `<= 13px` text, or sparkle/gradient-tile logos. **Swap-Name Test:** if replacing the product name makes the hero/page fit any other SaaS, rewrite copy, visual, and signature detail until unmistakably product-specific.

## 6 Surgical Sub-Commands

- **`audit`**: Run `lint-static.mjs` + `audit-slop.mjs` (axe-core, keyboard probe, contrast, reflow, honesty) + `profile-motion.mjs` (when animated); report hard gates, soft score, evidence, and limits.
- **`polish`**: Snap spacing, concentric radii, contrast, typography, icons, and 8 interactive states.
- **`bolder`**: Lift timid pages into confident `Persuade` or `Experience` direction; never add fake proof.
- **`quieter`**: Strip noise, gradients, and motion down to calm `Operate` or `Read` precision.
- **`harden`**: Stress-test `320/360/390` reflow, text spacing, long tokens, inner clipping, keyboard focus/traps/obscured focus, dialogs, empty/error states, and real `prefers-reduced-motion` emulation.
- **`distill`**: Remove redundant wrappers, duplicate CTAs, and unnecessary chrome.

## Project Design Memory (`DESIGN.md`)

Check for a local `DESIGN.md` at session start. If absent on a redesign/new build, create one via `node scripts/extract-dna.mjs <url-or-file> --init-design DESIGN.md` (after Phase 1 approval) locking: Mode, Archetype (1 of 6), `>= 3` Explicit Exclusions, semantic tokens, **Proof & Claims Policy**, and **Accessibility Decisions**. Read it first in future sessions to avoid drift.

## Component Sourcing & Brownfield Safety

- **Brownfield:** Detect framework (React/Next/Vue/Svelte), Tailwind v3/v4, and existing tokens first. Map changes onto existing tokens; never clobber business logic or add unnecessary dependencies.
- **Bespoke vs OSS:** Hand-craft product-defining components from `references/`. For complex accessible primitives (dialogs, popovers, comboboxes, drawers, toasts), reuse free MIT/Apache libraries (`Radix UI`, `Base UI`, `shadcn/ui`, `React Aria`, `Ariakit`, `Sonner`, `Vaul`, `cmdk`). Note: `shadcn/ui` v4 `button.tsx` ships `transition-all`; patch it or exempt with reason.

## Phase 1: Baseline Audit, Proof Pass, Direction & Pause

> **GATE A - MANDATORY REFERENCE-FIRST READ, AUTONOMOUS VISION & ZERO-GUESSING:**
> - **Never write HTML/CSS/React from memory after reading only `SKILL.md`.** Open mode-matched `references/*.md` FIRST (`06`, `08`, `13`, `14` for `Persuade`/`Experience`; `09`, `10`, `11` for `Operate`/`Read`).
> - **Divergent 3-Concept Ideation & Brownfield Asset Inventory:** Never jump straight into the first safe `50/50 Hero -> 2 cards -> 3 pricing cards` layout. Before writing code, briefly sketch **3 genuinely distinct spatial hero/page concepts** (e.g., centered architectural poster monolith, asymmetric split workbench, full-bleed editorial frame) and commit to the strongest domain-native concept. On existing repos, inspect `public/`, `assets/`, or `static/` first so real brand logos and product images are never ignored.
> - **Smart Director Intake (ONLY When Prompt Is Underspecified):** If the user gives a vague prompt (e.g., `"unslop my website"`, `"make this look better"`) with NO reference URL(s), NO `DESIGN.md`, NO explicit style direction, and did NOT say `"just build / don't ask"`, act like a real Creative Director and ask **3-4 quick, easy multiple-choice questions** (always offering *"Surprise me"* to run `pick-design.mjs` with fresh random entropy, never hardcoded `--seed demo`): (1) **Mood / Surface** (daylight SaaS, warm editorial paper, deep dark precision tool, stark Swiss grid, or *Surprise me*); (2) **Hero Focus** (product UI window, bold headline + photo, interactive centerpiece, or *Surprise me*); (3) **Motion Feel** (fast crisp utility, calm editorial smooth, or expressive scroll choreography); (4) **Inspirations** (optional 1-3 URLs/names, or skip). **Skip intake immediately** when references, `DESIGN.md`, style direction, or `"proceed"` are already provided.
> - **Multi-Reference Synthesis (2+ Inspiration URLs):** When given multiple reference URLs, run `node scripts/extract-dna.mjs <url1> <url2> ... --json` to build a side-by-side synthesis matrix (nav, hero, button hover, scroll morph, dropdowns, role radii, type separation, features, footer) and explicitly state which pillar comes from each reference instead of cloning one site.
> - **Autonomous Vision Synthesis & Style-Neutral Transmutation:** For each chosen direction, invent a **Domain-Native Physical World & Visual Metaphor** and write a **3-Act Director's Shot List**. Transmute 6 neutral axes natively: (1) *Hero Focal Anchor* (peeking app window, candid editorial photo, stark typographic poster, or sculptural canvas matching the picked Hero), (2) *Interactive Proof Stage*, (3) *Section Transitions* (`1px` hairlines, whitespace rhythm, subtle surface steps, or polarity transitions matching the picked Theme), (4) *Purposeful Motion* (mode-matched speed/physics), (5) *Choreographed State Feedback*, and (6) *Theme-Matched Control Geometry* (`0px` Swiss sharp, `4-6px` devtool bevel, `10-14px` tactile hardware, or `999px` pill matching the picked Theme).
> - **Reference Fidelity Protocol (When Reference URL/Screenshot Given):** Run `node scripts/extract-dna.mjs <url> --screenshot ref-fold.png` (and `--init-design DESIGN.md` or `--tokens css`), open `ref-fold.png`, and **strictly obey** the extracted structural DNA: `layout.hero.composition`, `layout.sections.hasDarkPolarityFlip`, `layout.sections.hasRoundedSectionShoulders`, `layout.hero.hasItalicSerifInH1`, `layout.buttons.shape`, `layout.sections.cardRadius`, `layout.footer.polarity` & `hasOversizedWordmark`, `media.canvasCount`, `media.webglCount`, `media.bgPhotoCount`, `motion.smoothScroll`, and `motion.scrollAnimations.stickySectionCount`. Never inject dark polarity rooms, 3D prisms, italic serifs, `96x96` grain, or giant footer wordmarks that the reference does not use.
> - If underspecified with no reference and no `DESIGN.md` (and after intake or *"Surprise me"*), run `node scripts/pick-design.mjs --mode <mode>` (fresh random entropy, or `--css` for blueprint + tokens); never invent default Tailwind slate/indigo/purple palettes from memory. **Strictly obey the picked Theme's polarity, palette, fontPair, radius, buttonStyle, navStyle, footerStyle, Hero, Pricing, Footer, and Exclusions; never override them with a dark obsidian / warm bone / 36px-slab / italic-serif default.**
> - **Print a Reference Grounding Block before coding:** `references/*.md` files read, `public/`/`assets/` inventory (if brownfield), 3-concept pick, selected catalog/pattern IDs, 3-Act Shot List, spatial grid width (`1280-1360px` + `100vw` bands), and `>= 3` Explicit Exclusions.

1. **Run baseline checks:**
   ```bash
   node scripts/lint-static.mjs <file-or-dir> --strict
   node scripts/audit-slop.mjs <url-or-file>
   ```
   Optional reference extraction: `node scripts/extract-dna.mjs <reference-url> --tokens css`.
2. **Proof & Claims Pass (Mandatory):** Inventory every metric, percentage, customer count, logo, certification (`SOC 2`, `HIPAA`, `ISO`), award, rating, testimonial, urgency/scarcity line, and privacy claim. Source each (`data-claim-source`), mark fictional demos (`data-fictional="true"` + visible disclosure), or remove it.
3. **Triage:** Any **hard-gate failure** blocks ship regardless of score. After gates pass: `<= 65` full 9-pass rebuild, `66-94` targeted polish, `>= 95` report plainly with 2-3 optional refinements.
4. **Lock Direction + Randomizer + Anti-Clone Exclusions:** Run `node scripts/pick-design.mjs --mode <mode>` to pull a fresh, WCAG-AA-verified **Theme + Hero + 1 Living Centerpiece + Pricing + Footer + 3 Micro-Components + `>= 3` Explicit Exclusions** (or pass `--seed <name>` / `--css` for repeatable tokens) so every site feels alive and never repeats one template.
5. **Pause for confirmation** before editing unless told to proceed immediately.

## Phase 2: 9 Craft Passes

1. **Spacing & Grid:** Snap to `4px/8px`; `outer pad >= inner pad`.
2. **Color & Surfaces:** 3-tier semantic tokens, WCAG 2.2 AA contrast (`4.5:1` normal, `3:1` large `>=24px` reg or `>=18.66px` bold), zero `#000/#fff` halation.
3. **Icons & Brand Mark:** Replace UI emojis with `16-18px` inline SVGs; craft simple integer-`viewBox` `currentColor` marks legible at `16px`.
4. **Copy & Honesty:** Strip hype words, placeholder brands, and unverified claims. Keep em-dash checks opt-in (`--style`).
5. **Typography:** Fluid `clamp()` scale, `tabular-nums`, `text-wrap: balance`, single `<h1>`, `>= 16px` mobile inputs.
6. **Layout & Mode Pacing:** Vary style family from templates (grain and pill nav are optional). On `Experience`, write a 4-beat Scroll-Beat Storyboard first.
7. **Components & A11y:** Concentric radii, aligned heights, constant-weight tabs, semantic `<button>`/`<a>`, `>= 24x24` AA targets (`44x44` advisory), 8 states, Baymard forms.
8. **Media & WebGL:** Real `2x` UI captures; `scripts/prep-media.mjs` for sequences/loops; DPR cap (`2` mobile / `1.5` desktop) + `IntersectionObserver` pause.
9. **Motion & Reduced Motion:** Explicit transitions (no `transition: all` on custom controls), `dY = 0px` card hover, `0ms` list hover vs `150-200ms` CTAs, real `prefers-reduced-motion` disable (avoid blanket `0.01ms !important`).

> **PROOF-BEFORE-DONE RULE:** Never claim the UI is finished without running `node scripts/lint-static.mjs` (and `node scripts/audit-slop.mjs` whenever a URL or HTML file is available) and fixing every failing hard gate.

## Verification Gates (Mandatory Before Reporting Done)

```bash
node scripts/lint-static.mjs <file-or-dir> --strict
node scripts/audit-slop.mjs <url-or-file> --strict --screenshot after-full.png --fold after-fold.png --mobile-shot after-mobile.png
node scripts/profile-motion.mjs <url-or-file> --strict   # animated or Experience pages
```

> **GATE C - VISUAL CRITIQUE & MANDATORY SECOND-PASS CRAFT ELEVATION:** Passing CLI gates is necessary, not sufficient. Never ship Draft 1. Open `after-full.png` (`1440x900`) and `after-mobile.png` (`390x844`), compare `after-fold.png` side-by-side against `ref-fold.png` (when a reference was given), verify `document.fonts` loaded cleanly, zero blank canvases or CORS-blocked dead scripts, zero dead interactive controls (`href="#"` / no-op clicks), and that Hero H1 + primary CTA stay visible above the `390x844` fold. Run the **6-Point Visual Critique** (spatial authority, `120-160px` macro-rhythm, archetype-native type restraint, visual depth per Act, theme-matched footer cohesion, and **anti-clone fidelity** confirming zero dark-monolith bleed into the reference or picked Theme's polarity/chrome/exclusions), explicitly name the **2 weakest or most template-looking sections**, execute a **Second-Pass Craft Elevation**, and re-verify before presenting final output.

Report plainly: which **6 Hard Gates** (`honesty`, `accessibility`, `contrast`, `reflow`, `runtime`, `content`) passed/failed, soft score (`>= 95` target), 5-point visual critique notes, and which items still require **manual review** (screen readers, real-device touch, p75 field CWV, legal compliance).

## Reference Router (Load ONLY What the Task Needs)

| File | Load ONLY When... |
| :--- | :--- |
| [references/01-empirical-laws-and-layout.md](./references/01-empirical-laws-and-layout.md) | Hero geometry, grids, Z-layers, app shells |
| [references/02-color-surfaces-and-type.md](./references/02-color-surfaces-and-type.md) | Semantic tokens, WCAG vs APCA, shadows, Baseline CSS |
| [references/03-components-and-saas-ux.md](./references/03-components-and-saas-ux.md) | Buttons, tables, forms, overlays, SaaS UX benchmarks |
| [references/04-motion-and-micro-physics.md](./references/04-motion-and-micro-physics.md) | Hover latency, OSS constants, scroll, reduced motion |
| [references/05-media-webgl-and-imagery.md](./references/05-media-webgl-and-imagery.md) | `2x` screenshots, photo briefs, grain, WebGL guards |
| [references/06-flagship-studio-craft.md](./references/06-flagship-studio-craft.md) | Nolan Method, 6 archetypes, component sourcing |
| [references/07-cinema-studio-engine.md](./references/07-cinema-studio-engine.md) | `Experience` storyboards, cut grammar, image sequences |
| [references/08-pixlpin-section-patterns.md](./references/08-pixlpin-section-patterns.md) | Heroes, features, nav, bento, pricing, FAQ, footers |
| [references/09-app-dashboard-and-shop-patterns.md](./references/09-app-dashboard-and-shop-patterns.md) | Dashboards, tables, shop PLP/PDP/cart/checkout, auth |
| [references/10-modern-product-screens.md](./references/10-modern-product-screens.md) | AI chat, settings/RBAC/API keys, dropzones, docs, 404 |
| [references/11-micro-components-and-effects-atlas.md](./references/11-micro-components-and-effects-atlas.md) | Atomic controls, menus, effects, SVG marks, style diversity |
| [references/12-trust-a11y-and-legal-gates.md](./references/12-trust-a11y-and-legal-gates.md) | Proof pass, FTC/EAA, WCAG 2.2 AA matrix, scoring rubric |
| [references/13-living-effects-and-themes-catalog.md](./references/13-living-effects-and-themes-catalog.md) | 18 living/WebGL/ASCII effects, physics, 12 WCAG-AA themes |
| [references/14-pixlpin-templates-and-randomizer.md](./references/14-pixlpin-templates-and-randomizer.md) | Randomized Heroes, Pricing, Footers, Micro-UI (`pick-design`) |
| [templates/README.md](./templates/README.md) | Copying 12 zero-dep ES modules, 6 GLSL shaders, or lint hooks |
