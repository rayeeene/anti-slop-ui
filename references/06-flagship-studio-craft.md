# Flagship Studio Craft, Dual-Mode Direction & The Nolan Method

Load this file ONLY when designing or redesigning flagship landing pages, creative studios, editorial brands, or high-impact product launches (**Mode B**). For dense SaaS apps, dashboards, docs, and internal tools (**Mode A**), stay lean and rely on `01` through `04`.

## 1. Two-Mode Decision Matrix

"Not cinematic" never means sloppy. Choose the right peak of craft for the product:

| Dimension | Mode A: Calm Precision UI/UX | Mode B: Cinematic Flagship Experience |
| :--- | :--- | :--- |
| **Best for** | SaaS apps, dashboards, fintech, devtools, docs | Creative studios, product launches, editorial brands |
| **Scroll model** | Native 1:1 scroll (`0` wheel hijacking) | Native 1:1 (or optional Lenis `lerp: 0.1`, `syncTouch: false`) |
| **Pacing** | Task-first density, immediate above-the-fold tool | **3-Act film pacing** (Opening Frame, Proof & Immersion, Afterimage) |
| **Hover latency** | `0ms` instant list/row sweep; `150-200ms` CTAs | `0ms` index chrome; `180-380ms` damped editorial reveals |
| **Polarity flips** | `0` flips (consistent canvas across views) | `1-2` intentional light/dark lighting pivots max |
| **Focal centerpiece** | Live filterable table, chart, or compact KPI card | `1` bounded interactive Canvas2D / WebGL / tactile specimen |
| **Motion budget** | State feedback & micro-transitions only | Hero mount + 1 centerpiece + optional sibling-dimming index |

*Live empirical contrast (measured at `1440x900`):*
- **Mode A (`zed.dev`):** `6.7vh` compact page, `32px` buttons with `4px` radius and **`0s` transition**, `44.8px` serif H1 (`2.8x` body), OKLCH semantic tokens, `0px` desktop/mobile overflow.
- **Mode B (`daylightcomputer.com`):** `60px / 1.0` LH display H1 (`3.33x` body, `wt: 300`), 1 high-chroma amber volt, deep dark `#18190F` polarity flip + `1004px` monument footer.
- **Mode B (`craft.do`):** `66px / 1.0` LH serif H1 (`2.75x` body, `wt: 400`), `52px` fixed nav, warm bone canvas flipping to `#030302` `563px` footer with **`0` videos and `0` canvases** proving typography + polarity alone can feel cinematic.

## 2. The Nolan Mutation Protocol (4 Steps)

Like practical-effects filmmaking, flagship web craft rejects weightless CGI clichés and clones alike:

1. **Extract the Structural Canon:** Run `node scripts/extract-dna.mjs <reference-url>` (or use the Empirical 30 ratios) to measure real proportions: H1/body ratio, nav height, polarity flip count, hover latency, and footer weight. Never eyeball.
2. **Lock the Grounded Physics:** Keep proven fundamentals intact: `4px/8px` spacing grid, concentric radii, WCAG 2.2 / APCA contrast, `0px` CLS, `0px` mobile overflow, and `tabular-nums`.
3. **Mutate 1 to 2 Product-Native Signatures:** Never copy a reference's palette or layout verbatim. Mutate 1-2 structural elements so they come from the product's physical world (e.g., an ordered-dither telemetry canvas for a ledger, a live binary inspector for a font tool, a horizontal expanding accordion for a multi-product studio).
4. **Cut Every Gratuitous Effect:** Remove any glow, bounce, cursor blob, or `whileInView` fade-up that does not serve comprehension or pacing. Practical honesty beats cheap spectacle.

## 2.5 Anti-Wireframe Richness Checklist (`house preference`)

> **Anti-Single-Studio-Clone Law:** The dark-obsidian + warm-cream + `36px` rounded polarity slabs + italic serif H1 accent + `96x96` grain + 3D/Bayer canvas + cropped monumental dark wordmark combo is **ONE option (Archetype 6)**, never the universal default. Never apply dark slabs, `96x96` grain, floating pill navs, or cropped dark wordmarks onto themes that exclude them.

Passing hygiene gates alone can yield flat, timid, wireframe-looking pages or narrow centered box-in-box templates. On `Persuade` and `Experience` builds, apply these 5 archetype-neutral engineering rules before shipping:

