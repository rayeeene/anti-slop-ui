# 14 - Pixlpin Section Templates & Randomized Mixer

Load this reference when you want genuinely varied Heroes, Pricing sections, Footers, and Micro-Components instead of repeating one familiar layout. Pairs directly with `config/design-catalog.json` (12 themes, 20 heroes, 18 living effects, 14 pricing, 16 footers, 18 micro-components = **98 entries**, built on **124 total audited `pixlpin.com` entries** across `08`, `09`, `13`, and `14`).

---

## 1. Using the Randomizer (`scripts/pick-design.mjs`)

Run this during Phase 1 before writing HTML/CSS so every project gets a fresh, mode-compatible combination:

```bash
# Fresh random combination for a landing page
node scripts/pick-design.mjs --mode persuade

# Reproducible seed for team consistency
node scripts/pick-design.mjs --mode experience --seed launch-q2 --json

# Ready-to-paste WCAG-AA-verified :root variables
node scripts/pick-design.mjs --mode operate --css

# Browse all available IDs
node scripts/pick-design.mjs --list
```

Never stack every dramatic motif onto one page. Use the picker's single **Hero + Living Moment + Pricing + Footer + 3 Micro-Components + `>= 3` Explicit Exclusions** as the project's structural lock inside `DESIGN.md`.

---

## 2. 14 Newly Audited Hero Templates (`H5`-`H18`)

*(Complements `H1`-`H4` in `references/08-pixlpin-section-patterns.md` plus `H19` Docs Index and `H20` Split Telemetry Workbench.)*

