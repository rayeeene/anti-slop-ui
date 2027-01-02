# 08 - Curated Website Patterns: Heroes, Features, Bento, Pricing, FAQ, Testimonials, Nav & Footers

Load this reference when structuring marketing or editorial page sections. Rules distilled from 36 audited live design patterns (56 total across `08` and `09`).

> **Anti-Clone Rule:** Never stack every dramatic motif on one page. Pick **1 pattern per section** that matches your chosen Archetype from `references/06-flagship-studio-craft.md`.

---

## 1. Heroes (4 Patterns)

- **H1 - Editorial Full-Bleed Atmospheric:** `100vh` photographic canvas with top-down scrim gradient (`#0E2C47` or dusk charcoal). Place centered editorial serif headline (`48-56px`, mixing upright + italic weight contrast) inside the quiet upper sky third (`35-40%` from top) so subjects stay clear in the bottom third. Pair with 2-line muted subcopy (`14-15px`, `max-w: 460px`) and 1 translucent glass pill CTA (`1px solid rgba(255,255,255,0.28)`).
- **H2 - Peeking SaaS Window:** Light canvas (`#F8F8F7`), two-tone display weighting (`#8A8A8E` lead line + `#111111` punchline) OR asymmetric `60/40` serif-left / eyebrow+subcopy+dark-CTA-right above a `1080-1160px` framed app window (`12-16px` radius, `1px` inner border, soft ambient shadow) peeking at `y = 65%` with the lower `35-45%` extending below the fold.
- **H3 - Inset High-Chroma Hero Card + Tabular KPI Rail:** Dark `#111111` outer shell wrapping an inset `16px`-radius chromatic card (`48px` internal pad), centered `52-56px` `-0.03em` headline, white pill CTA with embedded dark arrow chip, and a 4-column tabular proof strip (`40-44px` figures + `11px` labels) pinned to the card bottom above a monochrome logo row (`opacity: 0.55`). Collapses to `2x2` on mobile.
- **H4 - E-Commerce Campaign Banner:** Slim 2-tier utility + main header (`~88px` combined) above a full-bleed `16:9` / `~620px` lifestyle banner using condensed uppercase display type (`48-64px`, `line-height: 0.95`, tight tracking) anchored to the quietest bottom-left quadrant with a single high-contrast solid pill CTA.

---

## 2. Features, How It Works & Comparison Matrices (4 Patterns)

- **FW1 - Interactive Matrix + Overlapping Detail Card:** On a warm off-white page (`#F3F2EE`), dock a 2-tab pill bar flush on a `#0D0D0D` `16px`-radius container. Left `~48%`: `2x4` `1px #222222` mono-uppercase grid where ONLY the active cell flips to solid `#F5F4F0` with inline SVG arrow. Right `~52%`: overlapping light detail card (`01 / Title`, diagram, concise body). Collapses to an accordion on mobile.
- **FW2 - Role-Tabbed Enterprise Split:** Top `60/40` intro (`40-44px` serif headline left, body + sharp dark CTA right), full-width 4-tab persona bar with `1px #E5E5E5` base rule and `2px` accent bottom underline, over a `62/38` diagram-to-3-stacked-benefit-cards split.
- **FW3 - Workspace Preview + 3-Step Track:** Pair a `40/60` headline-to-live-workspace split (including a realistic multi-select action toolbar) above a `3-col` numbered `01/02/03` strip with subtle `1px` grid framing. On light stone canvases (`#F6F5F1`), layer frosted dark-glass UI cards (`backdrop-filter: blur`, `rgba(20,20,20,0.65)`) over `16:10` imagery inside `1px` enclosed columns.
- **FW4 - Feature Comparison Matrix:** Sticky/clean header row + `10` rows (`44-48px` height, `1px #F0F0F2` dividers, `13px` cells). Enclose ONLY the recommended center tier in a full-height `16px`-radius vertical card with solid `#111111` CTA while keeping outer columns borderless.

---

## 3. Headers, Navigation & Mega-Menus (4 Patterns)

- **N1 - Single-Shell Morphing Floating Pill:** `44-56px` height, `4-5` single-line links (`14-20px` gap), detached `16-24px` from top edge. On open, morph the pill itself into one continuous dropdown/3-column mega-menu (`16-24px` shared radius, `1px` internal row hairlines, bottom utility strip) rather than spawning a detached popover box.
- **N2 - Two-Step Compressed Studio Menu:** Collapse initial footprint to `[ Menu | Emblem | Log in + Primary CTA ]`, then expand into a structured 3-column directory divided by `1px` horizontal row hairlines and a bottom icon row inside one framed container.
- **N3 - Specular `1-2px` Border Restraint:** Confine metallic/chrome/glass bevel highlights strictly to the outer `1-2px` border stroke and emblem ring. Keep inner `13-14px` `font-weight: 500` navigation text flat and high-contrast.
- **N4 - Docs & App Sidebar Rail:** Fixed `240-260px` left rail with split `Brand | Docs` header, top-level horizontal mode tabs marked by a crisp `2px` solid accent bottom underline, `11px` uppercase tracked (`+0.08em`) group labels, `16px` monochrome line icons, subtle active pill fill, and right-aligned disclosure chevrons.

