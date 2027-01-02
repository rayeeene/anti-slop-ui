---
name: anti-slop-ui
description: Evidence-backed web UI/UX engineering skill with 4 contextual modes (Operate, Persuade, Read, Experience), 6 surgical sub-commands (audit, polish, bolder, quieter, harden, distill), DESIGN.md memory, visual grounding (2x section screenshots + synthesis protocol), a zero-dep static linter (lint-static.mjs), Playwright + axe-core auditor (audit-slop.mjs) with 6 fail-closed hard gates (honesty, accessibility, contrast, reflow, runtime, content), lab motion/INP profiler (profile-motion.mjs), Design DNA extractor (extract-dna.mjs), and safe FFmpeg media prep (prep-media.mjs). Use whenever the user asks to run anti-slop-ui, anti-slop, unslop, polish, redesign, audit, harden, or improve UI in React, Next.js, Vue, Svelte, Tailwind, or HTML/CSS.
license: MIT
---

# `anti-slop-ui`

An open-source UI/UX engineering workflow pairing fail-closed hard gates (proof, accessibility, contrast, reflow, runtime, content) with calibrated visual-craft guidance, 2x section-level visual grounding, and multi-reference synthesis. Automated checks catch only a subset of issues; manual keyboard, screen-reader, visual, and factual claim reviews remain mandatory.

## 4 Contextual Modes

- **`Operate`** (SaaS apps, dashboards, settings, AI workspaces, data tables): Calm density, `0ms` list hover, zero spectacle.
- **`Persuade`** (Landing pages, pricing, e-commerce): Clear hierarchy, peeking real product proof, conversion ergonomics. Every factual claim must be sourced (`data-claim-source="https://..."`) or visibly disclosed as fictional (`data-fictional="true"`).
- **`Read`** (Docs, blogs, changelogs, research): `65ch` measure, skip links, typography-led calm.
- **`Experience`** (Studios, launch flagships, showcases): 3-Act film pacing, Scroll-Beat Storyboard, Nolan Mutation Method (study canon, mutate 1-2 product-native signatures), max 1-2 motifs. Scroll-budget checks apply here only.

### Anti-Wireframe Floor & Anti-Single-Studio-Clone Law (`Persuade` & `Experience` Modes)

Clean hygiene is the floor, never the ceiling. **Never default to one recurring dark-monolith formula** (dark obsidian + warm cream + `36px` rounded polarity slabs + italic serif H1 accent + `96x96` grain + floating pill nav + 3D/Bayer/ASCII canvas + cropped monumental dark wordmark). Enforce:
1. **Archetype-Native Typography:** Follow the picked Theme's `fontPair` and voice. Cap italic serif H1 accents at `<= 1-2` moments per page (only on editorial themes).
2. **Spatial Scale & Polarity Discipline:** Use `120px-160px` desktop section padding and `1280-1360px` inner grids. Keep single-polarity themes single-polarity; only full-bleed `100vw` bands may flip polarity.
3. **Ban Template-Section Autopilot & "Text-Left / 3D-Right" Reflex:** Match hero geometry to extracted `layout.hero.composition` or the picked `H1`-`H20` blueprint.
4. **Craft Depth & Mode-Matched Module Budget:** Copy/import only needed modules: **`Operate`/`Read`: `0-1`**, **`Persuade`: `0-3`**, **`Experience`: `2-5`**. Never leave empty placeholder boxes or toy `"Standalone mockup"` banners. For standalone `file://` HTML, inline JS or serve over HTTP.
5. **Theme-Matched Footer Architecture:** Match the picked Footer (`F1`-`F16`) and Theme polarity; never glue an orphan floating dark box above a disconnected footer.
6. **Real Media & Anti-Crude-SVG:** Use `2x` product captures, generated imagery, or verified commercial-free photos. Restrict inline `<svg>` to simple brand marks, hairlines, and micro-glyphs.
7. **Zero Silent Font Fallbacks, Dead Chrome & Mobile Fold Ergonomics:** Verify `document.fonts` loaded, every interactive control works (`href="#"` banned), and Hero H1 + primary CTA stay visible above the `390x844` fold.
8. **AI-Slop Tell Ban & Swap-Name Test:** Avoid floating eyebrow pills above `<h1>`, pill spam (`>= 8` non-interactive pills), `border-l-4` side stripes, colored neon glow shadows, decorative `animate-pulse`/`ping`/`bounce`, greeting headlines / `!` in headings & buttons, bloated `800-900` weights, and sparkle-tile logos. **Swap-Name Test:** if swapping the product name fits any other SaaS, rewrite copy and visual signature.