1. **Single-Polarity Discipline First (Full-Bleed Only If Flipping):** Keep single-polarity themes (`alabaster-devtool`, `warm-editorial-linen`, `swiss-ochre-grid`, `botanical-daylight`, `hardware-glass-atelier`, `high-contrast-poster`, `nordic-slate-ledger`, `tactile-ceramic`) cleanly single-polarity using subtle surface steps and `1px` hairlines. **Only if** the chosen theme/concept explicitly uses a dark polarity flip must that band own full viewport width (`100vw` edge-to-edge) with a `1280-1360px` inner container instead of floating like a cramped dark rectangle inside wide side gutters:
```css
.band-inner { width: 100%; max-width: 1320px; margin: 0 auto; padding-inline: clamp(1.25rem, 4vw, 3rem); }
/* Optional ONLY for Archetype 6 (Dark Architectural Monolith) polarity-flip rooms: */
.band-dark {
  position: relative;
  width: 100%;
  background-color: var(--dark-bg);
  background-image: var(--surface-grain);
  background-size: 96px 96px;
  padding-block: clamp(5.5rem, 10vw, 9.5rem);
}
```
2. **Archetype-Native Typography (Optional Counterpoint Budget `<= 1-2`):** Follow the picked Theme's `fontPair` (grotesk + mono for DevTools/Swiss, serif + sans for Editorial/Botanical, stark neo-grotesk for Poster, mono + grotesk for Terminal). Do NOT inject italic serif accent words into every H1; reserve them strictly for editorial themes where they fit, capped at `<= 1-2` focal moments per page:
```css
h1, h2 { letter-spacing: -0.035em; line-height: 1.0; text-wrap: balance; }
/* Optional editorial counterpoint only (never default on DevTool/Swiss/Terminal): */
.serif-em { font-family: "Instrument Serif", "Newsreader", Georgia, serif; font-style: italic; font-weight: 400; letter-spacing: -0.015em; font-size: 1.08em; }
```
3. **Theme-Matched Footer Architecture:** Match the picked Footer archetype `F1`-`F16` from `config/design-catalog.json` and `references/08-pixlpin-section-patterns.md` (compact `320-380px` colophon, enclosed Swiss `1px` table grid, 4-column utility directory, OR full-bleed dark finale). Never glue an isolated floating dark CTA box above a tiny disconnected white footer, and never force a cropped dark monumental wordmark onto light, utility, or editorial sites.
4. **Real Depth Per Act Using the Archetype's Native Medium:** Use generous section padding (`padding-block: clamp(5.5rem, 10vw, 9.5rem);`) and give each Act real visual weight matching its archetype: layered `2x` product UI windows on SaaS/DevTools, grounded natural-light photography on Editorial/Daylight sites, exposed modular hairline grids on Swiss builds, tactile recessed `.well` hardware depth, or a volumetric Retina `2x` canvas only when the picked Living Moment calls for one:
```css
.well {
  background: var(--surface-alt);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-base, 8px);
  box-shadow: inset 0 1px 2px rgba(17, 18, 20, 0.08), 0 1px 0 rgba(255, 255, 255, 0.85);
}
```
5. **6-Point Visual Self-Critique Checklist (Post-Audit Screenshot Diff Rubric):** After `lint-static.mjs`, `audit-slop.mjs` v3, and `profile-motion.mjs` pass, inspect `after-full.png` (`1440x900`) and `after-mobile.png` (`390x844`) line by line:
| Check | Fail Signal | Required Fix |
| :--- | :--- | :--- |
| **1. Spatial Authority** | Polarity flip bands (if used) float inside wide empty side gutters | Expand full-bleed bands to `100%` viewport width with `1280-1360px` inner grid |
| **2. Macro-Rhythm** | Cramped stacked divider bands `< 72px` desktop padding | Open vertical rhythm to `clamp(5.5rem, 10vw, 9.5rem)` (`120-152px` desktop) |
| **3. Type Restraint** | Italic serif or highlight accent forced onto non-editorial headings | Match the picked Theme's `fontPair`; keep any counterpoint to `<= 1-2` moments |
| **4. Visual Depth** | Flat single-letter diagram or bare wireframe box | Ground each Act with real `2x` UI proof, natural-light photo, or picked centerpiece |
| **5. Footer Cohesion** | Orphan floating dark CTA box above a tiny disconnected footer | Match the picked Footer archetype `F1`-`F16` and Theme polarity cleanly |
| **6. Anti-Clone Fidelity** | Defaulted to dark obsidian + `36px` slabs + italic serif + grain + cropped dark wordmark despite picking another theme | Rebuild to strictly obey the picked Theme's polarity, chrome, `fontPair`, and Exclusions |