---

## 4. Bento Grids & Feature Layouts (4 Patterns)

- **B1 - Asymmetric Multi-Row Rhythm + 1 Anchor Card:** Vary row spans (`2:1` -> `1:1:1` -> `3+1` or `2-over-3`, `12-16px` gutter). Inside a light 5-6 card bento, invert **exactly 1 card** to solid charcoal/dark ink to break visual monotony.
- **B2 - Tray-Nested Light Bento:** Soft outer tray (`#F4F4F5` or `#F2F0E8`, `1px` subtle border) wrapping crisp `#FFFFFF` inner UI widgets (`8-12px` concentric radius). Embed real micro-affordances: live toggles, keyboard shortcut keycap strips, or `44-64px` `tabular-nums` stat callouts.
- **B3 - Flush `0px`-Gap Hairline Telemetry Grid:** Flush `2-over-3` grid with `0px` gap separated strictly by `1px` shared internal hairlines (`#1F1F23`), zero drop shadows.
- **B4 - Editorial Serif + Monochrome Wireframe Bento:** Pair `18-22px` serif card headings with ultra-clean monochrome SVG UI wireframes on matte dark cards (`#111111`) and localized single-edge lighting. Keep descriptions to `<= 2` tight lines (`14px` muted).

---

## 5. Pricing, FAQ Accordions & Pre-Footer CTAs

### Pricing (3 Patterns)
1. **Interactive Volume Slider + Hairline Table:** Continuous volume slider above a zero-zebra `1px`-hairline comparison table with `tabular-nums` monospace ticks. Zero gradient card bloat.
2. **Surface-Inversion 3-Tier Contrast:** Encode tier intent through surface polarity (light card vs. matte charcoal card vs. 1 restrained accent card) instead of "Most Popular" ribbons on identical boxes.
3. **Corner-Reticle Editorial Table:** `1px` architectural corner L-brackets on outer vertices, generous whitespace, `tabular-nums` pricing figures, and tracked mono tier metadata.

### FAQ / Accordions (3 Patterns)
1. **Luminance-Separated Pill Rows (Light):** Warm off-white canvas (`#F7F7F4`) with `5-7` crisp `#FFFFFF` rounded rows (`16px` radius, `12px` vertical gap, `0` borders), soft muted `+` triggers rotating `45deg`, animated via `grid-template-rows: 0fr -> 1fr`.
2. **Dark Hairline Stack + Localized Active Tint:** Bracketed `[FAQ]` mono kicker above stacked `1px`-bordered dark rows (`#0B0C10`). Only the single expanded row receives a localized top-edge tint and chevron flip.
3. **Unified Grouped Container:** One rounded container holding `5` hairline-divided rows (left `16px` monochrome line icon + right `+` trigger).

### Pre-Footer CTAs (2 Patterns)
1. **Bridge Card or Split Banner:** Elevated rounded CTA card overlapping/preceding the footer OR a horizontal split bar (headline + 1 accent phrase left, `<= 2` CTAs right) sharing the footer's continuous background.
2. **Editorial Media Frame + Flush Grid:** Full-bleed photographic/editorial plate with crisp mono eyebrow, left-aligned 2-line display headline, and a single underlined outbound text CTA pinned bottom-right, sitting flush atop a `1px`-hairline footer grid.

> **Cohesive Finale Rule:** Never float an orphan dark CTA card over empty light paper above a tiny disconnected white footer. Merge Pre-Footer + Footer onto one continuous full-bleed floor or match the chosen Footer archetype below (see `references/06-flagship-studio-craft.md`, Section 2.5).

---

## 6. Testimonials & Social Proof (2 Patterns)

- **T1 - Draggable Horizontal Carousel + Rating Anchor:** Pin a `1:1` summary card (`5.0` at `56px` bold + review count) at index `0` beside `~460px` white `16px`-radius quote cards (`28px` padding, `1px #EAEAEA` border). Bold 1-2 key phrases per quote for instant scanning and add a right edge-fade peek.
- **T2 - Dark Staggered Masonry Proof:** `#111113` `20px`-radius container with `4` staggered columns (`16px` gap, `1px rgba(255,255,255,0.08)` borders). Render ONLY the 1-sentence core claim in `#F4F4F5` and dim supporting context to `#71717A` so every card scans like a headline (`1-2` cols on mobile).

