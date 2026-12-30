# Color, Surfaces, Elevation & Typography

Load this file when authoring semantic tokens, fixing contrast or dark-mode halation, crafting multi-layer shadows/glass, setting fluid type scales, or adding restrained kinetic text keyframes.

## 1. 3-Tier Semantic Color Architecture

Never reference raw palette primitives in components or name semantic tokens by hue (`bg/blue` breaks on rebrand). Split `bg/brand` and `text/brand` because dark-ground text needs higher lightness than button fills.

| Tier | Pattern | Example | Rule |
| :--- | :--- | :--- | :--- |
| **1. Primitive** | `--p-<hue>-<step>` | `--p-neutral-950`, `--p-accent-600` | Hidden from direct component CSS |
| **2. Semantic** | `--<cat>-<role>-<state>` | `--bg-canvas`, `--bg-surface`, `--text-muted`, `--border-subtle` | Only layer components reference |
| **3. Component** | `--<cmp>-<part>-<state>` | `--button-primary-bg-hover` | Optional override for complex widgets |

- **Perceptual scales (OKLCH / LCH):** Avoid raw HSL (uniform `L: 50%` makes yellow blinding and blue dark). Use a 10-step or 12-step contract: `1-2` canvas/subtle surface, `3-5` element default/hover/active, `6-8` subtle/focus/hover borders, `9-10` solid fills/hover, `11-12` muted/high-contrast text.
- **Tinted neutrals:** Mix `<5%` HSB saturation of the domain hue into whites, blacks, and grays. Avoid pure `#000000` paired with pure `#FFFFFF` body text (causes astigmatic halation); step off by `3-8%` lightness (`#0C0D0F` / `#F2F4F7`, `#14120B` / `#F7F7F4`, `#111412` / `#FAFBF9`).
- **Single-accent restraint:** Keep `95%+` of surface area neutral; spend 1 high-chroma accent volt strictly on the primary CTA, live indicator, or active selection. Never place dead un-tinted `#808080` gray text on colored fills; use translucent ink (`rgba(255,255,255,0.72)`) or a hand-picked tint of that hue.
- **HSB optical hue-shift math:**
  - *Darker (shadows / active):* `+S, -B`, shift hue `1-10deg` toward perceived luminosity minimums (`0deg` Red, `120deg` Green, `240deg` Blue).
  - *Lighter (hover / highlights):* `-S, +B`, shift hue `1-10deg` toward perceived luminosity maximums (`60deg` Yellow, `180deg` Cyan, `300deg` Magenta).

## 2. Contrast Floors (WCAG 2.2 AA vs. APCA `Lc` Advisory)

WCAG 2.2 AA is the conformance/legal floor. **APCA `Lc` is experimental (WCAG 3 exploratory), NOT a WCAG 2.2 conformance requirement**, and is listed below as advisory guidance only.

| Role | WCAG 2.2 AA Floor (Normative) | APCA `Lc` (Experimental Advisory) |
| :--- | :--- | :--- |
| Small / body copy (`14-16px`) | `>= 4.5:1` | `Lc 75-90` |
| Short UI labels / captions | `>= 4.5:1` | `Lc 60` |
| Large text (`>= 24px` regular OR `>= 18.66px` bold `>= 700`) | `>= 3.0:1` | `Lc 45` |
| Non-text UI borders, input edges, focus rings, icons | `>= 3.0:1` | `Lc 30+` |
| Purely decorative hairline dividers | N/A | `Lc 15` |

*Note on uppercase tracked micro-labels (`11-12px`, `+0.05em` to `+0.08em`):* This is an **optional house style**, not a universal requirement. Overuse across every section can feel repetitive or template-like; pair sparingly with plain sentence-case labels.

## 3. Dark Surface Ladder, Multi-Layer Shadows & Glass Floors

Separate **contact shadow** (tight, grounded), **ambient spread** (wide, soft, ink-tinted), and **`1px` specular top rim** (essential on dark canvases where black drop shadows vanish).

- **Dark elevation steps:** Canvas `#0C0D0F` -> Level 1 panel `#121417` -> Level 2 card/popover `#181A1F` -> Level 3 hover `#23262D`. Hairlines: `1px solid rgba(255,255,255,0.08-0.12)`. Text ladder: primary `~96%`, body `~82%`, secondary `~58%`, muted `~44%` (confirm AA contrast!).

