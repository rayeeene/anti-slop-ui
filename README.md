# `Anti-Slop UI`

An open-source AI coding skill that eliminates AI-generated UI slop and enforces measurable, production-grade frontend craft.

Instead of vague advice like "make it look cleaner," `anti-slop-ui` combines:
- A **2-phase, 9-pass workflow** with progressive disclosure (`SKILL.md` stays lean at under 160 lines).
- **5 deep reference manuals** synthesized from live Chromium DOM audits (`1440x900`), open-source component constants, and empirical UX benchmarks.
- An **Anti-Same-Face Domain-to-Direction Matrix** so every redesigned product gets its own authentic visual world (never one recycled template).
- An **executable Playwright DOM/CSS linter** (`scripts/audit-slop.mjs`) that scores both desktop (`1440x900`) and mobile (`390x844`) out of `100`.

---

## Install

### `npx skills add` (skills.sh)
```bash
npx skills add rayeeene/anti-slop-ui
```

### Claude Code / Codex / Cursor / Antigravity
Clone this repository into your agent's skills directory:

```bash
git clone https://github.com/rayeeene/anti-slop-ui.git ~/.agents/skills/anti-slop-ui
```

Then install the Playwright linter dependency once:

```bash
cd ~/.agents/skills/anti-slop-ui && npm install
```

---

## Run the Executable Linter

Score any live URL or local HTML file across desktop (`1440x900`) and mobile (`390x844`):

```bash
node scripts/audit-slop.mjs demo/before.html
node scripts/audit-slop.mjs demo/after.html --screenshot demo/after.png
node scripts/audit-slop.mjs https://your-site.com --json
```

The linter checks:
1. Horizontal overflow (`scrollWidth > innerWidth`) on desktop and mobile.
2. `transition: all` usage across interactive elements and cards.
3. Card hover vertical lift (`translateY < 0`) and single-image hover zoom (`scale > 1`).
4. Pure `#000000` canvas paired with pure `#ffffff` body text (halation).
5. Touch and icon hit targets (`>= 24x24px` floor, `>= 44x44px` on mobile).
6. AI copy slop (hype vocabulary, decorative emoji prefixes, em-dash spam).
7. Precision UX checks (`tabular-nums` on tables/metrics, visible `:focus-visible` rings, mobile inputs `>= 16px`, and competing primary CTAs above the fold).
8. Console errors, uncaught page errors, and broken images (`naturalWidth === 0`).

---

## Verified Before / After Demo (`Ledgerline`)

Same fictional B2B fintech product, same section order, redesigned strictly through the `anti-slop-ui` 9-pass workflow using the **Fintech / Utility** direction (`#FAFBF9` Alabaster, `#F2F4F2` Slate, `#111412` Charcoal, `#0F4C3A` Deep Pine).

| Check | `demo/before.html` | `demo/after.html` |
| :--- | :--- | :--- |
| **Slop Score** | **`23/100`** | **`100/100`** |
| Horizontal overflow | `PASS` (`0px / 0px`) | `PASS` (`0px / 0px`) |
| `transition: all` usage | `FAIL (-15)` (`7 elements`) | `PASS` (`0 elements`) |
| Card lift / image zoom | `FAIL (-15)` (`lifts=3, zooms=1`) | `PASS` (`dY=0px, scale=1`) |
| Halation (`#000` / `#fff`) | `FAIL (-10)` | `PASS` (`#FAFBF9 / #111412`) |
| Hit targets (`>=24px / 44px`) | `FAIL (-10)` (`4 <24px`) | `PASS` (all controls clear) |
| AI copy slop scanner | `FAIL (-15)` (`8 hype words, 7 emojis, 5 em dashes`) | `PASS` (clean copy) |
| Precision UX checks | `WARN (-12)` (`nonTabular=2, input<16px, 3 hero CTAs`) | `PASS` (all checks clear) |
| Console & image integrity | `PASS` (`0 errors`) | `PASS` (`0 errors`) |

| Before (`23/100`) | After (`100/100`) |
| :---: | :---: |
| ![Before anti-slop-ui](demo/before.png) | ![After anti-slop-ui](demo/after.png) |

---

## Repository Structure

```text
anti-slop-ui/
├── SKILL.md                              # Lean 2-phase / 9-pass entrypoint + reference router
├── README.md                             # Docs, install commands, verified demo scorecard
├── package.json                          # ESM manifest + playwright-core dependency
├── references/
│   ├── 01-empirical-laws-and-layout.md   # Empirical 30 (6 disproved myths), hero specs, grid, Z-layers
│   ├── 02-color-surfaces-and-type.md     # 3-tier tokens, APCA/WCAG, shadows, glass floors, fluid type
│   ├── 03-components-and-saas-ux.md      # Concentric radii, buttons, 8 states, tables, forms, UX benchmarks
│   ├── 04-motion-and-micro-physics.md    # Two-speed hover, dY=0, Sonner/Vaul/Lenis/Radix constants
│   └── 05-media-webgl-and-imagery.md     # 2x screenshot rules, 6 photo recipes, grain, WebGL guards
├── scripts/
│   └── audit-slop.mjs                    # Executable desktop + mobile Playwright DOM/CSS linter
└── demo/
    ├── before.html                       # Classic AI-slop SaaS demo (23/100)
    ├── before.png                        # 2x capture of before.html
    ├── after.html                        # Redesigned Ledgerline demo (100/100)
    └── after.png                         # 2x capture of after.html
```

---

## License

MIT

---

Built by cadril (https://cadril.pages.dev)
