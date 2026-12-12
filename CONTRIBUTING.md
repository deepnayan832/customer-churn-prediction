# Contributing to Customer Churn Prediction

## Local Development

1. Requires **Node.js 24+** and **npm**.
2. Install dependencies:
   ```bash
   npm ci
   ```
3. Run tests and verify the production build before opening a PR:
   ```bash
   npm test
   npm run build
   ```

## Standards

- Keep all ML training, CSV parsing, and prediction strictly client-side with zero external telemetry.
- Fit all imputation, scaling, and encoding strictly on the training split to prevent data leakage.
- Preserve keyboard navigation, accessible labels, and `prefers-reduced-motion` support.
