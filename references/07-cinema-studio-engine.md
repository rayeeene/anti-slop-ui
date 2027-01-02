# 07 - Cinema & Studio Engine (Mode B Director's Playbook)

Load this reference ONLY when building **Mode B** interfaces: creative studios, product launch films, interactive editorial showcases, and scroll-directed brand experiences. Never apply these modules to **Mode A** dashboards, fintech tables, docs, or calm productivity apps.

Every module in `templates/modules/` is zero-dependency vanilla ES (MIT) with `destroy()` / `revert()` cleanup and `prefers-reduced-motion` safety. Use 1 to 2 cinema motifs per site; never stack all of them on one page.

---

## 1. Scroll-Beat Storyboard Protocol (Mandatory Before Coding Mode B)

Write a numeric scroll-beat sheet BEFORE creating HTML, CSS, or shaders. Each beat maps a scroll percentage range to one physical camera/scene intent, one dominant focal element, and one exit handoff.

| Beat | Scroll Range | Purpose | Technical Ceiling |
| :--- | :--- | :--- | :--- |
| **Opening Frame** | `0% - 18%` | Immediate visual tension + compressed thesis. Optional preloader curtain (`< 900ms`, skipped on repeat visits via `sessionStorage`). | First frame legible at `t = 0ms`; never block LCP behind JS. |
| **Act I -> II Handoff** | `18% - 45%` | Scene transition via Match-Cut FLIP morph, `clip-path` wipe, or polarity flip. | 1 dominant wipe per band; no nested stacked parallax. |
| **Pinned Focal Stage** | `45% - 78%` | Scrubbed image sequence, DOM-synced WebGL plane, or interactive specimen. | `180 - 320svh` max runway; flatten below `900px`. |
| **Index & Afterimage** | `78% - 100%` | Quiet hairline index, CTA, and monumental closing wordmark/canvas. | Zero `whileInView` fade-up spam on footer links. |

---

## 2. Cinematic Cut Grammar

### Match-Cut FLIP Morph
Measure the start element and target slot once during `measureLayout()` (never inside `scroll`). Compute `dx`, `dy`, `sx`, `sy` deltas and drive a single GPU `transform: translate3d(...) scale(...)` with `transform-origin: top left`. Avoid animating `width`, `height`, `top`, or `left`.

### `clip-path` Scroll Wipes
Use compositor-friendly shapes only:
- Horizontal/vertical shutter: `clip-path: inset(0% calc((1 - var(--p)) * 100%) 0% 0%)`
- Diagonal plate wipe: `clip-path: polygon(0 0, var(--p1) 0, var(--p2) 100%, 0 100%)`
- Iris reveal: `clip-path: circle(calc(var(--p) * 145%) at 50% 50%)`

Always pair with `overflow: clip` on the outer frame so neighboring bands keep zero horizontal overflow.

### 3-Plane Z-Axis Depth Parallax
Keep displacement subtle so imagery never detaches from its grid:
- Background plate: `0.85x` scroll speed (`translate3d`)
- Subject frame: `1.0x` native scroll speed
- Foreground caption / telemetry: `1.15x` scroll speed

Flatten all three planes to `1.0x` below `900px` and under `prefers-reduced-motion: reduce`.

### View Transitions (`@view-transition`)
For multi-page or tab/route cuts:
```css
@view-transition { navigation: auto; }
::view-transition-old(root) { animation: 240ms cubic-bezier(0.22, 1, 0.36, 1) both fade-out; }
::view-transition-new(root) { animation: 320ms cubic-bezier(0.22, 1, 0.36, 1) both fade-in; }
@media (prefers-reduced-motion: reduce) {
  ::view-transition-old(root), ::view-transition-new(root) { animation: none; }
}
```
Use `templates/modules/page-transition.js` for same-document swaps with a deterministic curtain-wipe fallback when `document.startViewTransition` is unavailable.

---

## 3. Site-as-Film Engineering

### Canvas Image-Sequence Scrubbing vs. `<video>.currentTime`
Seeking `<video>.currentTime` on scroll stutters across Safari and Chrome because inter-frame H.264 decoding waits for the nearest keyframe (GOP). For frame-accurate scrubbing:
1. Convert source footage via `scripts/prep-media.mjs <input.mp4> --mode sequence --fps 24 --width 1280`.
2. Paint numbered WebP frames onto a Retina `<canvas>` using `templates/modules/scroll-sequence.js`.
3. Progressive preload in a ring around the current playhead so the first visible frame renders immediately (`poster.webp` guarantees `0` CLS).
4. Smooth the playhead with damped lerp (`current += (target - current) * 0.14`) and pause decoding via `IntersectionObserver` when off-screen.

Use plain `<video autoplay muted loop playsinline>` only for ambient background loops prepared via `scripts/prep-media.mjs --mode web-video` (`H.264 + WebM + poster.webp`, `-an`, `-movflags +faststart`).

