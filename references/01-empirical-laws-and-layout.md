# Empirical Layout Laws, Hero Geometry, Z-Layers & App Shells

Synthesized from 18 live Chromium DOM audits (`1440x900`), 7 high-star open-source repos, and studio benchmarks. Load this file when restructuring hero geometry, section splitting, spacing grids, footers, app shells, or Z-layers.

## 1. The 6 Biggest Web Design Myths Disproved by Live DOM Audits

| Common AI / Blog Advice | What 18 Live Winning Sites Actually Ship |
| :--- | :--- |
| "Animate every section in on scroll with `fade-up` (`opacity: 0, y: 20`)." | **0 below-the-fold DOM scroll reveals** on `linear.app` (across 35 headings/cards) and `stripe.com` (across 5 `<h2>` & 6 bento cards). `apple.com` leaves `168/170` `<p>` paragraphs 100% static. |
| "Add smooth-scroll hijacking (Lenis) for a premium feel." | **5 of 6 flagship sites** (`linear.app`, `stripe.com`, `apple.com`, `basement.studio`, `awwwards.com`) keep **native 1:1 browser scroll**. Only `darkroom.engineering` uses Lenis on desktop (native on touch). |
| "Lift cards with `translateY(-4px)` and zoom images on hover." | **0% of hovered cards/rows lift vertically** on `base-ui.com`, `emilkowal.ski`, and `supabase.com` (`dY = 0px`). Single UI screenshots never zoom (`scale: 1`) on `cosmos.so`, `framer.com`, or `awwwards.com`. |
| "Every hero needs H1 + 2-sentence paragraph + 2 big buttons." | **2 of 3 benchmark heroes** (`ramp.com`, `vercel.com`) **delete the below-H1 paragraph completely**; all 3 lock H1 to **`64px / 1.00` line-height** in **`2-5` words**. |
| "Use smooth `300ms` transitions everywhere." | Utility chrome and stacked list rows (`base-ui.com`, `emilkowal.ski`) run **`0ms`**; only conversion CTAs (`supabase.com`) use `200ms cubic-bezier(0.22, 1, 0.36, 1)`. |
| "Use thick `2px` friendly icons and wide bento gaps." | Modern UI icons target **`~1px` effective rendered stroke** (`stroke-width="1"` at `16-20px`, or `2px` downscaled `0.5x`). `framer.com` bento uses **`gap: 0`** with `1px` hairlines (`#ffffff14`). |

## 2. The Empirical 30 (Core Laws Summary)

### Scroll Choreography & Reveals (#1 to #5)
1. **Native Scroll Sovereignty:** Map wheel deltas 1:1 to `scrollY` by default; reserve smooth scroll libraries strictly for intentional editorial showcases.
2. **Sticky Budget Conservation:** `<= 10%` of total scroll height in sticky runways (`1.78-3.65vh` each); zero back-to-back dead-scroll spacers.
3. **Typography & Chrome Immunity:** Body `<p>` copy, global navbars, and footers never run `whileInView` fade/translate reveals.
4. **Single-Focal-Motion Budget:** `<= 1-2` animated focal elements per viewport (never stagger 8-12 cards simultaneously).
5. **Sub-400ms Deceleration:** Confine UI transitions to `100-400ms` ease-out; reserve `700-1600ms` strictly for macro hero mounts.

### Photo, Video & Bento Media Blocks (#6 to #10)
6. **Radius-Padding Concentricity:** `R_inner = max(0, R_outer - pad - border)`. When `pad = 0`, drop the outer wrapper and clip media directly.
7. **Zero-Zoom Screenshot Fidelity:** Single UI screenshots and artworks stay at `scale: 1` on hover. Reserve `scale(1.10)` (`400ms ease-out`) only for multi-image collection triptychs.
8. **Zero-Noise Resting Surface:** Put metadata below the frame (`16-20px` gap), use directional `0.5 -> 0` bottom scrims on hover, or dissolve dark UI captures with CSS `mask-image`.
9. **Ratio Discipline vs. Natural Aspect:** Discovery feeds preserve natural ratios (`0.56-1.85`) in masonry; index grids lock strict ratios (`4:3`, `16:10`, or height-locked baselines).
10. **Sub-Grid Hairline Compression:** Collapse internal bento/triptych seams to `0-2px` (`1px` hairline) while keeping outer gutters generous (`20-32px`).

