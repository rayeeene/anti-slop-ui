# Living-UI & Cinema Engine Templates

Zero-dependency, MIT-licensed vanilla ES modules and GLSL shaders for adding tactile, responsive life to **Persuade**, **Operate** (pick at most 1 calm module), and **Experience** builds. Copy only the 1 to 2 modules your storyboard needs.

All modules support `prefers-reduced-motion: reduce`, adaptive Retina DPR (`2` mobile / `1.5` desktop), `IntersectionObserver` + `visibilitychange` off-screen pause where animated, and expose a clean `destroy()` (or `revert()`) method for React/Next.js/Vue/Svelte/Astro cleanup.

## ES Modules (`templates/modules/` - 12 total)

| Module | Purpose | Quick Usage |
| :--- | :--- | :--- |
| `smooth-scroll-bridge.js` | Native-first damped wheel / Lenis bridge with velocity callback (`enableWheelSmoothing: true` in `Experience` mode) | `const sc = createSmoothScrollBridge({ enableWheelSmoothing: true, damping: 0.11, onScroll: ({ progress, velocity }) => {} }); sc.destroy();` |
| `webgl-monolith.js` | Pure WebGL2 solid-lit extruded monolith + orbiting cubes (`alpha: true`, Canvas2D fallback) | `const m = createWebglMonolith(canvas, { accent: '#D96B27' }); m.setScroll(p); m.destroy();` |
| `scroll-sequence.js` | 60fps Retina `<canvas>` WebP frame-sequence scrubber with progressive preload | `const seq = createScrollSequence({ canvas, frameCount: 60, getSrc: (i) => \`./frames/frame-\${String(i).padStart(4, '0')}.webp\` }); seq.destroy();` |
| `webgl-image-plane.js` | Vanilla WebGL DOM-synced image plane with velocity skew + pointer ripple | `const plane = createWebGLImagePlane({ img, canvas }); plane.setVelocity(v); plane.destroy();` |
| `split-text.js` | Accessible SplitText (`aria-label` safe, `0.12em` descender guard, `ResizeObserver`) | `const split = splitText(el, { type: 'words' }); split.revert();` |
| `inertia-gallery.js` | Pointer + touch drag gallery with velocity momentum and keyboard arrows | `const gal = createInertiaGallery({ container, track }); gal.destroy();` |
| `page-transition.js` | View Transitions API helper with curtain-wipe fallback | `const tx = createPageTransition(); await tx.run(() => swapView());` |
| `static-grain.js` | Zero-lag deterministic `96x96` monochrome noise tile into `--surface-grain` | `applyStaticGrain({ target: document.documentElement, opacity: 0.045 });` |
| `ascii-cursor-field.js` | Retina ASCII cursor-wake, interference waves, or ordered dither field | `const f = createAsciiCursorField({ canvas, mode: 'wake', ink: '#1D4ED8' }); f.destroy();` |
| `cursor-light-stage.js` | Cursor-tracked directional light stage with cast geometric shadows (Canvas2D) | `const l = createCursorLightStage({ canvas, emitterColor: '#D96B27' }); l.destroy();` |
| `odometer-number.js` | Mechanical vertically clipped rolling-digit counter (`tabular-nums`) | `const o = createOdometerNumber(el, '59.9 fps'); o.set('60.0 fps'); o.destroy();` |
| `dot-matrix-loader.js` | Accessible `role="status"` LED dot-matrix or Unicode Braille thinking indicator | `const s = createDotMatrixLoader(el, { mode: 'braille', label: 'Running audit' }); s.destroy();` |

## GLSL Shaders (`templates/shaders/` - 6 total)

| Shader | Purpose | Uniforms |
| :--- | :--- | :--- |
| `scroll-bend.glsl` | Vertex + fragment scroll-velocity curvature & micro RGB shift | `u_tex`, `u_velocity`, `u_pointer`, `u_time`, `u_resolution` |
| `bayer-dither.glsl` | 4x4 ordered Bayer stipple dithering with polarity flip | `u_resolution`, `u_time`, `u_polarity`, `u_ink`, `u_paper`, `u_pointer` |
| `ink-reveal.glsl` | Organic threshold mask wipe for editorial media entrances | `u_tex`, `u_progress`, `u_resolution`, `u_paper` |
| `ascii-luma.glsl` | Monochrome / single-accent luminance dot-matrix with calm pocket | `u_tex`, `u_resolution`, `u_cells`, `u_ink`, `u_bg`, `u_pocket` |
| `liquid-glass-refract.glsl` | Cursor-reactive optical refraction lens with subtle RGB dispersion | `u_tex`, `u_resolution`, `u_pointer`, `u_radius`, `u_dispersion` |
| `ray-traced-emitters.glsl` | Soft ray-marched SDF shadows from a cursor-tracked emitter | `u_resolution`, `u_pointer`, `u_bg`, `u_emit` |

## Optional Agent Lint Hooks (`templates/hooks/`)

- `post-edit-lint.md` - Post-edit static lint hook instructions.
- `claude-settings-snippet.json` - Example hook configuration running `scripts/lint-static.mjs`.

Each `.glsl` file separates vertex and fragment code with `// --- VERTEX ---` and `// --- FRAGMENT ---` markers for straightforward splitting in vanilla WebGL, Three.js, or OGL.
