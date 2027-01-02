# Screenshots, Non-Slop Imagery, Grading & WebGL / Canvas Craft

Load this file when capturing product screenshots, writing image-generation prompts, applying deterministic grain/duotone grading, or building Three.js / Canvas2D effects.

## 1. Real `2x` Screenshot Discipline & Generate-vs-Capture Matrix

Capture real running apps at **`deviceScaleFactor: 2` (`2880x1800`)**, lossless PNG, zero browser chrome, cookie banners dismissed, realistic domain data (zero Lorem/Acme). Match container aspect ratio (`16:10` / `16:9` hero, `4:3` / `3:2` / `1:1` cards) by cropping into one focused workflow. Always lock CSS `aspect-ratio` + HTML `width`/`height` + `object-fit: cover` + `object-position` (`50% 25%` portraits) for zero CLS.

| Asset Type | Action | Rationale |
| :--- | :--- | :--- |
| Product UIs, dashboards, tables, charts | **Capture real app (`2x` PNG)** | Melted glyphs and fake chrome destroy trust |
| Icons, logos, schematics, dot-grids | **Build in SVG / CSS** | Infinite DPR sharpness, theme-aware strokes |
| Interactive shaders, loupes, dither stages | **Build in WebGL / Canvas** | Responsive and impossible to fake as static raster |
| Customer logos, testimonials, headshots, certs, metrics | **Never fabricate** | Uncanny faces + FTC 16 CFR Part 465 liability |
| Grounded context/hardware/still-life plates | **Generate (recipes below)** | Indistinguishable after grain + palette lock |

> **Real Media & Anti-Crude-SVG Safeguards:**
> - **Brownfield Inventory First:** Inspect `public/`, `assets/`, or `static/` before sourcing new media so real logos and product imagery are never skipped.
> - **No Dead Solid-Color Placeholders:** Where photography or atmospheric backdrops belong, use real `2x` UI captures, image generation, or verified `HTTP 200` watermark-free photography (Unsplash/Pexels/Wikimedia) matching the palette.
> - **Anti-Crude-SVG Rule:** Inline `<svg>` is strictly for simple geometric brand marks, hairlines/dividers, or tiny micro-glyphs. Never hand-code complex scenes, characters, or illustrations in raw inline SVG; use `Lucide`, `Phosphor`, or `Tabler` for UI icons and Canvas/WebGL or real media for rich visuals.

## 2. Why Generic AI Still-Life Plates Look Sterile (5-Point Diagnosis)

1. **Zero grounded surface:** Floating objects on endless dead-white sweeps scream render slop. Anchor subjects on weathered timber, matte slate, cotton paper, or neutral plaster.
2. **Missing human scale & tension:** Include hands, wrists, worn tools, or everyday props to convey real physical weight.
3. **Uniform plastic fill:** Commit to **1 directional key light** (north window falloff, dappled afternoon leaf shadows, or hard raking rim light).
4. **Too-smooth micro-surfaces:** Real plates carry paper tooth, dust, ink bleed, micro-scratches, cork porosity, or skin texture.
5. **No graphic framing system:** Pair photography with crisp DOM hairlines, dot-grids, tight editorial crops, or `1px` inset bezels.

## 3. 6 Non-Slop Image-Generation Prompt Recipes

Write natural-language photographic briefs (zero tag soup like `"8k, hyperrealistic, bokeh"`), ordered back-to-front:
> **`[Grounded Subject & Setting]` + `[Single Directional Light & Shadow Falloff]` + `[Camera / Lens / Aperture]` + `[Real Physical Flaws]` + `[Restrained 2-Color HEX Palette]`**

1. **Matte Object Studio Plate:** Editorial tabletop photograph of [matte anodized instrument / uncoated linen box] resting upright on warm pale plaster (`#E8E6E0`). Lit by one tall north-facing diffused window from the left, smooth horizontal falloff, soft contact shadow right. `90mm` macro at `f/8`, subtle micro-texture, faint dust, fine `35mm` grain, zero glossy floor reflections.
2. **Outdoor Dappled Flat-Lay:** Candid overhead editorial photograph of [matte tablet / linen notebook / steel caliper] angled slightly on dark weathered cedar planks outdoors. Late-afternoon sunlight filtered through branches casting irregular dappled leaf shadows; dry fallen leaves at frame edges. `35mm` film, `50mm` at `f/4`, muted olive-brown and bone-white tones.
3. **Human-Scale First-Person Editorial:** Close-up natural-light editorial photograph of a human hand holding [folded uncoated technical zine / compact matte device], natural skin pores and creases, off-center against blurred concrete pavement and dark foliage. Overcast daylight from above, crisp ink tooth on matte stock, subtle film grain.
4. **Precision Hardware for DOM Dot-Grid:** Profile studio photograph of [matte bead-blasted optical lens / dark industrial instrument] in tight horizontal framing, side-lit by a cool overhead strip defining knurled rings against deep charcoal shadow (`#0B0B0D` to `#D4D4D0`). `85mm` at `f/11`, negative space left third for typography. Composite the `1px` dot-grid in CSS/SVG, never bake HUD pixels into the photo.
5. **High-Contrast Print & Worn Prop:** Hard-edged still life pairing an open matte monochrome printed spread on pitch-black slate (`#0A0A0A`) with one worn prop (tarnished caliper, cotton twine, glass prism) breaking the grid corner. Directional softbox upper-right, `80mm` at `f/5.6`, bone white, charcoal, 1 muted ink accent.
6. **Grainy Matte Optical Surface:** Zero-text layered concentric geometric contours transitioning between two restrained matte inks (deep slate `#2B5278` and warm umber `#9E3318`) with directional internal shadow depth and uniform silver-halide/risograph tonal grain to eliminate gradient banding.

