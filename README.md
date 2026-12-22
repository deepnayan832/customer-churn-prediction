# Customer Churn Prediction

**Browser-only customer churn analytics and model comparison lab**

An interactive, client-side machine learning observatory for exploring churn patterns in a fictional telecom sample. Trains two classifiers in the browser, evaluates them on held-out data, shows fitted feature signals, and estimates churn probabilities for customer profiles. No backend, no account, no API key, no paid prediction service.

<p align="center">
  <a href="https://deepnayan832.github.io/customer-churn-prediction/" target="_blank">
    <img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-f43f5e?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/deepnayan832/customer-churn-prediction/actions/workflows/codeql.yml" target="_blank">
    <img src="https://img.shields.io/badge/CodeQL-Enabled-181717?style=for-the-badge&logo=github" alt="CodeQL" />
  </a>
  <a href="https://github.com/deepnayan832/customer-churn-prediction/actions/workflows/pages.yml" target="_blank">
    <img src="https://img.shields.io/badge/Pages_Deploy-Enabled-22c55e?style=for-the-badge&logo=githubactions&logoColor=white" alt="Pages Deploy" />
  </a>
  <a href="LICENSE" target="_blank">
    <img src="https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge" alt="License" />
  </a>
</p>

---

## What the app does

Customer Churn Prediction runs entirely in the browser. Load the bundled IBM Telco sample (or import your own CSV), train Logistic Regression and Decision Tree classifiers, compare them on a held-out test set, explore fitted feature signals, and estimate churn probability for individual customer profiles. All data and model results live only in the current page state — nothing is uploaded to a server.

> **Educational boundary:** The two classifiers are educational implementations, not a production model review. The benchmark is a fictional, cross-sectional telecom sample. Predictions are estimates, can be wrong, and should never be the sole basis for consequential customer decisions.

## Key features

| Feature | Description |
|---|---|
| **Dataset exploration** | Preview, column guide, missing-value report, duplicate-ID handling, local CSV import (capped at 10 MB / 100,000 rows) |
| **Model training** | Logistic Regression (L2 regularization) and CART Decision Tree (max depth 4, min leaf 30) |
| **Stratified split** | 70% training / 15% validation / 15% test with fixed seed; model selection on validation only |
| **Evaluation metrics** | Accuracy, precision, recall, F1, ROC-AUC, interactive ROC curve comparison, per-model confusion matrices — on an untouched test set |
| **Feature signals** | Model-specific fitted importance (logistic coefficient magnitudes; tree normalized Gini decrease) |
| **Customer prediction** | Aligned form with fictional quick-fill presets, probability estimate, decision factors, and formula-safe CSV export |
| **Contract cohort explorer** | Interactive theme-aware 3D orbital observatory (hover, drag, keyboard, Pause/Resume/Reset, equatorial churn arc) |
| **Dark & Light themes** | High-contrast dark and light theme switcher (`data-theme`) applied in place without losing form state or focus |
| **CSV metrics export** | Download held-out evaluation metrics and confusion matrix counts as a formula-sanitized CSV file |
| **Threshold exploration** | Adjust the decision threshold and see validation metrics update (test scores unchanged) |
| **Privacy by design** | All processing in browser memory; CSV uploads never leave the machine; cleared on reset/reload |

## Dataset & attribution

The bundled file is IBM's [Telco Customer Churn sample dataset](https://github.com/IBM/telco-customer-churn-on-icp4d/blob/master/data/Telco-Customer-Churn.csv), from the [source repository](https://github.com/IBM/telco-customer-churn-on-icp4d). The upstream repository declares the Apache License 2.0; a copy is included at `public/data/IBM-LICENSE`.

- 7,043 records; 1,869 `Churn=Yes` labels
- 11 blank `TotalCharges` values are imputed during training
- `customerID` is optional for imports and is never a model input
- Blank numeric cells are imputed; non-numeric, negative, unsupported, or fractional values are rejected with row/column context

Required model fields: `gender`, `SeniorCitizen`, `Partner`, `Dependents`, `tenure`, `PhoneService`, `MultipleLines`, `InternetService`, `OnlineSecurity`, `OnlineBackup`, `DeviceProtection`, `TechSupport`, `StreamingTV`, `StreamingMovies`, `Contract`, `PaperlessBilling`, `PaymentMethod`, `MonthlyCharges`, `TotalCharges`, `Churn`.

## Models & evaluation

