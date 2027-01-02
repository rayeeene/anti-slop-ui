# `anti-slop-ui` Evaluation Harness (`v1.1.5`)

This directory tests whether routed references, section screenshots, contradiction precedence, and the synthesis protocol actually improve UI output quality rather than assuming "more references = better results".

## Fixed Tasks (`evals/tasks.json`, 11 tasks)

- `T01-landing-hero-pricing` (`persuade`)
- `T02-dashboard-table` (`operate`)
- `T03-settings-api-key` (`operate`)
- `T04-modal-dialog` (`operate`)
- `T05-motion-scroll-showcase` (`experience`)
- `T06-fictional-claims-honesty` (`persuade`)
- `T07-multi-ref-blend` (`persuade`)
- `T08-conflicting-ref-trap` (`operate`)
- `T09-legendary-3ref-synthesis` (`experience`)
- `T10-visual-only-ground-truth` (`persuade`)
- `T11-fidelity-wcag-conflict` (`persuade`)

## Evaluation Conditions

- **Condition A:** No references loaded.
- **Condition B:** Router-selected `2-4` references from `references/INDEX.json` + 2x section screenshots + `extract-dna` anatomy + `references/15` synthesis protocol + validated Grounding Receipt.
- **Condition C:** All `15` references loaded as text without the synthesis protocol or section screenshots (tests volume/dilution).
- **Condition D (optional):** All `15` references + full grounded synthesis workflow (separates volume from method).

## Deterministic Self-Test vs Live Model Eval

Run the deterministic harness self-test in CI:

```bash
node evals/run-eval.mjs --self-test
```

**Model Evaluation Status:** `model eval not run` (no external LLM API credentials configured in local/CI test runs; no fabricated scores are reported).

| Condition | Hard-Gate Pass Rate | Grounding Validity | Visual-Grounding Validity | Synthesis Coherence | Originality | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| A (no refs) | not run | not run | not run | not run | not run | Requires live LLM runs |
| B (routed + grounded) | not run | not run | not run | not run | not run | Requires live LLM runs |
| C (all 15 text-only) | not run | not run | not run | not run | not run | Requires live LLM runs |
| D (all 15 + grounded) | not run | not run | not run | not run | not run | Optional live LLM runs |
