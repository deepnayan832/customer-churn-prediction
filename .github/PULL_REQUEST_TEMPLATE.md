## Summary
Describe what changed and why.

## Verification
- [ ] `npm test` (Vitest) passes with 0 failures
- [ ] `npm run build` (`tsc --noEmit && vite build`) compiles cleanly with 0 errors
- [ ] `npm audit --omit=optional --audit-level=moderate` passes
- [ ] CSP in `index.html` retains `script-src 'self'` without third-party scripts