## 6 Surgical Sub-Commands

- **`audit`**: Run `lint-static.mjs` + `audit-slop.mjs` (axe-core, keyboard/modal probe, contrast, reflow, honesty) + `profile-motion.mjs` (when animated); report hard gates, soft score, evidence, and limits.
- **`polish`**: Snap spacing, concentric radii, contrast, typography, icons, and 8 interactive states.
- **`bolder`**: Lift timid pages into confident `Persuade` or `Experience` direction; never add fake proof.
- **`quieter`**: Strip noise, gradients, and motion down to calm `Operate` or `Read` precision.
- **`harden`**: Stress-test `320/360/390` reflow, text spacing, inner clipping, keyboard/modal traps, obscured focus, and real `prefers-reduced-motion` emulation.
- **`distill`**: Remove redundant wrappers, duplicate CTAs, and unnecessary chrome.

## Project Design Memory (`DESIGN.md`)

Check for local `DESIGN.md` first. If absent on a redesign/new build, generate one via `node scripts/extract-dna.mjs <url-or-file> --shots-dir ./ref-shots --init-design DESIGN.md` locking: Mode, Archetype, `>= 3` Explicit Exclusions, **Synthesis Blueprint**, **Visual Anchors** (screenshot IDs), **Do Not Borrow**, semantic tokens, **Proof & Claims Policy**, and **Accessibility Decisions**.

## Component Sourcing & Brownfield Safety

- **Brownfield:** Detect framework, Tailwind v3/v4, and existing tokens first; map changes onto existing tokens without clobbering business logic.
- **Bespoke vs OSS:** Hand-craft product-defining components from `references/`. For complex accessible primitives (dialogs, popovers, comboboxes, drawers, toasts), reuse free MIT/Apache libraries (`Radix UI`, `Base UI`, `shadcn/ui`, `React Aria`, `Ariakit`, `Sonner`, `Vaul`, `cmdk`).

## Phase 1: Baseline Audit, Visual Grounding & Synthesis

> **GATE A - VISUAL GROUNDING, SYNTHESIS & ZERO-GUESSING (MANDATORY BEFORE CODE):**
> - **Index-Driven Retrieval:** Check [references/INDEX.json](./references/INDEX.json) and load **only `2-4` task-relevant references** (plus [references/CONTRADICTIONS.md](./references/CONTRADICTIONS.md) if co-loaded refs conflict).
> - **Divergent 3-Concept Ideation & Asset Inventory:** Sketch **3 distinct spatial hero/page concepts** and pick the strongest. On existing repos, inspect `public/`, `assets/`, or `static/` first.
> - **Smart Director Intake (ONLY When Vague):** If prompt has NO references, NO `DESIGN.md`, and NO style direction, ask **3-4 short multiple-choice questions** (always offering *"Surprise me"* via `pick-design.mjs`). Skip immediately when direction/references are provided.
> - **Single-Reference `fidelity` Mode (1 URL/file):** Run `node scripts/extract-dna.mjs <url> --shots-dir ./ref-shots --shots all --dpr 2 --shot-mobile --init-design DESIGN.md`. Open and visually inspect EVERY captured section image. Obey extracted DNA pillars unless a WCAG/hard gate overrides (record in `contradictionsResolved`).
> - **Multi-Reference `synthesis` Mode (2+ URLs/files):** Follow [references/15-reference-synthesis-and-visual-grounding.md](./references/15-reference-synthesis-and-visual-grounding.md). Capture EVERY section of every target with `extract-dna --shots-dir` (or `capture-refs.mjs`). Pick **1 Primary Spine** + **0-2 Donors**, never average conflicting tokens, build the **Borrow / Transform / Reject** matrix (`>= 1` rejection per contributor), and define **`>= 2` original signature moves** implemented in code.
> - **No Reference + No `DESIGN.md`:** Run `node scripts/pick-design.mjs --mode <mode> --css` and strictly obey its polarity, palette, fontPair, chrome, Hero, Pricing, Footer, and `>= 3` exclusions.
> - **Print Visual Grounding & Synthesis Block + Receipt before coding:** loaded refs/sections, manifest path + inspected `screenshotId`s with concrete observations, `extract-dna` anatomy used, mode (`fidelity`/`synthesis`), spine/donors, Borrow/Transform/Reject summary, 3 concepts + thesis, `>= 2` original moves, `>= 3` exclusions, and conflicts resolved. Validate receipt with `node scripts/check-grounding.mjs receipt.json`.