- **H5 - Orbiting Thumbnail Showcase:** Centered headline encircled by gently orbiting circular project thumbnails (https://pixlpin.com/d/n233-agency-hero).
- **H6 - Live Radar Scan Canvas:** Light-mode security hero with continuous circular radar sweep highlighting sample findings (https://pixlpin.com/d/deepsec-hero-section).
- **H7 - Seascape Editorial Photo:** Atmospheric full-bleed horizon photo pairing calm whitespace with restrained nav (https://pixlpin.com/d/editorial-agency-hero-with-seascape-photography).
- **H8 - Inset White Card Over Ambient Video:** Crisp centered white card floating over dark ambient motion (https://pixlpin.com/d/mq85-creative-studio-website-hero).
- **H9 - Botanical Sky + Glass Nav:** Sunlit outdoor field contrasted with frosted-glass dropdown navigation (https://pixlpin.com/d/runcycle-flower-field-landing-page-hero).
- **H10 - Cursor-Reactive Liquid Glass:** Moody dark hero with real-time chromatic liquid-glass lens bending toward pointer (https://pixlpin.com/d/liquid-glass-hero).
- **H11 - 3D Tactile Sketchbook Flip:** Interactive 3D sketchbook centerpiece whose pages flip open on interaction (https://pixlpin.com/d/personal-site-hero).
- **H12 - Swiss Grid + Rotating ASCII Globe:** Exposed hairline modular grid with bold grotesk type beside a rotating ASCII globe (https://pixlpin.com/d/swiss-grid-hero-with-rotating-ascii-globe).
- **H13 - Editorial Terminal + Dithered 3D:** High-contrast serif headline paired with a dithered looping 3D visual (https://pixlpin.com/d/fintech-market-terminal-hero-with-dithered-3d-botanical-visual).
- **H14 - Motion-Dithered Glyph Hero:** Pure dark starfield showcasing subject animation rendered purely in glyph dithering (https://pixlpin.com/d/interactive-glyph-dither-skiing-hero).
- **H15 - Ambient Fluid Ripple Pond:** Frosted nav and bold headline over reactive gentle fluid ripples (https://pixlpin.com/d/koi-fish-hero).
- **H16 - Minimal White + Fluid Ink Shader:** Clean white canvas anchored by a swirling fluid shader responding to pointer (https://pixlpin.com/d/interactive-fluid-shader-agency-landing-page).
- **H17 - Brush-to-Reveal Layered Surface:** Top coat layer users brush away with pointer to uncover vibrant artwork (https://pixlpin.com/d/interactive-powdered-sugar-portfolio-landing-page).
- **H18 - High-Impact Typographic Poster:** Saturated poster canvas dominated by monumental tight-tracked display wordmark (https://pixlpin.com/d/darkroom-engineering).

---

## 3. 10 Newly Audited Pricing Templates (`P4`-`P13`)

*(Complements `P1`-`P3` in `references/08` plus `P14` Transparent Open-Source Tier.)*

- **P4 - Hover-Reveal Badge Cards:** Side-by-side cards revealing contextual metadata and button color shift on hover (https://pixlpin.com/d/interactive-saas-pricing-cards-hover-transition).
- **P5 - Dark Dual-Matrix Volume Slider:** Top volume slider paired with transactional & campaign tier matrices (https://pixlpin.com/d/dark-mode-email-saas-interactive-pricing-component).
- **P6 - Rolling Odometer Billing Toggle:** Monthly/yearly switch driving mechanical rolling-digit flips (`odometer-number.js`) (https://pixlpin.com/d/pricing-toggle-number-flip-interaction).
- **P7 - Dark Mode Tri-Polarity Spotlight:** White, slate, and single high-contrast accent card on deep dark canvas (https://pixlpin.com/d/agency-pricing-section-in-dark-mode).
- **P8 - Light Fixed vs Dark Retainer:** Two light fixed-scope cards juxtaposed with one inverted obsidian retainer card (https://pixlpin.com/d/agency-subscription-pricing-table).
- **P9 - Event-Count Live Calculator:** Single focused card recalculating monthly price and quota live on slider drag (https://pixlpin.com/d/interactive-saas-pricing-calculator-slider).
- **P10 - 3D Rolling Sphere Tier Switch:** Metallic sphere rolling along track to toggle between two tiers (https://pixlpin.com/d/interactive-3d-rolling-sphere-pricing-switch).
- **P11 - Tactile Cardholder Wallet:** Stacked plan cards emerging from a tactile sleeve on hover/focus (https://pixlpin.com/d/interactive-cardholder-pricing-component).
- **P12 - Modular Cartridge Swapper:** Hardware-inspired modules swapping between monthly and annual plans (https://pixlpin.com/d/interactive-cartridge-pricing-card-animation).
- **P13 - Theme-Flipping Photo Card:** Membership card blending photography with a dark-to-light toggle (https://pixlpin.com/d/fitness-platform-pricing-cta-section).

---

## 4. 10 Newly Audited Footer Templates (`F7`-`F16`)

*(Complements `F1`-`F6` in `references/08`.)*

- **F7 - Interactive ASCII Shader Footer:** Dark directory paired with calm animated ASCII shader art below (https://pixlpin.com/d/creative-studio-ascii-shader-footer).
- **F8 - Refractive Light-Beam Pre-Footer:** Centered CTA hovering above a horizontal chromatic light seam (https://pixlpin.com/d/octolane-footer).
- **F9 - Warm Ochre Swiss Grid Footer:** Warm paper hairline grid dividing social icons from 4 link columns (https://pixlpin.com/d/minimal-grid-website-footer-exploration).
- **F10 - Draggable Sticker Canvas Footer:** Clean white footer with illustrated stickers visitors can drag around (https://pixlpin.com/d/interactive-draggable-landmark-stickers-footer).
- **F11 - 3D Glass Wordmark + Botanical:** Dark editorial footer nesting translucent wordmark among botanical artwork (https://pixlpin.com/d/moody-dark-botanical-website-footer).
- **F12 - Cursor-Tracking Character Footer:** Playful illustrated mascot amid links whose eyes subtly track pointer (https://pixlpin.com/d/interactive-eye-tracking-character-footer).
- **F13 - Kinetic Folder Wordmark Footer:** Oversized icon-constructed wordmark popping open gently on hover (https://pixlpin.com/d/interactive-folder-letters-website-footer).
- **F14 - Engraving Motion Loop Footer:** Fine-line monochrome engraving looping smoothly beneath directory columns (https://pixlpin.com/d/animated-train-footer).
- **F15 - Gravity Physics Artifact Footer:** Playable dark footer where illustrated artifacts drop and toss with physics (https://pixlpin.com/d/interactive-physics-portfolio-footer).
- **F16 - Grainy Horizon Landscape Footer:** Four balanced columns anchored over a rolling-hill gradient horizon (https://pixlpin.com/d/grainy-gradient-landscape-website-footer).

---

## 5. 16 Newly Audited Micro-Components, Hovers, Tabs & Loaders (`M1`-`M16`)

*(Complements `M17` Odometer Readout and `M18` Accessible `<dialog>` Command Palette.)*

- **M1 - Soft-Body Elastic Pill Button:** Translucent pill with gentle elastic detent on press/nudge (https://pixlpin.com/d/jello-button).
- **M2 - Lenticular Optical Card:** Vertical raster card shifting imagery gently across viewing angles (https://pixlpin.com/d/lenticular-card).
- **M3 - Holographic Foil Micro-Card:** Subtle cursor-tracked iridescent specular highlight confined to one emblem card (https://pixlpin.com/d/holographic-card).
- **M4 - Sand Disintegration Card Hover:** Windblown particle wipe transition between two editorial frames (https://pixlpin.com/d/dunes-particle-card-hover-interaction).
- **M5 - Elastic Curved Text Menu:** Navigation links bowing gently along curved spline paths on pointer sweep (https://pixlpin.com/d/elastic-curved-text-hover-interaction).
- **M6 - Spatial Shared Avatar Tooltip:** Overlapping avatar stack with one gliding tooltip morphing labels smoothly (https://pixlpin.com/d/spatial-avatar-tooltip-hover-interaction).
- **M7 - Curved Perimeter AI Tool Tabs:** Pill tabs sliding cleanly along the curved radius edge of an active card (https://pixlpin.com/d/draggable-curved-perimeter-tabs).
- **M8 - Fanned Folder Tab Pop-Up:** Index folder tabs fanning out crisp `2x` preview thumbnails on hover and focus (https://pixlpin.com/d/interactive-folder-tabs-portfolio-navigation).
- **M9 - Pixel-Dissolve Select Menu:** Minimal select dropdown whose closing list dissolves delicately into pixels (https://pixlpin.com/d/flying-dropdown-menu).
- **M10 - HUD Concentric Radial Dropdown:** Dark telemetry selector with fine concentric guide rings (https://pixlpin.com/d/jarvis-dropdown).
- **M11 - LED Dot-Matrix Thinking Pill:** `role="status"` pill pairing Thinking label with LED dot matrix (`dot-matrix-loader.js`) (https://pixlpin.com/d/thinking-state-dot-matrix-loaders).
- **M12 - Unicode Braille CLI Spinner:** Zero-asset Unicode Braille spinner frames for terminal/status pills (`dot-matrix-loader.js`) (https://pixlpin.com/d/braille-unicode-loading-indicators).
- **M13 - Fluid Progress Tank Loader:** Wave-shaped progress vessel showing live percentage in `tabular-nums` (https://pixlpin.com/d/waveloader-liquid-loading-animation-preview).
- **M14 - Tactile Paper Bento Widgets:** Paper-textured utility widgets for timer, metrics, status, and focus mode (https://pixlpin.com/d/minimal-paper-bento-widgets).
- **M15 - Swiss Crosshair Telemetry Grid:** Monochrome modular grid with alignment ticks and stark tabular blocks (https://pixlpin.com/d/swiss-style-bento-grid-component-exploration).
- **M16 - Analog Radio Dial Nav:** Circular ribbed tuning dial scrubbing smoothly across section labels (https://pixlpin.com/d/tactile-radio-dial-navigation-menu).

## Visual Appendix

- **Local MIT Manifest:** `references/screenshots/INDEX.json` (gallery: `references/screenshots/index.html`)
- **Visual Anchor (`demo/after.html`):** Shipped 2x reference captures for hero, showcase, pricing, and footer composition.
- **External Anchor (`captureRequired`):** `https://pixlpin.com/` (third-party template URLs are NOT redistributed; capture selected URLs on demand locally before claiming visual inspection).
- **Observe:** distinct hero geometry (`H1`-`H20`), matched polarity across hero/pricing/footer, and `>= 3` explicit exclusions.

## Sources & Method

Access date: `2026-12-30`. Every entry above was observed directly on `https://pixlpin.com/` and summarized as `observed snapshot` structural inspiration. Always preserve keyboard parity, WCAG 2.2 AA contrast, and `prefers-reduced-motion` fallbacks when adapting any animated pattern.
