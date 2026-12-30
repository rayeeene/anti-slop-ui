# Opt-In Post-Edit Static Lint Hook

Run `scripts/lint-static.mjs` automatically after UI file edits so agents catch static accessibility, honesty, and anti-slop issues in under 200ms while coding.

> **Limits:** This hook runs static regex analysis only. Always run `scripts/audit-slop.mjs` (with `axe-core` + keyboard probe + contrast sampling) and manual review before shipping.

## Inline Suppressions

Suppressions require an explicit reason after `--`:

```css
/* antislop-ignore-next-line transition-all -- vendored shadcn button primitive */
.btn { transition: all 150ms ease; }
```

```html
<!-- antislop-ignore-next-line unverified-cert -- verified audit linked in DESIGN.md -->
<span>SOC 2 Type II</span>
```

Suppressions without a reason after `--` are ignored.

## Claude Code / Agent Hook Setup

Copy the snippet from `claude-settings-snippet.json` into your project's `.claude/settings.json` (adjusting the script path to where `anti-slop-ui` is installed).
