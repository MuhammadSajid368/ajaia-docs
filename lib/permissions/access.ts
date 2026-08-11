import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors/app-error";
import {
  can,
  type DocumentPermission,
  type DocumentRole,
} from "@/lib/permissions/types";

export type DocumentAccessRecord = {
  id: string;
  title: string;
  content: unknown;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
  owner: {
    id: string;
    name: string;
    email: string;
  };
  role: DocumentRole;
};

/**
 * Resolve the caller's role for a document.
 * Returns null when the document does not exist.
 * role "none" when it exists but the user has no access.
 */
export async function getDocumentAccess(
  documentId: string,
  userId: string,
): Promise<DocumentAccessRecord | null> {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: {
      id: true,
      title: true,
      content: true,
      ownerId: true,
      createdAt: true,
      updatedAt: true,
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      shares: {
        where: { userId },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!document) {
    return null;
  }

  let role: DocumentRole = "none";
  if (document.ownerId === userId) {
    role = "owner";
  } else if (document.shares.length > 0) {
    role = "shared";
  }

  return {
    id: document.id,
    title: document.title,
    content: document.content,
    ownerId: document.ownerId,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    owner: document.owner,
    role,
  };
}

/**
 * Load a document the user can access, or throw NOT_FOUND.
 * Unauthorized and missing documents both surface as 404.
 */
export async function requireDocumentAccess(
  documentId: string,
  userId: string,
  permission: DocumentPermission,
): Promise<DocumentAccessRecord & { role: Exclude<DocumentRole, "none"> }> {
  const access = await getDocumentAccess(documentId, userId);

  if (!access || access.role === "none") {
    throw new AppError("NOT_FOUND", "Document not found");
  }

  if (!can(access.role, permission)) {
    // User knows the document exists (they can read) but cannot perform action.
    throw new AppError(
      "FORBIDDEN",
      "You do not have permission to perform this action",
    );
  }

  return access as DocumentAccessRecord & {
    role: Exclude<DocumentRole, "none">;
  };
}
