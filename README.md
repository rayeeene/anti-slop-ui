# `Anti-Slop UI`

An open-source AI coding skill that eliminates AI-generated UI slop and lifts interfaces to two distinct peaks of craft: **Mode A (Calm Precision Utility UI/UX)** for SaaS apps and tools, and **Mode B (Cinematic 3-Act Flagships)** with ready-to-use ES modules and GLSL shaders for launches, studios, and editorial brands.

![anti-slop-ui v1.1 before and after showcase](demo/x-launch-card.png)

**Live Interactive Comparison:** [rayeeene.github.io/anti-slop-ui](https://rayeeene.github.io/anti-slop-ui/) (draggable Before/After curtain slider comparing `0/100` vs `100/100` live in the browser)

---

## Why `anti-slop-ui` Is Different

1. **4-Tool CLI Suite:**
   - `scripts/audit-slop.mjs` - Executable Playwright DOM/CSS linter v2 (`0-100`, 13 checks: WCAG 2.2 contrast, semantic a11y, heading ladder, Retina canvas DPR, reduced-motion, `clientWidth` overflow).
   - `scripts/profile-motion.mjs` - Live Scroll FPS, CLS, LCP, long tasks (`>50ms`), canvas blankness, sticky runway budget, and optional `--record` WebM capture.
   - `scripts/extract-dna.mjs` - Live URL Design DNA extractor powering the Nolan Method (study canon, lock grounded physics, mutate 1-2 product-native signatures).
   - `scripts/prep-media.mjs` - FFmpeg optimizer for scroll-scrubbed WebP frame sequences (`manifest.json` + `poster.webp`) and muted web videos (`H.264 + WebM + poster.webp`).
2. **Cinema & Studio Engine (`templates/`):** 7 zero-dependency, MIT-licensed vanilla ES modules (`smooth-scroll-bridge`, `scroll-sequence`, `webgl-image-plane`, `split-text`, `inertia-gallery`, `page-transition`, `static-grain`) plus 4 production GLSL shaders (`scroll-bend`, `bayer-dither`, `ink-reveal`, `ascii-luma`).
3. **Dual-Mode Craft & Anti-Clone Guardrails:** Routes dashboards/tools to **Mode A** (calm mathematical restraint, `0ms` list hover) and launches/studios to **Mode B** (3-Act film pacing, Scroll-Beat Storyboard, 6 structurally different Archetypes, `>= 3` Explicit Exclusions).
4. **Brownfield / Existing Repo Safety:** Detects React/Next.js/Vue/Svelte, Tailwind v3/v4, and shadcn/Radix tokens and maps passes onto existing systems without clobbering business logic or adding unnecessary dependencies.
5. **Progressive Disclosure:** `SKILL.md` stays lean (under 160 lines) and routes agents selectively across 9 focused reference guides and `templates/README.md`.

---

## Install

### `npx skills add` (`skills.sh`)
```bash
npx skills add rayeeene/anti-slop-ui
```

### Claude Code / Codex / Cursor / Antigravity
```bash
git clone https://github.com/rayeeene/anti-slop-ui.git ~/.agents/skills/anti-slop-ui
cd ~/.agents/skills/anti-slop-ui && npm install
```

*(For Antigravity global discovery, clone into `~/.gemini/config/skills/anti-slop-ui` instead.)*

---

## CLI Tools

### 1. Executable Anti-Slop Linter v2
```bash
node scripts/audit-slop.mjs demo/before.html
node scripts/audit-slop.mjs demo/after.html --fold demo/after-fold.png --mobile-shot demo/after-mobile.png
node scripts/audit-slop.mjs https://your-site.com --json
```

### 2. Live Motion & Scroll FPS Profiler
```bash
node scripts/profile-motion.mjs demo/after.html
node scripts/profile-motion.mjs https://your-site.com --record ./scroll-preview.webm --json
```

### 3. Live URL Design DNA Extractor
```bash
node scripts/extract-dna.mjs https://zed.dev --out zed-dna.json
node scripts/extract-dna.mjs demo/after.html
```

### 4. FFmpeg Scroll-Sequence & Web-Video Prep
```bash
node scripts/prep-media.mjs hero.mp4 --mode sequence --fps 24 --width 1280 --out ./media-out
node scripts/prep-media.mjs hero.mp4 --mode web-video --width 1280 --out ./media-out
node scripts/prep-media.mjs sample.mp4 --mode sequence --dry-run
```

---

## Verified v2 Scorecard (`Ledgerline` Demo)

Same fictional B2B fintech product, completely distinct palette (**Cool Limestone `#F4F4F0` <-> Deep Slate-Graphite `#0E1113` + Signal Emerald-Teal `#0F6B54` / `#36C29F`**), rebuilt with a `4x4` Bayer ordered-dither telemetry canvas, static `96x96` surface micro-grain, expanding 3-panel horizontal accordion, sibling-dimming corridor index, Baymard form, and monumental edge-cropped footer.

| Check (v2) | `demo/before.html` | `demo/after.html` |
| :--- | :--- | :--- |
| **Slop Score** | **`0/100`** | **`100/100`** |
| Horizontal overflow (`clientWidth`) | `FAIL (-20)` (`mobile=394px`) | `PASS` (`0px / 0px`) |
| `transition: all` usage | `FAIL (-15)` (`7 elements`) | `PASS` (`0 elements`) |
| Card lift / image zoom | `FAIL (-15)` (`lifts=4, zooms=2`) | `PASS` (`dY=0px, scale=1`) |
| Halation (`#000` / `#fff`) | `FAIL (-10)` | `PASS` (`#F4F4F0 / #111618`) |
| Hit targets (`>=24px / 44px`) | `FAIL (-10)` (`4 <24px`) | `PASS` (all controls clear) |
| AI copy slop scanner | `FAIL (-15)` (`8 hype, 7 emoji, 5 emDash`) | `PASS` (clean copy) |
| WCAG 2.2 contrast | `FAIL (-10)` (`1.04:1 < 4.5:1`) | `PASS` (all sampled text AA) |
| Semantic a11y & headings | `WARN (-4)` (`skip-h1->h3`) | `PASS` (valid ladder & names) |
| Retina canvas integrity | `PASS` (no canvas) | `PASS` (`2 canvases crisp`) |
| Reduced-motion & focus CSS | `WARN (-8)` (both missing) | `PASS` (both present) |
| Precision UX checks | `WARN (-12)` (`nonTabular, <16px, 3 CTAs`) | `PASS` (all checks clear) |
| Craft & hierarchy gate | `PASS` (`H1=3.26x`) | `PASS` (`H1=4.27x, 4 radii`) |
| Console & image integrity | `PASS` (`0 errors`) | `PASS` (`0 errors`) |

---

## Repository Structure

```text
anti-slop-ui/
├── SKILL.md                              # Lean 2-phase / 9-pass entrypoint + Nolan Method + Brownfield safety
├── README.md                             # Docs, 4-tool CLI suite, multi-agent installs, v2 scorecard
├── index.html                            # Redirects GitHub Pages to ./demo/compare.html
├── package.json                          # ESM manifest v1.1.3 + playwright-core dependency
├── .github/workflows/ci.yml              # SKILL.md, leak, template syntax, audit-slop, extract-dna, motion checks
├── references/
│   ├── 01-empirical-laws-and-layout.md   # Empirical 30 (6 disproved myths), hero specs, grid, Z-layers
│   ├── 02-color-surfaces-and-type.md     # 3-tier tokens, APCA/WCAG, shadows, fluid type, 2025-2026 CSS baseline
│   ├── 03-components-and-saas-ux.md      # Concentric radii, buttons, 8 states, tables, forms, UX benchmarks
│   ├── 04-motion-and-micro-physics.md    # Two-speed hover, dY=0, Sonner/Vaul/Lenis/Radix constants
│   ├── 05-media-webgl-and-imagery.md     # 2x screenshot rules, 6 photo recipes, grain, WebGL guards
│   ├── 06-flagship-studio-craft.md       # Mode A/B matrix, Nolan Protocol, 6 flagship signature patterns
│   ├── 07-cinema-studio-engine.md        # Mode B storyboards, cut grammar, image sequences, SplitText, guardrails
│   ├── 08-pixlpin-section-patterns.md    # 36 curated rules: heroes, features, nav, bento, pricing, FAQ, testimonials, footers
│   └── 09-app-dashboard-and-shop-patterns.md # 20 curated rules: dashboards, tables, shop PLP/PDP/cart/checkout, auth, empty states
├── templates/
│   ├── README.md                         # Index and usage snippets for 7 modules + 4 shaders
│   ├── modules/                          # 7 zero-dependency MIT vanilla ES modules
│   └── shaders/                          # 4 production GLSL vertex/fragment shaders
├── scripts/
│   ├── audit-slop.mjs                    # Executable Playwright DOM/CSS linter v2 (13 checks)
│   ├── profile-motion.mjs                # Live scroll FPS, CLS, LCP, long tasks & motion profiler
│   ├── extract-dna.mjs                   # Live URL forensic Design DNA extractor
│   └── prep-media.mjs                    # FFmpeg scroll-sequence & web-video optimizer
└── demo/
    ├── compare.html                      # Interactive Before/After curtain comparison slider
    ├── x-launch-card.png                 # 1600x900 (2x) X launch & GitHub social preview card
    ├── before.html / before.png / before-fold.png
    └── after.html / after.png / after-fold.png / after-mobile.png
```

---

## License

MIT

---

Built by cadril (https://cadril.pages.dev)