## 4. Deterministic Grading, Edge Melts & Static `96x96` Surface Grain

- **Rec. 709 silver-halide grain:** Weight grain into midtones/shadows (`vec3(0.2126, 0.7152, 0.0722)`, `uStrength: 0.03-0.08`).
- **Duotone lock:** Cap photo palettes to 1 neutral base + at most 1 muted ink via SVG `<feColorMatrix>` -> `<feComponentTransfer>` or CSS `filter: grayscale(100%) contrast(1.15); mix-blend-mode: multiply;`.
- **Edge melts:** Blend landscape canvases into solid dark bands with a `destination-in` vertical alpha gradient (`0 -> 0.45 -> 1`) paired with CSS `mask-image`. Always set `object-fit: cover` on full-bleed background `<canvas>` elements so tall mobile containers never stretch landscape buffers.
- **Zero-lag static `96x96` surface micro-grain:** Ban fullscreen `position: fixed; mix-blend-mode` and live SVG `feTurbulence` overlays. Bake once on load into a CSS variable and tile strictly on dark surfaces (`background-image: var(--surface-grain); background-repeat: repeat; background-size: 96px 96px;`):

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
      const idx = i * 4;
      if (r > 0.5) { d[idx] = 247; d[idx + 1] = 234; d[idx + 2] = 211; d[idx + 3] = Math.round((r - 0.5) * 2 * 11); }
      else { d[idx] = 0; d[idx + 1] = 0; d[idx + 2] = 0; d[idx + 3] = Math.round((0.5 - r) * 2 * 15); }
    }
    ctx.putImageData(img, 0, 0);
    document.documentElement.style.setProperty('--surface-grain', 'url(' + c.toDataURL('image/png') + ')');
  } catch {}
})();
```

## 5. Three.js / WebGL Production Craft & Lifecycle Guards

- **4 anti-slop 3D laws:** (1) Never float objects in `#000` with purple/cyan rims; stage on paper, lab white, or deep tinted charcoal. (2) Add micro-structure (halftone dot-grid, `4x4` Bayer stipple, brushed bump map). (3) Couple interactivity to **1 physical control**. (4) Mix matte, satin, and glossy `MeshPhysicalMaterial` values and carve a calm `25-55%` luminance pocket behind foreground typography.
- **Material realism defaults (`MeshPhysicalMaterial`):**
  - *Frosted polycarbonate:* `transmission: 0.82, ior: 1.49, thickness: 1.2, roughness: 0.42`.
  - *Optical glass loupe:* `transmission: 0.96, ior: 1.52, thickness: 0.65, roughness: 0.04, dispersion: 0.35`.
  - *Brushed anisotropic metal:* `metalness: 0.94, roughness: 0.28, anisotropy: 0.85`.
  - *Matte-satin keys:* `metalness: 0, roughness: 0.68, clearcoat: 0.08`.
- **Adaptive Retina DPR:** Cap at **`2` on mobile (`<= 640px`)** and **`1.5` on desktop**. Multiply raster preview `<canvas>` buffers by `Math.min(devicePixelRatio, 2)` and set `imageSmoothingQuality = 'high'`.
- **Continuous `C-infinity` periodic loops:** Never use piecewise modulo (`(sec % T) / T`). Drive ambient phases with continuous trigonometry (`theta = (sec / T) * Math.PI * 2` and integer harmonics) so animations wrap seamlessly with zero jump.
- **Mandatory lifecycle guard:** Throttle ambient loops to `30fps` (delta clamped `<= 0.1s`), pause hard on `IntersectionObserver` exit and `document.hidden`, handle `webglcontextlost` (`e.preventDefault()`) + `webglcontextrestored`, render 1 static frame under `prefers-reduced-motion: reduce`, place a static poster beneath `<canvas>` (0 CLS), and call `.dispose()` on unmount.

```ts
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth <= 640 ? 2 : 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FRAME_INTERVAL = 1 / 30;
let acc = 0, inView = false;

function tick() {
  if (!inView || document.hidden || reduced) return;
  acc += clock.getDelta();
  if (acc < FRAME_INTERVAL) return;
  material.uniforms.uTime.value += Math.min(acc, 0.1);
  acc %= FRAME_INTERVAL;
  renderer.render(scene, camera);
}
const io = new IntersectionObserver(([e]) => {
  inView = e.isIntersecting;
  if (inView && !document.hidden && !reduced) { clock.start(); renderer.setAnimationLoop(tick); }
  else renderer.setAnimationLoop(null);
}, { threshold: 0.05 });
io.observe(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); renderer.setAnimationLoop(null); });
renderer.domElement.addEventListener('webglcontextrestored', () => { if (inView && !reduced) { clock.start(); renderer.setAnimationLoop(tick); } });
if (reduced) renderer.render(scene, camera);
```

## Sources & Method

Access date: `2026-12-30` (updated `2027-01-02`).

- FTC Final Rule on Consumer Reviews and Testimonials (16 CFR Part 465): https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-465 (`measured` regulation text)
- MDN WebGL Context Loss Best Practices: https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices (`observed snapshot` standard API guidance)
- Three.js `MeshPhysicalMaterial` documentation: https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial (`observed snapshot` API docs)
- Frame interval throttle, DPR cap (`2` mobile / `1.5` desktop), and grain tile sizing (`96x96`): `house preference` validated against headless Chromium profiling.
