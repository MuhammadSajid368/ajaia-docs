import { AppError } from "@/lib/errors/app-error";
import {
  ALLOWED_IMPORT_EXTENSIONS,
  type AllowedImportExtension,
  IMPORTED_DOCUMENT_TITLE,
  MAX_DOCUMENT_TITLE_LENGTH,
  MAX_IMPORT_FILE_BYTES,
} from "@/lib/validation/constants";

const ALLOWED_MIME_TYPES = new Set([
  "text/plain",
  "text/markdown",
  "text/x-markdown",
  "application/octet-stream",
  "",
]);

export function getImportExtension(
  filename: string,
): AllowedImportExtension | null {
  const lower = filename.trim().toLowerCase();
  // Check longer extension first so `.markdown` is not treated as `.md`.
  if (lower.endsWith(".markdown")) return ".markdown";
  if (lower.endsWith(".md")) return ".md";
  if (lower.endsWith(".txt")) return ".txt";
  return null;
}

export function isAllowedImportExtension(
  filename: string,
): filename is string {
  return getImportExtension(filename) !== null;
}

export function isAllowedImportMime(mime: string | undefined | null): boolean {
  if (mime === undefined || mime === null) return true;
  const normalized = mime.split(";")[0]?.trim().toLowerCase() ?? "";
  // Browsers often leave Markdown as empty or octet-stream — allow those.
  return ALLOWED_MIME_TYPES.has(normalized);
}

export type ValidatedImportFile = {
  filename: string;
  extension: AllowedImportExtension;
  size: number;
  mimeType: string;
};

/**
 * Validate an uploaded File / File-like object for import.
 * Does not read file contents.
 */
export function validateImportFile(file: {
  name?: string;
  size?: number;
  type?: string;
} | null | undefined): ValidatedImportFile {
  if (!file) {
    throw new AppError("VALIDATION", "A file is required");
  }

  const filename = typeof file.name === "string" ? file.name.trim() : "";
  if (!filename) {
    throw new AppError("VALIDATION", "File name is required");
  }

  const size = typeof file.size === "number" ? file.size : NaN;
  if (!Number.isFinite(size) || size < 0) {
    throw new AppError("VALIDATION", "Unable to determine file size");
  }

  if (size > MAX_IMPORT_FILE_BYTES) {
    throw new AppError(
      "VALIDATION",
      `File is too large. Maximum size is ${Math.floor(MAX_IMPORT_FILE_BYTES / (1024 * 1024))} MB.`,
    );
  }

  const extension = getImportExtension(filename);
  if (!extension) {
    throw new AppError(
      "VALIDATION",
      `Unsupported file type. Allowed: ${ALLOWED_IMPORT_EXTENSIONS.join(", ")}`,
    );
  }

  const mimeType = typeof file.type === "string" ? file.type : "";
  if (!isAllowedImportMime(mimeType)) {
    throw new AppError(
      "VALIDATION",
      "Unsupported file type. Import a TXT or Markdown file.",
    );
  }

  return {
    filename,
    extension,
    size,
    mimeType,
  };
}

export { ALLOWED_IMPORT_EXTENSIONS, MAX_IMPORT_FILE_BYTES };

/**
 * Derive a document title from an upload filename (strip supported extension).
 */
export function titleFromFilename(filename: string): string {
  const basename =
    filename.replace(/\\/g, "/").split("/").pop()?.trim() ?? "";

  let withoutExt = basename;
  const lower = basename.toLowerCase();
  if (lower.endsWith(".markdown")) {
    withoutExt = basename.slice(0, -".markdown".length);
  } else if (lower.endsWith(".md")) {
    withoutExt = basename.slice(0, -".md".length);
  } else if (lower.endsWith(".txt")) {
    withoutExt = basename.slice(0, -".txt".length);
  }

  const title = withoutExt.trim().slice(0, MAX_DOCUMENT_TITLE_LENGTH);
  return title.length > 0 ? title : IMPORTED_DOCUMENT_TITLE;
}
