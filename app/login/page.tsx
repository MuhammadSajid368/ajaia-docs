import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { DEMO_USER_EMAILS, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Sign in · Ajaia Docs",
};

export default async function LoginPage() {
  const currentUser = await getCurrentUser();
  if (currentUser) {
    redirect("/documents");
  }

  const users = await prisma.user.findMany({
    where: {
      email: {
        in: [...DEMO_USER_EMAILS],
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
    orderBy: {
      email: "asc",
    },
  });

  // Present in a stable Alice → Bob → Sarah order for reviewers.
  const preferredOrder = [
    "alice@example.com",
    "bob@example.com",
    "sarah@example.com",
  ] as const;
  const orderedUsers = [...users].sort(
    (a, b) =>
      preferredOrder.indexOf(a.email as (typeof preferredOrder)[number]) -
      preferredOrder.indexOf(b.email as (typeof preferredOrder)[number]),
  );

  return (
    <main className="relative flex min-h-full flex-1 flex-col">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#e8f3f1_0%,_#f6f4f1_45%,_#faf9f7_100%)]"
      />
      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
        <div className="mb-10 flex flex-col gap-3">
          <p className="text-sm font-semibold tracking-wide text-teal-800">
            Ajaia Docs
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
            Collaborative documents, simplified.
          </h1>
          <p className="text-base leading-7 text-zinc-600">
            Demo mode — choose a user to test document sharing.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/80 bg-white/90 p-6 shadow-sm backdrop-blur-sm">
          <LoginForm users={orderedUsers} />
        </div>
      </div>
    </main>
  );
}