## 2.6 Autonomous Art-Director Mindset (Killing Disguised AI Slop)

Avoiding neon blobs is not enough. Sterile `1px` wireframe boxes, generic SaaS skeletons, and flat 2D placeholders are **disguised minimalist AI slop**. Act as an autonomous Art Director:

1. **Smart Director Intake vs. Autonomous Synthesis:** On vague prompts (`"unslop my website"`, `"build a landing page"`) with no reference URLs, no `DESIGN.md`, and no explicit style direction, ask **3-4 quick, easy multiple-choice questions** (Mood/Surface, Hero Focus, Motion Feel, optional Inspirations) with a *"Surprise me"* option that invokes `pick-design.mjs` using fresh random entropy (never hardcoded `--seed demo`). Skip straight to synthesis when references, `DESIGN.md`, detailed direction, or `"just build"` are given. Invent a **Domain-Native Physical World & Visual Metaphor** and write a **3-Act Director's Shot List** before writing code:
   - *Act I (Opening Frame):* Exact sculptural centerpiece, primary action well, and lighting direction.
   - *Act II (Full-Bleed Proof):* Asymmetric interactive hardware stage, atmospheric background layer, and verified data strip.
   - *Act III (Finale):* Pricing cadence + unified `100vw` floor and monumental closing wordmark.
2. **Break Template-Section Autopilot:** Never default to `50/50 Hero -> 3-card features -> 3-card pricing -> FAQ -> floating CTA -> 4-col footer`. Vary proportions deliberately (for example, `1.08fr / 0.92fr` hero workbench, `60/40` asymmetric proof split, flush `0px`-gap hairline matrix, full-bleed `100vw` atmospheric bands).
3. **Modular Craft Depth (Ban 500-Line Single-File Shortcuts):** On flagship `Persuade` and `Experience` builds, never cram the entire site and fake-3D canvas into one tiny single file. Give each visual centerpiece (3D point-cloud sculpture, WebGL shader, Bayer/pixel-art dither field, atmospheric finale floor) its own dedicated ES module (adapting `templates/modules/` and `templates/shaders/`).
4. **Directed Physical Motion Grammar:** Ban random `fade-up` spam, bounce curves, and unmotivated 2D hover hops. Restrict animation to purposeful physical/optical mechanics: damped cursor-tracked directional light (`lerp 0.06`), `C-infinity` continuous periodic drift, scroll-velocity-coupled depth, and `0ms` instant data-row highlight vs. `180ms` tactile button detent.
5. **Mandatory Draft-1-to-Draft-2 Elevation Loop:** Treat the first build that passes CLI audits as **Draft 1**, never the ship artifact. Inspect `1440x900` and `390x844` renders, name the **2 weakest or most template-looking sections**, execute real structural/lighting/depth upgrades in **Draft 2**, and re-run all 3 CLIs before reporting done.

## 2.7 Creative Reference Transmutation Playbook (All Archetypes)

Never treat "don't clone" as "ignore a reference's best ideas," and never transmute every reference into the same dark monolith. Match each pillar to the **picked Archetype and Theme polarity**:

| Pillar | Editorial / Daylight Example | DevTool / Swiss Example | Dark Cinema Example (Archetype 6 only) |
| :--- | :--- | :--- | :--- |
| **1. Hero Focal Anchor** | Natural-light editorial photo plate + calm masthead | Peeking live product window or exposed hairline grid | Unboxed 3D/shader/dither centerpiece melting into dark void |
| **2. Interactive Proof Stage** | Tabbed photo lookbook or live calculator card | Interactive table, CLI replay, or `Cmd+K` workbench | Layered desktop workbench over atmospheric framing |
| **3. Section Transitions** | Generous whitespace + subtle `1px` linen hairlines | Crisp `0-6px` hairline rules or `1px` surface steps | Full-bleed `100vw` polarity flip (optional `28-36px` shoulders) |
| **4. Motion Grammar** | Gentle calm reveals & tactile page rhythm | `0ms` instant row hover, crisp `120-180ms` state snaps | Scroll-coupled 3D camera depth & velocity parallax |
| **5. Control Geometry** | `4-10px` solid ink/terracotta/forest buttons | `0px` Swiss sharp blocks or `6px` beveled buttons | `6px` matte or `999px` pill CTAs (only when picked) |

