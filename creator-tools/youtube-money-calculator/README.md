# Creator Tools — YouTube Money Calculator (Shorts & Long Videos)

A fast, zero-dependency, 100% client-side **YouTube Money Calculator** for English-speaking creators. Built with modular ES modules so additional creator calculators can be added cleanly on top of the shared exact-decimal math, validation, formatting, and SaaS UI primitives.

## Features

- **Current-Month Earnings Calculator (Above the Fold)**:
  - Independent rows for **Long videos** (`views` + USD `RPM`, enabled by default) and **Shorts** (`engaged views` + USD `RPM`, disabled by default so single-format Long-video calculations work immediately).
  - `Try example` enables both formats; `Reset` restores the default state (Long videos ON, Shorts OFF).
  - Default RPM inputs start blank (no assumed averages, no channel URL required).
  - Exact fixed-point `BigInt` arithmetic sums raw row revenues before rounding totals to 2 decimal places.
- **Optional Monthly Goal Planner**:
  - Calculates remaining revenue gap, total additional views (or engaged views) needed, and minimum average views per remaining planned video using exact ceiling division.
  - Switch between **Long videos** and **Shorts** to compare independent 100% single-format scenarios without summing them together.
  - Future format selection is independent of current-month toggles (if the selected format's RPM is missing, the UI prompts for it without requiring enabling that format in current-month earnings).
  - Explicitly states assumptions ($0 additional revenue from existing videos; all new views occur within the current month).
- **Privacy, Performance & SEO**:
  - Calculations run locally without login or input storage. Cloudflare Pages injects Web Analytics at deployment for page views and performance. Do not add a second beacon to the source HTML.
  - Semantic HTML5 with readable formulas, worked fictional example, official YouTube RPM definition link, FAQ answering *"How many views per video do I need to reach my monthly goal?"*, Open Graph metadata, and JSON-LD (`WebApplication` + `FAQPage`).
  - Responsive desktop and mobile (`375px` with zero horizontal overflow) and keyboard-accessible controls.

## Project Structure

```text
youtube-money-calculator/
├── index.html                                  # Standalone YouTube Money Calculator page (SEO + UI)
├── package.json                                # npm scripts (preview, test) — zero runtime dependencies
├── README.md                                   # Documentation, local preview, and test report
├── scripts/
│   └── serve.mjs                               # Zero-dependency local static preview server
├── src/
│   ├── main.mjs                                # App entry point
│   ├── shared/                                 # Reusable modules for future calculators
│   │   ├── decimal.mjs                         # Exact BigInt decimal parsing, rounding, and ceilDiv
│   │   ├── format.mjs                          # US currency ($X,XXX.XX), RPM, and integer formatting
│   │   ├── validation.mjs                      # Reusable field validation messages
│   │   └── theme.css                           # Shared SaaS design tokens and base components
│   └── calculators/
│       └── youtube-money/                      # Self-contained YouTube Money Calculator module
│           ├── config.mjs                      # Constants, scales, and fictional example preset
│           ├── engine.mjs                      # Pure stateless calculation & validation engine
│           ├── controller.mjs                  # DOM controller (in-memory state only)
│           └── styles.css                      # Module-specific responsive styles
└── tests/
    ├── decimal.test.mjs                        # Exact math, rounding, and parser unit tests
    ├── youtube-engine.test.mjs                 # PRD acceptance & boundary tests
    └── seo-and-structure.test.mjs              # Static HTML, SEO, and zero-external-script checks
```

### Adding a New Calculator Later

1. Create a new folder under `src/calculators/<calculator-name>/` with `config.mjs`, `engine.mjs`, `controller.mjs`, and `styles.css`.
2. Reuse `src/shared/decimal.mjs`, `src/shared/format.mjs`, `src/shared/validation.mjs`, and `src/shared/theme.css`.
3. Add its unit/boundary tests under `tests/<calculator-name>.test.mjs`.

## Local Preview

Requires **Node.js 18+** (or Python 3). No `npm install` or backend needed.

```bash
cd /Users/admin/MyCodex/overseas-tools/creator-tools/youtube-money-calculator
npm run preview
```

Then open [http://127.0.0.1:4173/](http://127.0.0.1:4173/) in your browser.

Alternative using Python 3:

```bash
cd /Users/admin/MyCodex/overseas-tools/creator-tools/youtube-money-calculator
python3 -m http.server 4173
```

## Running Tests

```bash
cd /Users/admin/MyCodex/overseas-tools/creator-tools/youtube-money-calculator
npm test
```

## Verification Summary (2026-12-16 — V1.1)

- **Automated Unit, Boundary, SEO & Server Tests (`npm test`)**: **27/27 passed** (Node.js `v26.13.1`, `node --test`).
  - Preserves all 22 previous baseline & Round 1 regression tests.
  - Adds V1.1 tests covering: default state (Long ON / Shorts OFF) and immediate `$40.00` total for Long-only `10,000 @ $4`, 1-to-1 consistency between all 5 visible FAQ items and JSON-LD `FAQPage`, standalone pages (`/about/`, `/privacy/`, `/contact/`, `404.html`) SEO & honest content, `dist/sitemap.xml` with `lastmod`, binary icon/OG asset integrity (`favicon.ico`, `favicon.svg`, `apple-touch-icon.png` `180×180`, `og-image.png` `1200×630`), and local preview server HTTP `200`/`404` handling without soft-404 redirects.
- **Not Tested**: Real physical iOS/Android hardware devices, Safari/Firefox desktop browsers, and live Cloudflare Pages deployment (kept local per instructions).

## Cloudflare Pages

Keep the tracked static files in `dist/` (`robots.txt`, `sitemap.xml`, `404.html`, `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `og-image.png`, `about/index.html`, `privacy/index.html`, `contact/index.html`).
- **Compatible with existing build command**: The existing Cloudflare build command that copies `index.html` and `src/` into `dist/` without clearing `dist/` continues to work automatically.
- **Optional single build command**: You can also run `npm run build` (`scripts/build.mjs`) to copy everything into `dist/` while preserving `robots.txt` and `sitemap.xml`, or `npm run sync:dist` to sync only the non-`index.html`/non-`src/` static files into `dist/`.
- **Contact email** — Edit the email link and visible address in `contact/index.html`, then run `npm run sync:dist`.