---

## 7. Footers (6 Archetype-Matched Patterns)

| ID | Pattern | Structure & Geometry | Best Archetypes |
| :--- | :--- | :--- | :--- |
| **F1** | **Asymmetric `1:3` / `1:4` Directory + Watermark** | Brand mark + short tagline or newsletter pinned left (`25-35%`), `3-4` compact link columns (`4-6` links/col) pushed right, **`120-160px` (`~30%`) quiet vertical pause**, `1px` utility baseline (copyright left, legal + `|` + monochrome icons right), optional bottom-cropped `5-15%` opacity or stroke-outlined watermark (`-0.04em` to `-0.05em`). | Dark Architectural Monolith, Mode B Launch |
| **F2** | **Enclosed Swiss `1px` Hairline Table Grid** | Full-bleed `1px` horizontal and vertical hairlines (`rgba(255,255,255,0.08-0.14)` on dark, `#E5E5E5` on light). Top equal-width `1fr` bordered social icon cells (or bottom outbound link cells with inline SVG arrows) framing a left-rail address/status block + `3` enclosed link columns. | Swiss Typographic, Crisp DevTool |
| **F3** | **Scenic / Engraving Floor Transition** | Seamless vertical top fade (`linear-gradient` from canvas ink into monochrome engraving, misty horizon, or architectural plate). Position `4-5` link columns inside open sky negative space with `0` card borders. | Creative Studio, Editorial Brand |
| **F4** | **Unified 3-Tier CTA-to-Footer Stack** | Elevated pre-footer CTA -> `1px` hairline-split directory + flush rectangular newsletter input + square arrow submit button -> fading oversized watermark + operational status dot (`All systems operational`). | Product-First SaaS, Dark Monolith |
| **F5** | **Bracketed Mono & Masked Curtain Reveal** | Mode B Studio only: bracketed monospace utility links (`[ About ]`, `[ Work ]`) paired with oversized dark footer typography masking an organic texture on `@media (hover: hover) and (pointer: fine)`. | Mode B Creative Studio |
| **F6** | **Compact Editorial Colophon** | `316-390px` height, `0` watermark, `1px` top border, `2-3` tight columns, `13-14px` muted links shifting to full ink at `0ms` hover, at most `1` subtle inline `New` micro-pill. | Warm Editorial, Tactile Daylight |

---

## 8. Universal Anti-Slop Guardrails Across Sections

1. **Hairlines Over Shadows:** Replace `shadow-lg` floating boxes with shared `1px` structural hairlines, corner reticles, and subtle surface luminance shifts (`#FFFFFF` on `#F7F7F4`, `#14161A` on `#0C0D0F`).
2. **One Localized Light Seam:** Restrict any glass refraction beam, edge tint, or radial glow to **one** seam or active row, never smeared across every card and button.
3. **25-35% Quiet Space:** Footers, heroes, and editorial bentos preserve generous negative space rather than packing every cell edge to edge.
4. **Concise Micro-UI Fidelity:** Use real interactive affordances (keycaps, status dots, `tabular-nums`, inline SVG arrows) with `<= 2` lines of copy per card and `0ms` utility link hover vs. `180-240ms` CTA deceleration.

## Visual Appendix

- **Local MIT Manifest:** `references/screenshots/INDEX.json` (gallery: `references/screenshots/index.html`)
- **Visual Anchor (`demo/after.html`):** Shipped 2x section screenshots covering `nav`, `hero`, `features`/`showcase`, `pricing`, and `footer` (`0-after/fold.png`, `0-after/full.png`, `0-after/nav.png`, section crops, `0-after/footer.png`).
- **External Anchor (`captureRequired`):** `https://pixlpin.com/` (third-party content not redistributed; run `node scripts/capture-refs.mjs https://pixlpin.com/ --out references/screenshots --mobile` for on-demand local inspection).
- **Observe:** hairline borders over heavy shadows, consistent `1px` cell rhythm, and section polarity continuity.

## Sources & Method

Access date: `2026-12-30`. All patterns in this file are `observed snapshot` / `house preference` options inspired by live entries, not universal mandates.

- Pixlpin inspiration library: https://pixlpin.com/ (`observed snapshot`, 2026-12-30)
- Honesty & testimonial rules: see `references/12-trust-a11y-and-legal-gates.md` (FTC 16 CFR Part 465). Never ship invented logos, ratings, or quotes.
