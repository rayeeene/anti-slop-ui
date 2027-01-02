# `anti-slop-ui`

An open-source AI coding skill and CLI toolkit for web UI/UX engineering (`v1.1.5`). It pairs **6 fail-closed hard gates** (honesty, accessibility, contrast, reflow, runtime, content) with visual grounding (2x section screenshots + manifest), multi-reference synthesis, **4 contextual modes** (`Operate`, `Persuade`, `Read`, `Experience`), and **6 surgical sub-commands** (`audit`, `polish`, `bolder`, `quieter`, `harden`, `distill`).

![anti-slop-ui before and after showcase](demo/x-launch-card.png)

**Live Interactive Comparison:** [rayeeene.github.io/anti-slop-ui](https://rayeeene.github.io/anti-slop-ui/) (draggable Before/After slider comparing the fictional Kestrel demo)

---

## What This Tool Checks, and What It Cannot Check

`anti-slop-ui` separates **hard engineering/honesty gates** from **soft visual-taste advisories**. Failing any hard gate caps the score at `<= 49/100` and exits non-zero under `--strict`.

- **Hard gates (fail closed):**
  1. `honesty`: Scopes `data-claim-source` (`http://` or `https://` URLs only) and `data-fictional="true"` strictly to their own visible subtree. Rejects hidden/empty source attributes, `javascript:` URLs, disclosures hidden via own/ancestor `opacity:0`, `aria-hidden="true"`, or `sr-only` geometry, and evaluates claims across **both desktop and mobile viewports**.
  2. `accessibility`: Runs vendored `axe-core` `4.10.3` (MPL-2.0, see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)) across desktop and mobile (if skipped via `--no-axe` or errored, marks `incomplete` and fails). Probes Tab/Shift+Tab traps of any cycle size across open shadow roots, fails any obscured focus stop (`> 0`), conditionally tests Escape/focus return when an open dialog exists (`not-applicable` otherwise), and checks `prefers-reduced-motion: reduce` via rAF/interval counters and screenshot pixel diffs.
  3. `contrast`: Resolves colors via 1x1 canvas sRGB conversion across desktop and mobile, checks **all gradient stops** even when an opaque `background-color` is present, never skips transparent/low-alpha foreground text or `background-clip: text`, samples composited PNG pixels for image/gradient text backdrops, deduplicates failures, and fails on `unknown` contrast.
  4. `reflow`: Tests `1440x900`, `390x844`, `360x800`, and `320x800` viewports with real mobile emulation (`isMobile`, `hasTouch`, mobile UA), inner-container horizontal clipping, WCAG 2.5.8 target size (`>= 24x24px` AA; `44x44px` mobile advisory), and WCAG 1.4.12 text-spacing stress with post-spacing clip detection.
  5. `runtime`: Captures first-party console/page errors and broken first-party images across **desktop and mobile** (with lazy-image scroll decoding); reports third-party errors separately.
  6. `content`: Evaluates **effectively visible** text (excluding `sr-only`, ancestor `opacity:0`, `content-visibility:hidden`, closed dialogs) per viewport (`>= 80` chars on desktop and mobile).
- **Known limits (manual review still required):**
  - Automated `axe-core` + heuristic checks cover roughly **30-50%** of WCAG 2.2 issues.
  - `profile-motion.mjs` reports **lab proxies** (real wheel/touch scroll FPS, session-window CLS, trusted-input INP proxy). Real Core Web Vitals require **p75 field data**.
  - This tool does **not** certify WCAG, EAA, ADA, or FTC compliance, nor does it verify factual truth behind external source URLs. Manual review with screen readers, real touch devices, and primary evidence remains required.
  - **Model evals:** `evals/run-eval.mjs --self-test` verifies the deterministic harness; live multi-model A/B/C/D evals are marked `model eval not run` (no API keys configured in local CI).

---

## Key Capabilities in `v1.1.5`

