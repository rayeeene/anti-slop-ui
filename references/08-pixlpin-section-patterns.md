# 08 - Curated Section Patterns: Footers, Navbars, Bento, Pricing, FAQ & CTAs

Load this reference when structuring page sections (footers, headers/mega-menus, bento grids, pricing, FAQs/accordions, or pre-footer CTAs). These numeric rules were distilled from 26 audited live design patterns.

> **Anti-Clone Rule:** Never stack every dramatic motif on one page. Pick **1 pattern per section** that matches your chosen Archetype from `references/06-flagship-studio-craft.md`.

---

## 1. Footers (6 Archetype-Matched Patterns)

Pick **one** footer architecture that fits the product's tone and content weight:

| ID | Pattern | Structure & Geometry | Best Archetypes |
| :--- | :--- | :--- | :--- |
| **F1** | **Asymmetric `1:3` / `1:4` Directory + Watermark** | Brand mark + short tagline or newsletter pinned left (`25-35%`), `3-4` compact link columns (`4-6` links/col) pushed right, **`120-160px` (`~30%`) quiet vertical pause**, `1px` utility baseline (copyright left, legal + `|` + monochrome icons right), optional bottom-cropped `5-15%` opacity or stroke-outlined watermark (`-0.04em` to `-0.05em`). | Dark Architectural Monolith, Mode B Launch |
| **F2** | **Enclosed Swiss `1px` Hairline Table Grid** | Full-bleed `1px` horizontal and vertical hairlines (`rgba(255,255,255,0.08-0.14)` on dark, `#E5E5E5` on light). Top equal-width `1fr` bordered social icon cells (or bottom outbound link cells with inline SVG north-east arrows) framing a left-rail address/status block + `3` enclosed link columns. | Swiss Typographic, Crisp DevTool |
| **F3** | **Scenic / Engraving Floor Transition** | Seamless vertical top fade (`linear-gradient` from canvas ink into monochrome engraving, misty horizon, or architectural plate). Position `4-5` link columns inside the open sky negative space with `0` card borders or boxes. | Creative Studio, Editorial Brand |
| **F4** | **Unified 3-Tier CTA-to-Footer Stack** | Elevated pre-footer CTA -> `1px` hairline-split directory + flush rectangular newsletter input + square arrow submit button -> fading oversized watermark + operational status dot (`All systems operational`). | Product-First SaaS, Dark Monolith |
| **F5** | **Bracketed Mono & Masked Curtain Reveal** | Mode B Studio only: bracketed monospace utility links (`[ About ]`, `[ Work ]`) paired with oversized dark footer typography that masks an organic texture on `@media (hover: hover) and (pointer: fine)`. | Mode B Creative Studio |
| **F6** | **Compact Editorial Colophon** | `316-390px` height, `0` watermark, `1px` top border, `2-3` tight columns, `13-14px` muted links shifting to full ink at `0ms` hover, at most `1` subtle inline `New` micro-pill. | Warm Editorial, Tactile Daylight |

**Footer Typographic Rules:**
- Directory links: `13-14px`, regular weight, `>= 44px` tap target height on mobile, muted contrast (`>= 4.5:1` AA).
- Watermark / Display lockup: tight tracking (`-0.04em` to `-0.05em`), `aria-hidden="true"` when purely decorative.

---

## 2. Headers, Navigation & Mega-Menus (4 Patterns)

- **N1 - Single-Shell Morphing Floating Pill:** `44-56px` height, `4-5` single-line links (`14-20px` gap), detached `16-24px` from the top edge. On open, morph the pill itself into one continuous dropdown/3-column mega-menu (`16-24px` shared radius, `1px` internal row hairlines, bottom utility strip) rather than spawning a detached popover box.
- **N2 - Two-Step Compressed Studio Menu:** Collapse initial footprint to `[ Menu | Emblem | Log in + Primary CTA ]`, then expand into a structured 3-column directory divided by `1px` horizontal row hairlines and a bottom icon row inside one framed container.
- **N3 - Specular `1-2px` Border Restraint:** Confine metallic/chrome/glass bevel highlights strictly to the outer `1-2px` border stroke and emblem ring. Keep inner `13-14px` `font-weight: 500` navigation text flat and high-contrast.
- **N4 - Docs & App Sidebar Rail:** Fixed `240-260px` left rail with split `Brand | Docs` header, top-level horizontal mode tabs marked by a crisp `2px` solid accent bottom underline, `11px` uppercase tracked (`+0.08em`) group labels, `16px` monochrome line icons, subtle active pill fill, and right-aligned disclosure chevrons.

