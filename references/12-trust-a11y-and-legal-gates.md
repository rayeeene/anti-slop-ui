# 12 - Trust, Honesty, Accessibility & Legal Gates

Load this reference during **Phase 1 (Proof & Claims Pass)** and **Phase 2 (Hard Gates)** on every project. Automated tools catch only a subset of defects; passing scripts never constitutes legal compliance or WCAG certification.

> **Disclaimer:** Regulatory references below are engineering summaries, **not legal advice**. Consult qualified counsel for legal, privacy, or accessibility compliance decisions.

---

## 1. Mandatory Proof & Claims Pass (`Honesty Gate`)

Before polishing visuals, inventory **every** factual or persuasive claim on the page:
- Metrics, percentages, latency/uptime claims, dollar savings (`4.2x`, `99.999%`, `save $184,000/yr`).
- Customer counts, logos, "trusted by N", "featured in", ratings (`4.9/5 on G2`), awards.
- Named testimonials or quotes.
- Security/compliance badges (`SOC 2`, `HIPAA`, `ISO 27001`, `PCI DSS`, `GDPR certified`).
- Urgency/scarcity (`Only 3 seats left`, countdown timers, `limited time`).
- Privacy, consent, and guarantee statements.

**Required Machine-Readable Conventions:**
1. **Real verifiable claim:** attach `data-claim-source="https://..."` (or keep internal evidence doc linked in `DESIGN.md`).
2. **Fictional / demo / illustrative content:** mark the block with `data-fictional="true"` AND display a **visible page-level disclosure banner** (e.g., `Fictional demo. Names, metrics, and testimonials are illustrative.`).
3. **Unverified claims:** remove them. Never invent company names, logos, testimonials, ratings, certifications, or scarcity.

**Dark Patterns & Consent Checklist:**
- No fake countdowns, fake scarcity, confirmshaming, prechecked consent boxes, hidden fees, or "consent is assumed" statements.
- Cookie/tracking consent (where applicable): default-deny non-essential tracking with an **equal-weight Reject control**.
- Include reachable Privacy, Terms, and Contact links on commercial sites.

**Primary Legal References:**
- **FTC Final Rule on Consumer Reviews and Testimonials (16 CFR Part 465, effective 2024-10-21):** Prohibits fake or false consumer reviews and testimonials (including AI-generated), insider reviews, misrepresented review sites, review suppression, and fake social-media indicators. Source: https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-465
- **European Accessibility Act (Directive (EU) 2019/882, applicable 2025-06-28):** Applies to covered products and services in the EU, referencing harmonized standards aligned with WCAG 2.1 AA (EN 301 549). Source: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32019L0882

---

## 2. WCAG 2.2 AA Test Matrix

| Criterion | Summary | Automated Check | Probe / Manual Review |
| :--- | :--- | :--- | :--- |
| **1.1.1** Non-text Content (A) | Meaningful `alt` / decorative `alt=""` | axe `image-alt` | Human review of alt quality |
| **1.3.1** Info & Relationships (A) | Landmarks, headings, lists, form labels | axe `label`, `region`, `landmark-one-main` | Screen-reader pass |
| **1.4.3** Contrast Minimum (AA) | `4.5:1` normal; `3:1` large (`>=24px` reg or `>=18.66px` bold) | `audit-slop` contrast + axe `color-contrast` | Over-image/gradient review |
| **1.4.4** Resize Text (AA) | Readable at `200%` text size | `audit-slop` reflow probe | Manual check |
| **1.4.10** Reflow (AA) | `320 CSS px` width (`400%` zoom) without 2D scroll | `audit-slop` `320/360/390` + inner clip | Complex tables/maps review |
| **1.4.11** Non-text Contrast (AA) | `3:1` UI borders, icons, focus rings | Partial | Manual UI/state inspection |
| **1.4.12** Text Spacing (AA) | No clipping under W3C spacing overrides | `audit-slop` spacing probe | Manual check |
| **1.4.13** Content on Hover/Focus (AA) | Dismissible, hoverable, persistent | Partial | Manual tooltip/popover check |
| **2.1.1 / 2.1.2** Keyboard / No Trap (A) | Full keyboard use, no Tab traps | `audit-slop` keyboard probe | Manual widget test |
| **2.2.2** Pause, Stop, Hide (A) | Pause auto-moving content `>5s` | Partial | Manual carousel/animation check |
| **2.4.3 / 2.4.7** Focus Order / Visible (A/AA) | Logical Tab order + visible focus ring | `audit-slop` keyboard probe | Manual ring contrast check |
| **2.4.11** Focus Not Obscured Min (AA) | Focused item not hidden by sticky/overlay | `audit-slop` `elementFromPoint` | Manual sticky header check |
| **2.5.7** Dragging Movements (AA) | Single-pointer alternative to drag | Spec review | Manual drag/carousel test |
| **2.5.8** Target Size Min (AA) | `24x24` px (inline/spacing/essential exceptions) | `audit-slop` WCAG 2.5.8 algorithm | `44x44` AAA advisory only |
| **3.3.1 / 3.3.2** Error ID / Labels (A) | Clear error text and field labels | axe `label` | Manual form error submission |
| **3.3.7 / 3.3.8** Redundant Entry / Auth (A/AA) | Allow paste/password managers | Spec review | Manual auth flow review |
| **4.1.2 / 4.1.3** Name/Role/Value & Status (A/AA) | Valid ARIA, `aria-live` status updates | axe `aria-*`, `button-name`, `link-name` | Screen-reader announcement test |

