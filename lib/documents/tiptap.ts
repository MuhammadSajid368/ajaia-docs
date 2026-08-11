import { AppError } from "@/lib/errors/app-error";
import {
  EMPTY_TIPTAP_DOC,
  MAX_IMPORT_FILE_BYTES,
} from "@/lib/validation/constants";

/**
 * Soft limit on serialized TipTap JSON size.
 * Sized above the 1 MB import cap so converted TipTap JSON from large
 * text imports still fits (JSON wrapper overhead).
 */
export const MAX_DOCUMENT_CONTENT_BYTES = Math.max(
  512_000,
  MAX_IMPORT_FILE_BYTES * 2,
);


const MAX_NODE_DEPTH = 32;
const MAX_NODE_COUNT = 8_000;

export type TipTapJSON = {
  type: "doc";
  content?: TipTapNode[];
};

export type TipTapNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
  marks?: TipTapMark[];
  text?: string;
};

export type TipTapMark = {
  type: string;
  attrs?: Record<string, unknown>;
};

/**
 * Validate and normalize TipTap document JSON for persistence.
 * Rejects non-objects, non-doc roots, oversized payloads, and rough structure errors.
 */
export function parseTipTapContent(input: unknown): TipTapJSON {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new AppError(
      "VALIDATION",
      "Content must be a TipTap document object",
    );
  }

  const root = input as Record<string, unknown>;
  const keys = Object.keys(root);

  for (const key of keys) {
    if (key !== "type" && key !== "content") {
      throw new AppError(
        "VALIDATION",
        `Unexpected content field: ${key}`,
      );
    }
  }

  if (root.type !== "doc") {
    throw new AppError("VALIDATION", 'Content root type must be "doc"');
  }

  if (root.content !== undefined && !Array.isArray(root.content)) {
    throw new AppError(
      "VALIDATION",
      "Document content must be an array of nodes",
    );
  }

  const serialized = JSON.stringify(root);
  if (serialized.length > MAX_DOCUMENT_CONTENT_BYTES) {
    throw new AppError("VALIDATION", "Content is too large");
  }

  let nodeCount = 0;
  if (root.content) {
    validateNodes(root.content, 0, () => {
      nodeCount += 1;
      if (nodeCount > MAX_NODE_COUNT) {
        throw new AppError("VALIDATION", "Content is too large");
      }
    });
  }

  return JSON.parse(serialized) as TipTapJSON;
}

function validateNodes(
  nodes: unknown[],
  depth: number,
  onNode: () => void,
): void {
  if (depth > MAX_NODE_DEPTH) {
    throw new AppError("VALIDATION", "Content nesting is too deep");
  }

  for (const node of nodes) {
    onNode();

    if (node === null || typeof node !== "object" || Array.isArray(node)) {
      throw new AppError("VALIDATION", "Invalid TipTap node");
    }

    const record = node as Record<string, unknown>;

    if (typeof record.type !== "string" || record.type.length === 0 || record.type.length > 64) {
      throw new AppError("VALIDATION", "Invalid TipTap node type");
    }

    if (record.text !== undefined && typeof record.text !== "string") {
      throw new AppError("VALIDATION", "TipTap text nodes must use a string");
    }

    if (record.text !== undefined && record.text.length > 100_000) {
      throw new AppError("VALIDATION", "Text node is too large");
    }

    if (record.attrs !== undefined) {
      if (
        record.attrs === null ||
        typeof record.attrs !== "object" ||
        Array.isArray(record.attrs)
      ) {
        throw new AppError("VALIDATION", "Invalid TipTap node attributes");
      }
    }

    if (record.marks !== undefined) {
      if (!Array.isArray(record.marks)) {
        throw new AppError("VALIDATION", "Invalid TipTap marks");
      }
      for (const mark of record.marks) {
        if (mark === null || typeof mark !== "object" || Array.isArray(mark)) {
          throw new AppError("VALIDATION", "Invalid TipTap mark");
        }
        const markRecord = mark as Record<string, unknown>;
        if (typeof markRecord.type !== "string" || markRecord.type.length === 0) {
          throw new AppError("VALIDATION", "Invalid TipTap mark type");
        }
      }
    }

    if (record.content !== undefined) {
      if (!Array.isArray(record.content)) {
        throw new AppError("VALIDATION", "Invalid TipTap node content");
      }
      validateNodes(record.content, depth + 1, onNode);
    }
  }
}

/**
 * Coerce stored DB content into TipTap JSON for the editor.
 * Falls back to an empty doc if data is corrupt.
 */
export function coerceTipTapContent(input: unknown): TipTapJSON {
  try {
    return parseTipTapContent(input);
  } catch {
    return JSON.parse(JSON.stringify(EMPTY_TIPTAP_DOC)) as TipTapJSON;
  }
}
