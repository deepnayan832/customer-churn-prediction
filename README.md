# Customer Churn Prediction

**A browser-only churn analytics lab.** Train, compare, and explain two churn classifiers in the
page — Logistic Regression and a CART Decision Tree — evaluated on held-out rows, with no backend,
account, API key, or paid prediction service.

[![Test and deploy](https://github.com/deepnayan832/customer-churn-prediction/actions/workflows/pages.yml/badge.svg)](https://github.com/deepnayan832/customer-churn-prediction/actions/workflows/pages.yml)
[![CodeQL](https://github.com/deepnayan832/customer-churn-prediction/actions/workflows/codeql.yml/badge.svg)](https://github.com/deepnayan832/customer-churn-prediction/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev/)

**[Live demo →](https://deepnayan832.github.io/customer-churn-prediction/)**

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Dataset and attribution](#dataset-and-attribution)
- [Models and evaluation](#models-and-evaluation)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Deployment](#deployment)
- [Security controls](#security-controls)
- [Roadmap](#roadmap)
- [License](#project-license)
- [Author](#author)

---

## Overview

Most churn demos ship a notebook. This one ships the whole pipeline as a static site: the CSV is
parsed, the preprocessing is fitted, both models are trained, and the metrics are computed inside the
browser tab. The result is a deployable artefact that a reviewer can open, break, and re-run without
provisioning anything.

Everything the interface reports is recomputed from the currently loaded CSV. Nothing is a hardcoded
number.

> **Scope note.** The two classifiers are educational reference implementations with deliberately
> simple fitting procedures. They are not production models, and the bundled sample is fictional.

## Features

**Data**
- Overview charts and summary statistics recomputed from the active CSV on every load.
- Dataset preview, column guide, and a missing-value report.
- Duplicate-ID detection with a reported removal count.
- Local CSV import — the file never leaves the browser.

**Modelling**
- Logistic Regression (L2, stable sigmoid, gradient-descent fit).
- Gini CART Decision Tree (max depth 4, min leaf 30).
- Stratified 70/15/15 train / validation / test split with a fixed seed.
- Validation-F1 model selection; final metrics on an untouched test set.

**Evaluation**
- Accuracy, precision, recall, F1, and ROC-AUC.
- Per-model confusion matrices.
- Model-specific fitted feature importance.
- Threshold exploration that updates validation metrics only — test scores never become tuning data.
- Undefined metrics render as undefined, not as a misleading `0`.

**Scoring**
- A customer-profile form that returns a churn probability and a risk band.
- Full client-side validation with per-field error messages.

## Architecture

```mermaid
flowchart TD
    A["index.html<br/>#app mount + CSP"] --> B["src/main.ts<br/>event delegation, state"]
    B --> C["src/data.ts<br/>CSV parse, validation, quality report"]
    B --> D["src/ml.ts<br/>split, preprocess, fit, predict, metrics"]
    B --> E["src/ui.ts<br/>render, charts, forms"]
    B --> F["src/3d/RetentionOrbScene.ts<br/>canvas cohort view"]
    B --> G["src/3d/tilt.ts<br/>pointer tilt, reduced-motion aware"]
    E --> H["src/styles.css"]
    C --> I["public/data/telco-customer-churn.csv"]
```

| Layer | Responsibility | Files |
| --- | --- | --- |
| Shell | Static document, CSP, OG meta, mount point | `index.html` |
| State | Single store, DOM event delegation, train loop | `src/main.ts` |
| Data | CSV parsing, schema checks, imputation rules | `src/data.ts` |
| ML | Split, preprocessor, LR, tree, metrics | `src/ml.ts` |
| View | Dashboard rendering, charts, forms | `src/ui.ts`, `src/styles.css` |
| Visualisation | Canvas cohort orb, pointer tilt | `src/3d/` |

**Design decisions**

- **No ML runtime dependency.** Both models are implemented directly in `src/ml.ts` — roughly 200
  lines instead of a multi-megabyte WASM bundle.
- **No third-party runtime imports.** The page loads exactly zero external origins, which is what
  allows `script-src 'self'`.
- **Preprocessor fitted once on train.** Validation and test rows are transformed with training
  statistics, so there is no holdout-to-fit leakage.
- **Canvas over WebGL** for the cohort visualisation: no shader compilation, works with
  `prefers-reduced-motion`, and degrades to a static frame.

## Dataset and attribution

The bundled file is IBM's
[Telco Customer Churn sample dataset](https://github.com/IBM/telco-customer-churn-on-icp4d/blob/master/data/Telco-Customer-Churn.csv),
downloaded from the [source repository](https://github.com/IBM/telco-customer-churn-on-icp4d).
That repository declares the Apache License 2.0; a copy is included at `public/data/IBM-LICENSE`.

The sample represents a fictional telecom business and is **not** live customer data. The bundled CSV
contains 7,043 records with 1,869 `Churn=Yes` labels; 11 blank `TotalCharges` values are imputed during
training.

**Required model fields:** `gender`, `SeniorCitizen`, `Partner`, `Dependents`, `tenure`,
`PhoneService`, `MultipleLines`, `InternetService`, `OnlineSecurity`, `OnlineBackup`,
`DeviceProtection`, `TechSupport`, `StreamingTV`, `StreamingMovies`, `Contract`, `PaperlessBilling`,
`PaymentMethod`, `MonthlyCharges`, `TotalCharges`, `Churn`.

`customerID` is optional for imported files and is used only to drop later duplicate IDs — it is never
a model input. Blank numeric cells are imputed; non-numeric values, negative numeric values, unsupported
senior-citizen values, and fractional tenure values are rejected with row and column context. Blank
categories are imputed from the training partition's most frequent value.

Imported CSVs must include all 19 feature columns plus `Churn`. Uploaded data and model results live in
the current page state only, and are cleared on reset or reload.

## Models and evaluation

Preprocessing is fitted on training rows: numeric values are median-imputed and standardized; categories
are mode-imputed and one-hot encoded. Target and identifier are excluded from the feature matrix.

**Logistic Regression** — binary logistic classifier, L2 regularization, numerically stable sigmoid,
gradient-descent fitting. Displayed coefficient magnitudes rank fitted signals; coefficient signs
describe direction in log-odds, not cause.

**Decision Tree** — Gini-based CART splitting, maximum depth 4, minimum leaf size 30. Leaf probabilities
are the training churn share. Importance is the normalized Gini decrease and can favour features with
more split points.

The seeded stratified split uses 70% training, 15% validation, and 15% test rows (rounded within each
class). Both models are fit on training rows only. The default model is whichever has the higher
validation F1 at threshold 0.50, with exact ties resolved in favour of Logistic Regression. The same
fitted models are then evaluated **once** on the untouched test set.

Test metrics use a 0.50 threshold. Changing the threshold slider updates validation metrics only — this
is what keeps test scores from becoming tuning data. ROC-AUC uses test probabilities and is shown only
when both classes are present.

**Metric definitions.** Accuracy is the share classified correctly. Precision is the share of flagged
customers that churned; recall is the share of churners the model flagged. F1 balances precision and
recall. ROC-AUC summarizes ranking across thresholds. Precision, recall, F1, or AUC are reported as
*undefined* when their required denominator or class is absent, rather than being replaced with a
misleading zero.

> **Limitation.** This data is a cross-sectional snapshot. A random holdout is not a chronological
> forecast, and model performance does not establish that retention actions will prevent churn.
> Predictions are estimates, can be wrong, and should never be the sole basis for consequential
> customer decisions.

## Getting started

**Requirements:** Node.js 24 and npm.

```bash
git clone https://github.com/deepnayan832/customer-churn-prediction.git
cd customer-churn-prediction
npm ci
npm run dev      # Vite dev server
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server with HMR |
| `npm run build` | `tsc --noEmit` then `vite build` into `dist/` |
| `npm test` | Vitest suite (unit + build/shell regression) |

Vite uses the repository path `/customer-churn-prediction/` as its base for both local development and
GitHub Pages builds, so local URLs match production asset paths.

## Project structure

```text
.
├── index.html                 # shell: #app mount, CSP, OG meta
├── src/
│   ├── main.ts                # store, event delegation, training loop
│   ├── data.ts                # CSV parsing and data-quality reporting
│   ├── ml.ts                  # split, preprocess, LR, tree, metrics
│   ├── ui.ts                  # dashboard rendering, charts, forms
│   ├── styles.css             # design system and layout
│   └── 3d/
│       ├── RetentionOrbScene.ts   # canvas 3D cohort visualisation
│       └── tilt.ts                # pointer-tilt interaction
├── tests/                     # vitest: data, ml, shell, deployment
├── public/data/               # bundled CSV + upstream Apache license
└── .github/workflows/         # pages.yml (test + deploy), codeql.yml
```

## Testing

```bash
npm test
```

Four suites run under Vitest:

| Suite | Covers |
| --- | --- |
| `tests/data.test.ts` | CSV parsing, schema validation, duplicate IDs, imputation rules |
| `tests/ml.test.ts` | Split determinism, preprocessing, both models, metric edge cases |
| `tests/shell.test.ts` | `#app` mount present, no inline scripts, self-only CSP, no unverified metrics |
| `tests/deployment.test.ts` | Vite `base` matches the GitHub Pages subpath |

`tests/shell.test.ts` exists as a guard. The deployed shell had drifted into a static marketing page
with hardcoded accuracy figures and no mount point, which shipped a blank app. The suite now fails the
build if the mount disappears, a CDN origin enters the CSP, or a hardcoded accuracy claim returns.

## Deployment

`.github/workflows/pages.yml` runs on pushes to `main` and on manual dispatch. It installs Node.js 24
from the lockfile, runs `npm ci`, `npm audit`, the tests, and the production build, then deploys `dist/`
with the official GitHub Pages actions. The workflow requests only `contents: read`, `pages: write`, and
the OIDC token permission.

To set this up on a fresh repository: **Settings → Pages → Build and deployment → Source → GitHub
Actions**. This repository is already configured and deployed at the live URL above.

## Security controls

- Uploaded CSVs are processed locally, capped at 10 MB and 100,000 rows, and never sent to a service.
- The page publishes a restrictive Content Security Policy; user-provided values are HTML-escaped
  before rendering.
- CI runs `npm audit`, pins third-party Actions to immutable commit SHAs, and runs CodeQL on pushes,
  pull requests, and a weekly schedule.
- Dependabot checks npm packages and GitHub Actions weekly.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Roadmap

- [ ] Probability calibration (Platt / isotonic) reported alongside raw scores.
- [ ] Repeated cross-validation so a single validation split is not the only selection signal.
- [ ] Export the current metrics and confusion matrix as JSON for reproducibility.
- [ ] Optional temporal split mode for datasets that carry a date column.

Nothing on this list is implemented yet.

## Contributing

Issues and pull requests are welcome. Run `npm test` and `npm run build` before opening a PR — CI runs
both, and the shell test is intentionally strict about the CSP and the mount point.

## Project license

Application source code is licensed under the [MIT License](LICENSE). The bundled IBM dataset remains
under its upstream Apache License 2.0; see `public/data/IBM-LICENSE` and the attribution above.

## Author

**Nayan Deep** — [@deepnayan832](https://github.com/deepnayan832)

---

<p align="center">
  <sub>Built a private-by-design, client-side churn analytics dashboard: two classifiers, held-out
  validation, fitted-signal explanations, local CSV analysis, and per-customer probability estimates —
  all shipped as a static site.</sub>
</p>