The preprocessing pipeline is fit on training rows only: numeric values are median-imputed and standardized; categories are mode-imputed and one-hot encoded. Validation and test rows are transformed with the fitted training statistics.

- **Logistic Regression:** binary logistic classifier, L2 regularization, stable sigmoid, gradient-descent fitting. Coefficient magnitudes rank fitted signals; signs describe direction in log-odds, not causation.
- **Decision Tree:** Gini-based CART splitting, maximum depth 4, minimum leaf size 30. Leaf probabilities are the training churn share. Importance is normalized Gini decrease and can favor features with more split points.

Both models are fit on training rows only. The default model is the one with the higher validation F1 at threshold 0.50 (exact ties favor Logistic Regression). The same fitted models are evaluated once on the untouched test set. Threshold exploration updates validation metrics only — test scores are never tuning data.

Precision, recall, F1, and ROC-AUC are shown as undefined when their required denominator or class is absent, rather than being replaced with a misleading zero.

## Development

Requirements: Node.js 24 and npm.

```bash
npm ci
npm test
npm run build
npm run dev
```

The built site is written to `dist/`. Vite uses the repository path `/customer-churn-prediction/` for both local development and GitHub Pages builds.

## Deployment

The workflow in `.github/workflows/pages.yml` runs on pushes to `main` and manual dispatch. It installs Node.js 24 from the lockfile, runs the tests and production build, then deploys `dist/` with the official GitHub Pages actions. It requests only `contents: read`, `pages: write`, and `id-token: write`.

For a new repository, set **Repository → Settings → Pages → Build and deployment → Source → GitHub Actions**. This repository is already configured and deployed at the live URL above.

## Security controls

- Uploaded CSVs processed locally, capped at 10 MB and 100,000 rows, never sent to a service
- Restrictive Content Security Policy on the static page
- User-provided values HTML-escaped before rendering
- CI runs `npm audit`, pins third-party Actions to immutable commit SHAs, runs CodeQL on pushes/PRs/weekly
- Dependabot checks npm packages and GitHub Actions weekly

## Project structure

```text
customer-churn-prediction/
├── index.html                      # App entry point with strict self-only CSP
├── package.json / package-lock.json
├── tsconfig.json / vite.config.ts
├── src/
│   ├── main.ts                     # App state, theme toggle, training orchestration, CSV export
│   ├── data.ts                     # CSV parsing, formula-safe export, dataset validation
│   ├── ml.ts                       # Preprocessing, logistic regression, decision tree, metrics
│   ├── ui.ts                       # DOM rendering, dashboard, charts, 3D orb controls
│   ├── cohorts.ts                  # Contract cohort aggregation for the explorer
│   ├── styles.css                  # Light/Dark WCAG 2.2 AA design tokens & responsive layout
│   ├── 3d/RetentionOrbScene.ts     # Interactive 3D particle orbital canvas with keyboard & fallback support
│   ├── 3d/tilt.ts                  # Card tilt interaction
│   └── vite-env.d.ts
├── public/favicon.svg
├── public/robots.txt / sitemap.xml
├── public/data/telco-customer-churn.csv   # Bundled IBM sample dataset
├── public/data/IBM-LICENSE                # Upstream dataset license (Apache 2.0)
├── tests/
│   ├── data.test.ts                # CSV parsing and dataset validation
│   ├── cohorts.test.ts             # Cohort aggregation and chart ordering
│   ├── ml.test.ts                  # Model training and metrics
│   ├── ui-security.test.ts         # CSP, XSS/CSV formula injection, a11y & 3D lifecycle
│   └── deployment.test.ts          # Deployment-specific checks
├── .github/
│   ├── workflows/codeql.yml        # CodeQL security analysis
│   ├── workflows/pages.yml         # GitHub Pages deployment
│   ├── dependabot.yml              # Weekly dependency updates
│   └── FUNDING.yml
├── LICENSE                         # MIT (application source)
└── README.md
```

## Technology stack

- **Frontend:** TypeScript, Vite 8.4+, Vitest (testing)
- **ML:** Custom client-side implementations (no TensorFlow.js, no scikit-learn port)
- **Visualization:** Custom Canvas 2D/3D particle projection & CSS 3D card tilt (no external CDN scripts)
- **Styling:** Custom CSS with dark & light WCAG 2.2 AA design tokens and responsive layout
- **Deployment:** GitHub Pages (static)

## License

The application source code is licensed under the [MIT License](LICENSE). The bundled IBM dataset remains under its upstream Apache License 2.0 — see `public/data/IBM-LICENSE` and the attribution above.
