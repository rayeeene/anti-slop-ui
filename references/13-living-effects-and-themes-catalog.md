# 13 - Living Effects, Physics & 12 WCAG-AA-Verified UI Themes

Load this reference whenever a clean UI feels **too dry** and needs one grounded, interactive living moment (without turning into noisy AI slop), or when choosing a fresh, non-repetitive UI theme via `scripts/pick-design.mjs`.

---

## 1. Anti-Dry Rule: One Grounded Living Centerpiece

Passing hygiene gates alone can produce tidy, lifeless pages. To make **Persuade**, **Experience**, and select **Operate** surfaces feel crafted and alive:
- Pick **1 grounded living centerpiece** from Section 2 (never stack 4 noisy canvases on one screen).
- Anchor it to real product data or pointer interaction (no gratuitous neon blur blobs).
- Keep the surrounding typography, tables, and body copy calm and matte.
- Enforce **reduced-motion parity**: every looping canvas, shader, odometer, and dot-matrix indicator must settle cleanly to a crisp static frame under `prefers-reduced-motion: reduce`.
- **Pair with richness, not wireframes:** See [references/06-flagship-studio-craft.md](./06-flagship-studio-craft.md) ("Anti-Wireframe Richness Checklist") for pairing living centerpieces with Editorial Sans + Italic Serif tension, `clamp(5.5rem, 10vw, 9.5rem)` macro-rhythm, and recessed/elevated physical surface depth.

---

## 2. 18 Audited Living / 3D / WebGL / ASCII / Shader / Kinetic Effects

Distilled from `https://pixlpin.com/` (`observed snapshot`, accessed `2026-12-30`). Paired with starter zero-dep modules in `templates/modules/` and shaders in `templates/shaders/`.

