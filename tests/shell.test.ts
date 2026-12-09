import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const indexPath = fileURLToPath(new URL("../index.html", import.meta.url));
const html = readFileSync(indexPath, "utf8");

describe("application shell", () => {
  it("exposes the #app mount the client bundle renders into", () => {
    expect(html).toContain('id="app"');
  });

  it("loads the typed entry module instead of inline scripts", () => {
    expect(html).toContain('src="/src/main.ts"');
    expect(html).not.toMatch(/<script(?![^>]*src=)[^>]*>[\s\S]*?<\/script>/i);
  });

  it("keeps the Content-Security-Policy self-only", () => {
    const policy = html.match(
      /http-equiv="Content-Security-Policy"[\s\S]*?content="([^"]+)"/,
    )?.[1];
    expect(policy).toBeTruthy();
    expect(policy).not.toContain("unpkg.com");
    expect(policy).not.toContain("cdn.jsdelivr.net");
    expect(policy).toMatch(/script-src 'self'/);
    expect(policy).toContain("frame-ancestors 'none'");
  });

  it("never ships unverified marketing metrics", () => {
    expect(html).not.toMatch(/\d{2}\.\d% (accuracy|Accuracy)/);
    expect(html).not.toMatch(/XGBoost|Random Forest/i);
  });

  it("stays free of third-party runtime dependencies", () => {
    expect(html).not.toContain("importmap");
    expect(html).not.toContain("unpkg.com");
  });
});
