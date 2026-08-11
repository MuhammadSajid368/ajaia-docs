"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { DocumentDetail } from "@/lib/documents/types";
import { MAX_DOCUMENT_TITLE_LENGTH } from "@/lib/validation/constants";

type DocumentHeaderProps = {
  document: Pick<DocumentDetail, "id" | "title" | "role">;
};

export function DocumentTitleEditor({ document }: DocumentHeaderProps) {
  const router = useRouter();
  const [title, setTitle] = useState(document.title);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const canRename = document.role === "owner";

  async function saveTitle() {
    if (!canRename) return;

    const next = title.trim();
    if (next.length === 0) {
      setError("Title cannot be empty");
      setTitle(document.title);
      return;
    }

    if (next === document.title) {
      setMessage(null);
      return;
    }

    setPending(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(`/api/documents/${document.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: next }),
      });

      const payload = (await response.json().catch(() => null)) as {
        document?: { title?: string };
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        setError(payload?.error?.message ?? "Could not rename document.");
        setTitle(document.title);
        return;
      }

      setTitle(payload?.document?.title ?? next);
      setMessage("Title saved");
      router.refresh();
    } catch {
      setError("Could not rename document.");
      setTitle(document.title);
    } finally {
      setPending(false);
    }
  }

  if (!canRename) {
    return (
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
        {document.title}
      </h1>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="document-title" className="sr-only">
        Document title
      </label>
      <input
        id="document-title"
        value={title}
        maxLength={MAX_DOCUMENT_TITLE_LENGTH}
        disabled={pending}
        onChange={(event) => {
          setTitle(event.target.value);
          setMessage(null);
          setError(null);
        }}
        onBlur={() => {
          void saveTitle();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
        className="w-full border-0 border-b border-transparent bg-transparent text-3xl font-semibold tracking-tight text-zinc-900 outline-none ring-0 placeholder:text-zinc-400 focus:border-zinc-300"
      />
      <div className="min-h-5 text-xs">
        {pending ? <span className="text-zinc-400">Saving title…</span> : null}
        {!pending && message ? (
          <span className="text-teal-800">{message}</span>
        ) : null}
        {!pending && error ? (
          <span className="text-red-700" role="alert">
            {error}
          </span>
        ) : null}
        {!pending && !message && !error ? (
          <span className="text-zinc-400">
            Owner only — click the title to rename
          </span>
        ) : null}
      </div>
    </div>
  );
}
