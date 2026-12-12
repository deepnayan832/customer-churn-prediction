# Customer Churn Prediction (ChurnLab)

[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-5.x-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Browser-only customer churn analytics and model comparison lab** — [Live Demo (GitHub Pages)](https://deepnayan832.github.io/customer-churn-prediction/)

An interactive, **100% browser-only** machine learning observatory that trains and compares explainable churn classifiers directly in the browser on the bundled IBM Telco Customer Churn sample (`7,043` records) or any user-uploaded compatible CSV file — with zero backend, zero API keys, and zero network upload of user data.

## Architecture

```mermaid
flowchart LR
  CSV["Local CSV / Bundled IBM Telco Sample<br/>src/data.ts (<= 10 MB, 100k rows)"] --> Split["Stratified 70/15/15 Split<br/>seed=42, customerID excluded"]
  Split --> Prep["Training-Only Preprocessor<br/>median + standardize + mode + one-hot"]
  Prep --> LogReg["L2 Logistic Regression<br/>gradient descent"]
  Prep --> Tree["Gini CART Decision Tree<br/>max depth 4, min leaf 30"]
  LogReg --> Val["Validation Selection & Threshold Explorer<br/>F1 selection rule"]
  Tree --> Val
  Val --> Test["Untouched Held-Out Test Metrics<br/>Accuracy, Precision, Recall, F1, ROC-AUC"]
  LogReg --> UI["Interactive TypeScript SPA + 3D Retention Orb<br/>src/ui.ts & RetentionOrbScene.ts"]
  Tree --> UI
```

## Key Features

- **Pure TypeScript ML Pipeline (`src/ml.ts`):** L2-regularized Logistic Regression and Gini CART Decision Tree trained in browser memory with zero third-party ML runtime dependencies.
- **Leak-Free Evaluation:** Fits numeric medians, z-score scales, categorical modes, and one-hot encodings strictly on the 70% training split; explores threshold trade-offs on the 15% validation split while keeping the 15% test split untouched.
- **Interactive Analytics (`src/ui.ts`):** Real-time churn rate, contract-type breakdowns, tenure churn curves, monthly billing distributions, confusion matrices, ROC-AUC, and normalized feature importance.
- **Local CSV Upload Guardrails (`src/data.ts`):** Enforces required columns, duplicate `customerID` deduplication, numeric validation, `10 MB` size limit, and `100,000` row cap entirely in memory.

## Local Development & Verification

```bash
git clone https://github.com/deepnayan832/customer-churn-prediction.git
cd customer-churn-prediction
npm ci
npm test
npm run build
npm run dev
```

## Security & Deployment

- Review [`SECURITY.md`](SECURITY.md) for the browser-only threat model, strict `script-src 'self'` CSP, and reporting policy.
- Deployed automatically via `.github/workflows/pages.yml` under `/customer-churn-prediction/`.

## Dataset Attribution & License

- Bundled sample (`public/data/telco-customer-churn.csv`): IBM [Telco Customer Churn dataset](https://github.com/IBM/telco-customer-churn-on-icp4d) under the Apache License 2.0 ([`public/data/IBM-LICENSE`](public/data/IBM-LICENSE)).
- Application source code: [MIT License](LICENSE).
- Educational disclaimer: predictions are statistical estimates on a fictional cross-sectional sample and should not be used alone for consequential customer decisions.
