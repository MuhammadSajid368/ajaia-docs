"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import type { DemoUser } from "@/lib/auth/types";

type LoginFormProps = {
  users: DemoUser[];
};

export function LoginForm({ users }: LoginFormProps) {
  const router = useRouter();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedUser = useMemo(
    () => users.find((user) => user.id === selectedUserId) ?? null,
    [selectedUserId, users],
  );

  async function handleContinue() {
    if (!selectedUserId) {
      setError("Select a demo user to continue.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUserId }),
      });

      const payload = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        setError(
          payload?.error?.message ??
            "Could not sign you in. Please try again.",
        );
        return;
      }

      router.push("/documents");
      router.refresh();
    } catch {
      setError("Could not sign you in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (users.length === 0) {
    return (
      <div
        className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        role="alert"
      >
        No demo users are available. Run the database seed and reload this page.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">Choose a demo user</legend>
        {users.map((user) => {
          const selected = user.id === selectedUserId;

          return (
            <label
              key={user.id}
              className={[
                "cursor-pointer rounded-lg border px-4 py-3 transition-colors",
                selected
                  ? "border-teal-700 bg-teal-50 ring-1 ring-teal-700"
                  : "border-zinc-200 bg-white hover:border-zinc-300",
              ].join(" ")}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="demo-user"
                  value={user.id}
                  checked={selected}
                  onChange={() => {
                    setSelectedUserId(user.id);
                    setError(null);
                  }}
                  className="mt-1 size-4 border-zinc-300 text-teal-700 focus:ring-teal-700"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="text-base font-medium text-zinc-900">
                    {user.name}
                  </span>
                  <span className="truncate text-sm text-zinc-500">
                    {user.email}
                  </span>
                </span>
              </div>
            </label>
          );
        })}
      </fieldset>

      {error ? (
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <button
        type="button"
        onClick={handleContinue}
        disabled={isSubmitting || !selectedUser}
        className="inline-flex h-11 items-center justify-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
      >
        {isSubmitting ? "Signing in…" : "Continue"}
      </button>
    </div>
  );
}
