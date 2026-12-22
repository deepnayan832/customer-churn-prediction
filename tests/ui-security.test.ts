import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import indexHtml from "../index.html?raw";
import orbSource from "../src/3d/RetentionOrbScene.ts?raw";
import uiSource from "../src/ui.ts?raw";
import { buildCsvReport, safeCsvCell } from "../src/data";
import { escapeHtml } from "../src/ui";

describe("Application shell, CSP, and 3D lifecycle integrity", () => {
  it("mounts the real TypeScript entry point and #app root", () => {
    expect(indexHtml).toContain('<div id="app"></div>');
    expect(indexHtml).toContain('src="/src/main.ts"');
    expect(indexHtml).toContain("<noscript>");
  });

  it("enforces a strict self-only Content-Security-Policy without CDN scripts or legacy demo artifacts", () => {
    expect(indexHtml).toContain("script-src 'self'");
    expect(indexHtml).not.toContain("unpkg.com");
    expect(indexHtml).not.toContain("unsafe-eval");
    const rootDir = path.resolve(__dirname, "..");
    for (const removed of ["liquid-glass-demo.html", "liquid-glass-demo.css", "liquid-glass-demo.js"]) {
      expect(fs.existsSync(path.join(rootDir, removed))).toBe(false);
    }
    expect(fs.existsSync(path.join(rootDir, "public", "favicon.svg"))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, "favicon.svg"))).toBe(false);
  });

  it("uses matching 3D tilt selectors, theme-aware orb updates, and exposes demo preset hygiene", () => {
    const tiltSource = fs.readFileSync(path.join(__dirname, "..", "src", "3d", "tilt.ts"), "utf8");
    expect(tiltSource).toContain(".model-card");
    expect(tiltSource).toContain(".method-grid article");
    expect(tiltSource).not.toContain(".panel,");
    expect(orbSource).toContain("setTheme");
    expect(uiSource).toContain("DEMO_PRESETS");
    expect(uiSource).toContain("rocComparisonSvg");
    expect(uiSource).toContain('role="region" aria-label="Churn rate by contract type"');
  });

  it("escapes HTML metacharacters and neutralizes CSV formula injection payloads", () => {
    const payload = `<img src=x onerror="alert('xss')">&'test'`;
    const escaped = escapeHtml(payload);
    expect(escaped).not.toContain("<img");
    expect(escaped).toContain("&lt;img");
    expect(escaped).toContain("&quot;");
    expect(escaped).toContain("&#39;");

    expect(safeCsvCell("=CMD|'/C calc'!A0")).toBe("'=CMD|'/C calc'!A0");
    expect(safeCsvCell("@SUM(1,2)")).toBe("\"'@SUM(1,2)\"");
    expect(safeCsvCell(-62.5)).toBe("-62.5");
    expect(buildCsvReport(["Model", "F1"], [["Logistic", 0.72]]).split("\n")).toHaveLength(2);
  });

  it("pauses 3D animation on hidden tabs, provides keyboard/pause controls, and avoids WCAG 2.5.3 mismatches", () => {
    expect(orbSource).toContain("visibilitychange");
    expect(orbSource).toContain("document.hidden");
    expect(orbSource).toContain("prefers-reduced-motion: reduce");
    expect(orbSource).toContain("IntersectionObserver");
    expect(orbSource).toContain("webgl-fallback");
    expect(orbSource).toContain("togglePause");
    expect(uiSource).toContain('class="brand-mark" aria-hidden="true"');
    expect(uiSource).toContain('id="theme-toggle"');
    expect(uiSource).toContain('id="orb-pause-btn"');
  });
});