**Unboxed 3D Rule (When 3D Is Picked):** Whenever a 3D, point-cloud, WebGL, or Bayer-dithered centerpiece IS part of the picked Hero/Effect, let it bleed organically into the surrounding canvas background (radial/alpha edge melt, zero visible outer border, zero rectangular box shadow).

**Conditional `templates/` Consumption:** Import or adapt zero-dependency modules from `templates/modules/` and `templates/shaders/` **only when the picked Living Moment calls for them** (never force `static-grain.js`, `ascii-cursor-field.js`, `dot-matrix-loader.js`, or `odometer-number.js` onto themes that exclude them).

## 2.8 Real-World Production Safeguards

Close these 4 failure modes on every production and showcase build:

1. **Divergent 3-Concept Ideation:** Before writing layout code, briefly sketch **3 genuinely different spatial architectures** (for example, centered architectural poster monolith, asymmetric split workbench, full-bleed editorial frame) and commit to the strongest domain-native concept in the Reference Grounding Block. Never reflexively emit the first safe `50/50` hero + 3-card row.
2. **Brownfield Asset Inventory, Real Media & Anti-Crude-SVG Rule:** On existing repos, inspect `public/`, `assets/`, or `static/` first so real brand marks and product images are never ignored. Where photography or atmospheric backdrops belong, never leave a dead solid-color rectangle: capture real `2x` UI screenshots, generate grounded plates, or source verified `HTTP 200` watermark-free photography (Unsplash/Pexels/Wikimedia) matching the palette. Restrict inline `<svg>` strictly to simple geometric brand marks, hairlines/dividers, and tiny micro-glyphs; never hand-code complex scenes, characters, or illustrations in raw inline SVG (use `Lucide`, `Phosphor`, or `Tabler` for UI icons and Canvas/WebGL or real media for rich scenes).
3. **True 3D Volume vs. Flat 2D Math:** When building a 3D, point-cloud, or pixel-art centerpiece, implement real 3D projection matrices or Euler rotation, directional Lambertian plus rim lighting, painter's Z-depth sorting, and radial edge melt into the canvas background. Never draw 2 flat 2D arcs inside a bordered box pretending to be 3D.
4. **Font-Load Proof (`document.fonts`), Zero Dead Chrome & Mobile Fold Ergonomics:** Verify every declared web `font-family` resolves with `status === 'loaded'` in `document.fonts` (valid `<link>`, `@import`, or local `@font-face`, zero silent Arial/Times fallback). Wire every visible button, tab, toggle, link, and form control to real choreographed state transitions (zero dead `href="#"` or no-op click handlers). On mobile (`390px`/`360px`/`320px`), clamp hero visual height (`<= 220-260px` or re-order visual below the CTA on `<= 640px`) so the Hero H1 and primary CTA sit cleanly inside the first fold.
5. **Anti-Clone != Anti-Life & No Toy-Mockup Copy:** Anti-clone guardrails prevent repeating one studio formula; they NEVER excuse stripping out living craft on flagship pages. When building `Experience` or `Persuade` flagships, use real grounded imagery, solid-lit WebGL2 depth (`templates/modules/webgl-monolith.js`), silky scroll physics where appropriate, and crisp high-contrast brand lockups. Never print amateur `"Standalone design mockup"` or `"Local form only"` banners; satisfy `data-fictional="true"` with concise product-grade captions (`Sample inspect`, `Demo dataset`).
6. **Transparent Canvas Edge-Melt & Zero-CLS Font Reservation:** Never fade a Canvas2D sculpture to a solid hex background color over textured/grained surfaces (it leaves a visible rectangle seam). Use `globalCompositeOperation = 'destination-in'` with a radial alpha mask on Canvas2D, or `alpha: true` on WebGL/WebGL2. Reserve explicit `min-height` on display `<h1>`, hero lead copy, and hydrated dynamic drawers so webfont swaps keep desktop CLS `<= 0.05`.