| ID | Effect | URL | Mechanics & Best Fit | Starter Module / Shader |
| :--- | :--- | :--- | :--- | :--- |
| **E1** | Ray-Traced Emitters | https://pixlpin.com/d/ray-traced-webgl-shader | Cursor shifts circular emitter angles casting crisp real-time shadows on dark canvas. | `templates/shaders/ray-traced-emitters.glsl` |
| **E2** | Fractal Dither Day-Night | https://pixlpin.com/d/interactive-fractal-dithering-shader-with-day-night-slider | Vertical slider flips luminance polarity & stipple density on ordered dither scene. | `templates/shaders/bayer-dither.glsl` |
| **E3** | Liquid Glass Refraction | https://pixlpin.com/d/interactive-webgl-liquid-glass-and-refraction-shaders | Draggable translucent lens optically refracts underlying type/media. | `templates/shaders/liquid-glass-refract.glsl` |
| **E4** | Shader Playground | https://pixlpin.com/d/radiant-webgl-shaders-and-visual-effects-library | Obsidian focal shader wired to 2-3 restrained live parameter controls. | `templates/modules/cursor-light-stage.js` |
| **E5** | Cursor Wake in ASCII | https://pixlpin.com/d/cursor-wake-in-ascii | Pointer leaves decaying ASCII glyph wake with Ink/Dot/Hex mode pills. | `templates/modules/ascii-cursor-field.js` |
| **E6** | ASCII Interference Waves | https://pixlpin.com/d/ascii-waves-component-playground | Continuous undulating wave interference purely in monospace ASCII glyphs. | `templates/modules/ascii-cursor-field.js` |
| **E7** | ASCII Ambient Ocean | https://pixlpin.com/d/minimal-ai-chat-with-animated-ascii-sharks | Light prompt composer resting over calm low-contrast moving ASCII scene. | `templates/modules/ascii-cursor-field.js` |
| **E8** | ASCII Glitch Ripple Hover | https://pixlpin.com/d/ascii-glitch-ripple-hover-effect | Radial glyph scramble ripple around pointer sweep on mono lists. | `templates/modules/ascii-cursor-field.js` |
| **E9** | Tactile Jelly WebGL Slider | https://pixlpin.com/d/tactile-webgl-slider | Elastic draggable slider driving a rotating focal solid + tabular readout. | `templates/modules/cursor-light-stage.js` |
| **E10** | Orbital Particle Sphere | https://pixlpin.com/d/webgl-particles | Luminous particle sphere ringed by orbital paths and quiet HUD markers. | `templates/modules/cursor-light-stage.js` |
| **E11** | 3D Morphing Particles | https://pixlpin.com/d/interactive-3d-particle-webgl-portfolio | Spatial particle cluster morphing smoothly across geometric states. | `templates/modules/cursor-light-stage.js` |
| **E12** | Refracting Glass Ring | https://pixlpin.com/d/cats-in-glass | Faceted rotating glass ring refracting crisp cards on stark light ground. | `templates/shaders/liquid-glass-refract.glsl` |
| **E13** | Falling Sand Typography | https://pixlpin.com/d/the-weight-of-words | Monochrome display type dissolving into gravity-driven glyph particles. | `templates/modules/split-text.js` |
| **E14** | Organic Wireframe Ribbon | https://pixlpin.com/d/wireframe-worm | Segmented wireframe form undulating on a continuous periodic loop. | `templates/modules/cursor-light-stage.js` |
| **E15** | Tearable Cloth Reveal | https://pixlpin.com/d/interactive-tearable-mesh-flower-poster-experiment | Drag mask peeling back textured scrim to reveal editorial plate underneath. | `templates/shaders/ink-reveal.glsl` |
| **E16** | 3D Paper Peel Sheet | https://pixlpin.com/d/paper-peel | Warm paper sheet curling and peeling realistically in perspective on hover. | `templates/modules/webgl-image-plane.js` |
| **E17** | Voice Particle Orb | https://pixlpin.com/d/orbloom-voice-orb | Calm pulsing orb synced to preset pills for AI/voice workspaces. | `templates/modules/dot-matrix-loader.js` |
| **E18** | 3D Kinetic Ribbon Type | https://pixlpin.com/d/interactive-3d-kinetic-typography-banner | Looping spatial type ribbon with velocity damping & reduced-motion stop. | `templates/modules/split-text.js` |

---

## 3. Living-UI Engineering Physics (`house preference`, GPU-safe)

1. **Adaptive Retina DPR Cap:** Cap canvas/WebGL backing resolution at `2` on phones (`<= 640px`) and `1.5` on desktop so screenshots and glyphs stay sharp without draining laptop batteries.
2. **Continuous `C-infinity` Periodic Loops:** Drive ambient loops with `theta = (sec / T) * Math.PI * 2` and integer harmonics rather than modulo resets `(sec % T) / T`, eliminating jump/slip frames on loop wrap.
3. **Still Core + Reactive Orbitals:** Lock primary 3D focal marks still; let only surrounding secondary elements (light angles, particle wakes, subtle ripples) respond to pointer movement.
4. **Dynamic Flank Alignment:** On asymmetric grids where an ambient canvas frames a centerpiece element, measure its real `getBoundingClientRect()` via `ResizeObserver` on init and resize (never inside scroll listeners).
5. **Seamless Canvas Edge Melt:** Blend full-bleed canvases into adjacent solid bands with a vertical `destination-in` alpha fade + CSS `mask-image`, and use `object-fit: cover` on background canvases.
6. **Always Ship a Static / Canvas2D Fallback:** Guard WebGL with `webglcontextlost` handling and fall back gracefully to Canvas2D or crisp matte CSS if WebGL is unavailable.
7. **Off-Screen Pause:** Wire every animated loop to `IntersectionObserver` + `visibilitychange` so scrolled-away canvases consume zero frames.

---

## 4. 12 WCAG-AA-Verified UI Themes (`config/design-catalog.json`)