1. **9-Tool CLI Suite (`schemaVersion: 3.0.0`, strict shared arg parser, unknown flags exit `2`):**
   - `scripts/pick-design.mjs` - Polarity-coherent randomized or seeded mixer across **12 WCAG-AA themes** and **86 blueprints** (**98 catalog entries total**: 20 heroes, 18 living effects, 14 pricing layouts, 16 footers, 18 micro-components). Fails loudly on empty filters (no silent fallback).
   - `scripts/lint-static.mjs` - Zero-dependency static linter (`<200ms`) for HTML/CSS/SCSS/JSX/TSX/Vue/Svelte (and `.js`/`.ts` when JSX is detected or `--jsx` passed). Covers scoped `data-claim-source`, scoped fictional disclosures, multiline/tag-split claims, `fakeStats`, `href="#"`/`javascript:` checks, and opt-in `--style` em/en-dash advisory.
   - `scripts/audit-slop.mjs` - Playwright + `axe-core` `4.10.3` auditor with 6 fail-closed hard gates, composited PNG canvas sampling (2D/WebGL/WebGL2/WebGPU), pixel contrast checks, modal Escape probe, mobile emulation, and reduced-motion loop detection.
   - `scripts/profile-motion.mjs` - Lab motion & interaction profiler with trusted Playwright click/pointerdown INP proxy (`not-measured` fails when no target exists), monotonic `THROTTLE_PRESETS` (`fast3g` strictly faster than `slow4g`), real `mouse.wheel` / CDP touch scrolling, effective-visibility content gate, composited canvas check, and reduced-motion loop detector.
   - `scripts/extract-dna.mjs` - Forensic Design DNA extractor with effective-visibility ranking for nav/primary CTA/cards, unit-preserving radii (`50%` stays `"50%"`), quote-aware font fallback stacks, full `layout.anatomy` & `typography.anatomy`, **per-target 2x section screenshots (`--shots-dir`) with SHA-256 manifest**, multi-target thin refusal, honest multi-reference provenance (`--primary` / `--pillars`), `>= 3` guaranteed exclusions in `--init-design DESIGN.md`, and current DTCG `$schema`.
   - `scripts/capture-refs.mjs` - Captures reference section screenshots into `references/screenshots/` with `INDEX.json` manifest, static `index.html` contact sheet, and `--check` integrity validator.
   - `scripts/check-refs.mjs` - Validates all **15 references** (`## Sources & Method`, URLs/access dates, evidence labels, Visual Appendices), `references/INDEX.json` parity, screenshot manifests, and `README.md`/`package.json` inventory counts.
   - `scripts/check-grounding.mjs` - Validates a Grounding Receipt JSON against real headings, screenshot manifests, SHA-256 hashes, `fidelity` vs `synthesis` rules (`spine`, `donors`, `borrowTransformReject`, `>= 2` `originalMoves`), and `contradictionsResolved`.
   - `scripts/prep-media.mjs` - Safe FFmpeg optimizer for WebP sequences and muted web videos. Refuses root/home/cwd/input-containing/unowned non-empty directories, stages into a sibling directory, swaps atomically with backup + rollback (Windows `EPERM`/`EBUSY`/`EXDEV` safe), rejects 0 frames, and supports `> 9,999` frames.
   - Optional calibration helper: `scripts/bench-refs.mjs` (not run in default CI).
2. **15 References + Index + Precedence Registry (`references/`):**
   - Every reference (`01`-`15`) includes `## Sources & Method`, access dates, and explicit labels (`measured`, `observed snapshot`, `house preference`).
   - Visual-pattern references (`08`-`15`) include `## Visual Appendix` mapped to `references/screenshots/INDEX.json` (shipped 2x MIT captures of `demo/after.html`, plus explicit `captureRequired: true` entries for third-party sites).
   - `references/15-reference-synthesis-and-visual-grounding.md` documents the 7-step Visual Grounding & Multi-Reference Design Synthesis Protocol.
   - `references/INDEX.json` drives bounded `2-4` reference retrieval; `references/CONTRADICTIONS.md` records the strict precedence ladder.
3. **Living-UI & Cinema Engine (`templates/`):**
   - **12** zero-dependency MIT vanilla ES modules (with an honest Tested Guarantee Matrix in [templates/README.md](./templates/README.md)), **6 GLSL** shaders, and optional post-edit agent lint hooks (`templates/hooks/`).
4. **Evaluation Harness (`evals/`):**
   - 11 fixed tasks covering `fidelity` WCAG conflicts, visual-only ground truth, and 3-reference synthesis (`evals/tasks.json`, `evals/run-eval.mjs --self-test`, `evals/README.md`).

---

## Install

```bash
npx skills add rayeeene/anti-slop-ui
```

Or clone directly:
```bash
git clone https://github.com/rayeeene/anti-slop-ui.git ~/.agents/skills/anti-slop-ui
cd ~/.agents/skills/anti-slop-ui && npm install
```