1. **Baseline checks:** `node scripts/lint-static.mjs <file-or-dir> --strict` and `node scripts/audit-slop.mjs <url-or-file>`.
2. **Proof & Claims Pass:** Source each factual claim (`data-claim-source="https://..."`), visibly disclose fictional demos (`data-fictional="true"` inside scope), or remove it.
3. **Triage:** Any **hard-gate failure** blocks ship regardless of score. After gates pass: `<= 65` full 9-pass rebuild, `66-94` targeted polish, `>= 95` report plainly.
4. **Pause for confirmation** before editing unless told to proceed immediately.

## Phase 2: 9 Craft Passes & Verification Gates

1. **Spacing & Grid** (`4px/8px`; `outer >= inner`). 2. **Color & Surfaces** (3-tier tokens, WCAG 2.2 AA `4.5:1`/`3:1`). 3. **Icons & Brand Mark** (`16-18px` SVGs, integer `viewBox`). 4. **Copy & Honesty** (strip hype/unverified claims; `--style` dash check opt-in). 5. **Typography** (fluid `clamp()`, `tabular-nums`, single `<h1>`, `>= 16px` mobile inputs). 6. **Layout & Mode Pacing**. 7. **Components & A11y** (concentric radii, `>= 24x24` AA targets, 8 states, Baymard forms). 8. **Media & WebGL** (`2x` captures, `prep-media.mjs` safe atomic swap, DPR cap). 9. **Motion & Reduced Motion** (explicit transitions, `dY = 0px` card hover, real `prefers-reduced-motion` stop).

```bash
node scripts/lint-static.mjs <file-or-dir> --strict
node scripts/audit-slop.mjs <url-or-file> --strict --screenshot after-full.png --fold after-fold.png --mobile-shot after-mobile.png
node scripts/profile-motion.mjs <url-or-file> --strict   # animated or Experience pages
node scripts/check-grounding.mjs receipt.json             # when reference-grounded
```

> **GATE C - VISUAL CRITIQUE & SECOND-PASS ELEVATION:** Never ship Draft 1. Open `after-full.png`, `after-fold.png`, and `after-mobile.png`, verify fonts, canvases, controls, and mobile fold ergonomics, run the **6-Point Visual Critique**, name the **2 weakest sections**, execute one elevation pass, and re-verify. Report all **6 Hard Gates**, soft score, receipt status, and items requiring **manual review** (screen readers, real-device touch, p75 field CWV, legal review).

## Reference Router ([references/INDEX.json](./references/INDEX.json) | [CONTRADICTIONS.md](./references/CONTRADICTIONS.md))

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
| [references/15-reference-synthesis-and-visual-grounding.md](./references/15-reference-synthesis-and-visual-grounding.md) | Visual grounding, section screenshots, synthesis, receipt |
| [templates/README.md](./templates/README.md) | 12 zero-dep ES modules (tested matrix), 6 GLSL shaders, hooks |