### Hero Composition & Above-the-Fold Rhythm (#11 to #15)
11. **`64px / 1.0` Display Compression:** Lock hero H1 around `64px / 1.00` LH, negative tracking (`-0.01em` to `-0.06em`), `2-5` words across `1-2` lines, keeping primary CTA inside `y = 319-558px`.
12. **Subheadline Elimination / Displacement:** Drop or laterally displace the below-H1 paragraph when a crisp headline + direct action or right-rail list carries the pitch.
13. **Shader-vs-UI Polarity:** Dark infra heroes devote `67-95%` of fold area to WebGL `<canvas>` shaders; light B2B SaaS anchors an interactive product view or proof ticker above the fold.
14. **High-Contrast Primary + Zero-Fill Secondary:** Maximize primary CTA contrast; strip solid fills from secondary actions (`1px` ring or text link).
15. **Fold-Anchored Proof & Chrome Ceiling:** Cap header chrome at `<= 102px` (`56-92px` typical) so the `900px` fold always reveals a proof strip, logo row, or product peek.

### Editorial Typography & Whitespace (#16 to #20)
16. **Inverted Display-to-Lead Ratio:** Multi-sentence thesis heroes compress H1 (`~40.6px`, `2.76x` body) while the showcase H2 grows (`69.7px`, `4.74x`). Short hook heroes spike H1 (`68-96px`, `4.0-5.33x`) and step H2 down (`40-56px`).
17. **Narrow-Measure Lead (`408-480px`):** Never span `17-18px` lead paragraphs across full containers; cap at `408-480px` (`1.5-1.53` LH).
18. **Inverse Tracking-to-Size:** Micro meta (`11-13px`) gets `+0.01` to `+0.08em` tracking; body (`14-18px`) stays `0em`; display (`40-96px`) pulls `-0.01em` to `-0.05em`.
19. **Container-Gap Conservation:** Narrower containers demand wider internal grid gaps (`1265px / 16px` -> `1232px / 32px` -> `1024px / 80-97px`).
20. **Surface-Contrast Boundary & Footer Polarity:** Replace drop shadows with `0.5-1px` hairlines or `2-6%` tonal surface shifts; sparse flagships close with tall `636-878px` monument footers, while content-long utility sites close with compact `~316-390px` colophons.

### Micro-Interactions & Component Chrome (#21 to #25)
21. **Zero-Displacement Card Law (`dY = 0px`):** Never lift hovered cards or list rows vertically; shift luminance, border, or shadow in place.
22. **Two-Speed Latency Split:** `0ms` instant hover fills on stacked rows and utility chrome vs. `150-200ms cubic-bezier(0.22, 1, 0.36, 1)` + `active:scale(0.97)` on conversion CTAs.
23. **Proportional Radius (`r = f(h)`):** Couple radius to control height: `calc(8px * (1 + (h/26 - 1) * 0.35))` (`8px` at `26px`, `9.3px` at `38px`).
24. **Optical-Flush Hit-Bleed:** Use negative-margin hit-bleed (`margin-inline: -16px; padding: 12px 16px`) so text stays flush to the grid while clickable targets expand outward.
25. **Effective `1px` Rendered Stroke:** Match `~1px` on-screen stroke regardless of source `viewBox` (`stroke-width="1"` at `16-20px`, or `2px` scaled `0.5x`).

