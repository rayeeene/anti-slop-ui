# Living-UI & Cinema Engine Templates

Zero-dependency, MIT-licensed vanilla ES modules and GLSL shaders for **Persuade**, **Operate** (pick at most 1 calm module), and **Experience** builds. Copy only the modules your storyboard uses.

## Tested Guarantee Matrix (`templates/modules/` - 12 total)

Every guarantee below reflects the actual implementation in `v1.1.5` (rather than a blanket claim):

| Module | Purpose | Reduced-Motion Change | Offscreen Pause | Cleanup / Restore | DPR Cap | Context-Loss / Error Fallback |
| :--- | :--- | :---: | :---: | :--- | :---: | :--- |
| `smooth-scroll-bridge.js` | Native-first damped wheel bridge (bypasses `ctrl`/`meta` zoom & nested scrollers, normalizes `deltaMode`) | Yes (live listener) | N/A | `destroy()` removes listeners & rAF | N/A | Native scroll fallback |
| `webgl-monolith.js` | Pure WebGL2 solid-lit extruded monolith + orbiting cubes | Yes (live listener) | Yes (`IO` + `vis`) | `destroy()` deletes program/shaders/VAO/buffers | `2` / `1.5` | Rebuilds on restore; Canvas2D fallback |
| `scroll-sequence.js` | Retina `<canvas>` WebP frame-sequence scrubber | Yes (live listener) | Yes (`IO` + `vis`) | `destroy()` cancels rAF, clears cache & fallback | `2` / `1.5` | Null-ctx & load-error state + optional `posterSrc` |
| `webgl-image-plane.js` | Vanilla WebGL DOM-synced image plane with velocity skew | Yes (live listener) | Yes (`IO` + `vis`) | `destroy()` deletes GL refs, restores `<img>` | `2` / `1.5` | Rebuilds on restore; reveals `<img>` on loss |
| `split-text.js` | Accessible SplitText (`aria-label` safe, `0.12em` descender guard) | Yes (live listener) | N/A | `revert()` / `destroy()` restores original DOM nodes | N/A | Preserves nested `<em>`/`<a>` markup |
| `inertia-gallery.js` | Pointer + touch drag gallery with momentum & keyboard arrows | Yes (instant snap) | N/A | `destroy()` restores inline styles, `tabindex`, `role`, `aria-label` | N/A | Handles `pointercancel` safely |
| `page-transition.js` | View Transitions API helper with curtain-wipe fallback | Yes (instant swap) | N/A | `destroy()` cancels token, clears timers, removes curtain | N/A | Serializes concurrent `run()` calls |
| `static-grain.js` | Deterministic monochrome noise PNG tile into `--surface-grain` | Static (0 loop) | Static (0 loop) | `removeStaticGrain()` removes CSS custom property | Fixed tile | Clamps `size` (`8-512`), `opacity` (`0.01-0.12`) |
| `ascii-cursor-field.js` | Retina ASCII cursor-wake, interference waves, or ordered dither field | Yes | Yes (`IO` + `vis`) | `destroy()` removes listeners & rAF | `2` / `1.5` | Static frame under reduced motion |
| `cursor-light-stage.js` | Cursor-tracked directional light stage with cast geometric shadows | Yes | Yes (`IO` + `vis`) | `destroy()` removes listeners & rAF | `2` / `1.5` | Static frame under reduced motion |
| `odometer-number.js` | Vertically clipped rolling-digit counter (`tabular-nums`) | Yes (instant swap) | N/A | `destroy()` cancels all pending rAFs & restores attrs | N/A | Rapid `set()` cancels stale frames |
| `dot-matrix-loader.js` | Accessible `role="status"` LED / Braille thinking indicator | Yes (live listener) | Yes (`vis`) | `destroy()` restores original DOM nodes, `role`, `aria-live`, styles | N/A | Stops interval when hidden |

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
