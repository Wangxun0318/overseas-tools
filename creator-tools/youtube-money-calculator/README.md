# Creator Tools — YouTube Money Calculator (Shorts & Long Videos)

A fast, zero-dependency, 100% client-side **YouTube Money Calculator** for English-speaking creators. Built with modular ES modules so additional creator calculators can be added cleanly on top of the shared exact-decimal math, validation, formatting, and SaaS UI primitives.

## Features

- **Current-Month Earnings Calculator (Above the Fold)**:
  - Independent rows for **Long videos** (`views` + USD `RPM`) and **Shorts** (`engaged views` + USD `RPM`).
  - Enable one or both formats; disabled formats are excluded from current-month totals.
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

## Verification Summary (2026-12-16)

- **Automated Unit, Boundary & Regression Tests (`npm test`)**: **22/22 passed** (Node.js `v26.13.1`, `node --test`).
  - Covers all 18 baseline PRD & boundary tests (Acceptance Example 1, Supplementary Acceptance, raw-value summation before 2-decimal rounding, empty goal, zero RPM without `Infinity`/`NaN`, goal reached with `$0` future RPM, independent future format RPM, validation & stale-result clearing, 6-decimal precision).
  - Covers Round 1 regression tests: sub-cent positive gap displaying `Less than $0.01` while preserving exact view ceiling math (BUG-001), visible FAQ formula including multiplying by `1,000` (BUG-002), and mobile floating revenue summary bar markup (OPT-001).
- **Browser Verification (Built-in Chromium Webview)**: **All checks passed**, `0` console errors, `0` failed network requests.
  - Responsive widths verified with zero horizontal overflow: `320px`, `375px`, `390px`, `768px`, `1280px`, `1920px`.
  - Mobile (`320px`, `375px`, `390px`): floating bottom `Total estimated revenue` bar visible, live-synced, hides on input focus / soft keyboard resize, scrolls to `#detailed-results` on click, and leaves `.site-footer` completely unobstructed at page bottom.
  - Tablet/Desktop (`768px`, `1280px`, `1920px`): mobile floating bar hidden; desktop layout preserved.
- **Not Tested**: Real physical iOS/Android hardware devices, Safari/Firefox desktop browsers, and production Google Search Console indexing (not deployed yet per instructions).

## Cloudflare Pages

Keep the tracked robots.txt and sitemap.xml in dist. The build command adds index.html and src without clearing dist. Update the sitemap and canonical URL together if the production domain changes.