*(For Antigravity global discovery, clone into `~/.gemini/config/skills/anti-slop-ui`.)*

---

## CLI Usage

```bash
# Randomize a WCAG-AA theme + blueprint
node scripts/pick-design.mjs --mode persuade --css

# Fast static lint (<200ms)
node scripts/lint-static.mjs src/ --strict

# Live browser audit with 6 fail-closed hard gates
node scripts/audit-slop.mjs demo/after.html --strict --fold after-fold.png --mobile-shot after-mobile.png

# Lab motion & interaction profiler
node scripts/profile-motion.mjs demo/after.html --device both --runs 2 --strict --json

# Design DNA extraction + 2x section screenshots + manifest + DESIGN.md
node scripts/extract-dna.mjs demo/after.html --shots-dir ./ref-shots --shots all --dpr 2 --shot-mobile --init-design DESIGN.md

# Validate references, manifests, grounding receipts, and eval harness
node scripts/check-refs.mjs
node scripts/capture-refs.mjs --check
node scripts/check-grounding.mjs receipt.json
node evals/run-eval.mjs --self-test

# Safe FFmpeg media prep (explicit --force required to replace an existing prep-media output)
node scripts/prep-media.mjs hero.mp4 --mode sequence --fps 24 --width 1280 --out ./media-out

# Full verification suite (unit + regression tests, check-refs, manifest check, eval self-test)
npm test
```

---

## Fictional Demo (`Kestrel`)

Both `demo/before.html` and `demo/after.html` represent a **fictional** product (**Kestrel**). `demo/after.html` carries `data-fictional="true"` and a visible `Fictional Demo · Illustrative Metrics & Copy` disclosure. `demo/before.html` intentionally includes unverified claims and common AI-slop patterns (`<= 25/100`, hard gates failed); `demo/after.html` passes all 6 hard gates (`100/100`).

---

## Repository Structure

```text
anti-slop-ui/
├── SKILL.md                              # Lean entrypoint (<=160 lines): 4 modes, Gate A visual/synthesis, router
├── README.md                             # Honest docs, limits, CLI usage, inventory
├── THIRD_PARTY_NOTICES.md                # MPL-2.0 attribution for vendored axe-core 4.10.3
├── package.json                          # ESM manifest v1.1.5 + bin entries
├── config/
│   ├── thresholds.mjs                    # Shared WCAG, reflow, motion, throttle, honesty, leak & dash constants
│   └── design-catalog.json               # 12 WCAG-AA themes + 86 blueprints (98 entries)
├── vendor/axe.min.js                     # Vendored axe-core 4.10.3 (MPL-2.0)
├── .github/workflows/ci.yml              # Dual-OS (ubuntu-latest + windows-latest) npm test matrix
├── references/
│   ├── INDEX.json                        # Machine-readable index for all 15 references
│   ├── CONTRADICTIONS.md                 # Conflict & precedence registry
│   ├── 01-..15-*.md                      # 15 references (all with Sources & Method + labels)
│   └── screenshots/                      # Shipped MIT 2x specimen shots + INDEX.json + index.html gallery
├── templates/
│   ├── README.md                         # Tested Guarantee Matrix for 12 ES modules + 6 GLSL shaders
│   ├── modules/                          # 12 zero-dependency MIT vanilla ES modules
│   ├── shaders/                          # 6 GLSL vertex/fragment shaders
│   └── hooks/                            # Optional post-edit static lint hook snippets
├── scripts/
│   ├── lib/                              # Shared strict cli-args, png-utils, visibility-dom
│   ├── pick-design.mjs
│   ├── lint-static.mjs
│   ├── audit-slop.mjs
│   ├── profile-motion.mjs
│   ├── extract-dna.mjs
│   ├── capture-refs.mjs
│   ├── check-refs.mjs
│   ├── check-grounding.mjs
│   ├── prep-media.mjs
│   └── bench-refs.mjs                    # Optional 14-site calibration benchmark
├── evals/                                # 11 fixed tasks + deterministic --self-test harness
├── tests/                                # Golden suite + v1.1.5 adversarial regression suite
└── demo/                                 # Fictional Kestrel before/after showcase
```

---

## License

MIT (`vendor/axe.min.js` is MPL-2.0; see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)).

---

Built by [cadril](https://cadril.pages.dev) · X: [@rayenehjm](https://x.com/rayenehjm)