## 2.9 Killing the Text-Left / 3D-Right Reflex & Reference Fidelity Matrix

Never default to a 2-column hero with text on the left and a spinning 3D object on the right. Choose one of the **5 Distinct Layout Grammars** below (or follow the live reference extracted by `scripts/extract-dna.mjs <url> --screenshot ref-fold.png`):

| Layout Grammar | Hero Geometry | Polarity & Surfaces | Footer | Canvases / Serif |
| :--- | :--- | :--- | :--- | :--- |
| **1. Product-First Light Editorial** | Compact `32-44px` sans H1 + pill CTA stacked **above** full-width framed product showcase | Single-polarity warm stone or soft white; alternating light splits | Compact light multi-column footer | `0` 3D canvases, `0` italic serifs, `0` giant wordmark |
| **2. Single-Polarity Dark DevTool** | Compressed sans headline over crisp hairline app stage or feature strip | Continuous cool dark canvas throughout, `1px` rules | Compact dark utility footer | `0` warm bone flips, `0` serifs |
| **3. Bright Modular Bento SaaS** | Crisp white hero + vivid single accent + live interactive widget bento | Bright white / cool gray cards with subtle hairlines | Clean multi-column light footer | `0` dark slabs, `0` `96x96` grain |
| **4. Stark `0px` Swiss Poster Grid** | Exposed `1px` full-bleed borders, monumental type, zero drop shadows | Flat matte paper/white, `0px` corners everywhere | Enclosed `1px` Swiss table footer | `0` rounded pills, `0` glass blur |
| **5. Daylight Editorial Magazine** | Quiet serif masthead, full-bleed candid photo hero, `65ch` storytelling | Sunlit paper canvas, natural-light photo plates | Compact 3-column colophon | `0` dark rooms, `0` neon glows |

### Reference Fidelity Checklist (From `extract-dna.mjs` Output)
- **`layout.hero.composition`:** Match directly (`stacked-over-media`, `centered`, `editorial-photo`, `compact-lead`, or `split-2col`). Only use `split-2col` when the reference genuinely uses side-by-side hero columns.
- **`layout.sections.hasDarkPolarityFlip === false`:** Keep the entire page single-polarity; never inject dark rooms.
- **`layout.sections.hasRoundedSectionShoulders === false`:** Never wrap bands in `28-36px` rounded shoulders.
- **`layout.hero.hasItalicSerifInH1 === false`:** Keep H1 strictly in the reference's display family without injected italic serif words.
- **`media.canvasCount === 0`:** Ship `0` WebGL/3D/ASCII canvases; use real UI captures, SVG diagrams, or grounded photography instead.
- **`layout.buttons.shape` & `layout.sections.cardRadius`:** Preserve the reference's button silhouette (`pill` vs `sharp` vs `rounded`) separately from card/workbench radii.
- **`layout.footer.polarity` & `hasOversizedWordmark`:** Match footer polarity to the reference; omit oversized cropped wordmarks unless `hasOversizedWordmark === true`.
- **Module Discipline & Progressive-Enhancement HTML:** Never copy unused `templates/modules/` into a project. Render meaningful initial HTML inside code panes, tables, and preview cards so pages never look blank before JS runs or over `file://`. For standalone `file://` HTML files, inline scripts cleanly or serve over HTTP so `<script type="module">` never fails silently on CORS.
- **Multi-Reference Synthesis & Micro-Craft Extraction:** When given 2+ inspiration URLs, run `node scripts/extract-dna.mjs <url1> <url2> ... --json` to compare `motion.buttonHover`, `layout.nav.morphsOnScroll`, `motion.scrollAnimations`, `layout.radiiByRole`, `typography.separation`, `layout.sections.separatorStyle`, `layout.features`, and `layout.menus` side by side, intentionally blending pillars across references instead of cloning one.

## 3. Non-Monolith Archetype Blueprints (Choose 1, Never Clone One Studio)

Every site must commit to **one** structurally distinct archetype. Do not default to the Dark Architectural Monolith on every project:

| Archetype | Nav Chrome | Radii & Depth | Surface Rhythm | Hero Structure | Footer |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Warm Editorial / Serif Magazine** | `56-64px` full-width hairline topbar | `0-8px` sharp, `1px` rules, flat | Single warm bone/paper canvas | Serif H1 + `408-480px` narrow lead + candid photo plate | Compact `316-390px` colophon |
| **2. Crisp DevTool / Terminal Bento** | `56px` sticky bar + optional `Cmd+K` | `4-8px` radii, `0-2px` fused bento seams | Single cool charcoal or light canvas | Technical H1 + keycap CTA + `32px` `0ms` controls | Compact hairline index |
| **3. Tactile Daylight / Hardware** | `56-64px` transparent-to-solid topbar | `8px` warm-volt CTA, subtle contact shadow | Sunlit linen, stone, or paper (no dark monolith slabs) | Natural-light real-surface photography + calm H1 | Warm calm directory (`360-520px`) |
| **4. Swiss Typographic / Stark Grid** | `22-36px` fixed micro-mono edge bars | **`0-4px` sharp**, zero drop shadows | Stark matte white or charcoal + `1` volt ink | Staggered `col-start-2` display type + dotted rules | Minimal typographic colophon |
| **5. Product-First Peeking SaaS** | `56px` full-width hairline bar (no floating pill) | `8-16px` concentric UI bezel | Single light or dark polarity | `35/50` split with live interactive product peeking above `900px` | Compact `320-420px` utility footer |
| **6. Dark Architectural Monolith** | `44-48px` frosted pill dock | `16-24px` concentric, static `96x96` grain | `1-2` intentional light/dark polarity flips | Act I -> II -> III film pacing + 1 bounded canvas | Monumental `560-840px` footer |

### 4 Concrete Non-Monolith Mini-Recipes (Zero Dark-Slab Bleed)
- **Warm Editorial Linen (`warm-editorial-linen`):** Single `#FAF7F2` canvas, `60px` masthead with bottom `1px solid #E2DBD0`, `Newsreader` display H1 + `46ch` lead beside a `4:5` natural-light plate (`4px` radius), flat `#FFFFFF` feature rows separated by `1px` rules, solid `#9A3412` `4px` button, compact 3-column `340px` colophon footer.
- **Crisp Alabaster DevTool (`alabaster-devtool`):** Single `#F7F8FA` canvas, `56px` sticky white hairline topbar with `Cmd+K` search pill, `Inter` H1 (`-0.03em`) above a peeking `#FFFFFF` app window (`1px solid #DDE1E9`, `6px` radius, `0ms` row hover), solid `#1D4ED8` `6px` button, compact 4-column utility footer.
- **Stark `0px` Swiss Grid (`swiss-ochre-grid`):** Single `#F6F2E9` canvas, exposed `1px solid #CFC7B8` outer & inner grid rails, strictly `border-radius: 0px`, zero drop shadows, zero blur, sharp rectangular `#9A4A10` or `#141414` buttons, `IBM Plex Mono` coordinate tags, enclosed `1px` Swiss table footer.
- **Tactile Daylight Hardware (`botanical-daylight` / `hardware-glass-atelier`):** Sunlit single-polarity `#F4F7F4` or `#F2F4F8` canvas, transparent-to-solid topbar, crisp natural-light hardware or product photography with soft contact shadow only, `10-14px` rounded solid button (`#0E6B4F` or `#3730A3`), calm 3-4 column directory footer.

## 4. A-La-Carte Signature Craft Motifs (Pick 1-2 Max - NEVER Stack All 6)

> **Anti-Clone Warning:** Combining all 6 motifs below on every project creates a recognizable single-studio clone template. Treat this section strictly as an **a-la-carte menu**. Pick **1 or 2 motifs** that belong to the product's world, and explicitly exclude at least 3 others in Phase 1.

### Pattern 1: Polarity Flip + Zero-Lag Static `96x96` Surface Micro-Grain
Never use fullscreen `position: fixed; mix-blend-mode` or live SVG `feTurbulence` overlays (they tank scroll FPS). Generate one deterministic `96x96` PNG tile on load and apply `background-image: var(--surface-grain); background-size: 96px 96px;` strictly on dark polarity bands:

