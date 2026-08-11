"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import type { DemoUser } from "@/lib/auth/types";

type UserMenuProps = {
  currentUser: DemoUser;
  demoUsers: DemoUser[];
};

export function UserMenu({ currentUser, demoUsers }: UserMenuProps) {
  const router = useRouter();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"switch" | "logout" | null>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function switchUser(userId: string) {
    if (userId === currentUser.id) {
      setOpen(false);
      return;
    }

    setPending("switch");
    setError(null);

    try {
      const response = await fetch("/api/auth/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setError(payload?.error?.message ?? "Could not switch user.");
        return;
      }

      setOpen(false);
      router.refresh();
    } catch {
      setError("Could not switch user.");
    } finally {
      setPending(null);
    }
  }

  async function logout() {
    setPending("logout");
    setError(null);

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        setError("Could not sign out. Please try again.");
        return;
      }

      setOpen(false);
      router.push("/login");
      router.refresh();
    } catch {
      setError("Could not sign out. Please try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex max-w-full items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-left text-sm transition-colors hover:bg-zinc-50"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-teal-800 text-xs font-semibold text-white">
          {initials(currentUser.name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium text-zinc-900">
            {currentUser.name}
          </span>
          <span className="block truncate text-xs text-zinc-500">
            {currentUser.email}
          </span>
        </span>
        <span className="text-zinc-400" aria-hidden>
          ▾
        </span>
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-30 mt-2 w-72 rounded-xl border border-zinc-200 bg-white p-2 shadow-md"
        >
          <div className="border-b border-zinc-100 px-3 py-2">
            <p className="text-sm font-medium text-zinc-900">
              {currentUser.name}
            </p>
            <p className="text-xs text-zinc-500">{currentUser.email}</p>
            <p className="mt-1 text-xs text-zinc-400">
              Demo mode — switch users to test sharing.
            </p>
          </div>

          <p className="px-3 pb-1 pt-3 text-xs font-medium uppercase tracking-wide text-zinc-400">
            Switch user
          </p>
          <ul className="flex flex-col gap-0.5">
            {demoUsers.map((user) => {
              const isCurrent = user.id === currentUser.id;
              return (
                <li key={user.id}>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={pending !== null}
                    onClick={() => switchUser(user.id)}
                    className={[
                      "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors",
                      isCurrent
                        ? "bg-teal-50 text-teal-900"
                        : "text-zinc-700 hover:bg-zinc-50",
                      pending === "switch" ? "opacity-60" : "",
                    ].join(" ")}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {user.name}
                      </span>
                      <span className="block truncate text-xs text-zinc-500">
                        {user.email}
                      </span>
                    </span>
                    {isCurrent ? (
                      <span className="text-xs font-medium text-teal-800">
                        Current
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-2 border-t border-zinc-100 pt-2">
            <button
              type="button"
              role="menuitem"
              disabled={pending !== null}
              onClick={logout}
              className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
            >
              {pending === "logout" ? "Signing out…" : "Log out"}
            </button>
          </div>

          {error ? (
            <p className="mt-2 px-3 pb-1 text-xs text-red-700" role="alert">
              {error}
            </p>
          ) : null}

          <p className="sr-only">
            Or open{" "}
            <Link href="/login">login</Link> to pick another demo user.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}
