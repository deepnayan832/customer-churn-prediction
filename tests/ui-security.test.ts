import { describe, expect, it } from "vitest";
import indexHtml from "../index.html?raw";
import orbSource from "../src/3d/RetentionOrbScene.ts?raw";
import { escapeHtml } from "../src/ui";

describe("Application shell, CSP, and 3D lifecycle integrity", () => {
  it("mounts the real TypeScript entry point and #app root", () => {
    expect(indexHtml).toContain('<div id="app"></div>');
    expect(indexHtml).toContain('src="/src/main.ts"');
    expect(indexHtml).toContain("<noscript>");
  });

  it("enforces a strict self-only Content-Security-Policy without CDN scripts", () => {
    expect(indexHtml).toContain("script-src 'self'");
    expect(indexHtml).not.toContain("unpkg.com");
    expect(indexHtml).not.toContain("unsafe-eval");
  });

  it("escapes HTML metacharacters to prevent XSS in rendered labels", () => {
    const payload = `<img src=x onerror="alert('xss')">&'test'`;
    const escaped = escapeHtml(payload);
    expect(escaped).not.toContain("<img");
    expect(escaped).toContain("&lt;img");
    expect(escaped).toContain("&quot;");
    expect(escaped).toContain("&#39;");
  });

  it("pauses 3D animation on hidden tabs and respects prefers-reduced-motion", () => {
    expect(orbSource).toContain("visibilitychange");
    expect(orbSource).toContain("document.hidden");
    expect(orbSource).toContain("prefers-reduced-motion: reduce");
    expect(orbSource).toContain("IntersectionObserver");
  });
});