```css
:root {
  /* Light canvas: ink-tinted contact + ambient + subtle top highlight */
  --shadow-card-light:
    0 1px 1px rgba(17, 20, 18, 0.04),
    0 6px 16px -6px rgba(17, 20, 18, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.72);

  /* Floating dark dock on light canvas */
  --shadow-dock-on-light:
    0 1px 2px rgba(10, 10, 12, 0.24),
    0 12px 28px -8px rgba(17, 20, 18, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.14);

  /* Front toast card */
  --shadow-toast:
    0 1px 2px rgba(17, 20, 18, 0.06),
    0 10px 24px -10px rgba(17, 20, 18, 0.14),
    0 0 0 1px rgba(17, 20, 18, 0.08);

  /* Modal on light canvas (pair with light scrim rgba(17,20,18,0.22) + blur(4px)) */
  --shadow-modal-light:
    0 2px 6px rgba(17, 20, 18, 0.08),
    0 28px 64px -20px rgba(17, 20, 18, 0.26),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);

  /* Dark canvas: rim-first elevation + deep well */
  --shadow-card-dark:
    0 1px 2px rgba(0, 0, 0, 0.45),
    0 14px 32px -12px rgba(0, 0, 0, 0.65),
    inset 0 1px 0 rgba(255, 255, 255, 0.10),
    0 0 0 1px rgba(255, 255, 255, 0.08);
}

/* Glass surface with alpha contrast floor + solid fallback */
.surface-glass-dark {
  background: rgba(18, 20, 23, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: var(--shadow-card-dark);
}
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .surface-glass-dark {
    background: rgba(18, 20, 23, 0.78); /* floor: >=0.72 dark, >=0.80 light */
    backdrop-filter: blur(18px) saturate(135%);
    -webkit-backdrop-filter: blur(18px) saturate(135%);
  }
}
```

## 4. Fluid Type Scale, Inverse Tracking & Mandatory Polish

Scale tracking in `em` so tightening adapts across fluid `clamp()` sizes. Decrease tracking and line-height as size grows; open both as size shrinks. When variable `opsz` is active, halve negative tracking (`-0.015em` to `-0.02em`).

| Token | Size (`clamp` / px) | `line-height` | `letter-spacing` | OpenType Features |
| :--- | :--- | :--- | :--- | :--- |
| `display-2xl` | `clamp(2.75rem, 6.2vw, 5.25rem)` (`44-84px`) | `0.94-1.02` | `-0.04em` to `-0.032em` | `"ss01" 1, "cv01" 1` |
| `display-xl` | `clamp(2.25rem, 4.4vw, 3.75rem)` (`36-60px`) | `1.02-1.08` | `-0.035em` to `-0.025em` | `"ss01" 1` |
| `heading-lg` | `clamp(1.625rem, 2.5vw, 2.25rem)` (`26-36px`) | `1.12-1.20` | `-0.025em` to `-0.018em` | default |
| `heading-md` | `1.25rem-1.5rem` (`20-24px`) | `1.25-1.32` | `-0.015em` | default |
| `body` | `0.875rem-1.125rem` (`14-18px`) | `1.50-1.60` | `0em` (never negative) | default |
| `micro-label` | `0.6875rem-0.75rem` (`11-12px`) | `1.20-1.35` | `+0.05em` to `+0.08em` | `"tnum" 1` if numeric |
| `metric-tabular` | `2rem-3.5rem` (`32-56px`) | `1.00` | `-0.03em` | `"tnum" 1, "lnum" 1` |

- **Weights:** Use 2 core weights (`400` and `500`, `600` max for rare emphasis). Avoid `700-900` headings and gradient text. Hierarchy comes from size and contrast, not heavy boldness.
- **Role pairing:** One grotesk UI face (`Geist`, `Inter`, `Inter Tight`, `Plus Jakarta Sans`) + at most one mono (`IBM Plex Mono`, `Geist Mono`, `DM Mono`) for numerals/meta and optionally one editorial serif (`Newsreader`, `Instrument Serif`) strictly for manifesto pivot phrases or journal titles.
- **Mandatory CSS rules:**
  - `h1, h2, h3 { text-wrap: balance; }`
  - `p { text-wrap: pretty; }`
  - `font-variant-numeric: tabular-nums lining-nums;` on all metrics, prices, tables, and clocks
  - `input, textarea, select { font-size: max(16px, 1rem); }` (prevents iOS Safari auto-zoom)
  - Use two-tone inline hierarchy (primary ink + muted support within `45-55ch`) to cut stacked heading/subhead/paragraph bloat.

