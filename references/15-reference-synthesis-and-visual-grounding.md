# 15 - Visual Grounding & Multi-Reference Design Synthesis Protocol

Load this reference whenever **1 or more reference URLs/files** are supplied (`Fidelity` or `Synthesis` mode), or before writing any `Persuade` / `Experience` Grounding Receipt.

Text-only reference reading is not visual grounding. Every reference claimed as inspected MUST have section screenshots captured and recorded in a manifest validated by `scripts/check-grounding.mjs`.

---

## 1. Two Distinct Modes (Never Mix Silently)

- **Single-Reference `fidelity` Mode (1 reference URL/file):**
  - Obey the single reference's extracted DNA pillars (hero composition, polarity, nav chrome, button shape, radii, section separators, footer polarity, media/canvas posture) **unless** a pillar violates WCAG 2.2 AA or a hard gate (in which case the hard gate wins and the conflict is recorded in `contradictionsResolved`).
  - Do NOT blend in unrelated references or dark-monolith defaults that the single reference does not use.
- **Multi-Reference `synthesis` Mode (2+ reference URLs/files):**
  - Never silently copy site `[0]` and claim it was a blend.
  - Never average conflicting tokens (e.g., averaging a `0px` Swiss radius with a `16px` hardware radius into an ungrounded `8px`). Pick **one** source per token/pillar with explicit provenance.

---

## 2. The 7-Step Protocol (Mandatory Before Coding)

### Step 1: CAPTURE & INSPECT (Every Section of Every Selected Reference)
Run `extract-dna.mjs` with `--shots-dir` (or `scripts/capture-refs.mjs`):
```bash
node scripts/extract-dna.mjs <url1> [url2 ...] --shots-dir ./ref-shots --shots all --dpr 2 --shot-mobile --json
```
This captures `full.png`, `fold.png`, `nav.png`, every top-level section (`01-<role>.png` ... `NN-<role>.png`), `footer.png`, and mobile `fold.png` into `./ref-shots/<index>-<slug>/` plus `./ref-shots/manifest.json` with SHA-256 hashes.

Open and visually inspect the captured images. Record **concrete visual observations** (layout ratios, font pairings, border treatments, contrast, spacing rhythm, media placement) into `visualEvidence[]` with exact `screenshotId` and `imagePath`. Never write generic claims like `"looks clean"` or `"matches screenshot"`.

If a URL cannot be captured (timeout, block, paywall, CAPTCHA), record the error honestly and disclose the visual limitation. Never claim a reference was visually inspected without a manifest entry.

### Step 2: DECOMPOSE Into Pillar Cards
For each reference, decompose using both `extract-dna` `layout.anatomy` / `typography.anatomy` AND the inspected section screenshots:
1. **Structural spine:** container max-width, gutters, section order, rhythm, nav type.
2. **Hero composition:** alignment, media relationship, fold height.
3. **Typography system:** font stacks, scale ratio, weight discipline, tracking, measure.
4. **Palette, material & polarity:** canvas/surface/ink/accent, polarity flips, grain/texture.
5. **Geometry:** radii by role (`button`, `pill`, `card`, `input`, `section`), borders, shadows, spacing scale.
6. **Motion & physics:** hover speed split, nav scroll morph, sticky runways, smooth scroll.
7. **Signature details & media:** photography vs UI capture vs WebGL/canvas.
8. **Accessibility & honesty posture:** contrast, focus visibility, proof/claim conventions.

### Step 3: ARCHITECT THE BLEND
- Choose **exactly 1 Primary Spine** reference governing layout, container, nav, and section ordering.
- Choose **0-2 Donor** references assigned to named pillars (e.g., typography from `[1]`, motion physics from `[2]`).
- Write a **1-2 sentence Design Thesis** explaining the product's own physical/editorial world and why each contributor fits.
- Cap material contributors at **3** unless the user explicitly asks for more (group extras into 3 roles).

### Step 4: BORROW / TRANSFORM / REJECT Matrix
For every major section and component, record:
- `sourceRef`, `section`, and `screenshotId`
- **Borrowed:** the exact structural idea or token
- **Transformed:** how it is adapted natively to the target product (copy tone, content, domain imagery, constraints)
- **Rejected:** what is deliberately left behind, and **why**

Require **at least 1 explicit rejection per contributing reference (including the Primary Spine)**. Forbid 1:1 cloning: no copied logos/wordmarks, proprietary photography/illustrations, verbatim copy, trade dress, or unlicensed fonts.

