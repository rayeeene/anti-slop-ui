# 10 - Modern Product Screen Families (Options, Specs & Accessibility)

Load this reference when building contemporary product screens: AI chat/agent workspaces, settings/billing/RBAC/API keys, multi-step wizards/file dropzones, notification centers/activity feeds, documentation/changelogs (`Read` mode), or error/offline/permission recovery screens.

All numeric dimensions below are **design options and house preferences**, not universal laws. Always pair with the chosen Mode (`Operate`, `Persuade`, `Read`, `Experience`) and never populate screens with fabricated customer proof, metrics, or certifications.

---

## 1. AI Chat, Agent & Copilot Interfaces (`Operate` / `Read`)

- **Prompt Composer Bar:** Auto-growing `<textarea>` (`field-sizing: content` with JS height fallback because `field-sizing` is Baseline **newly**, not widely), quiet model-selector pill (`min-height: 36-44px`), removable attachment chip row, and a submit-to-stop-streaming morph button (`aria-label` updates dynamically: `Send message` -> `Stop generating`).
  - **Keyboard & IME:** `Enter` submits, `Shift+Enter` inserts newline, ignore `Enter` while `event.isComposing === true` (IME safety).
- **Collapsible Reasoning & Tool-Call Accordions:** Hairline-divided disclosure rows with optional live elapsed timer (`tabular-nums`) and semantic status indicator (text label alongside dot color). Native `<button aria-expanded>` controls toggle panels. Under `prefers-reduced-motion: reduce`, open/close instantaneously.
- **Streaming Stability:** Never force auto-scroll when the user has scrolled up (`scrollHeight - scrollTop - clientHeight > 80px`). Offer a quiet `Jump to latest` button instead.
- **Inline Numbered Citations (`[1]`):** Interactive `<button>` or `<a>` opening a focusable/clickable preview popover (WCAG 1.4.13: dismissible with `Esc`, hoverable, persistent until dismissed or blurred).
- **Feedback Action Bar:** `Copy` (in-place checkmark morph with `aria-live="polite"` announcement), `Regenerate`, and `Thumbs` controls with explicit `aria-label` values.
- **Split-Artifact Layout:** Chat rail left (`minmax(320px, 420px)`), live artifact preview right (`1fr`). Below `900px`, collapse cleanly into `Chat | Artifact` tab switcher so neither pane clips horizontally.

---

## 2. Settings, Billing, Team RBAC & API Keys (`Operate`)

- **Two-Column Settings Layout:** Sticky left category nav (`200-220px`, `aria-current="page"`) beside a single-column form pane (`max-width: 640-720px`) grouped with `1px` hairlines. Use an explicit sticky unsaved-changes Save bar with `scroll-padding-bottom` so focused fields are never obscured (WCAG 2.4.11). Stack to single column below `768px`.
- **Team Member Table:** Two-line identity cell (name + muted email), inline role selector when `< 5` roles (dropdown menu otherwise), pending-invite status pill, keyboard-accessible row action menu, and horizontal scroll wrapper on mobile.
- **Masked API Key Rows:** Display non-secret prefix/suffix only (`sk_live_...9f2a`), reveal toggle (if authorized), locked-width `Copy -> Copied` morph announcing to `aria-live="polite"`, and destructive revoke confirmation modal with focus trap and focus return to the trigger button.
- **Usage Meters & Invoices:** Determinate `<progress>` or `role="progressbar"` meters with numeric text (`tabular-nums`, e.g., `64% of 100k requests`) and a zero-zebra hairline invoice ledger.
- **Restrained Danger Zone:** Hairline crimson/red border and clear consequence copy describing exact blast radius before confirming. Never paint the entire screen bright red.

---

## 3. Multi-Step Wizards, Complex Forms & 5-State File Dropzones

