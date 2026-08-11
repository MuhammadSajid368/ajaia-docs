import {
  DEMO_USER_EMAILS,
  requireCurrentUserOrRedirect,
  type DemoUser,
} from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DocumentsShell } from "@/components/documents/documents-shell";

export default async function DocumentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const currentUser = await requireCurrentUserOrRedirect();
  const demoUsers = await loadDemoUsers();

  return (
    <DocumentsShell currentUser={currentUser} demoUsers={demoUsers}>
      {children}
    </DocumentsShell>
  );
}

async function loadDemoUsers(): Promise<DemoUser[]> {
  const users = await prisma.user.findMany({
    where: {
      email: { in: [...DEMO_USER_EMAILS] },
    },
    select: { id: true, name: true, email: true },
  });

  const preferredOrder = [
    "alice@example.com",
    "bob@example.com",
    "sarah@example.com",
  ] as const;

  return [...users].sort(
    (a, b) =>
      preferredOrder.indexOf(a.email as (typeof preferredOrder)[number]) -
      preferredOrder.indexOf(b.email as (typeof preferredOrder)[number]),
  );
}