### 3D Camera Rig & Asset Budgets
When a WebGL scene (Three.js / OGL) genuinely serves the product story:
- **Camera Path:** Drive scroll progress `t in [0, 1]` along a smooth `CatmullRomCurve3` with damped lookAt targeting.
- **Lighting & Tone:** Prefer `ACESFilmicToneMapping`, subtle `RectAreaLight` or small HDRI studio reflections, and physically plausible roughness. Ban harsh neon point-light halos.
- **Compression Budget:** Keep total `.glb` payload under `2MB` using Draco or Meshopt geometry compression and KTX2/Basis textures.
- **Lifecycle Hygiene:** Always bind `webglcontextlost` / `webglcontextrestored`, cap DPR (`2` mobile `<= 640px`, `1.5` desktop), pause off-screen via `IntersectionObserver` + `visibilitychange`, and call `.dispose()` on geometries, materials, and textures on unmount.

---

## 4. Kinetic Typography & Velocity Physics

### Screen-Reader-Safe SplitText
Use `templates/modules/split-text.js`:
- Preserve the original plain string on the host via `aria-label` (or a visually hidden span).
- Mark generated line/word/char wrappers `aria-hidden="true"`.
- Wrap each line mask in `overflow: clip; padding-bottom: 0.12em; margin-bottom: -0.12em;` so descenders (`g`, `y`, `p`, `q`) never clip.
- Re-split cleanly inside a debounced `ResizeObserver` when container width changes.

### Scroll-Velocity Skew / Stretch
Clamp lean strictly so text stays readable:
```js
const skewDeg = Math.max(-4, Math.min(4, velocity * 0.04));
```
Return to `0deg` with damped interpolation inside `requestAnimationFrame`. Zero skew on body paragraphs, tables, or legal copy.

### Depth-Masked Titles & Variable Axes
- Layer oversized display headings behind a focal cutout or `clip-path` media frame using clean z-index stacking (never unsemantic overlapping hit targets).
- Animate variable font axes (`font-variation-settings: "wght" var(--w), "wdth" var(--wd)`) only on hero/display moments with preloaded `.woff2` files to prevent FOUT shifts.

---

## 5. Hard Performance & Accessibility Guardrails

- **Sticky Runway Cap (`Experience` mode / scroll-driven pages ONLY):** Max `2 - 3` pinned scroll-driven runways per page (`<= 10%` of total scroll distance; total page height ideally `<= 14vh` multiples on scroll-driven sites). Do not apply this cap to sticky navbars, docs TOCs, table headers, or ordinary long-form reading pages.
- **Mobile & Reduced-Motion Flatten:** Collapse sticky pinned scenes to clean static vertical stacks below `900px` and when `matchMedia('(prefers-reduced-motion: reduce)').matches` is true.
- **Scroll Loop Discipline:** Precompute all layout bounds in `measureLayout()` (init, `fonts.ready`, `ResizeObserver`). Never call `getBoundingClientRect()` or mutate `:root` variables inside scroll listeners.
- **Damped Smooth Scroll (`Experience` Mode):** Opt in to silky desktop wheel damping via `createSmoothScrollBridge({ enableWheelSmoothing: true, damping: 0.11 })` (keeps touch devices native `1:1` and bypasses automatically under `prefers-reduced-motion: reduce`).
- **WCAG-Safe Scroll-Illuminated Copy:** On scroll-lit manifestos, NEVER start inactive words below `4.5:1` contrast (e.g., muted `#333` on `#14120B`). Keep inactive words at an accessible AA baseline (`>= 4.5:1`, e.g., `#A9A69D` on `#14120B` = `6.7:1`) and brighten active words to primary ink (`#EDECEC` = `15.6:1`).
- **Transparent Canvas Blending:** Prefer WebGL `alpha: true` (`templates/modules/webgl-monolith.js`) or Canvas2D `globalCompositeOperation = 'destination-in'` radial alpha masking so sculptures dissolve cleanly over grained or photographic backdrops with zero rectangular seam.
- **FPS & Core Web Vitals Targets:** FPS house lab target is `>= 50fps` during scroll (`config/thresholds.mjs`, not a web standard). Lab `CLS <= 0.05` is a stricter house target; true Core Web Vitals (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1` at p75) require **field data** split by mobile and desktop.

## Sources & Method

Access date: `2026-12-30` (updated `2027-01-02`).

- web.dev Core Web Vitals: https://web.dev/articles/vitals (`measured` field p75 thresholds: LCP <= 2.5s, INP <= 200ms, CLS <= 0.1)
- MDN View Transition API: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API (`observed snapshot` API docs)
- MDN `prefers-reduced-motion`: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion (`observed snapshot` CSS spec)
- Sticky runway cap (`2-3` runways), damping (`0.11`), and lab FPS target (`>= 50fps`): `house preference` (not web standards).
