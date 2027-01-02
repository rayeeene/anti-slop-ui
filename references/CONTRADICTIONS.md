# Contradiction & Precedence Registry

When two references, catalogs, or heuristics disagree, resolve the conflict using the strict precedence ladder below rather than averaging values or guessing silently.

## Precedence Ladder (Highest to Lowest)

1. **WCAG 2.2 AA standards & 6 Hard Gates** (`honesty`, `accessibility`, `contrast`, `reflow`, `runtime`, `content`)
2. **Measured evidence** (actual rendered screenshots, composited pixel contrast, live tool output)
3. **Observed snapshot / Design DNA extraction** (`extract-dna.mjs` verified anatomy of the target/reference)
4. **Reference text house preference** (`references/*.md` opinions and editorial rules)
5. **Catalog / theme inspiration** (`config/design-catalog.json` defaults and randomizer picks)

## Registered Conflicts & Resolutions

| ID | Between | Conflict | Resolution & Precedence |
| :--- | :--- | :--- | :--- |
| `C1` | Single-reference `fidelity` vs Multi-reference `synthesis` | Fidelity strictly obeys one reference; Synthesis blends spine + named donors. | Determined by reference count (`1` = `fidelity`, `2+` = `synthesis`). Hard gates (Level 1) override either mode if a reference violates contrast, honesty, or accessibility. |
| `C2` | `shadcn/ui` v4 `button.tsx` vs `transition-all` ban | Upstream `shadcn/ui` v4 ships `transition-all` on Button primitives. | Replace with explicit `transition-[color,background-color,border-color,transform]` or add a reasoned inline suppression: `// antislop-ignore-next-line transition-all -- vendored shadcn primitive`. |
| `C3` | `references/12` modal probe vs actual probe behavior | Older docs claimed unconditional modal Escape/return check even when no dialog exists. | Fixed in `v1.1.5`: probe executes **conditionally** when an open dialog/modal exists and reports `not-applicable` otherwise. Measured tool output (Level 2) wins. |
| `C4` | `references/06` house preference vs measured evidence | `references/06` suggests editorial patterns (e.g., polarity flips, corner ticks, wordmarks). | Level 4 house preference only. Never inject them into a reference or picked theme that omits them (`extract-dna` / catalog fidelity). |
| `C5` | Numeric thresholds across refs vs `config/thresholds.mjs` | Older notes cite slightly varying FPS/CLS/character/contrast numbers. | `config/thresholds.mjs` is the single source of truth for all CLIs (`4.5:1`/`3:1` contrast, `24px` AA target / `44px` advisory, `80` min content chars, `0.05` house CLS / `0.1` CWV CLS, `200ms` INP). |
| `C6` | Catalog theme polarity vs mode defaults | Agents may pull dark-monolith aesthetics onto light-polarity themes or utility modes. | Obey the picked Theme's explicit `polarity` and `exclusions`. `pick-design.mjs` v1.1.5 throws instead of silently falling back on empty filters. |
| `C7` | Conflicting reference radii / polarity / type / motion | Two or more references disagree on token values. | Never average conflicting tokens. Assign one source per pillar (Primary Spine for layout/container/nav/rhythm; Donors for named pillars) and log provenance in `synthesis.conflicts`. |
| `C8` | Screenshot capture failure vs visual grounding claim | External site blocks headless Chromium, times out, or requires login/CAPTCHA. | Never bypass blocks and never claim visual inspection without a manifest entry. Record the capture failure, fall back to a shipped MIT specimen or disclose the visual limitation in `unverifiedClaims`. |
