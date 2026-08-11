"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { ShareDialog } from "@/components/sharing/ShareDialog";
import { MAX_DOCUMENT_TITLE_LENGTH } from "@/lib/validation/constants";

export type SaveStatus = "loading" | "saved" | "saving" | "error";

type EditorHeaderProps = {
  documentId: string;
  title: string;
  canRename: boolean;
  canShare: boolean;
  saveStatus: SaveStatus;
  saveError?: string | null;
  onTitleChange: (title: string) => void;
  onTitleSaved: (title: string) => void;
  onNavigateHome: () => void | Promise<void>;
};

export function EditorHeader({
  documentId,
  title,
  canRename,
  canShare,
  saveStatus,
  saveError,
  onTitleChange,
  onTitleSaved,
  onNavigateHome,
}: EditorHeaderProps) {
  const [titlePending, setTitlePending] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const lastSavedTitleRef = useRef(title);

  async function persistTitle() {
    if (!canRename) return;

    const next = title.trim();
    if (next.length === 0) {
      setTitleError("Title cannot be empty");
      onTitleChange(lastSavedTitleRef.current);
      return;
    }

    if (next === lastSavedTitleRef.current) {
      setTitleError(null);
      return;
    }

    setTitlePending(true);
    setTitleError(null);

    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: next }),
      });

      const payload = (await response.json().catch(() => null)) as {
        document?: { title?: string };
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        setTitleError(
          payload?.error?.message ?? "Could not rename document.",
        );
        onTitleChange(lastSavedTitleRef.current);
        return;
      }

      const savedTitle = payload?.document?.title ?? next;
      lastSavedTitleRef.current = savedTitle;
      onTitleSaved(savedTitle);
    } catch {
      setTitleError("Could not rename document.");
      onTitleChange(lastSavedTitleRef.current);
    } finally {
      setTitlePending(false);
    }
  }

  return (
    <>
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                void onNavigateHome();
              }}
              className="inline-flex items-center text-sm font-medium text-teal-900 hover:underline"
            >
              ← Documents
            </button>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <SaveStatusBadge status={saveStatus} error={saveError} />
              {canShare ? (
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
                >
                  Share
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  title="Only the owner can share this document"
                  className="inline-flex h-9 cursor-not-allowed items-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-400 opacity-60"
                >
                  Share
                </button>
              )}
            </div>
          </div>

          <div className="min-w-0">
            {canRename ? (
              <>
                <label htmlFor="document-title" className="sr-only">
                  Document title
                </label>
                <input
                  id="document-title"
                  value={title}
                  maxLength={MAX_DOCUMENT_TITLE_LENGTH}
                  disabled={titlePending}
                  onChange={(event) => {
                    onTitleChange(event.target.value);
                    setTitleError(null);
                  }}
                  onBlur={() => {
                    void persistTitle();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.currentTarget.blur();
                    }
                  }}
                  className="w-full border-0 bg-transparent text-2xl font-semibold tracking-tight text-zinc-900 outline-none ring-0 placeholder:text-zinc-400 focus:outline-none sm:text-3xl"
                  placeholder="Untitled Document"
                />
                <div className="mt-1 min-h-5 text-xs">
                  {titlePending ? (
                    <span className="text-zinc-400">Saving title…</span>
                  ) : null}
                  {!titlePending && titleError ? (
                    <span className="text-red-700" role="alert">
                      {titleError}
                    </span>
                  ) : null}
                </div>
              </>
            ) : (
              <h1 className="truncate text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
                {title}
              </h1>
            )}
          </div>

          <Link href="/documents" className="sr-only">
            Back to documents
          </Link>
        </div>
      </header>

      {shareOpen ? (
        <ShareDialog
          documentId={documentId}
          documentTitle={title}
          onClose={() => setShareOpen(false)}
        />
      ) : null}
    </>
  );
}

function SaveStatusBadge({
  status,
  error,
}: {
  status: SaveStatus;
  error?: string | null;
}) {
  const label =
    status === "loading"
      ? "Loading…"
      : status === "saving"
        ? "Saving…"
        : status === "error"
          ? "Save failed"
          : "Saved";

  const className =
    status === "error"
      ? "text-red-700"
      : status === "saving" || status === "loading"
        ? "text-zinc-500"
        : "text-teal-800";

  return (
    <div className="flex flex-col items-end gap-0.5">
      <span
        className={`text-xs font-medium ${className}`}
        role="status"
        aria-live="polite"
      >
        {label}
      </span>
      {status === "error" && error ? (
        <span className="max-w-[14rem] text-right text-[11px] text-red-600">
          {error}
        </span>
      ) : null}
    </div>
  );
}