### Step 5: COHERENCE BUDGET (Anti-Pastiche)
Enforce one unified system across the whole page:
- **1 type system:** max 2 families + optional monospace (no competing display fonts).
- **1 polarity plan:** single polarity OR intentional full-bleed flips (`100vw`).
- **1 radius family** (+ pills only for intentional CTAs/chips).
- **1 spacing scale** (`4px/8px` base, consistent section rhythm).
- **1 border/shadow language** (hairlines OR soft elevation, never random mixes).
- **1 motion physics family** (matching the picked mode's duration/easing).
- **60-30-10 color balance** with WCAG 2.2 AA semantic contrast roles.
- **1 signature hero concept** and at most **1 living centerpiece**.

### Step 6: LEGENDARY BAR & ORIGINALITY
Before writing code:
- Sketch **3 genuinely distinct concepts** and commit to the strongest domain-native one.
- Define **at least 2 `originalMoves`** NOT present in any loaded reference:
  - At least 1 in hero, scroll choreography, or core interaction.
  - At least 1 in typography, grid geometry, data display, or tactile detail.
- Both original moves MUST be implemented in real code/markup (`whereImplemented`) and provide reduced-motion + mobile-safe equivalents.

### Step 7: RECORD & VERIFY
- Save the **Synthesis Blueprint**, **Visual Anchors** (with screenshot IDs), and **Do Not Borrow** list inside `DESIGN.md`.
- Emit the machine-readable **Grounding Receipt** JSON and validate it with:
  ```bash
  node scripts/check-grounding.mjs receipt.json
  ```
- Capture final section screenshots of your built page, compare hero/nav/sections/footer against the plan, and fix mismatches before reporting done.

---

## 3. Grounding Receipt Schema (Validated by `scripts/check-grounding.mjs`)

```json
{
  "task": "Short task title",
  "mode": "synthesis",
  "loaded": [
    { "file": "references/15-reference-synthesis-and-visual-grounding.md", "sections": ["2. The 7-Step Protocol"], "tokenEstimate": 1400 }
  ],
  "notLoaded": [
    { "file": "references/09-app-dashboard-and-shop-patterns.md", "reason": "Marketing landing page, not a dashboard." }
  ],
  "visualEvidence": [
    { "reference": "demo/after.html", "url": "demo/after.html", "screenshotId": "0-after/01-hero", "imagePath": "references/screenshots/0-after/01-hero.png", "sectionRole": "hero", "manifestPath": "references/screenshots/INDEX.json", "observed": "Dark #0B0D10 hero with stacked display headline above full-width media and WebGL canvas." }
  ],
  "decisions": [
    { "id": "D1", "rule": "Keep card hover dY=0px", "source": { "file": "references/04-motion-and-micro-physics.md", "section": "Sources & Method" }, "appliedTo": "Pricing cards" }
  ],
  "synthesis": {
    "spine": { "reference": "ref-a", "why": "Strongest grid hierarchy and nav rhythm." },
    "donors": [{ "reference": "ref-b", "pillar": "typography", "why": "Clear editorial scale contrast." }],
    "borrowTransformReject": [
      { "sectionOrComponent": "hero", "sourceRef": "ref-a", "section": "hero", "screenshotId": "0-after/01-hero", "borrowed": "Stacked headline over product stage", "transformed": "Adapted to target domain copy and media", "rejected": "Dark grain overlay", "why": "Target product uses daylight polarity." },
      { "sectionOrComponent": "type", "sourceRef": "ref-b", "section": "headings", "screenshotId": "0-after/02-features", "borrowed": "Tight display tracking", "transformed": "Mapped to licensed sans", "rejected": "Italic serif accent", "why": "Single-voice technical tone." }
    ],
    "conflicts": [{ "between": "ref-a vs ref-b polarity", "resolution": "Keep ref-a spine polarity" }]
  },
  "originalMoves": [
    { "name": "Interactive timeline scrubber", "whatIsOriginal": "Live domain-native scrubber bar", "whereImplemented": "src/components/Scrubber.tsx", "whyItFitsThesis": "Shows real latency change over time." },
    { "name": "Split unit toggle", "whatIsOriginal": "Tabular ms/fps switch in table header", "whereImplemented": "src/components/MetricTable.tsx", "whyItFitsThesis": "Matches operator mental model." }
  ],
  "contradictionsResolved": [],
  "toolEvidence": [
    { "check": "audit-slop", "command": "node scripts/audit-slop.mjs index.html --strict --json", "result": "100/100 PASS" }
  ],
  "manualChecks": ["VoiceOver screen reader pass", "Real-device touch scroll"],
  "unverifiedClaims": [],
  "status": "complete"
}
```

---

## Visual Appendix

- **Local MIT Manifest:** `references/screenshots/INDEX.json` (gallery: `references/screenshots/index.html`)
- **Visual Anchor (`demo/after.html`):** Shipped 2x section captures demonstrating the full folder layout (`0-after/fold.png`, `0-after/full.png`, `0-after/nav.png`, section crops, `0-after/footer.png`).
- **Observe:** How every visual claim maps cleanly to an immutable `screenshotId` and SHA-256 hash.

## Sources & Method

Access date: `2027-01-02`. The 7-step visual-grounding, synthesis, and originality protocol is **`house preference`** engineering governance designed to eliminate silent site-0 cloning and text-only reference drift.

- W3C WCAG 2.2 Recommendation (precedence anchor for all conflicts): https://www.w3.org/TR/WCAG22/ (`measured` normative standard)
- Design Tokens Format (DTCG): https://www.designtokens.org/tr/drafts/format/ (`observed snapshot`, 2027-01-02)
