# Motion Physics, Scroll Sovereignty & Open-Source Constants

Load this file when tuning hover latency, scroll-linked animations, Lenis damping, sticky `svh` runways, drawers, toasts, tooltips, or `prefers-reduced-motion` fallbacks.

## 1. Two-Speed Hover Latency & Zero-Displacement Rules

- **Stacked list rows, sidebar links, menus, utility chrome:** **`0ms`** instant hover fill (`dY = 0px`). Rapid pointer sweeps must feel razor-sharp with zero trailing smear.
- **Conversion CTAs & primary controls:** **`150-200ms cubic-bezier(0.22, 1, 0.36, 1)`** color/surface shift + `active:scale(0.97)` press detent (`70ms`).
- **Card hover lift:** **Banned (`dY = 0px`).** Use border, surface luminance, or shadow refinement instead of `translateY(-4px)`.
- **Single-image hover zoom:** **Banned (`scale: 1`).** Reserve `scale(1.10)` (`400ms ease-out`) strictly for multi-image collection triptychs.
- **Explicit properties only:** Never write `transition: all` on custom controls. Compositor-friendly animations use `transform`, `opacity`, and `clip-path`. Paint-only transitions (`background-color`, `border-color`, `color`) are fine for small hover feedback, but trigger paint rather than staying strictly compositor-only.
- **Library conflict (`shadcn/ui` v4):** Verified `2026-12-30` that `shadcn/ui` v4 `button.tsx` includes `transition-all` in its base class. Patch it to explicit properties (`transition-[color,background-color,border-color,box-shadow,transform]`) or suppress with an explicit reason comment.
- **Hover gating:** Always wrap hover styles inside `@media (hover: hover)` so touch devices never get stuck hover states.

## 2. Duration & Curve Budget Table