```js
(function initSurfaceGrain() {
  try {
    const s = 96, c = document.createElement('canvas');
    c.width = s; c.height = s;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(s, s), d = img.data;
    for (let i = 0; i < s * s; i++) {
      let x = ((i + 11) * 374761393) | 0;
      x = ((x ^ (x >> 13)) * 1274126177) | 0;
      const r = ((x ^ (x >> 16)) >>> 0) / 4294967295;
      const k = i * 4;
      if (r > 0.5) { d[k] = 240; d[k + 1] = 242; d[k + 2] = 240; d[k + 3] = Math.round((r - 0.5) * 2 * 10); }
      else { d[k] = 0; d[k + 1] = 0; d[k + 2] = 0; d[k + 3] = Math.round((0.5 - r) * 2 * 14); }
    }
    ctx.putImageData(img, 0, 0);
    document.documentElement.style.setProperty('--surface-grain', 'url(' + c.toDataURL('image/png') + ')');
  } catch {}
})();
```

### Pattern 2: Single Bounded Interactive Canvas / WebGL Centerpiece
Choose one domain-native stage: ordered `4x4` Bayer dithering field, monochrome ASCII/luminance point cloud, optical refraction loupe, or kinetic telemetry wave. Always obey:
- **Adaptive Retina DPR:** `Math.min(window.devicePixelRatio || 1, window.innerWidth <= 640 ? 2 : 1.5)` so `2x` phones stay razor-sharp.
- **`C-infinity` continuous periodic loop:** Never use piecewise modulo (`(t % T) / T`). Drive phase strictly with `theta = (sec / T) * Math.PI * 2` and integer harmonics so loops wrap invisibly.
- **Hard off-screen pause:** Stop `requestAnimationFrame` on `IntersectionObserver` exit and `document.hidden`; render 1 crisp static frame under `prefers-reduced-motion: reduce`.

### Pattern 3: Zero-CLS Interactive Product Specimens
Replace 3 identical static icon cards with either:
- **Expanding Horizontal 3-Card Accordion:** 1 wide active specimen + 2 narrow vertical title strips (`grid-template-columns` transition, deliberate layout-animation exception; locked container height, `0px` CLS, disable under `prefers-reduced-motion`).
- **35/65 Interactive Tab-to-Stage Switcher:** Left rail holds hairline rows (`grid-template-rows: 0fr -> 1fr` description), right stage locks `min-height: 360px` with live constant-weight filter tabs and zero-zebra `tabular-nums` tables.

### Pattern 4: Sibling-Dimming Architectural Index + Damped Floating Preview
Keep the **native OS cursor** (never swap it for sloppy dot blobs). Gate behind `@media (hover: hover) and (pointer: fine)`:

```css
@media (hover: hover) and (pointer: fine) {
  .index-list:hover .index-row:not(:hover) { opacity: 0.28; }
  .index-row { transition: opacity 260ms ease; }
  .index-row__title { transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1); }
  .index-row:hover .index-row__title { transform: translate3d(12px, 0, 0); }
}
```
Pair with one damped floating preview card (`pointer-events: none`, `transform: translate3d(x, y, 0)`) that glides smoothly beside the pointer.

### Pattern 5: Editorial Typography Choreography & 2025-2026 Modern Native CSS
Combine descender-safe masked baseline rise (`overflow: clip; padding-bottom: 0.12em; margin-bottom: -0.12em`) with progressive-enhancement native CSS (zero JS bloat):

```css
/* Baseline Widely Available: dynamic relative colors & entry transitions */
.btn-accent-hover { background: oklch(from var(--accent) calc(l - 0.06) c h); }
.dialog-panel {
  opacity: 1; transform: translateY(0);
  transition: opacity 220ms ease, transform 260ms cubic-bezier(0.16, 1, 0.3, 1), display 220ms allow-discrete;
}
@starting-style { .dialog-panel { opacity: 0; transform: translateY(10px); } }

/* Baseline Newly Available: scroll progress & cross-document view transitions */
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .scroll-rule { transform-origin: 0 50%; animation: ruleFill linear both; animation-timeline: scroll(root block); }
  }
}
@keyframes ruleFill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@view-transition { navigation: auto; }

/* Progressive enhancement: CSS anchor positioning & keyword height interpolation */
@supports (anchor-name: --tip) {
  .tip-trigger { anchor-name: --tip; }
  .tip-bubble { position-anchor: --tip; top: anchor(bottom); left: anchor(center); translate: -50% 8px; }
}
:root { interpolate-size: allow-keywords; }
```