### Award-Winning Creative & Studio Craft (#26 to #30)
26. **Asymmetric Grid-Offset & Hairline Law:** Create hierarchy via column jumps (`col-start-2`) and `0.5-1px` hairlines / dotted rules instead of shadowed boxes.
27. **Compressed Mega-Type / Micro-Chrome Contrast:** Pair `80-90%` LH mega-display type (`87-200px`) directly against `12-14px` monospaced chrome (`22-36px` fixed bars).
28. **Monochrome + Single-Volt Accent:** `95%+` neutral canvas and ink, 1 high-chroma volt strictly for primary action, live dot, or active count.
29. **Static-Geometry / Binary-Inversion Hover:** Fixed bounding boxes with instant foreground/background inversion or `300ms` scrim fade.
30. **Colophon-Monument vs. Utility-Index Footer:** Studio flagships close with `~100dvh` (`748-878px`) monuments; curation/utility tools close with compact `~390px` indexes.

## 3. Hero Archetypes & Exact `1440x900` Distances

Four non-template hero architectures:
1. **Split-Wordmark Stage:** Quiet top bar (`Menu | 0%`), oversized lowercase grotesk wordmark spanning `55-60%` width splitting horizontally to reveal project tiles on the baseline.
2. **Monumental Hairline Band:** Solid ground + edge-to-edge display wordmark (`85-92%` width), 3-zone single-line micro-nav beneath, `1px` hairlines with micro-metadata `8-12px` under each rule, peeking 3x2 grid.
3. **Real-Environment Hardware Plate:** Authentic surface photography (timber, linen, steel rack) framing crisp monochrome or UI output inside a real display rather than floating vector mockups.
4. **35/50 Peeking Product Hero:** Upper `35-45%` holds concise H1 (`64px / 1.00`, `2-5` words) + `1-2` CTAs; lower `38-50%` peeks the live interactive product view above the `900px` fold.

| Hero / Nav Metric (`1440x900`) | Target Range | Rule |
| :--- | :--- | :--- |
| Sticky header / floating pill height | `56-64px` bar / `44-48px` pill | Hard ceiling `<= 102px`; `4-7` links max |
| Nav-to-headline gap | `64-96px` stacked / `24-40px` editorial | Primary CTA sits inside `y = 319-558px` |
| Headline-to-subcopy gap | `12-20px` | Omit subcopy when H1 + UI carries pitch |
| Subcopy-to-CTA gap | `24-32px` | `1` solid primary + `<= 1` quiet secondary |
| CTA-to-media-edge gap | `40-64px` | Product UI or proof strip peeks above fold |
| Intro preloader cap | `< 900ms` total | Skip entirely on utility/SaaS heroes |

## 4. Section Splitting, Grid Geometry & Spatial Scale

| Split Method | Best For | Exact Spec |
| :--- | :--- | :--- |
| **`1px` Exposed Hairline** | Same-polarity SaaS bands, specs, tables, fused bento | `border-top: 1px solid` at `8-12%` opacity. Section pad `96-144px` desktop (`64-88px` mobile). |
| **Rounded Floating Panel** | Featured showcase, pricing stage, closing CTA | `border-radius: 32-44px` (`24px` mobile); outer inset `12-24px`; `2-4%` tonal step + `1px` hairline. **Max `<= 2` stacked back-to-back.** |
| **Polarity Flip / Plume Bridge** | Major narrative pivot (light <-> dark) | Hard flip (omit hairline) OR feathered `180-240px` radial plume. **Max `<= 2` flips per page.** |
| **Hard Color-Block Stack** | Exhibition/editorial alternating blocks | `0px` seam (`gap: 0`), full-bleed flush edges. |

