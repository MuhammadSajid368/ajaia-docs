import type { DocumentRole } from "@/lib/permissions/types";

export type DocumentOwnerSummary = {
  id: string;
  name: string;
  email: string;
};

export type DocumentSummary = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  role: Exclude<DocumentRole, "none">;
  owner: DocumentOwnerSummary;
};

export type AccessibleDocuments = {
  owned: DocumentSummary[];
  shared: DocumentSummary[];
};

export type DocumentDetail = DocumentSummary & {
  content: unknown;
};
