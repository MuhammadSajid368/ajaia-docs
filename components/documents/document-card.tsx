import Link from "next/link";

import type { DocumentSummary } from "@/lib/documents/types";
import { formatAbsoluteTime, formatRelativeTime } from "@/lib/utils/date";

type DocumentCardProps = {
  document: DocumentSummary;
};

export function DocumentCard({ document }: DocumentCardProps) {
  const ownershipLabel =
    document.role === "owner"
      ? "Owned by you"
      : `Shared by ${document.owner.name}`;

  return (
    <Link
      href={`/documents/${document.id}`}
      className="group flex items-start gap-3 rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
    >
      <span
        className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-teal-800"
        aria-hidden
      >
        <DocumentIcon />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-medium text-zinc-900 group-hover:text-zinc-950">
          {document.title}
        </span>
        <span className="mt-1 block text-sm text-zinc-500">
          {ownershipLabel}
        </span>
        <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-400">
          <span title={formatAbsoluteTime(document.updatedAt)}>
            Updated {formatRelativeTime(document.updatedAt)}
          </span>
          <span title={formatAbsoluteTime(document.createdAt)}>
            Created {formatRelativeTime(document.createdAt)}
          </span>
        </span>
      </span>
    </Link>
  );
}

function DocumentIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="size-5"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path
        d="M7 3.75h7.5L19 8.25v12A1.5 1.5 0 0 1 17.5 21.75h-11A1.5 1.5 0 0 1 5 20.25v-15A1.5 1.5 0 0 1 6.5 3.75Z"
        strokeLinejoin="round"
      />
      <path d="M14.5 3.75V8.5H19" strokeLinejoin="round" />
      <path d="M8.5 12.5h7M8.5 16h5" strokeLinecap="round" />
    </svg>
  );
}