- **4px/8px grid:** `4, 8, 12, 16, 24, 32, 48, 64, 96, 128px`. Always enforce `outer padding >= inner padding`.
- **Vertical distances:** Label -> Input `4-8px`; Eyebrow -> Heading `12-16px`; Sibling fields / Heading -> Lead `16-20px` (`24px` field groups); Form groups `32-48px`; Section header -> Card grid `24-32px` (tool) or `48-64px` (editorial).
- **Card gutters:** `12-16px` dense bento; `20-24px` editorial; `24-32px` wide feature; `0-2px` hairline-fused.
- **Containers:** Prose `45-75ch` (`640-720px`); hero lead `408-480px`; desktop max-width `1080-1280px` (`1345px` ceiling); side margins `24-40px` desktop (`16px` mobile).
- **80/20 Multi-App Cohesion:** Lock `80%` shared core in `packages/ui` (type stack, 3-tier tokens, button/input radii, validation, app shell, `data-slot` contracts). Swap only `20%` per product (accent token, icons, hero artifact).

## 5. Named Z-Layer Elevation Ladder

Never use ad-hoc `z-index: 9999` or trap popovers inside `overflow: hidden` / `transform` ancestors.

```css
:root {
  --z-base: 0;           /* Page canvas */
  --z-raised: 10;        /* Flat hairline cards, sticky anchors */
  --z-dock: 30;          /* Floating pill nav, sticky toolbar */
  --z-popover: 40;       /* Anchored popovers, shared tooltip */
  --z-toast: 50;         /* Collapsing toast stack */
  --z-modal-scrim: 60;   /* Light scrim (avoid heavy blackout) */
  --z-modal: 70;         /* Focused dialog frame */
  --z-cursor: 90;        /* Fine-pointer follower (pointer-events: none) */
}
```
Always combine `[hidden] { display: none; }` with `visibility: hidden` on closed overlays so inactive layers exit hit-testing and keyboard focus order.

## 6. Landing Cadence, Footers & App Shell Benchmarks

- **Landing cadence (`7-9` bands, `8-12x` viewport height):** Hero -> Quiet Proof -> Problem/Manifesto -> Product Showcase -> How It Works -> Research/Journal -> High-Contrast Closing CTA -> Footer. Keep pricing tables on `/pricing`.
- **Art-directed footer:** Flip polarity from preceding band; `64px` top / `32px` bottom pad; `12-col` split (`4` cols brand + 1-line summary + contact; `8` cols `3-4` link columns, `gap: 32px`); `1px` hairlines; `56px` legal rail (`12px` mono).
- **App shell geometry (verified from `dubinc/dub` 25.4k★ & `calcom/cal.com` 51.1k★):**

| Shell Constant | `dubinc/dub` | `calcom/cal.com` |
| :--- | :--- | :--- |
| Collapsed icon rail | `64px` | `56px` |
| Expanded sidebar | `240px` nav (`304px` total) | `224px` |
| Top header height | `48px` mobile / `64px` desktop | Sticky content-driven |
| Nav row height | `32px` (`h-8 rounded-lg p-2`) | Sticky left rail, `border-r` |
| Table header height | `py-2.5` (`48px` select, `40px` menu col) | `48px` (`h-12 px-2`) |
| Empty state tile | `64x64px` (`rounded-2xl`), `max-w-sm` | Dashed frame, `72x72px` circle icon |

Always set `scroll-padding-top: calc(var(--header-h) + 16px)` (WCAG 2.4.11) so anchor jumps clear sticky headers.

## Sources & Method

Access date: `2026-12-30`. Numeric layout ratios and landing-page observations in this file are labelled `observed snapshot` or `house preference`; they are not universal standards.

- W3C WCAG 2.2 (2.4.11 Focus Not Obscured Minimum): https://www.w3.org/TR/WCAG22/ (`standard`)
- `dubinc/dub` (25,369 stars as of 2026-12-30): https://github.com/dubinc/dub (`measured`)
- `calcom/cal.com` (51,180 stars as of 2026-12-30): https://github.com/calcom/cal.com (`measured`)
- Live reference observations (`linear.app`, `stripe.com`, `zed.dev`, `framer.com`): `observed snapshot` (2026-12-30, 1440x900 desktop viewport).
