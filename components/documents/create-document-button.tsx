"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type CreateDocumentButtonProps = {
  className?: string;
  label?: string;
  variant?: "primary" | "secondary" | "sidebar";
};

export function CreateDocumentButton({
  className = "",
  label = "+ New Document",
  variant = "primary",
}: CreateDocumentButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      const payload = (await response.json().catch(() => null)) as {
        document?: { id?: string };
        error?: { message?: string };
      } | null;

      if (!response.ok || !payload?.document?.id) {
        setError(
          payload?.error?.message ??
            "Could not create document. Please try again.",
        );
        return;
      }

      router.push(`/documents/${payload.document.id}`);
      router.refresh();
    } catch {
      setError("Could not create document. Please try again.");
    } finally {
      setPending(false);
    }
  }

  const variantClass =
    variant === "primary"
      ? "bg-zinc-900 text-white hover:bg-zinc-800 disabled:bg-zinc-400"
      : variant === "sidebar"
        ? "w-full justify-start bg-teal-800 text-white hover:bg-teal-900 disabled:bg-teal-600/60"
        : "border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50 disabled:text-zinc-400";

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handleCreate}
        disabled={pending}
        className={[
          "inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed",
          variantClass,
          className,
        ].join(" ")}
      >
        {pending ? "Creating…" : label}
      </button>
      {error ? (
        <p className="text-xs text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