### Pattern 6: Seamless Canvas Edge-Melt & Monumental Footer
Blend dark footer canvases (topographic contours, subtle horizon grain) smoothly into the solid dark band above via a `destination-in` vertical alpha gradient (`0 -> 0.45 -> 1`) paired with CSS `mask-image: linear-gradient(to bottom, transparent 0%, #000 28%)`. Anchor footer columns with `1px` hairlines and `+` corner registration ticks, closing with an edge-cropped monumental wordmark:

```css
.footer-monument {
  font-size: clamp(4rem, 15vw, 14rem);
  line-height: 0.82;
  letter-spacing: -0.045em;
  overflow: hidden;
  user-select: none;
}
```

## 5. Component Sourcing Matrix (Craft From `references/` vs. Vetted Free OSS)

Never reinvent fragile keyboard/focus primitives from scratch, and never recommend paid UI kits. Respect the Brownfield rule (reuse what the repo already ships before adding a package):

| Component Category | Strategy | Recommended Source (100% Free MIT/Apache) |
| :--- | :--- | :--- |
| Hero specimens, live tables, cards, segmented controls, accordions, nav chrome, canvases | **Craft bespoke** | Build directly from exact spacing, radius, and motion specs in `references/01-06` |
| Dialogs / modals, popovers, dropdown menus, tooltips | **Use OSS primitive** | `Radix UI`, `Base UI`, `React Aria`, or `Ariakit` (restyled to Archetype tokens) |
| Comboboxes / `Cmd+K` command palettes | **Use OSS primitive** | `cmdk`, `Ariakit`, or `React Aria` (zero unstyled default themes) |
| Swipeable drawers / mobile sheets | **Use OSS primitive** | `Vaul` (iOS curve `[0.32, 0.72, 0, 1]`, `44x44px` drag handle) |
| Stacking toasts | **Use OSS primitive** | `Sonner` (`3` visible, `4000ms` lifetime, `Undo` action) |
| Styled copy-paste component starter (React/Tailwind) | **Use OSS primitive** | `shadcn/ui` v4 (`data-slot` contracts, always re-tokenized to chosen Archetype) |

## 6. Scroll & GPU Sovereignty Rules

- Precompute all section offsets inside `measureLayout()` on init, `document.fonts.ready`, `resize`, and `ResizeObserver(document.body)`.
- **Never** call `getBoundingClientRect()` or mutate `:root` CSS variables inside scroll handlers.
- Animate GPU `transform`, `opacity`, and `clip-path` only.
- Always set `scrollbar-gutter: stable;` on `html` (never `both-edges`).
- If using Lenis on Mode B editorial sites, set `syncTouch: false` and bypass automatically under `prefers-reduced-motion: reduce`.

## Sources & Method

Access date: `2027-01-02`. Most archetype rules, editorial pacing notes, and pattern menu items in this file are **`house preference`** guidelines distilled from design-engineering practice and open-source component primitives (`observed snapshot`), not universal web standards.

- W3C WCAG 2.2 Recommendation (contrast, focus visibility, reflow, reduced motion): https://www.w3.org/TR/WCAG22/ (`measured` normative standard)
- Radix UI Primitives (MIT): https://github.com/radix-ui/primitives (`observed snapshot`, 2027-01-02)
- Base UI (MIT): https://base-ui.com/ (`observed snapshot`, 2027-01-02)
- React Aria (Apache-2.0): https://react-spectrum.adobe.com/react-aria/ (`observed snapshot`, 2027-01-02)
- Sonner (MIT): https://github.com/emilkowalski/sonner (`observed snapshot`, 2027-01-02)
- Vaul (MIT): https://github.com/emilkowalski/vaul (`observed snapshot`, 2027-01-02)
- cmdk (MIT): https://github.com/pacocoursey/cmdk (`observed snapshot`, 2027-01-02)
- Archetype menu, 3-Act pacing, and corner-tick/wordmark notes: `house preference` (pick 1-2 motifs max; never stack all 6).
