# ChurnLab

Train two churn classifiers, compare holdout results, and explore individual predictions in a browser. ChurnLab ships with IBM's fictional Telco Customer Churn sample and accepts a compatible local CSV.

[Open the GitHub Pages site](https://deepnayan832.github.io/customer-churn-prediction/) · [Build and deployment history](https://github.com/deepnayan832/customer-churn-prediction/actions/workflows/pages.yml) · [MIT license](LICENSE)

![ChurnLab dashboard after training on the bundled IBM Telco sample](docs/churnlab.jpg)

## Try a model run

1. Open the lab and let it train Logistic Regression and a shallow Decision Tree on the bundled sample.
2. Review the dataset preview, missing-value report, and observed churn by contract and tenure.
3. Compare both models on the held-out test set. Explore the decision threshold against the validation set.
4. Enter a customer profile or load a complete sample labeled churn or retained. The app shows the selected model's probability, classification, and fitted contributions or decision path.

**Import CSV** replaces the active dataset and retrains both models. **Reset demo** restores the IBM sample and clears uploaded rows and derived results. The cohort visualization reflects observed labels in the active dataset and supports reduced motion.

## Evaluation and data

```mermaid
flowchart LR
  A["Bundled sample or local CSV"] --> B["Validate schema and deduplicate IDs"]
  B --> C["Seeded stratified split"]
  C --> D["70% training: fit preprocessing and classifiers"]
  C --> E["15% validation: select by F1, explore threshold"]
  C --> F["15% test: report final metrics"]
  D --> E
  D --> F
  D --> G["Score a customer profile"]
```

- Numeric fields are median-imputed and standardized. Categorical values are mode-imputed and one-hot encoded. All preprocessing statistics come from the training split.
- Logistic Regression uses L2 regularization. The CART Decision Tree uses Gini splits, maximum depth 4, and minimum leaf size 30.
- The app selects the higher validation F1 at a threshold of 0.50. A tie selects Logistic Regression. Accuracy, precision, recall, F1, ROC-AUC, and confusion matrices describe the separate test set.
- The sample contains 7,043 rows, including 1,869 labeled churn and 11 missing total charges. [Source dataset](https://github.com/IBM/telco-customer-churn-on-icp4d/blob/master/data/Telco-Customer-Churn.csv) · [IBM dataset license](public/data/IBM-LICENSE)

<details>
<summary>Local CSV requirements</summary>

Include the 19 model columns and a `Churn` label of `Yes` or `No`. `customerID` is optional and is excluded from training. The parser keeps the first row for each nonblank ID and reports duplicates. Blank feature cells can be imputed. The app accepts up to 10 MiB, 100,000 rows, and 128 distinct categorical levels across the feature columns.

```text
gender,SeniorCitizen,Partner,Dependents,tenure,PhoneService,MultipleLines,InternetService,OnlineSecurity,OnlineBackup,DeviceProtection,TechSupport,StreamingTV,StreamingMovies,Contract,PaperlessBilling,PaymentMethod,MonthlyCharges,TotalCharges,Churn
```

Both labels must have enough observations for the stratified split. The lab reports training failures in the model section.

</details>

The dataset is a fictional snapshot. Model signals describe associations and predictions carry uncertainty. Use them to learn how classification evaluation works.

## Develop and verify

Requires Node.js 24 and npm. The stack is TypeScript, Vite, Vitest, CSS, and Canvas 2D.

```sh
npm ci
npm test
npm run build
npm run dev
```

Open the URL printed by Vite under `/customer-churn-prediction/`. To check the production output, run `npm exec vite preview` after the build. The project requires no environment variables, API keys, or database.

| Path | Responsibility |
| --- | --- |
| `index.html`, `src/main.ts` | Start the app, load the sample, and coordinate training and user actions |
| `src/data.ts` | Parse and validate CSVs and report data quality |
| `src/ml.ts` | Fit preprocessing and classifiers, compute metrics, explain results |
| `src/ui.ts`, `src/3d/` | Render the dashboard and cohort visualization |
| `tests/` | CSV, model, and app entry-point regression tests |

## Deployment and security

The [Pages workflow](.github/workflows/pages.yml) audits dependencies, tests, and builds on pull requests. The deploy job publishes `dist/` from `main`. GitHub Pages uses GitHub Actions as the source and a Vite base of `/customer-churn-prediction/`.

Uploaded rows and trained models stay in page memory. The app serves scripts from its own origin and escapes imported values when rendering HTML. The project has no server endpoint for uploaded files. See the [security policy](SECURITY.md) for reporting instructions.

The app source uses the [MIT License](LICENSE). IBM's bundled dataset retains its [Apache 2.0 license](public/data/IBM-LICENSE).
