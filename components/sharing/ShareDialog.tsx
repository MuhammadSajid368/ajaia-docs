"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import type {
  DocumentShareEntry,
  DocumentSharesPayload,
  ShareUser,
} from "@/lib/documents/sharing";

type ShareDialogProps = {
  documentId: string;
  documentTitle: string;
  onClose: () => void;
};

/**
 * Mounted only while open. Loads shares on first paint via async fetch
 * started from the open-click path (parent mounts this component).
 */
export function ShareDialog({
  documentId,
  documentTitle,
  onClose,
}: ShareDialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [payload, setPayload] = useState<DocumentSharesPayload | null>(null);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);

  const loadShares = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setActionError(null);

    try {
      const response = await fetch(`/api/documents/${documentId}/shares`);
      const data = (await response.json().catch(() => null)) as
        | (DocumentSharesPayload & {
            error?: { message?: string; code?: string };
          })
        | null;

      if (!response.ok) {
        setLoadError(
          mapLoadError(response.status, data?.error?.code, data?.error?.message),
        );
        setPayload(null);
        return;
      }

      setPayload(data as DocumentSharesPayload);
      setSelectedUserId("");
    } catch {
      setLoadError("Unable to load sharing information. Please try again.");
      setPayload(null);
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  // Initial load when dialog is mounted (parent only mounts when open).
  useEffect(() => {
    let cancelled = false;

    async function initialLoad() {
      await Promise.resolve();
      if (cancelled) return;

      setLoading(true);
      setLoadError(null);

      try {
        const response = await fetch(`/api/documents/${documentId}/shares`);
        if (cancelled) return;

        const data = (await response.json().catch(() => null)) as
          | (DocumentSharesPayload & {
              error?: { message?: string; code?: string };
            })
          | null;

        if (cancelled) return;

        if (!response.ok) {
          setLoadError(
            mapLoadError(
              response.status,
              data?.error?.code,
              data?.error?.message,
            ),
          );
          setPayload(null);
          return;
        }

        setPayload(data as DocumentSharesPayload);
        setSelectedUserId("");
      } catch {
        if (!cancelled) {
          setLoadError(
            "Unable to load sharing information. Please try again.",
          );
          setPayload(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void initialLoad();
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    globalThis.document.addEventListener("keydown", onKeyDown);
    return () =>
      globalThis.document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const previouslyFocused = globalThis.document
      .activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => {
      previouslyFocused?.focus?.();
    };
  }, []);

  async function handleShare() {
    if (!selectedUserId) {
      setActionError("Select a user to share with.");
      return;
    }

    setSharing(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const response = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUserId }),
      });

      const data = (await response.json().catch(() => null)) as {
        share?: DocumentShareEntry;
        error?: { message?: string; code?: string };
      } | null;

      if (!response.ok) {
        setActionError(
          mapShareError(response.status, data?.error?.code, data?.error?.message),
        );
        return;
      }

      setActionSuccess(
        data?.share?.user
          ? `Shared with ${data.share.user.name}.`
          : "Document shared.",
      );
      await loadShares();
    } catch {
      setActionError("Unable to share this document. Please try again.");
    } finally {
      setSharing(false);
    }
  }

  async function handleRemove(user: ShareUser) {
    setRemovingUserId(user.id);
    setActionError(null);
    setActionSuccess(null);

    try {
      const response = await fetch(
        `/api/documents/${documentId}/shares/${user.id}`,
        { method: "DELETE" },
      );

      const data = (await response.json().catch(() => null)) as {
        error?: { message?: string; code?: string };
      } | null;

      if (!response.ok) {
        setActionError(
          mapRemoveError(
            response.status,
            data?.error?.code,
            data?.error?.message,
          ),
        );
        return;
      }

      setActionSuccess(`Removed ${user.name}.`);
      await loadShares();
    } catch {
      setActionError("Unable to remove access. Please try again.");
    } finally {
      setRemovingUserId(null);
    }
  }

  const shareableUsers = payload?.shareableUsers ?? [];
  const shares = payload?.shares ?? [];
  const owner = payload?.owner;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-zinc-900/40"
        aria-label="Close share dialog"
        onClick={onClose}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-zinc-200 bg-white shadow-xl outline-none sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="truncate text-lg font-semibold text-zinc-900"
            >
              Share “{documentTitle}”
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              People with access can edit this document.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <p className="py-8 text-center text-sm text-zinc-500">
              Loading sharing…
            </p>
          ) : loadError ? (
            <div className="space-y-3">
              <p
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                role="alert"
              >
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => void loadShares()}
                className="text-sm font-medium text-teal-800 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  People with access
                </h3>

                <ul className="mt-3 divide-y divide-zinc-100">
                  {owner ? (
                    <li className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-900">
                          {owner.name}
                        </p>
                        <p className="truncate text-xs text-zinc-500">
                          {owner.email}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-900">
                        Owner
                      </span>
                    </li>
                  ) : null}

                  {shares.length === 0 ? (
                    <li className="py-3 text-sm text-zinc-500">
                      Not shared with anyone yet.
                    </li>
                  ) : (
                    shares.map((share) => (
                      <li
                        key={share.userId}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-900">
                            {share.user.name}
                          </p>
                          <p className="truncate text-xs text-zinc-500">
                            {share.user.email}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={removingUserId === share.userId}
                          onClick={() => void handleRemove(share.user)}
                          className="shrink-0 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          {removingUserId === share.userId
                            ? "Removing…"
                            : "Remove"}
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </section>

              <section className="border-t border-zinc-100 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  Share with
                </h3>

                {shareableUsers.length === 0 ? (
                  <p className="mt-3 text-sm text-zinc-500">
                    All demo users already have access.
                  </p>
                ) : (
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                    <label className="sr-only" htmlFor="share-user">
                      Select a demo user
                    </label>
                    <select
                      id="share-user"
                      value={selectedUserId}
                      onChange={(event) => {
                        setSelectedUserId(event.target.value);
                        setActionError(null);
                        setActionSuccess(null);
                      }}
                      className="h-10 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-teal-800 focus:ring-1 focus:ring-teal-800"
                    >
                      <option value="">Select a demo user…</option>
                      {shareableUsers.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.name} ({user.email})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={sharing || !selectedUserId}
                      onClick={() => void handleShare()}
                      className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-400"
                    >
                      {sharing ? "Sharing…" : "Share"}
                    </button>
                  </div>
                )}
              </section>

              {actionError ? (
                <p
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                  role="alert"
                >
                  {actionError}
                </p>
              ) : null}
              {actionSuccess ? (
                <p
                  className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-900"
                  role="status"
                >
                  {actionSuccess}
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function mapLoadError(
  status: number,
  code?: string,
  message?: string,
): string {
  if (status === 403 || code === "FORBIDDEN") {
    return "You don't have permission to manage sharing.";
  }
  if (status === 404 || code === "NOT_FOUND") {
    return "Document not found.";
  }
  return message ?? "Unable to load sharing information. Please try again.";
}

function mapShareError(
  status: number,
  code?: string,
  message?: string,
): string {
  if (status === 409 || code === "CONFLICT") {
    return "This document is already shared with this user.";
  }
  if (status === 403 || code === "FORBIDDEN") {
    return "You don't have permission to manage sharing.";
  }
  if (status === 404 || code === "NOT_FOUND") {
    return message ?? "That user could not be found.";
  }
  if (status === 400 || code === "VALIDATION") {
    return message ?? "Unable to share this document.";
  }
  return "Unable to share this document. Please try again.";
}

function mapRemoveError(
  status: number,
  code?: string,
  message?: string,
): string {
  if (status === 403 || code === "FORBIDDEN") {
    return "You don't have permission to manage sharing.";
  }
  return message ?? "Unable to remove access. Please try again.";
}
