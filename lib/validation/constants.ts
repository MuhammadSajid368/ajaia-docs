/** Maximum allowed document title length (characters). */
export const MAX_DOCUMENT_TITLE_LENGTH = 200;

/** Title used when create payload omits or leaves title empty. */
export const DEFAULT_DOCUMENT_TITLE = "Untitled Document";

/** Title when import filename yields an empty name. */
export const IMPORTED_DOCUMENT_TITLE = "Imported Document";

/** Maximum import file size (.txt / .md / .markdown). */
export const MAX_IMPORT_FILE_BYTES = 1_048_576; // 1 MB

/** Allowed import extensions (case-insensitive). */
export const ALLOWED_IMPORT_EXTENSIONS = [
  ".txt",
  ".md",
  ".markdown",
] as const;

export type AllowedImportExtension =
  (typeof ALLOWED_IMPORT_EXTENSIONS)[number];

/** HTML accept attribute for the file picker. */
export const IMPORT_FILE_ACCEPT = ".txt,.md,.markdown,text/plain,text/markdown";

/** TipTap empty doc skeleton — used when creating blank documents. */
export const EMPTY_TIPTAP_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
} as const;
