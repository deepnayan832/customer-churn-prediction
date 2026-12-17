import { describe, expect, it } from "vitest";
import indexHtml from "../index.html?raw";
import { escapeHtml } from "../src/ui";

describe("UI output sanitization and entry shell", () => {
  it("escapes HTML metacharacters before DOM interpolation", () => {
    const raw = `<img src=x onerror="alert('xss')"> & 'test'`;
    expect(escapeHtml(raw)).toBe(
      "&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt; &amp; &#39;test&#39;",
    );
  });

  it("mounts /src/main.ts with a strict self-only script CSP", () => {
    expect(indexHtml).toContain('<div id="app"></div>');
    expect(indexHtml).toContain('<script type="module" src="/src/main.ts"></script>');
    expect(indexHtml).toContain("script-src 'self';");
    expect(indexHtml).not.toContain("unpkg.com");
  });
});
