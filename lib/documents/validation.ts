import { AppError } from "@/lib/errors/app-error";
import {
  DEFAULT_DOCUMENT_TITLE,
  MAX_DOCUMENT_TITLE_LENGTH,
} from "@/lib/validation/constants";

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

export function isPlausibleDocumentId(value: unknown): value is string {
  return typeof value === "string" && ID_PATTERN.test(value);
}

export function requireDocumentId(value: unknown): string {
  if (value === undefined || value === null || value === "") {
    throw new AppError("VALIDATION", "Document id is required");
  }

  if (!isPlausibleDocumentId(value)) {
    throw new AppError("VALIDATION", "Document id is invalid");
  }

  return value;
}

/** Create title: missing/blank → default; invalid type/overlong → error. */
export function parseCreateTitle(input: unknown): string {
  if (input === undefined || input === null) {
    return DEFAULT_DOCUMENT_TITLE;
  }

  if (typeof input !== "string") {
    throw new AppError("VALIDATION", "Title must be a string");
  }

  const trimmed = input.trim();

  if (trimmed.length === 0) {
    return DEFAULT_DOCUMENT_TITLE;
  }

  if (trimmed.length > MAX_DOCUMENT_TITLE_LENGTH) {
    throw new AppError(
      "VALIDATION",
      `Title must be at most ${MAX_DOCUMENT_TITLE_LENGTH} characters`,
    );
  }

  return trimmed;
}

/** Rename title: required, non-empty after trim, max length. */
export function parseRenameTitle(input: unknown): string {
  if (input === undefined || input === null) {
    throw new AppError("VALIDATION", "Title is required");
  }

  if (typeof input !== "string") {
    throw new AppError("VALIDATION", "Title must be a string");
  }

  const trimmed = input.trim();

  if (trimmed.length === 0) {
    throw new AppError("VALIDATION", "Title cannot be empty");
  }

  if (trimmed.length > MAX_DOCUMENT_TITLE_LENGTH) {
    throw new AppError(
      "VALIDATION",
      `Title must be at most ${MAX_DOCUMENT_TITLE_LENGTH} characters`,
    );
  }

  return trimmed;
}
