# Security Policy

## Supported versions

The `main` branch is the supported version; there are no tagged releases yet.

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
- **Only the bundled sample is fetched.** The one network request the app
  makes is `GET data/telco-customer-churn.csv` from its own origin.
- **Restrictive CSP.** `index.html` sets `script-src 'self'`; no third-party
  script origin is permitted. A change that adds one should be treated as a
  security regression.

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

If a workflow fails before any step runs, the cause is at the account level
rather than in this repository.
