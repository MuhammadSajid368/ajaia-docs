"use client";

import { useMemo, useState } from "react";

import { CreateDocumentButton } from "@/components/documents/create-document-button";
import { DocumentCard } from "@/components/documents/document-card";
import type { DocumentSummary } from "@/lib/documents/types";

type DocumentsDashboardProps = {
  owned: DocumentSummary[];
  shared: DocumentSummary[];
};

export function DocumentsDashboard({ owned, shared }: DocumentsDashboardProps) {
  const [query, setQuery] = useState("");

  const normalized = query.trim().toLowerCase();

  const filteredOwned = useMemo(() => {
    if (!normalized) return owned;
    return owned.filter((doc) => doc.title.toLowerCase().includes(normalized));
  }, [owned, normalized]);

  const filteredShared = useMemo(() => {
    if (!normalized) return shared;
    return shared.filter((doc) => doc.title.toLowerCase().includes(normalized));
  }, [shared, normalized]);

  const hasAnyDocuments = owned.length > 0 || shared.length > 0;
  const hasFilterMatches =
    filteredOwned.length > 0 || filteredShared.length > 0;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
            Documents
          </h1>
          <p className="mt-2 text-base leading-7 text-zinc-600">
            Create, edit, and share documents with your team.
          </p>
        </div>
        <CreateDocumentButton />
      </div>

      {hasAnyDocuments ? (
        <div className="max-w-md">
          <label htmlFor="document-search" className="sr-only">
            Filter documents by title
          </label>
          <input
            id="document-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter by title…"
            className="h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none ring-teal-800 placeholder:text-zinc-400 focus:border-teal-800 focus:ring-1"
          />
        </div>
      ) : null}

      {!hasAnyDocuments ? (
        <>
          <section aria-labelledby="owned-heading" className="flex flex-col gap-4">
            <h2
              id="owned-heading"
              className="text-lg font-semibold text-zinc-900"
            >
              My Documents
            </h2>
            <EmptyOwnedState />
          </section>
          <section
            id="shared"
            aria-labelledby="shared-heading"
            className="flex scroll-mt-24 flex-col gap-4"
          >
            <h2
              id="shared-heading"
              className="text-lg font-semibold text-zinc-900"
            >
              Shared With Me
            </h2>
            <EmptySharedState />
          </section>
        </>
      ) : !hasFilterMatches ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
          <p className="text-base font-medium text-zinc-900">
            No documents match “{query.trim()}”
          </p>
          <p className="mt-2 text-sm text-zinc-500">
            Try a different title, or clear the filter.
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-4 text-sm font-medium text-teal-800 hover:underline"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <>
          <section aria-labelledby="owned-heading" className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="owned-heading"
                className="text-lg font-semibold text-zinc-900"
              >
                My Documents
              </h2>
              <span className="text-sm text-zinc-400">
                {filteredOwned.length}
                {normalized ? ` of ${owned.length}` : ""}
              </span>
            </div>
            {filteredOwned.length === 0 ? (
              normalized ? (
                <p className="rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-6 text-center text-sm text-zinc-500">
                  No owned documents match this filter.
                </p>
              ) : (
                <EmptyOwnedState compact />
              )
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {filteredOwned.map((document) => (
                  <li key={document.id}>
                    <DocumentCard document={document} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            id="shared"
            aria-labelledby="shared-heading"
            className="flex scroll-mt-24 flex-col gap-4"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="shared-heading"
                className="text-lg font-semibold text-zinc-900"
              >
                Shared With Me
              </h2>
              <span className="text-sm text-zinc-400">
                {filteredShared.length}
                {normalized ? ` of ${shared.length}` : ""}
              </span>
            </div>
            {filteredShared.length === 0 ? (
              <EmptySharedState />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {filteredShared.map((document) => (
                  <li key={document.id}>
                    <DocumentCard document={document} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function EmptyOwnedState({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={[
        "rounded-xl border border-dashed border-zinc-300 bg-white px-6 text-center",
        compact ? "py-8" : "py-14",
      ].join(" ")}
    >
      <p className="text-base font-medium text-zinc-900">No documents yet</p>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">
        Create your first document to get started.
      </p>
      <div className="mt-5 flex justify-center">
        <CreateDocumentButton variant="secondary" />
      </div>
    </div>
  );
}

function EmptySharedState() {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-8 text-center">
      <p className="text-base font-medium text-zinc-900">
        No documents have been shared with you yet.
      </p>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">
        When a teammate shares a document, it will appear here.
      </p>
    </div>
  );
}