| Interaction | Duration | Curve | Notes |
| :--- | :--- | :--- | :--- |
| Micro feedback (toggles, press) | `100-160ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | Exits faster (`~100-150ms`) |
| Tooltips & origin-aware popovers | `125-200ms` | `cubic-bezier(0.23, 1, 0.32, 1)` | Enter from `scale(0.95)`, never `scale(0)` |
| Dropdowns & selects | `150-250ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | Open on `mousedown` |
| Drawers / sheets | `200-500ms` | `cubic-bezier(0.32, 0.72, 0, 1)` | Asymmetric open (`500ms`) / close (`300ms`) |
| View Transition morph | `380-460ms` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Only where hierarchy overlaps |
| Architectural hero mount / wipe | `600-850ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | Hero mount & curtain wipes only |
| Viscous polarity plume bridge | `700-1100ms` | `cubic-bezier(0.65, 0, 0.35, 1)` | Radial blur section transition |

## 3. Verbatim Open-Source Physics Constants

### `emilkowalski/sonner` (13.8k stars)
```ts
const VISIBLE_TOASTS_AMOUNT = 3;
const VIEWPORT_OFFSET = '24px';
const MOBILE_VIEWPORT_OFFSET = '16px';
const TOAST_LIFETIME = 4000;
const TOAST_WIDTH = 356;
const GAP = 14;
const SWIPE_THRESHOLD = 45; // dismiss if |swipe| >= 45 || velocity > 0.11
const TIME_BEFORE_UNMOUNT = 200;
```
Stacking: `--scale: var(--toasts-before) * 0.05 + 1;`, layout `400ms`, exit/shadow `200ms ease-out`.

### `emilkowalski/vaul` (8.9k stars)
```ts
export const TRANSITIONS = { DURATION: 0.5, EASE: [0.32, 0.72, 0, 1] };
export const VELOCITY_THRESHOLD = 0.4;
export const CLOSE_THRESHOLD = 0.25;
export const SCROLL_LOCK_TIMEOUT = 100;
export const BORDER_RADIUS = 8;
export const NESTED_DISPLACEMENT = 16;
export const WINDOW_TOP_OFFSET = 26;
```
Drag handle visual `32x5px`, touch target expanded to `44x44px`.

### `darkroomengineering/lenis` (18.0k stars)
- Default easing: `(t) => Math.min(1, 1.001 - 2 ** (-10 * t))`
- Core defaults: `smoothWheel = true`, **`syncTouch = false`** (always native touch), `lerp = 0.1` (`0.08` snappy SaaS), `overscroll = true`.
- Escape hatches: `data-lenis-prevent` on scrollable modals, tables, and code blocks.
- Dynamic `prefers-reduced-motion: reduce` bypass checked at scroll time.

### `radix-ui/primitives` (19.9k stars)
- Tooltip: `DEFAULT_DELAY_DURATION = 700` ms, `skipDelayDuration = 300` ms.
- Popover: `modal = false` default, collision-aware `avoidCollisions = true`.

## 4. Scroll Sovereignty, `scrollbar-gutter` & Sticky `svh` Budgets

- **Zero modal shift:** Set `scrollbar-gutter: stable;` on `html` (**never** `both-edges`, which leaves a blank gutter strip on the left edge of dark/framed pages).
- **Zero scroll-handler layout thrash:** Precompute offsets in `measureLayout()` on init, `document.fonts.ready`, `resize`, and `ResizeObserver(document.body)`. Never call `getBoundingClientRect()` or mutate `:root` CSS vars inside scroll listeners. Drive scroll effects exclusively via GPU `transform` (`translate3d`, `scale`, `scaleX`) and `opacity`.
- **Sticky ancestors:** Never set `overflow: hidden/auto/scroll` on ancestors of `position: sticky` (use `overflow-x: clip` only).
- **Sticky `svh` budgets (never `vh`):** Max `2-3` pinned scenes per page (`<= 10%` of scroll distance). Single clip reveal: `180-220svh`; 2-3 state showcase: `250-320svh`; hard cap: `400svh`. Hold first `10%` and last `10%` as settle plateaus.
- **Horizontal-on-vertical rail math:** Wrapper height `calc(100svh + (W - V) * 1.15)` with native `scroll-snap` fallback when `animation-timeline: view()` is unsupported.
- **Flatten on mobile & reduced motion:** Disable sticky runways below `900px` and under `prefers-reduced-motion: reduce`.

## 5. Copy-Paste Scroll Progress, Plume Bridge & View Transition CSS

```css
/* Scroll-progress bar + clip-path curtain wipe */
.scroll-pill__bar { transform-origin: 0% 50%; transform: scaleX(1); }
@supports (animation-timeline: scroll()) {
  @media (prefers-reduced-motion: no-preference) {
    .scroll-pill__bar { transform: scaleX(0); animation: scrollProgressX linear both; animation-timeline: scroll(root block); }
    .plate-wipe {
      clip-path: inset(100% 0 0 0 round 12px);
      animation: plateCurtainUp cubic-bezier(0.16, 1, 0.3, 1) both;
      animation-timeline: view(block);
      animation-range: entry 10% entry 65%;
    }
  }
}
@keyframes scrollProgressX { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes plateCurtainUp {
  0%   { clip-path: inset(100% 0 0 0 round 12px); transform: translate3d(0, 24px, 0) scale(1.03); }
  100% { clip-path: inset(0% 0 0 0 round 12px);   transform: translate3d(0, 0, 0) scale(1); }
}

/* Fine-pointer magnetic clamping (<= 4px X, <= 3px Y) & theme switch flash guard */
@view-transition { navigation: auto; }
::view-transition-group(*) { animation-duration: 420ms; animation-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1); }

/* Reduced-motion safety net: prefer explicit per-component opt-out over blanket 0.01ms !important,
   which can break JS relying on animationend/transitionend. Pair with JS matchMedia checks. */
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .scroll-pill__bar, .plate-wipe, .ambient-loop {
    animation: none !important;
    transition: none !important;
    transform: none !important;
  }
}
```

## Sources & Method

Access date: `2026-12-30`.

- `emilkowalski/sonner` (13,866 stars as of 2026-12-30): https://github.com/emilkowalski/sonner (`measured`)
- `emilkowalski/vaul` (8,903 stars as of 2026-12-30): https://github.com/emilkowalski/vaul (`measured`)
- `darkroomengineering/lenis` (18,104 stars as of 2026-12-30): https://github.com/darkroomengineering/lenis (`measured`)
- `radix-ui/primitives` (19,984 stars as of 2026-12-30): https://github.com/radix-ui/primitives (`measured`)
- `shadcn/ui` v4 `button.tsx`: https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/button.tsx (`measured`, 2026-12-30)

- **CSS Custom Properties as JS -> CSS bridge:** During drags/scrolls, write `--offset`, `--scale`, `--swipe-amount-x` directly to DOM refs (zero React re-renders per frame).
- **Theme switch:** Temporarily disable transitions globally during light/dark swaps to prevent half-blended color flashes.
- **Sibling-dimming index hover:** On hairline index lists (`@media (hover: hover)`), dim inactive siblings to `opacity: 0.28`, nudge hovered title `+12px` (`380ms cubic-bezier(0.22, 1, 0.36, 1)`), and keep the native OS cursor.
