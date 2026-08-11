import {
  parseCreateTitle,
  parseRenameTitle,
  requireDocumentId,
} from "@/lib/documents/validation";
import type {
  AccessibleDocuments,
  DocumentDetail,
  DocumentSummary,
} from "@/lib/documents/types";
import { parseTipTapContent } from "@/lib/documents/tiptap";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors/app-error";
import {
  getDocumentAccess,
  requireDocumentAccess,
} from "@/lib/permissions/access";
import { EMPTY_TIPTAP_DOC } from "@/lib/validation/constants";

function toIso(date: Date): string {
  return date.toISOString();
}

function toSummary(input: {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  role: "owner" | "shared";
  owner: { id: string; name: string; email: string };
}): DocumentSummary {
  return {
    id: input.id,
    title: input.title,
    createdAt: toIso(input.createdAt),
    updatedAt: toIso(input.updatedAt),
    role: input.role,
    owner: input.owner,
  };
}

export async function listAccessibleDocuments(
  userId: string,
): Promise<AccessibleDocuments> {
  const [ownedRows, sharedRows] = await Promise.all([
    prisma.document.findMany({
      where: { ownerId: userId },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        owner: {
          select: { id: true, name: true, email: true },
        },
      },
    }),
    prisma.document.findMany({
      where: {
        shares: { some: { userId } },
        NOT: { ownerId: userId },
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        owner: {
          select: { id: true, name: true, email: true },
        },
      },
    }),
  ]);

  return {
    owned: ownedRows.map((doc) =>
      toSummary({ ...doc, role: "owner", owner: doc.owner }),
    ),
    shared: sharedRows.map((doc) =>
      toSummary({ ...doc, role: "shared", owner: doc.owner }),
    ),
  };
}

export async function createDocument(
  userId: string,
  input: { title?: unknown } = {},
): Promise<DocumentDetail> {
  const title = parseCreateTitle(input.title);

  const emptyContent = JSON.parse(
    JSON.stringify(EMPTY_TIPTAP_DOC),
  ) as typeof EMPTY_TIPTAP_DOC;

  const document = await prisma.document.create({
    data: {
      title,
      ownerId: userId,
      content: emptyContent,
    },
    select: {
      id: true,
      title: true,
      content: true,
      createdAt: true,
      updatedAt: true,
      owner: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  return {
    ...toSummary({
      id: document.id,
      title: document.title,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
      role: "owner",
      owner: document.owner,
    }),
    content: document.content,
  };
}

export async function getDocumentById(
  documentId: string,
  userId: string,
): Promise<DocumentDetail> {
  const id = requireDocumentId(documentId);
  const access = await requireDocumentAccess(id, userId, "read");

  return {
    ...toSummary({
      id: access.id,
      title: access.title,
      createdAt: access.createdAt,
      updatedAt: access.updatedAt,
      role: access.role,
      owner: access.owner,
    }),
    content: access.content,
  };
}

/**
 * Patch allowed fields only: title and/or content.
 * - title requires owner (rename)
 * - content requires edit (owner or shared)
 */
export async function updateDocument(
  documentId: string,
  userId: string,
  input: { title?: unknown; content?: unknown },
): Promise<DocumentDetail> {
  const id = requireDocumentId(documentId);

  const hasTitle = input.title !== undefined;
  const hasContent = input.content !== undefined;

  if (!hasTitle && !hasContent) {
    throw new AppError(
      "VALIDATION",
      "Provide title and/or content to update",
    );
  }

  if (hasTitle) {
    await requireDocumentAccess(id, userId, "rename");
  }
  if (hasContent) {
    await requireDocumentAccess(id, userId, "edit");
  }

  const data: {
    title?: string;
    content?: object;
  } = {};

  if (hasTitle) {
    data.title = parseRenameTitle(input.title);
  }
  if (hasContent) {
    data.content = parseTipTapContent(input.content);
  }

  const document = await prisma.document.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.content !== undefined
        ? { content: JSON.parse(JSON.stringify(data.content)) }
        : {}),
    },
    select: {
      id: true,
      title: true,
      content: true,
      createdAt: true,
      updatedAt: true,
      owner: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  const access = await requireDocumentAccess(id, userId, "read");

  return {
    ...toSummary({
      id: document.id,
      title: document.title,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
      role: access.role,
      owner: document.owner,
    }),
    content: document.content,
  };
}

export async function renameDocument(
  documentId: string,
  userId: string,
  input: { title?: unknown },
): Promise<DocumentSummary> {
  const document = await updateDocument(documentId, userId, {
    title: input.title,
  });

  return {
    id: document.id,
    title: document.title,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    role: document.role,
    owner: document.owner,
  };
}

export async function userCanAccessDocument(
  documentId: string,
  userId: string,
): Promise<boolean> {
  if (!documentId) return false;
  const access = await getDocumentAccess(documentId, userId);
  return Boolean(access && access.role !== "none");
}
