# Security Policy

## Reporting a Vulnerability

If you discover a security or privacy issue in **Customer Churn Prediction (ChurnLab)**, please do not open a public issue with exploit details. Report it privately via **GitHub Security Advisories** (`Security -> Advisories -> Report a vulnerability`).

## Security & Privacy Architecture

- **100% client-side execution:** Uploaded CSV files and entered customer profiles remain strictly in browser memory and are never transmitted over the network.
- **Resource exhaustion guards (`src/data.ts`):** CSV uploads are capped at `10 MB` and `100,000` rows, and parser errors never reflect raw cell values.
- **XSS & CSP hardening (`index.html`, `src/ui.ts`):** Dynamic dataset values are HTML-escaped via `escapeHtml()`. `index.html` enforces a strict Content Security Policy (`default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'`) with zero third-party script CDNs.
- **Automated security checks:** GitHub Actions runs `npm audit --omit=optional --audit-level=moderate`, Vitest, TypeScript checks, production Vite builds, CodeQL scanning, and weekly Dependabot updates.
