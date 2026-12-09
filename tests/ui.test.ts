import { describe, expect, it } from "vitest";
import { escapeHtml } from "../src/ui";

describe("UI output sanitization", () => {
  it("escapes HTML metacharacters before DOM interpolation", () => {
    const raw = `<img src=x onerror="alert('xss')"> & 'test'`;
    const escaped = escapeHtml(raw);
    expect(escaped).toBe(
      "&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt; &amp; &#39;test&#39;",
    );
  });
});
