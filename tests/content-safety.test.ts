import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { convertMarkdownToTipTap } from "../lib/documents/import-convert";
import { parseTipTapContent } from "../lib/documents/tiptap";
import { AppError } from "../lib/errors/app-error";

describe("content safety", () => {
  it("stores script-looking markdown as plain text nodes, not HTML", () => {
    const doc = convertMarkdownToTipTap(
      'Hello <script>alert("xss")</script> world',
    );
    const serialized = JSON.stringify(doc);
    assert.doesNotMatch(serialized, /"type":"html"/i);
    assert.match(serialized, /script/);
    assert.equal(doc.type, "doc");
  });

  it("rejects content that is not a TipTap doc root", () => {
    assert.throws(
      () => parseTipTapContent({ type: "paragraph", content: [] }),
      (error: unknown) =>
        error instanceof AppError && error.code === "VALIDATION",
    );
  });

  it("rejects unexpected root fields", () => {
    assert.throws(
      () =>
        parseTipTapContent({
          type: "doc",
          content: [],
          evil: true,
        }),
      (error: unknown) =>
        error instanceof AppError && error.code === "VALIDATION",
    );
  });
});
