# Security Policy

## Reporting a Vulnerability

If you spot a security or privacy issue in **Customer Churn Prediction (ChurnLab)**, please avoid publishing exploit details in public issues and instead report it via **Security -> Advisories -> Report a vulnerability**.

## Security & Privacy Architecture

- **100% browser-side execution:** Uploaded CSV files and entered customer profiles remain strictly in browser memory and are never transmitted over the network.
- **Resource exhaustion guards (`src/data.ts`):** CSV uploads are capped at `10 MB` (`MAX_UPLOAD_BYTES`) and `100,000` rows (`MAX_DATA_ROWS`), and parser error messages never reflect raw cell values.
- **XSS & CSP protections (`index.html`, `src/ui.ts`):** All dynamic strings rendered from CSV files are HTML-escaped via `escapeHtml()`. `index.html` enforces a strict Content Security Policy (`default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'`).
- **Automated security checks:** GitHub Actions runs `npm audit --omit=optional --audit-level=moderate`, Vitest, TypeScript checks, Vite production builds, CodeQL scanning, and weekly Dependabot updates.
