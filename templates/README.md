# Cinema & Studio Engine Templates (Mode B)

Zero-dependency, MIT-licensed vanilla ES modules and GLSL shaders for **Mode B** flagship sites, studios, and product launches. Copy only the 1 to 2 modules your storyboard needs; never load all of them into a Mode A app.

All modules support `prefers-reduced-motion: reduce` and expose a clean `destroy()` (or `revert()`) method for React/Next.js/Vue/Svelte/Astro cleanup.

## ES Modules (`templates/modules/`)

| Module | Purpose | Quick Usage |
| :--- | :--- | :--- |
| `smooth-scroll-bridge.js` | Native-first damped wheel / Lenis bridge with velocity callback | `const sc = createSmoothScrollBridge({ onScroll: ({ progress, velocity }) => {} });` `/* later */ sc.destroy();` |
| `scroll-sequence.js` | 60fps Retina `<canvas>` WebP frame-sequence scrubber with progressive preload | `const seq = createScrollSequence({ canvas, frameCount: 60, getSrc: (i) => \`./frames/frame-\${String(i).padStart(4, '0')}.webp\` });` `seq.setProgress(0.4); seq.destroy();` |
| `webgl-image-plane.js` | Vanilla WebGL DOM-synced image plane with velocity skew + pointer ripple | `const plane = createWebGLImagePlane({ img, canvas });` `plane.setVelocity(v); plane.destroy();` |
| `split-text.js` | Accessible SplitText (`aria-label` safe, `0.12em` descender guard, `ResizeObserver`) | `const split = splitText(el, { type: 'words' });` `split.elements.forEach((n, i) => n.style.transitionDelay = \`\${i * 28}ms\`); split.revert();` |
| `inertia-gallery.js` | Pointer + touch drag gallery with velocity momentum and keyboard arrows | `const gal = createInertiaGallery({ container, track });` `gal.scrollToIndex(1); gal.destroy();` |
| `page-transition.js` | View Transitions API helper with curtain-wipe fallback | `const tx = createPageTransition();` `await tx.run(() => swapView());` |
| `micro-audio.js` | Opt-in (`muted: true` default) Web Audio click/hover synthesizer (`±4%` jitter) | `const sfx = createMicroAudio({ muted: true });` `sfx.setMuted(false); sfx.play('click'); sfx.destroy();` |
| `static-grain.js` | Zero-lag deterministic `96x96` monochrome noise tile into `--surface-grain` | `const tile = applyStaticGrain({ target: document.documentElement, opacity: 0.045 });` `/* CSS: background-image: var(--surface-grain); */` |

## GLSL Shaders (`templates/shaders/`)

| Shader | Purpose | Uniforms |
| :--- | :--- | :--- |
| `scroll-bend.glsl` | Vertex + fragment scroll-velocity curvature & micro RGB shift | `u_tex`, `u_velocity`, `u_pointer`, `u_time`, `u_resolution` |
| `bayer-dither.glsl` | 4x4 ordered Bayer stipple dithering with polarity flip | `u_resolution`, `u_time`, `u_polarity`, `u_ink`, `u_paper`, `u_pointer` |
| `ink-reveal.glsl` | Organic threshold mask wipe for editorial media entrances | `u_tex`, `u_progress`, `u_resolution`, `u_paper` |
| `ascii-luma.glsl` | Monochrome / single-accent luminance dot-matrix with calm pocket | `u_tex`, `u_resolution`, `u_cells`, `u_ink`, `u_bg`, `u_pocket` |

Each `.glsl` file separates vertex and fragment code with `// --- VERTEX ---` and `// --- FRAGMENT ---` markers for straightforward splitting in vanilla WebGL, Three.js, or OGL.