Every theme below is verified by `npm test` for `>= 4.5:1` contrast across `ink/bg`, `ink/surface`, `inkMuted/bg`, `inkMuted/surface`, and `accentInk/accent`. Use `node scripts/pick-design.mjs --mode <mode> --css` to export `:root` tokens.

| ID | Polarity | Background / Surface | Ink / Muted | Accent / Ink | Font Pairing |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `alabaster-devtool` | Light | `#F7F8FA` / `#FFFFFF` | `#111318` / `#4A5262` | `#1D4ED8` / `#FFFFFF` | Inter + IBM Plex Mono |
| `warm-editorial-linen` | Light | `#FAF7F2` / `#FFFFFF` | `#1A1714` / `#595249` | `#9A3412` / `#FFFFFF` | Newsreader + Inter |
| `swiss-ochre-grid` | Light | `#F6F2E9` / `#FFFFFF` | `#141414` / `#4E4941` | `#9A4A10` / `#FFFFFF` | Inter + IBM Plex Mono |
| `obsidian-cinema` | Dark | `#0C0E12` / `#141820` | `#F3F4F6` / `#9CA3AF` | `#D96B27` / `#0C0E12` | Inter + IBM Plex Mono |
| `botanical-daylight` | Light | `#F4F7F4` / `#FFFFFF` | `#122019` / `#42544B` | `#0E6B4F` / `#FFFFFF` | Newsreader + Inter |
| `neo-mono-terminal` | Dark | `#0E1114` / `#161B20` | `#EDF2F7` / `#9AA6B2` | `#34D399` / `#081410` | IBM Plex Mono + Inter |
| `hardware-glass-atelier` | Light | `#F2F4F8` / `#FFFFFF` | `#10141C` / `#495264` | `#3730A3` / `#FFFFFF` | Inter + IBM Plex Mono |
| `high-contrast-poster` | Light | `#FFFFFF` / `#F4F4F5` | `#0E0E10` / `#4A4A52` | `#B91C1C` / `#FFFFFF` | Inter Tight + Mono |
| `charcoal-sand-studio` | Dark | `#121110` / `#1C1A18` | `#F2EFE9` / `#ABA49B` | `#E2B778` / `#121110` | Newsreader + Inter |
| `tactile-ceramic` | Light | `#F5F3EF` / `#FFFFFF` | `#1B1917` / `#575049` | `#6D28D9` / `#FFFFFF` | Inter + Newsreader |
| `deep-indigo-optics` | Dark | `#0B1020` / `#131A30` | `#EEF2FF` / `#A5B0C9` | `#38BDF8` / `#08111F` | Inter + IBM Plex Mono |
| `nordic-slate-ledger` | Light | `#F5F7FA` / `#FFFFFF` | `#0F172A` / `#475569` | `#0F766E` / `#FFFFFF` | Inter + IBM Plex Mono |

## Visual Appendix

- **Local MIT Manifest:** `references/screenshots/INDEX.json` (gallery: `references/screenshots/index.html`)
- **Visual Anchor (`demo/after.html`):** Shipped 2x section captures demonstrating dark obsidian polarity with solid-lit WebGL2 monolith and hairline chrome.
- **External Anchor (`captureRequired`):** `https://pixlpin.com/` (18 linked third-party demos are NOT redistributed; capture on demand locally via `node scripts/capture-refs.mjs <url> --out references/screenshots`).
- **Observe:** transparent canvas edge blending (`alpha: true` / radial fade), theme polarity fidelity, and single-accent restraint.

## Sources & Method

Access date: `2026-12-30`. All living effects and theme aesthetics are `observed snapshot` / `house preference` options; contrast ratios are mathematically checked in `tests/run.mjs`.

- Pixlpin live inspiration archive (18 living-effect entries listed above): https://pixlpin.com/ (`observed snapshot`, 2026-12-30)
- W3C WCAG 2.2 AA Contrast (SC 1.4.3): https://www.w3.org/TR/WCAG22/ (`standard`)