*Advisory only (not AA failures):* `2.4.13` Focus Appearance (AAA), `2.5.5` Target Size Enhanced `44x44` (AAA), `2.3.3` Animation from Interactions (AAA).

---

## 3. Scoring & Calibration Rubric (6 Hard Gates + Soft Score)

**Hard Gates** (any failure caps reported score at **`<= 49`**, marks status **`FAIL`**, and exits non-zero under `--strict`):
1. **`honesty`:** Zero unlabeled testimonials, certs, customer counts, urgency/scarcity, or consent dark patterns; fictional demos visibly disclosed.
2. **`accessibility`:** Zero `axe-core` critical/serious violations across desktop and mobile (if axe is skipped via `--no-axe` or fails to load, the gate reports `incomplete`/FAIL); keyboard probe checks open shadow roots for Tab/Shift+Tab traps of any cycle size and any obscured focus stop (`> 0`); when an open dialog/modal exists, Escape closes the top layer and returns focus (otherwise reported `not-applicable`); `prefers-reduced-motion: reduce` emulation checks animations, `requestAnimationFrame`/interval loops, and screenshot pixel diffs.
3. **`contrast`:** All visible text meets WCAG 2.2 AA (`4.5:1` normal, `3:1` large) across desktop + mobile; unparsed colors are flagged `UNKNOWN` (never silently passed).
4. **`reflow`:** `0px` page overflow at `1440`, `390`, `360`, `320` widths; no inner clipping of text without affordance; passes 200% text resize, 1.4.12 spacing override, and WCAG 2.5.8 target size.
5. **`runtime`:** No first-party broken images (after scrolling to decode lazy images), no first-party console/page errors, HTTP status `< 400`. Third-party noise is reported separately.
6. **`content`:** Positive content present (`>= 80` visible characters; not a blank page or stuck loading shell).

**Soft Quality Score (`0-100`):** Covers calibrated taste/slop checks (`transition-property: all`, hover lifts/zooms excluding descendant arrows, gradient text, blurred multi-hue blobs, body emoji, expanded hype words, halation, composited Retina canvas integrity). Pass requires **ALL 6 Hard Gates PASS** AND **Soft Score `>= 95` with zero soft `FAIL`**.

---

## 4. Known Limits (Always Disclose in Reports)

- **Lab vs Field Core Web Vitals:** `profile-motion.mjs` measures lab proxies only. True Core Web Vitals require p75 field data (`CrUX` / RUM) split by mobile and desktop: https://web.dev/articles/vitals
- **Automated Accessibility Coverage:** `axe-core` typically detects ~30-50% of WCAG issues automatically. Manual keyboard, screen-reader (NVDA/VoiceOver), and cognitive reviews remain mandatory.
- **No Legal Certification:** Passing scripts does not certify FTC, EAA, GDPR, or WCAG conformance.

---

## Sources & Method

Access date: `2026-12-30` (updated `2027-01-02`).

- W3C WCAG 2.2 Recommendation: https://www.w3.org/TR/WCAG22/ (`measured` normative standard)
- W3C What's New in WCAG 2.2: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/ (`observed snapshot` summary)
- W3C Understanding Contrast (Minimum) 1.4.3: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html (`measured` standard ratios)
- web.dev Core Web Vitals: https://web.dev/articles/vitals (`measured` field thresholds)
- FTC 16 CFR Part 465 (eCFR): https://www.ecfr.gov/current/title-16/chapter-I/subchapter-D/part-465 (`measured` regulation)
- Directive (EU) 2019/882 European Accessibility Act: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32019L0882 (`measured` regulation)
- Deque `axe-core` 4.10.3: https://github.com/dequelabs/axe-core (`observed snapshot` tool, MPL-2.0)
- Soft quality score deductions (`transition-all`, hover lift, glow shadows, pill spam) and `<= 49` gate cap: `house preference` calibration rubric.
