# Security Policy

## Supported versions

This project is a static, browser-only demo with a single active line of development on `main`.
Security fixes are applied to `main` only; older commits are not maintained.

| Version | Supported |
| --- | --- |
| `main` (latest) | ✅ |
| Older commits / tags | ❌ |

## Reporting a vulnerability

Please **do not open a public issue** for a security problem.

Report it privately through either channel:

1. **GitHub private vulnerability reporting** — *Security → Advisories → Report a vulnerability* on
   <https://github.com/deepnayan832/customer-churn-prediction>.
2. **Email** — `deepnayan832` at GitHub, or open a minimal public issue asking for a private contact
   channel if the first option is unavailable.

Please include:

- A description of the issue and its impact.
- Reproduction steps or a minimal proof of concept.
- The affected file or component.
- Your environment (browser and version, OS).

**What to expect:** an acknowledgement within 7 days, and a fix or a written explanation within 30
days for confirmed issues. Reporters are credited in the advisory unless they ask not to be.

## Scope

**In scope**

- Cross-site scripting through CSV import, rendering, or the prediction form.
- Content Security Policy bypasses.
- Denial of service through crafted CSV input (size or row-count limits).
- Dependency vulnerabilities reachable from the browser bundle.
- Leakage of uploaded data outside the browser tab.

**Out of scope**

- The bundled IBM Telco sample data itself (fictional, publicly published upstream).
- The accuracy, calibration, or fairness of the demonstration models. These are documented
  limitations, not vulnerabilities — see the *Known limitations* section of the README.
- Reports that require a compromised browser, browser extension, or operating system.
- Missing security headers that cannot be set on GitHub Pages for a static site.

## Security design notes

- Uploads are parsed in browser memory and never sent to a server. There is no backend, no account
  system, and no API key in the client.
- The page ships a restrictive `Content-Security-Policy`: `script-src 'self'`, `object-src 'none'`,
  `base-uri 'none'`, `frame-ancestors 'none'`, and `connect-src 'self'`. No third-party origin is
  allowed to load script, style, or data.
- All user-supplied values are HTML-escaped before they reach the DOM.
- `tests/shell.test.ts` fails the build if a CDN origin or an inline script is reintroduced into the
  shell.
- CI runs `npm audit` on every deployment and CodeQL on pushes, pull requests, and a weekly schedule.
  Third-party Actions are pinned to immutable commit SHAs.
- Dependabot monitors npm packages and GitHub Actions weekly.

## Handling leaked credentials

This repository does not require or store any credentials. If a secret is ever committed by mistake,
it should be revoked and rotated at the provider immediately — removing it in a later commit does not
remove it from history.
