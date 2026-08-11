import type { Metadata } from "next";

import { DocumentsDashboard } from "@/components/documents/documents-dashboard";
import { requireCurrentUserOrRedirect } from "@/lib/auth";
import { listAccessibleDocuments } from "@/lib/documents";

export const metadata: Metadata = {
  title: "Documents · Ajaia Docs",
};

export default async function DocumentsPage() {
  const user = await requireCurrentUserOrRedirect();
  const { owned, shared } = await listAccessibleDocuments(user.id);

  return <DocumentsDashboard owned={owned} shared={shared} />;
}
