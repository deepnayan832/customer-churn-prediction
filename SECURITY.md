# Security Policy

## Client-Side Privacy Model

**Customer Churn Prediction (ChurnLab)** executes completely inside the user's browser:
- No backend server, no external prediction API, and no third-party analytics or CDN script execution.
- Bundled sample data (`public/data/telco-customer-churn.csv`) and user-imported CSV files remain strictly in page memory and are cleared on reset or page reload.
- Imported CSV uploads are bounded at **10 MB** and **100,000 rows** with strict numeric range validation and categorical allowlists.

## Implemented Hardening Controls

- **Strict Content Security Policy (`index.html`):** Restricts scripts and network requests to `'self'`, disables plugins (`object-src 'none'`), and blocks inline script execution.
- **XSS Prevention:** All dynamic dataset values, errors, and customer profile inputs pass through `escapeHtml()` before DOM insertion.
- **CSV Formula Injection Neutralization (`CWE-1236`):** Exported CSV metrics prefix formula-triggering leading characters (`=`, `+`, `-`, `@`, tab, CR) with `'`.

## Reporting a Vulnerability

If you discover a security issue in this repository, please open a minimal private advisory via GitHub Security Advisories on `deepnayan832/customer-churn-prediction` with reproduction details and impact assessment.
