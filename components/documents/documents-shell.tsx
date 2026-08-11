"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { CreateDocumentButton } from "@/components/documents/create-document-button";
import { UserMenu } from "@/components/documents/user-menu";
import type { DemoUser } from "@/lib/auth/types";

type DocumentsShellProps = {
  currentUser: DemoUser;
  demoUsers: DemoUser[];
  children: React.ReactNode;
};

export function DocumentsShell({
  currentUser,
  demoUsers,
  children,
}: DocumentsShellProps) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const onMyDocuments =
    pathname === "/documents" || pathname.startsWith("/documents?");
  const onShared = false; // Section anchors handled on the dashboard main content.

  return (
    <div className="min-h-full bg-[#f7f6f3] text-zinc-900">
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-[#f7f6f3]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 lg:hidden"
              aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((value) => !value)}
            >
              {mobileNavOpen ? "✕" : "☰"}
            </button>
            <Link
              href="/documents"
              className="text-sm font-semibold tracking-wide text-teal-900"
            >
              Ajaia Docs
            </Link>
          </div>
          <UserMenu currentUser={currentUser} demoUsers={demoUsers} />
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl gap-0 lg:gap-8 lg:px-6">
        {/* Mobile overlay nav */}
        {mobileNavOpen ? (
          <button
            type="button"
            className="fixed inset-0 z-30 bg-zinc-900/20 lg:hidden"
            aria-label="Close navigation overlay"
            onClick={() => setMobileNavOpen(false)}
          />
        ) : null}

        <aside
          className={[
            "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-zinc-200 bg-[#f7f6f3] p-4 transition-transform lg:static lg:z-0 lg:w-64 lg:translate-x-0 lg:border-0 lg:bg-transparent lg:px-0 lg:py-8",
            mobileNavOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          ].join(" ")}
        >
          <div className="mb-6 hidden px-2 lg:block">
            <p className="text-sm font-semibold tracking-wide text-teal-900">
              Ajaia Docs
            </p>
            <p className="mt-1 text-xs text-zinc-500">Your workspace</p>
          </div>

          <div className="mb-4 px-1">
            <CreateDocumentButton variant="sidebar" />
          </div>

          <button
            type="button"
            disabled
            title="File import will be available in a later phase"
            className="mb-6 flex h-10 w-full cursor-not-allowed items-center rounded-lg border border-dashed border-zinc-300 px-3 text-left text-sm text-zinc-400"
          >
            Import File
            <span className="ml-auto text-xs">Soon</span>
          </button>

          <nav className="flex flex-col gap-1" aria-label="Documents">
            <Link
              href="/documents"
              onClick={() => setMobileNavOpen(false)}
              className={[
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                onMyDocuments
                  ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200"
                  : "text-zinc-600 hover:bg-white/70 hover:text-zinc-900",
              ].join(" ")}
            >
              My Documents
            </Link>
            <Link
              href="/documents#shared"
              onClick={() => setMobileNavOpen(false)}
              className={[
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                onShared
                  ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200"
                  : "text-zinc-600 hover:bg-white/70 hover:text-zinc-900",
              ].join(" ")}
            >
              Shared With Me
            </Link>
          </nav>

          <div className="mt-auto hidden border-t border-zinc-200 pt-4 text-xs leading-5 text-zinc-500 lg:block">
            Signed in as
            <br />
            <span className="font-medium text-zinc-700">{currentUser.name}</span>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-2 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
