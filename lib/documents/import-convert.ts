import type { TipTapJSON, TipTapMark, TipTapNode } from "@/lib/documents/tiptap";
import { EMPTY_TIPTAP_DOC } from "@/lib/validation/constants";

/**
 * Convert plain text into a TipTap document.
 * Each non-empty line becomes a paragraph; empty lines are skipped.
 */
export function convertTxtToTipTap(text: string): TipTapJSON {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const content: TipTapNode[] = [];

  for (const line of lines) {
    const trimmed = line.trimEnd();
    if (trimmed.length === 0) {
      continue;
    }
    content.push({
      type: "paragraph",
      content: [{ type: "text", text: trimmed }],
    });
  }

  if (content.length === 0) {
    return JSON.parse(JSON.stringify(EMPTY_TIPTAP_DOC)) as TipTapJSON;
  }

  return { type: "doc", content };
}

/**
 * Convert a limited Markdown subset into TipTap JSON.
 * Unsupported syntax is preserved as readable plain text when practical.
 */
export function convertMarkdownToTipTap(markdown: string): TipTapJSON {
  const normalized = markdown.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const content: TipTapNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    const trimmed = line.trim();

    if (trimmed.length === 0) {
      i += 1;
      continue;
    }

    // Headings
    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const level = heading[1]!.length as 1 | 2 | 3;
      const text = heading[2]!.trim();
      content.push({
        type: "heading",
        attrs: { level },
        content: parseInline(text),
      });
      i += 1;
      continue;
    }

    // Bullet list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: TipTapNode[] = [];
      while (i < lines.length) {
        const itemLine = (lines[i] ?? "").trim();
        const match = itemLine.match(/^[-*+]\s+(.+)$/);
        if (!match) break;
        items.push({
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: parseInline(match[1]!.trim()),
            },
          ],
        });
        i += 1;
      }
      content.push({ type: "bulletList", content: items });
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: TipTapNode[] = [];
      while (i < lines.length) {
        const itemLine = (lines[i] ?? "").trim();
        const match = itemLine.match(/^\d+[.)]\s+(.+)$/);
        if (!match) break;
        items.push({
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: parseInline(match[1]!.trim()),
            },
          ],
        });
        i += 1;
      }
      content.push({ type: "orderedList", content: items });
      continue;
    }

    // Paragraph (collect consecutive non-empty, non-block lines)
    const parts: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = (lines[i] ?? "").trim();
      if (next.length === 0) break;
      if (/^#{1,3}\s+/.test(next)) break;
      if (/^[-*+]\s+/.test(next)) break;
      if (/^\d+[.)]\s+/.test(next)) break;
      parts.push(next);
      i += 1;
    }

    content.push({
      type: "paragraph",
      content: parseInline(parts.join(" ")),
    });
  }

  if (content.length === 0) {
    return JSON.parse(JSON.stringify(EMPTY_TIPTAP_DOC)) as TipTapJSON;
  }

  return { type: "doc", content };
}

/**
 * Parse basic inline Markdown: **bold**, *italic*, plain text.
 * No HTML is introduced.
 */
function parseInline(input: string): TipTapNode[] {
  if (!input) {
    return [{ type: "text", text: "" }];
  }

  const nodes: TipTapNode[] = [];
  // Match **bold** first, then *italic* (single asterisk, not **).
  const pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      pushText(nodes, input.slice(lastIndex, match.index));
    }

    const token = match[0]!;
    if (token.startsWith("**") && token.endsWith("**") && token.length >= 4) {
      pushText(nodes, token.slice(2, -2), [{ type: "bold" }]);
    } else if (
      token.startsWith("*") &&
      token.endsWith("*") &&
      token.length >= 2
    ) {
      pushText(nodes, token.slice(1, -1), [{ type: "italic" }]);
    } else {
      pushText(nodes, token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < input.length) {
    pushText(nodes, input.slice(lastIndex));
  }

  if (nodes.length === 0) {
    return [{ type: "text", text: input }];
  }

  return nodes;
}

function pushText(
  nodes: TipTapNode[],
  text: string,
  marks?: TipTapMark[],
): void {
  if (text.length === 0) return;
  const node: TipTapNode = { type: "text", text };
  if (marks && marks.length > 0) {
    node.marks = marks;
  }
  nodes.push(node);
}
