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

## 3. 3-Act Editorial Pacing (Mode B)

- **Act I (Opening Frame / Hook):** Immediate visual tension above `900px`: compressed display H1 (`2.5-5x` body), two-tone inline thesis (`<= 480px`), `1` primary + `<= 1` secondary action, `tabular-nums` telemetry rail, and 1 peeking interactive specimen or grounded Canvas/WebGL centerpiece.
- **Act II (Proof & Immersion):** Intentional lighting/polarity flip (`light -> dark`), deterministic static `96x96` surface micro-grain, `1px` hairlines with `+` corner ticks, and interactive evidence (expanding accordion or tab-to-stage specimen with real `tabular-nums` tables).
- **Act III (Resolution & Afterimage):** Return to calm daylight or transition into a quiet sibling-dimming architectural index, followed by a crisp conversion form or monumental closing footer whose wordmark lingers in memory.

## 4. Six Copy-Ready Signature Craft Patterns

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
- **Expanding Horizontal 3-Card Accordion:** 1 wide active specimen + 2 narrow vertical title strips (`grid-template-columns` transition, locked container height, `0px` CLS).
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

## 5. Scroll & GPU Sovereignty Rules

- Precompute all section offsets inside `measureLayout()` on init, `document.fonts.ready`, `resize`, and `ResizeObserver(document.body)`.
- **Never** call `getBoundingClientRect()` or mutate `:root` CSS variables inside scroll handlers.
- Animate GPU `transform`, `opacity`, and `clip-path` only.
- Always set `scrollbar-gutter: stable;` on `html` (never `both-edges`).
- If using Lenis on Mode B editorial sites, set `syncTouch: false` and bypass automatically under `prefers-reduced-motion: reduce`.
