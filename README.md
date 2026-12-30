# `anti-slop-ui`

An open-source AI coding skill and CLI toolkit for web UI/UX engineering. It pairs **6 hard gates** (honesty, accessibility, contrast, reflow, runtime, content) with calibrated visual-craft guidance across **4 contextual modes** (`Operate`, `Persuade`, `Read`, `Experience`) and **6 surgical sub-commands** (`audit`, `polish`, `bolder`, `quieter`, `harden`, `distill`).

![anti-slop-ui v1.1.4 before and after showcase](demo/x-launch-card.png)

**Live Interactive Comparison:** [rayeeene.github.io/anti-slop-ui](https://rayeeene.github.io/anti-slop-ui/) (draggable Before/After curtain slider comparing the fictional Kestrel demo at `16/100` vs `100/100` in the browser)

---

## What This Tool Checks, and What It Cannot Check

`anti-slop-ui` separates **hard engineering/honesty gates** from **soft visual-taste advisories** so a page cannot pass with fabricated claims, keyboard traps, low contrast, broken reflow, or blank content.

- **Hard gates (cap score at `<= 49/100` on failure; exit non-zero under `--strict`):**
  1. `honesty`: Flags unlabelled certifications (`SOC 2`, `HIPAA`, `ISO 27001`), urgency dark patterns, deceptive consent wording, unverified social proof (`trusted by`), placeholders, and unlabelled testimonials unless sourced (`data-claim-source`) or visibly disclosed as fictional (`data-fictional="true"`).
  2. `accessibility`: Runs vendored `axe-core` `4.10.3` (MPL-2.0, see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)), keyboard Tab-cycle trap probe, fake modal role check, obscured-focus check, and real `prefers-reduced-motion: reduce` emulation.
  3. `contrast`: Samples rendered text against effective backgrounds using a 1x1 canvas sRGB converter (handling `oklch()`, `lab()`, `color-mix()`, `hsl()`, `hex`, and `rgb()`). Skips `aria-hidden="true"` decorative elements.
  4. `reflow`: Tests `1440x900`, `390x844`, `360x800`, and `320x800` viewports, inner-container horizontal clipping, WCAG 2.5.8 target size (`>= 24x24px` AA; `44x44px` mobile advisory), and WCAG 1.4.12 text-spacing stress.
  5. `runtime`: Tracks first-party console/page errors and broken first-party images (with lazy-image scroll decoding); reports third-party errors separately.
  6. `content`: Rejects blank or loading-shell pages (`< 80` visible characters) instead of awarding `100/100`.
