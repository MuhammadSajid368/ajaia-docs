import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocumentEditor } from "@/components/editor/DocumentEditor";
import { requireCurrentUserOrRedirect } from "@/lib/auth";
import {
  getDocumentById,
  isPlausibleDocumentId,
} from "@/lib/documents";
import { AppError } from "@/lib/errors/app-error";

type PageProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: "Document · Ajaia Docs",
};

export default async function DocumentPage({ params }: PageProps) {
  const user = await requireCurrentUserOrRedirect();
  const { id } = await params;

  if (!isPlausibleDocumentId(id)) {
    notFound();
  }

  let document;
  try {
    document = await getDocumentById(id, user.id);
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  }

  return <DocumentEditor document={document} />;
}
