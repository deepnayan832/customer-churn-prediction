# Security Policy

## Supported versions

Security fixes target the current `main` branch.

## Reporting a vulnerability

Report suspected vulnerabilities privately through
[GitHub's private vulnerability reporting](https://github.com/deepnayan832/customer-churn-prediction/security/advisories/new).

Do not open a public issue for a security problem, and do not attach customer
data or CSV exports to an issue. This is a single-maintainer project, so
expect a best-effort response.

## How this app handles data

These properties are the threat model. A report showing one of them to be
false is worth filing.

- **No backend.** The site is a static bundle served by GitHub Pages. There is
  no server, no database, and no account system.
- **Training runs in the page.** `src/ml.ts` fits both classifiers in the
  browser. Imported CSVs are parsed in memory by `src/data.ts` and are never
  uploaded. Uploads are capped at 10 MB and 100,000 rows.
- **Only the bundled sample is fetched.** The sample is loaded with `GET data/telco-customer-churn.csv` from its own origin.
- **Strict Content Security Policy**: `index.html` enforces `default-src 'self'; base-uri 'none'; object-src 'none'; script-src 'self'` with no external CDN script execution. `frame-ancestors` is intentionally omitted from the `<meta>` policy because browsers ignore that directive outside an HTTP header; a host that can set headers should add `frame-ancestors 'none'` there.
- **XSS Prevention**: User-supplied CSV labels and error messages are HTML-escaped via `escapeHtml()` before DOM insertion.

## Data handling

The bundled IBM Telco file describes fictional customers and may be committed.
Any file a user imports may contain real personal data: it stays in page
memory and is discarded on reload, so it must not be committed, and it must
not be reduced into an example fixture or screenshot without being
synthesised or anonymised first.

## Reporting a problem with the bundled dataset

The dataset is licensed Apache 2.0 by IBM; see `public/data/IBM-LICENSE`. That
is an attribution question rather than a vulnerability, so open a normal
issue for it.

## Automated checks

`.github/workflows/pages.yml` runs `npm audit`, the test suite and the
production build before deploying. `.github/workflows/codeql.yml` runs code
scanning.
