"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { AppError } from "@/lib/errors/app-error";
import {
  IMPORT_FILE_ACCEPT,
  MAX_IMPORT_FILE_BYTES,
} from "@/lib/validation/constants";
import { validateImportFile } from "@/lib/validation/file";

type ImportDocumentButtonProps = {
  className?: string;
  variant?: "sidebar" | "secondary";
};

export function ImportDocumentButton({
  className = "",
  variant = "sidebar",
}: ImportDocumentButtonProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function openPicker() {
    if (pending) return;
    setError(null);
    setStatus(null);
    inputRef.current?.click();
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    try {
      validateImportFile(file);
    } catch (err) {
      setError(
        err instanceof AppError
          ? err.message
          : "Unable to import this file. Please check the file type and size.",
      );
      return;
    }

    setPending(true);
    setError(null);
    setStatus(`Importing ${file.name}…`);

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch("/api/documents/import", {
        method: "POST",
        body,
      });

      const payload = (await response.json().catch(() => null)) as {
        document?: { id?: string };
        error?: { message?: string };
      } | null;

      if (!response.ok || !payload?.document?.id) {
        setError(mapImportError(response.status, payload?.error?.message));
        setStatus(null);
        return;
      }

      router.push(`/documents/${payload.document.id}`);
      router.refresh();
    } catch {
      setError(
        "Unable to import this file. Please check the file type and size.",
      );
      setStatus(null);
    } finally {
      setPending(false);
    }
  }

  const maxMb = MAX_IMPORT_FILE_BYTES / (1024 * 1024);

  const buttonClass =
    variant === "sidebar"
      ? "flex h-10 w-full items-center rounded-lg border border-zinc-300 bg-white px-3 text-left text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
      : "inline-flex h-10 items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-900 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className={["flex flex-col gap-1.5", className].join(" ")}>
      <input
        ref={inputRef}
        type="file"
        accept={IMPORT_FILE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        disabled={pending}
        onChange={(event) => {
          void handleFileChange(event);
        }}
      />
      <button
        type="button"
        onClick={openPicker}
        disabled={pending}
        className={buttonClass}
        title="Import a TXT or Markdown file. It will become a new editable document."
      >
        {pending ? "Importing…" : "Import File"}
      </button>
      <p className="px-1 text-[11px] leading-4 text-zinc-500">
        Import a TXT or Markdown file (max {maxMb} MB). It becomes a new
        editable document.
      </p>
      {status && pending ? (
        <p className="px-1 text-xs text-zinc-600" role="status">
          {status}
        </p>
      ) : null}
      {error ? (
        <p className="px-1 text-xs text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function mapImportError(status: number, message?: string): string {
  if (status === 401) {
    return "You need to sign in to import a document.";
  }
  if (status === 400 && message) {
    return message;
  }
  return "Unable to import this file. Please check the file type and size.";
}