---

## 3. Bento Grids & Feature Layouts (4 Patterns)

Never default to uniform `3x2` identical cards. Pick one structural grid:

- **B1 - Asymmetric Multi-Row Rhythm + 1 Anchor Card:** Vary row spans (`2:1` -> `1:1:1` -> `3+1` or `2-over-3`, `12-16px` gutter). Inside a light 5-6 card bento, invert **exactly 1 card** to solid charcoal/dark ink to break visual monotony.
- **B2 - Tray-Nested Light Bento:** Use a soft outer tray (`#F4F4F5` or `#F2F0E8`, `1px` subtle border) wrapping crisp `#FFFFFF` inner UI widgets (`8-12px` concentric radius). Embed real micro-affordances: live toggles, keyboard shortcut keycap strips, or `44-64px` `tabular-nums` stat callouts.
- **B3 - Flush `0px`-Gap Hairline Telemetry Grid:** For developer and monitoring tools, run a flush `2-over-3` grid with `0px` gap separated strictly by `1px` shared internal hairlines (`#1F1F23`), zero drop shadows.
- **B4 - Editorial Serif + Monochrome Wireframe Bento:** Pair `18-22px` serif card headings with ultra-clean monochrome SVG UI wireframes on matte dark cards (`#111111`) and localized single-edge lighting. Keep descriptions to `<= 2` tight lines (`14px` muted).

---

## 4. Pricing, FAQ Accordions & Pre-Footer CTAs

### Pricing (3 Patterns)
1. **Interactive Volume Slider + Hairline Table:** Pair a continuous volume slider above a zero-zebra `1px`-hairline comparison table with `tabular-nums` monospace ticks. Zero gradient card bloat.
2. **Surface-Inversion 3-Tier Contrast:** Encode tier intent directly through surface polarity (light card vs. matte charcoal card vs. 1 restrained accent card) instead of slapping a "Most Popular" ribbon on identical boxes.
3. **Corner-Reticle Editorial Table:** Use `1px` architectural corner brackets (`L`-ticks on outer vertices), generous whitespace, `tabular-nums` pricing figures, and tracked mono tier metadata.

### FAQ / Accordions (3 Patterns)
1. **Luminance-Separated Pill Rows (Light):** Warm off-white canvas (`#F7F7F4`) with `5-7` crisp `#FFFFFF` rounded rows (`16px` radius, `12px` vertical gap, `0` borders), soft muted `+` triggers rotating `45deg` on expand, animated via `grid-template-rows: 0fr -> 1fr`.
2. **Dark Hairline Stack + Localized Active Tint:** Bracketed `[FAQ]` mono kicker above stacked `1px`-bordered dark rows (`#0B0C10`). Only the single expanded row receives a localized top-edge tint and chevron flip.
3. **Unified Grouped Container:** One rounded container holding `5` hairline-divided rows (left `16px` monochrome line icon + right `+` trigger) keeping outer frame geometry calm and unified.

### Pre-Footer CTAs (2 Patterns)
1. **Bridge Card or Split Banner:** Either an elevated rounded CTA card overlapping/preceding the footer OR a bold horizontal split bar (headline + 1 accent phrase left, `<= 2` CTAs right) sharing the footer's continuous background.
2. **Editorial Media Frame + Flush Grid:** Full-bleed photographic/editorial plate with a crisp mono eyebrow, left-aligned 2-line display headline, and a single underlined outbound text CTA pinned bottom-right, sitting flush atop a `1px`-hairline footer grid.

---

## 5. Universal Anti-Slop Guardrails Across Sections

1. **Hairlines Over Shadows:** Replace `shadow-lg` floating boxes with shared `1px` structural hairlines, corner reticles, and subtle surface luminance shifts (`#FFFFFF` on `#F7F7F4`, `#14161A` on `#0C0D0F`).
2. **One Localized Light Seam:** If using a glass refraction beam, edge tint, or radial glow, restrict it to **one** seam or active row, never smeared across every card and button.
3. **25-35% Quiet Space:** Footers, hero frames, and editorial bentos preserve generous negative space rather than packing every cell edge to edge.
4. **Concise Micro-UI Fidelity:** Use real interactive affordances (keycaps, status dots, `tabular-nums`, inline SVG arrows) with `<= 2` lines of copy per card and `0ms` utility link hover vs. `180-240ms` CTA deceleration.
