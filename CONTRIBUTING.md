# Contributing to Customer Churn Prediction

Thank you for helping improve ChurnLab!

## Local Development

1. Requires **Node.js 24+** and **npm**.
2. Install dependencies cleanly:
   ```bash
   npm ci
   ```
3. Verify tests, type-checking, and production bundle before committing:
   ```bash
   npm test
   npm run build
   ```

## Standards

- Keep all ML training, CSV parsing, and prediction strictly client-side (no telemetry, remote uploads, or fabricated results).
- Maintain training-only preprocessing fitting so validation and test splits remain leak-free.
- Ensure UI updates preserve keyboard navigation (`:focus-visible`), accessible labels, and `prefers-reduced-motion` behavior.