- **Stepper Header:** Horizontal indicator showing completed, current (`aria-current="step"`), and upcoming steps. Preserve draft state across Back/Next navigation. On submit validation failure, move focus to a concise error summary linked to each invalid field (WCAG 3.3.1, 3.3.2, 3.3.7).
- **5-State File Upload Dropzone:**
  1. **Idle:** Clear border, accepted file types, max size, and a keyboard-operable `<input type="file">` trigger (WCAG 2.5.7 dragging alternative).
  2. **Dragover:** Subtle dashed border and surface tint shift.
  3. **Uploading:** Determinate percentage progress bar (`role="progressbar"`) with explicit `Cancel` button.
  4. **Error:** Exact reason (e.g., `File exceeds 10 MB limit` or `Unsupported .exe format`) plus `Retry` action announced via `aria-live="polite"`.
  5. **Uploaded:** Compact removable file chips with filename, size (`tabular-nums`), and accessible remove button (`Remove report.pdf`).
- **Multi-Value Tag / Chip Inputs:** Support `Backspace` removal of last chip, individual `Remove <tag>` buttons, and `+n` overflow collapse on narrow containers.

---

## 4. Notification Centers, Activity Feeds & Collaboration Chrome

- **Notification Tray:** Popover or slide-over drawer with `All | Unread | Mentions` segmented tabs (`role="tablist"`), `Mark all read` action, grouped timestamps, unread indicator using both a dot and text/weight cue (never color alone), and an actionable empty state. Manage `Esc` close and focus return.
- **Audit Logs & Vertical Activity Timelines:** `1px` vertical rail, actor avatar (`alt=""` when name is visible beside it), concise verb + linked entity, and right-aligned `tabular-nums` relative time with exact ISO timestamp in a focusable tooltip/title.
- **Avatar Stack (`+n`) & Comment Threads:** Overlapping rings (`2px` canvas border) with accessible summary text (`5 collaborators`).

---

## 5. Documentation, Changelogs & Long-Form Reading (`Read` Mode)

- **3-Column Docs Shell:** Skip link to `<main>`, `240px` left tree nav, comfortable `65ch` reading column, and `200px` sticky right TOC with active scrollspy (`aria-current="location"`). Below `1024px`, hide right TOC and collapse left nav into an accessible drawer.
- **Code Blocks:** Header bar showing filename/language and locked-width `Copy` morph button (`aria-live`). Put `tabindex="0"` on horizontally scrollable `<pre>` regions so keyboard users can scroll long lines without page overflow.
- **Admonitions & Changelogs:** Callouts (`Note`, `Tip`, `Warning`) use a `2px` left accent border plus explicit bold text label (zero emoji prefixes). Changelogs pair a sticky left date/version column with right release entries, stacking cleanly on mobile.

---

## 6. Error, Offline & Permission Recovery Screens (`404 / 500 / 403 / Offline`)

- Calm branded recovery layout using a single `<h1>`, plain-language cause, explicit recovery actions (`Go back`, `Retry`, `Request access`), and optional copyable monospace diagnostic code.
- Never run silent infinite auto-retry loops. Move focus cleanly to the error heading on route transition when applicable.

---

## Visual Appendix

- **Local MIT Manifest:** `references/screenshots/INDEX.json` (gallery: `references/screenshots/index.html`)
- **Visual Anchors (`captureRequired`):** `https://component.gallery/` and `https://primer.style/` (external references; run `node scripts/capture-refs.mjs --refs 10-modern-product-screens --out references/screenshots` locally before using as primary references).
- **Observe:** calm recovery screens, single `<h1>`, tabular monospace codes, and accessible form error placement.

## Sources & Method

Access date: `2026-12-30`. Pattern anatomy is labelled `house preference` or `observed snapshot` unless tied to a standard.

- W3C WCAG 2.2 Recommendation (2.4.11, 2.5.7, 3.3.1, 3.3.2, 3.3.7, 4.1.3): https://www.w3.org/TR/WCAG22/ (`standard`)
- W3C WAI Content on Hover or Focus (1.4.13): https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html (`standard`)
- WebStatus Baseline API (`field-sizing` newly): https://webstatus.dev/ (`measured`)
- The Component Gallery: https://component.gallery/ (`observed snapshot`, 2026-12-30)
- Primer Design System (forms, banners, blankslates): https://primer.style/ (`observed snapshot`, 2026-12-30)
- Vercel Geist Design System: https://vercel.com/geist/components (`observed snapshot`, 2026-12-30)
- Pixlpin inspiration library: https://pixlpin.com/ (`observed snapshot`, 2026-12-30)
