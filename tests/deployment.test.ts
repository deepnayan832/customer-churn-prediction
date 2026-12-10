import { describe, expect, it } from "vitest";
import viteConfig from "../vite.config";
import indexHtml from "../index.html?raw";

describe("GitHub Pages build settings", () => {
  it("builds assets under the repository subpath", () => {
    expect(viteConfig.base).toBe("/customer-churn-prediction/");
  });
});

describe("application entry point", () => {
  it("mounts the TypeScript app into #app", () => {
    // main.ts queries #app and throws when it is absent, so the shell must
    // provide the element and load the entry module.
    expect(indexHtml).toContain('<div id="app"></div>');
    expect(indexHtml).toContain('src="/src/main.ts"');
  });

  it("loads no scripts from third-party origins", () => {
    expect(indexHtml).not.toMatch(/<script[^>]*src=["']https?:/i);
    expect(indexHtml).toContain("script-src 'self'");
  });
});
