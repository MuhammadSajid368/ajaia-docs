import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  convertMarkdownToTipTap,
  convertTxtToTipTap,
} from "../lib/documents/import-convert";
import { AppError } from "../lib/errors/app-error";
import { MAX_IMPORT_FILE_BYTES } from "../lib/validation/constants";
import {
  getImportExtension,
  titleFromFilename,
  validateImportFile,
} from "../lib/validation/file";

describe("import file validation", () => {
  it("accepts supported extensions", () => {
    assert.equal(getImportExtension("notes.txt"), ".txt");
    assert.equal(getImportExtension("plan.md"), ".md");
    assert.equal(getImportExtension("plan.markdown"), ".markdown");
    assert.equal(getImportExtension("PLAN.MD"), ".md");
  });

  it("does not treat .markdown as .md incorrectly for lookup", () => {
    assert.equal(getImportExtension("x.markdown"), ".markdown");
  });

  it("rejects unsupported extensions", () => {
    assert.equal(getImportExtension("doc.pdf"), null);
    assert.throws(
      () =>
        validateImportFile({
          name: "a.pdf",
          size: 10,
          type: "application/pdf",
        }),
      (error: unknown) =>
        error instanceof AppError && error.code === "VALIDATION",
    );
  });

  it("rejects oversized files", () => {
    assert.throws(
      () =>
        validateImportFile({
          name: "big.txt",
          size: MAX_IMPORT_FILE_BYTES + 1,
          type: "text/plain",
        }),
      (error: unknown) =>
        error instanceof AppError && error.code === "VALIDATION",
    );
  });

  it("requires a file name", () => {
    assert.throws(
      () => validateImportFile({ name: "  ", size: 1, type: "text/plain" }),
      (error: unknown) => error instanceof AppError,
    );
  });
});

describe("title from filename", () => {
  it("strips supported extensions", () => {
    assert.equal(titleFromFilename("meeting-notes.md"), "meeting-notes");
    assert.equal(titleFromFilename("project-plan.txt"), "project-plan");
    assert.equal(titleFromFilename("spec.markdown"), "spec");
  });

  it("falls back for empty basename", () => {
    assert.equal(titleFromFilename(".md"), "Imported Document");
  });
});

describe("TXT conversion", () => {
  it("creates paragraphs for non-empty lines", () => {
    const doc = convertTxtToTipTap("Hello team.\n\nThe project is on track.\n");
    assert.equal(doc.type, "doc");
    assert.equal(doc.content?.length, 2);
    assert.equal(doc.content?.[0]?.type, "paragraph");
    assert.equal(
      (doc.content?.[0]?.content?.[0] as { text?: string })?.text,
      "Hello team.",
    );
  });

  it("returns empty doc for blank input", () => {
    const doc = convertTxtToTipTap("   \n\n  ");
    assert.equal(doc.type, "doc");
    assert.equal(doc.content?.[0]?.type, "paragraph");
  });
});

describe("Markdown conversion", () => {
  it("supports headings, bold, italic, and lists", () => {
    const md = [
      "# Weekly Meeting",
      "",
      "Discuss **roadmap** and *timeline*.",
      "",
      "- Authentication",
      "- Sharing",
      "",
      "1. numbered",
      "2. another",
      "",
      "## Details",
    ].join("\n");

    const doc = convertMarkdownToTipTap(md);
    assert.equal(doc.type, "doc");

    const types = (doc.content ?? []).map((n) => n.type);
    assert.ok(types.includes("heading"));
    assert.ok(types.includes("bulletList"));
    assert.ok(types.includes("orderedList"));

    const h1 = doc.content?.find(
      (n) => n.type === "heading" && n.attrs?.level === 1,
    );
    assert.equal(
      (h1?.content?.[0] as { text?: string })?.text,
      "Weekly Meeting",
    );

    const para = doc.content?.find((n) => n.type === "paragraph");
    const marks = (para?.content ?? []).flatMap(
      (n) => (n as { marks?: { type: string }[] }).marks ?? [],
    );
    assert.ok(marks.some((m) => m.type === "bold"));
    assert.ok(marks.some((m) => m.type === "italic"));
  });
});