## 5. Restrained Kinetic Text Keyframes (GPU-Only)

Always wrap in `@media (prefers-reduced-motion: no-preference)`. Guard descenders (`g, j, p, q, y`) on clipped line reveals with `padding-bottom: 0.12em; margin-bottom: -0.12em;`.

```css
/* Hero mount sequence (<960ms total) */
@keyframes heroRuleDraw { from { transform: scaleX(0); opacity: 0.4; } to { transform: scaleX(1); opacity: 1; } }
@keyframes baselineRise {
  from { transform: translate3d(0, 108%, 0); opacity: 0; }
  20%  { opacity: 1; }
  to   { transform: translate3d(0, 0, 0); opacity: 1; }
}
.line-mask { display: block; overflow: clip; padding-bottom: 0.12em; margin-bottom: -0.12em; }
@media (prefers-reduced-motion: no-preference) {
  .line-mask > span {
    display: inline-block;
    animation: baselineRise 640ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
    animation-delay: calc(var(--i, 0) * 85ms);
  }
}

/* Two-phase block-shutter reveal */
@keyframes blockShutter {
  0%   { transform: scaleX(0); transform-origin: left center; }
  48%  { transform: scaleX(1); transform-origin: left center; }
  52%  { transform: scaleX(1); transform-origin: right center; }
  100% { transform: scaleX(0); transform-origin: right center; }
}
@keyframes blockTextFlip { 0%, 49% { opacity: 0; } 50%, 100% { opacity: 1; } }

/* Word-by-word scroll scrub (display >= 28px only; never fade to 0) */
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .scrub-word {
      opacity: 0.2;
      animation: wordResolve linear both;
      animation-timeline: view(block);
      animation-range: entry calc(15% + var(--i, 0) * 3%) cover calc(45% + var(--i, 0) * 3%);
    }
  }
}
@keyframes wordResolve { from { opacity: 0.2; transform: translate3d(0, 6px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
```

- **NumberFlow digit slots:** Reserve for live KPIs, pricing toggles, and counters (`tabular-nums`, `650-800ms cubic-bezier(0.22, 1, 0.36, 1)`).
- **Hover vertical roll:** Stack two identical labels inside `overflow: hidden; height: 1.2em;`, translate `-50%` over `340ms cubic-bezier(0.16, 1, 0.3, 1)`.
- **Pointer-radius scramble:** Mono flourishes (`<= 18` chars) only under `@media (hover: hover) and (pointer: fine)`; never scramble body copy, H1s, or buttons.

## 6. 2025-2026 Native CSS Baseline Check (via `webstatus.dev`)

Verified against `https://api.webstatus.dev/v1/features` on `2026-12-30`.

| Feature | Baseline Status | Usage Rule |
| :--- | :--- | :--- |
| `color-mix()` | **Widely Available** | Safe directly in production tokens |
| `text-wrap: balance` | **Widely Available** | Safe for headings and short blocks |
| `font-optical-sizing: auto` | **Widely Available** | Halve negative display tracking when enabled |
| `oklch(from ...)` (relative colors) | **Newly Available** | Provide static hex/rgb fallback if supporting older engines |
| `@starting-style` + `allow-discrete` | **Newly Available** | Progressive enhancement for dialogs & popovers |
| `animation-timeline: scroll()/view()` | **Newly Available** | Gate with `@supports` + `prefers-reduced-motion` |
| `@view-transition` / `anchor-name` | **Newly Available** | Progressive enhancement with static fallback |
| `field-sizing: content` | **Newly Available** | Progressive enhancement for auto-growing textareas |
| `interpolate-size: allow-keywords` | **Limited (Chromium)** | Opt-in enhancement only; snap-to-auto safe fallback |

## Sources & Method

Access date: `2026-12-30`.

- W3C Understanding Contrast (Minimum) 1.4.3: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html (`standard`)
- W3C Understanding Non-text Contrast 1.4.11: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html (`standard`)
- WebStatus Baseline API: https://webstatus.dev/ (`measured`, 2026-12-30)
- APCA (exploratory contrast model, non-normative): https://github.com/Myndex/SAPC-APCA (`experimental`)
