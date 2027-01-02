# Reference Screenshots & Visual Appendix

This folder stores the machine-readable screenshot manifest (`INDEX.json`) and static contact-sheet gallery (`index.html`) for `anti-slop-ui` visual grounding.

- **Shipped MIT Specimen (`demo/after.html`):** 2x Retina desktop (`1440x900`) and mobile (`390x844`) captures covering `fold.png`, `full.png`, `nav.png`, ordered top-level section crops (`01-hero.png`, `02-other.png`, `03-other.png`), and `footer.png`.
- **Third-Party References (`captureRequired: true`):** External URLs (`pixlpin.com`, `component.gallery`, `base-ui.com`) are not redistributed in this MIT repository. Capture them on demand locally with:
  ```bash
  node scripts/capture-refs.mjs <url> --out references/screenshots --mobile
  ```
- **Verify Manifest Integrity:**
  ```bash
  node scripts/capture-refs.mjs --check
  ```
