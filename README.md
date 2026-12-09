# Customer Churn Prediction (ChurnLab)

[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-5.x-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Live GitHub Pages site:** <https://deepnayan832.github.io/customer-churn-prediction/>

An interactive, **100% browser-only** machine learning observatory that trains and compares explainable churn classification models directly in the browser on the bundled IBM Telco Customer Churn sample (`7,043` records) or any user-uploaded compatible CSV file — with zero backend, zero API keys, and zero network upload of user data.

---

## Architecture

```mermaid
flowchart LR
  CSV["Local CSV / Bundled IBM Telco Sample<br/>src/data.ts (<= 10 MB, 100k rows)"] --> Split["Stratified 70/15/15 Split<br/>seed=42, customerID excluded"]
  Split --> Prep["Training-Only Preprocessor<br/>median + standardize + mode + one-hot"]
  Prep --> LogReg["L2 Logistic Regression<br/>160-step gradient descent"]
  Prep --> Tree["Gini CART Decision Tree<br/>max depth 4, min leaf 30"]
  LogReg --> Val["Validation Selection & Threshold Explorer<br/>F1 selection rule"]
  Tree --> Val
  Val --> Test["Untouched Held-Out Test Metrics<br/>Accuracy, Precision, Recall, F1, ROC-AUC"]
  LogReg --> UI["Interactive TypeScript SPA + 3D Retention Orb<br/>src/ui.ts & RetentionOrbScene.ts"]
  Tree --> UI
```

---

## Key Features

- **Browser-Only ML Training & Inference (`src/ml.ts`):** Implements L2-regularized Logistic Regression and a Gini-impurity CART Decision Tree in pure TypeScript with zero third-party ML runtime dependencies.
- **Leak-Free Evaluation Pipeline:** Fits numeric medians, z-score scales, categorical modes, and one-hot encodings strictly on the 70% training partition; explores threshold trade-offs on the 15% validation split while keeping the 15% test partition untouched.
- **Interactive Exploratory Analytics (`src/ui.ts`):** Computes churn rate, contract-type breakdowns, tenure band churn curves, monthly billing distributions, confusion matrices, ROC-AUC, and normalized feature importance in real time.
- **One-Click Customer Profile Scoring:** Pre-populate customer profiles directly from real dataset rows (`Load churn sample` / `Load retained sample`) or customize all 19 input fields to inspect individual log-odds contributions and decision paths while preserving input state across re-renders.
- **Local CSV Upload with Safety Guards (`src/data.ts`):** Validates required headers, duplicate `customerID` records, numeric domain bounds, file size (`<= 10 MB`), and row limits (`<= 100,000` rows) entirely in memory.
- **3D Cohort Visualization (`src/3d/RetentionOrbScene.ts`):** Custom zero-dependency 3D canvas orbital visualization honoring `prefers-reduced-motion: reduce` and `IntersectionObserver` pausing.

---

## Dataset & Attribution

The bundled sample dataset at `public/data/telco-customer-churn.csv` originates from IBM's [Telco Customer Churn dataset](https://github.com/IBM/telco-customer-churn-on-icp4d) under the Apache License 2.0 (see [`public/data/IBM-LICENSE`](public/data/IBM-LICENSE)). It contains **7,043** fictional customer records (**1,869** labeled `Churn = Yes`).

Required columns for local CSV upload: `gender`, `SeniorCitizen`, `Partner`, `Dependents`, `tenure`, `PhoneService`, `MultipleLines`, `InternetService`, `OnlineSecurity`, `OnlineBackup`, `DeviceProtection`, `TechSupport`, `StreamingTV`, `StreamingMovies`, `Contract`, `PaperlessBilling`, `PaymentMethod`, `MonthlyCharges`, `TotalCharges`, and `Churn` (`Yes`/`No`), with optional `customerID` (used strictly for deduplication and excluded from features).

---

## Local Development & Verification

### Prerequisites
- **Node.js** `24+` and **npm**

### Commands

```bash
git clone https://github.com/deepnayan832/customer-churn-prediction.git
cd customer-churn-prediction
npm ci
npm test
npm run build
npm run dev
```

Latest verified local checks:
- `npm audit --omit=optional --audit-level=moderate`: **0 vulnerabilities**
- `npm test` (`vitest run`): **18 / 18 tests passing** across `tests/data.test.ts`, `tests/ml.test.ts`, and `tests/deployment.test.ts`
- `npm run build` (`tsc --noEmit && vite build`): compiles with zero TypeScript errors and produces the production GitHub Pages bundle in `dist/`.

---

## Security & Deployment

- Review [`SECURITY.md`](SECURITY.md) for threat model details, CSP policy (`script-src 'self'`), and reporting guidelines.
- Deployed via `.github/workflows/pages.yml` on pushes to `main` under the `/customer-churn-prediction/` base path (`vite.config.ts`).

---

## Project Structure

```text
customer-churn-prediction/
├── .github/
│   ├── workflows/            # pages.yml (test + audit + deploy), codeql.yml
│   ├── ISSUE_TEMPLATE/       # Bug report & feature request templates
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── dependabot.yml
├── public/data/              # Bundled IBM Telco sample CSV & Apache-2.0 license
├── src/
│   ├── 3d/                   # RetentionOrbScene.ts canvas & glare/tilt helpers
│   ├── data.ts               # Streaming-safe in-memory CSV parser & validators
│   ├── main.ts               # App state, training lifecycle & DOM handlers
│   ├── ml.ts                 # Stratified split, preprocessing, Logistic & Tree models
│   ├── styles.css            # Responsive light observatory UI styles
│   └── ui.ts                 # Accessible dashboard views & inline SVG charts
├── tests/                    # Vitest suites (data parsing, ML math, Pages/CSP build)
├── index.html                # Strict-CSP app shell mounting /src/main.ts
├── CONTRIBUTING.md
├── SECURITY.md
└── LICENSE
```

---

## Known Limitations

- Models are educational implementations on a cross-sectional synthetic telecom snapshot and do not model temporal drift, causal retention uplift, or calibrated probabilities.
- Threshold slider exploration evaluates on a single 15% validation split; repeated manual tuning can overfit validation performance.

---

## Contributing & License

Contributions are welcome — see [`CONTRIBUTING.md`](CONTRIBUTING.md).  
Application source code is released under the [MIT License](LICENSE).