- **Known limits (manual review still required):**
  - Automated `axe-core` + heuristic checks cover roughly **30-50%** of WCAG 2.2 issues.
  - `profile-motion.mjs` reports **lab proxies** (headless/local LCP, CLS, INP click-to-next-paint, FPS). Real Core Web Vitals (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`) require **p75 field data**.
  - This tool does **not** certify WCAG/EAA/ADA compliance, legal accuracy, or real-world factual claims. Human review with real screen readers, touch devices, and primary evidence remains mandatory.

---

## Key Capabilities in `v1.1.4`

1. **6-Tool CLI Suite (`schemaVersion: 3.0.0`, all support `--help`, `--version`, `--json`):**
   - `scripts/pick-design.mjs` - Polarity-coherent randomized or seeded Theme & Template Mixer pulling 1 of **12 WCAG-AA-verified UI themes**, 1 of **20 Heroes**, 1 of **18 Living Centerpieces**, 1 of **14 Pricing** layouts, 1 of **16 Footers**, and 3 of **18 Micro-Components** (`--mode`, `--seed`, `--css` with full blueprint comment, `--list`) so agents stop repeating one dry layout.
   - `scripts/lint-static.mjs` - Zero-dependency static linter (`<200ms`, no browser) for HTML/CSS/SCSS/JSX/TSX/Vue/Svelte with multiline opening-tag parsing, `file-module-cors` detection, reasoned suppressions (`antislop-ignore-next-line <rule> -- <reason>`), and opt-in `--style` em/en-dash advisory (excluded from default score).
   - `scripts/audit-slop.mjs` - Playwright + `axe-core` `4.10.3` live browser auditor v3 with 6 hard gates, keyboard/focus probe, universal color contrast, `320/360/390/1440` reflow (including mobile `innerClips` and `targets<24px`), `empty-visual-box` advisory, and honesty checks.
   - `scripts/profile-motion.mjs` - Lab motion & interaction profiler (positive content gate, session-window CLS, TTFB/FCP/LCP, INP click-to-next-paint proxy, canvas activity, reduced-motion loop check, `--device desktop|mobile|both`, `--runs N` median aggregation, `--throttle`, `--mode`, `--interact`).
   - `scripts/extract-dna.mjs` - Live single- or multi-URL (`url1 url2 ...`) Design DNA extractor & synthesizer with `--screenshot`, shadow-DOM traversal, bounded SPA settle, live button hover probe, nav scroll-morph check, CSS scroll timelines, role-separated corner radii (`button`/`pill`/`card`/`input`/`section`), typography separation, dropdown triggers, feature/dashboard grids, `--tokens css|dtcg`, and `--init-design DESIGN.md` Reference Fidelity Lock.
   - `scripts/prep-media.mjs` - FFmpeg optimizer for scroll-scrubbed WebP frame sequences (`manifest.json` + `poster.webp`) and muted web videos (`hero.mp4` + `WebM` + `poster.webp`) with `--out .` guard, atomic temp-dir swap (plus Windows `EPERM`/`EXDEV` copy fallback), and `ffprobe` validation.
2. **Smart Director Intake & Anti-Single-Studio-Clone Guardrails:**
   - On vague prompts (`"unslop my website"`) with no reference URLs, `DESIGN.md`, or explicit direction, asks 3-4 quick plain-English multiple-choice questions (with *"Surprise me"* using fresh random entropy). Skips immediately when references, `DESIGN.md`, or style choices are already provided.
   - Bans single-studio dark-monolith defaults, the Text-Left/3D-Right hero reflex, unused `templates/modules/` dumps, and blank JS-dependent placeholders.
3. **124 Audited `pixlpin.com` Patterns & Anti-Dry Living Craft:**
   - Adds **68 freshly audited entries** (18 living/WebGL/ASCII/particle/shader effects, 14 heroes, 10 pricing, 10 footers, 16 micro-components & distinct UI themes) on top of the 56 existing patterns.
4. **4 Contextual Modes & 6 Surgical Sub-Commands:**
   - Modes: `Operate`, `Persuade`, `Read`, `Experience` (scroll-runway budgets apply to `Experience` only).
   - Sub-commands: `audit`, `polish`, `bolder`, `quieter`, `harden`, `distill`.
5. **14 Cited References (`references/`):**
   - Every reference includes a `## Sources & Method` section with URLs, access dates, and explicit labels (`measured`, `observed snapshot`, `house preference`).
6. **Living-UI & Cinema Engine (`templates/`):**
   - **12** zero-dependency MIT vanilla ES modules (`smooth-scroll-bridge`, `webgl-monolith`, `scroll-sequence`, `webgl-image-plane`, `split-text`, `inertia-gallery`, `page-transition`, `static-grain`, `ascii-cursor-field`, `cursor-light-stage`, `odometer-number`, `dot-matrix-loader`), **6** GLSL shaders (`scroll-bend`, `bayer-dither`, `ink-reveal`, `ascii-luma`, `liquid-glass-refract`, `ray-traced-emitters`), and optional post-edit agent lint hook snippets (`templates/hooks/`).
7. **10 Competitor-Grade AI-Slop Bans (Static + Live DOM Advisories):**
   - Flags hero eyebrow pills above `<h1>`, decorative pill spam (`>= 8` non-interactive pills), side-stripe cards (`border-l-4`), colored neon glow `box-shadow`s, decorative `animate-pulse`/`ping`/`bounce`, greeting headlines / `!` in headings & buttons / `"Search anything..."` placeholders, ultra-heavy `800-900` weights, cookie-cutter equal-card grids & KPI sparkline clutter, sparkle-tile logos, and enforces the Swap-Name Template Test.
8. **Golden Test Suite (`npm test`, 28 tests):**
   - Runs repo hygiene (line limit, links, syntax, token-boundary leak scan, zero literal `U+2013`/`U+2014` dashes), static-lint unit tests, multiline JSX & `file-module-cors` checks, self-linted `templates/modules/`, CLI contract checks, polarity-coherent `pick-design` & WCAG AA contrast checks across all **12 themes**, multi-URL `extract-dna` synthesis, live-feel DNA & nested sticky-runway regression tests, AI-slop tell regression tests, `profile-motion --device both --runs 2`, `empty-visual-box`, `demo/before.html` & `demo/after.html`, 13 adversarial fixtures, and `prep-media.mjs` tests in CI on both `ubuntu-latest` and `windows-latest`.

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

## CLI Usage

```bash
# 0. Randomize a fresh WCAG-AA-verified Theme + Hero + Living Effect + Pricing + Footer + Micro-UI
node scripts/pick-design.mjs --mode persuade
node scripts/pick-design.mjs --mode experience --seed launch-q2 --css
node scripts/pick-design.mjs --list

# 1. Instant zero-browser static lint (<200ms)
node scripts/lint-static.mjs src/ --strict
node scripts/lint-static.mjs demo/after.html --json --style

# 2. Live browser audit v3 (Playwright + axe-core 4.10.3 + 6 hard gates)
node scripts/audit-slop.mjs demo/after.html --strict --fold demo/after-fold.png --mobile-shot demo/after-mobile.png
node scripts/audit-slop.mjs https://your-site.com --json --fail-under 90

# 3. Lab motion & interaction profiler (single or dual device, median across N runs)
node scripts/profile-motion.mjs demo/after.html --strict --json
node scripts/profile-motion.mjs demo/after.html --device both --runs 2 --json
node scripts/profile-motion.mjs https://your-site.com --mode experience --record ./scroll-preview.webm

# 4. Single- or multi-URL Design DNA extraction, screenshot & DESIGN.md project memory
node scripts/extract-dna.mjs https://cursor.com --screenshot ref-fold.png --tokens css
node scripts/extract-dna.mjs https://cursor.com https://linear.app https://zed.dev --json
node scripts/extract-dna.mjs demo/after.html --tokens dtcg
node scripts/extract-dna.mjs demo/after.html --init-design DESIGN.md

# 5. FFmpeg scroll-sequence & web-video prep
node scripts/prep-media.mjs hero.mp4 --mode sequence --fps 24 --width 1280 --out ./media-out
node scripts/prep-media.mjs hero.mp4 --mode web-video --width 1280 --out ./media-out
node scripts/prep-media.mjs sample.mp4 --mode sequence --dry-run

# 6. Golden test suite
npm test
```

*(CI note: `--strict` exits non-zero whenever any hard gate fails; `--fail-under <n>` exits non-zero when score falls below `<n>`; HTTP `>= 400` always exits non-zero. Suppressions in `lint-static.mjs` require an explicit reason after `--`: `// antislop-ignore-next-line transition-all -- vendored library primitive`.)*

---

## v3 Scorecard (`Kestrel` Fictional Demo)

Both demo pages represent a **fictional** product (**Kestrel**) and are used purely to calibrate and test the tooling. `demo/after.html` carries `data-fictional="true"` and a visible `Fictional Demo · Illustrative Metrics & Copy` disclosure; `demo/before.html` intentionally includes unverified claims and common AI-slop patterns.

| Check (`audit-slop.mjs` v3) | `demo/before.html` | `demo/after.html` |
| :--- | :--- | :--- |
| **Overall Score** | **`16/100`** (capped, gates failed) | **`100/100`** |
| **Soft Quality Score** | `16/100` | `100/100` |
| Gate: `honesty` | `FAIL` (`unverified-certification`, `unverified-social-proof`) | `PASS` (visibly disclosed fictional demo) |
| Gate: `accessibility` (`axe-core` 4.10.3 + keyboard) | `FAIL` (`axe=1 color-contrast`) | `PASS` (`0` critical/serious, `0` traps, `0` obscured) |
| Gate: `contrast` (desktop + mobile sRGB) | `FAIL` (`4` fails down to `1.19:1`) | `PASS` (`0` fails across sampled nodes) |
| Gate: `reflow` (`1440/390/360/320` + spacing) | `FAIL` (`+414px` to `+484px` mobile overflow) | `PASS` (`0px` overflow at all 4 widths) |
| Gate: `runtime` (first-party errors & images) | `PASS` (`0` errors) | `PASS` (`0` errors) |
| Gate: `content` (`>= 80` visible chars) | `PASS` (`713` chars) | `PASS` (`3660` chars) |

Lab `profile-motion.mjs` snapshot on `demo/after.html` (desktop, headless Chromium): `score=100/100`, `CLS=0.0022` (house `<= 0.05`, field CWV `<= 0.1`), `INP proxy=0ms`, `avgFps=147`, `0%` dropped frames, `2/2` active canvases, `rmRunningInfinite=0`.

---

## Repository Structure

```text
anti-slop-ui/
├── SKILL.md                              # Lean entrypoint (<=160 lines): 4 modes, 6 sub-commands, DESIGN.md, gates
├── README.md                             # Honest docs, limits, 6 CLIs, v3 fictional demo scorecard
├── THIRD_PARTY_NOTICES.md                # MPL-2.0 attribution for vendored axe-core 4.10.3
├── package.json                          # ESM manifest v1.1.4 + bin entries + npm test/lint/bench
├── config/
│   ├── thresholds.mjs                    # Shared WCAG, reflow, motion, honesty, leak & dash constants
│   └── design-catalog.json               # 12 WCAG-AA themes + 86 randomized section/effect/micro-UI blueprints
├── vendor/axe.min.js                     # Vendored axe-core 4.10.3 (MPL-2.0)
├── .github/workflows/ci.yml              # Dual-OS (ubuntu-latest + windows-latest) npm test matrix
├── references/
│   ├── 01-empirical-laws-and-layout.md
│   ├── 02-color-surfaces-and-type.md
│   ├── 03-components-and-saas-ux.md
│   ├── 04-motion-and-micro-physics.md
│   ├── 05-media-webgl-and-imagery.md
│   ├── 06-flagship-studio-craft.md
│   ├── 07-cinema-studio-engine.md
│   ├── 08-pixlpin-section-patterns.md
│   ├── 09-app-dashboard-and-shop-patterns.md
│   ├── 10-modern-product-screens.md      # AI chat, settings/RBAC/API keys, dropzones, docs, 404
│   ├── 11-micro-components-and-effects-atlas.md # Atomic controls, menus, SVG marks, style diversity
│   ├── 12-trust-a11y-and-legal-gates.md  # Proof pass, FTC/EAA, WCAG 2.2 AA matrix, hard-gate rubric
│   ├── 13-living-effects-and-themes-catalog.md # 18 living/WebGL/ASCII effects + 12 WCAG-AA themes
│   └── 14-pixlpin-templates-and-randomizer.md # 50+ hero/pricing/footer/micro templates + mixer workflow
├── templates/
│   ├── README.md                         # Index for 11 ES modules + 6 GLSL shaders + hooks
│   ├── modules/                          # 11 zero-dependency MIT vanilla ES modules
│   ├── shaders/                          # 6 production GLSL vertex/fragment shaders
│   └── hooks/                            # Optional post-edit static lint hook snippets
├── scripts/
│   ├── pick-design.mjs                   # Random / seeded Theme & Template Mixer CLI
│   ├── lint-static.mjs                   # Zero-dep static linter (<200ms)
│   ├── audit-slop.mjs                    # Playwright + axe-core v3 auditor (6 hard gates)
│   ├── profile-motion.mjs                # Lab motion, session CLS & INP proxy profiler
│   ├── extract-dna.mjs                   # Design DNA extractor (--tokens css|dtcg, --init-design)
│   ├── prep-media.mjs                    # FFmpeg sequence & web-video optimizer
│   └── bench-refs.mjs                    # Optional 14-site calibration benchmark
├── tests/
│   ├── run.mjs                           # Golden test runner (npm test)
│   └── fixtures/                         # 13 adversarial & positive HTML fixtures
└── demo/
    ├── assets/                           # 16:9 medium-format plates (hero-horizon.jpg, atelier-light.jpg)
    ├── compare.html                      # Interactive Before/After curtain comparison slider
    ├── x-launch-card.png                 # 1600x900 social preview card (unclipped)
    ├── before.html / before.png / before-fold.png
    └── after.html / after.png / after-fold.png / after-mobile.png
```

---

## License

MIT (`vendor/axe.min.js` is MPL-2.0; see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)).

---

Built by [cadril](https://cadril.pages.dev) · X: [@rayenehjm](https://x.com/rayenehjm)
