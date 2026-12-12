# Security Policy

## Architecture & Threat Model

ChurnLab (`customer-churn-prediction`) is a **100% client-side, browser-only** TypeScript and Vite application.

- **No backend server or telemetry**: Uploaded CSV files are parsed and modeled locally in browser memory; no customer records leave the user's device.
- **Strict Content Security Policy**: `index.html` enforces `default-src 'self'; base-uri 'none'; object-src 'none'; script-src 'self'` with no external CDN script execution. `frame-ancestors` is intentionally omitted from the `<meta>` policy because browsers ignore that directive outside an HTTP header; a host that can set headers should add `frame-ancestors 'none'` there.
- **XSS Prevention**: User-supplied CSV labels and error messages are HTML-escaped via `escapeHtml()` before DOM insertion.

## Reporting a Vulnerability

If you discover a security vulnerability, please report it via GitHub Security Advisories on the repository rather than opening a public issue.
