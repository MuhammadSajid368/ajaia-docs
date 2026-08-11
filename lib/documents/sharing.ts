import { isPlausibleUserId } from "@/lib/auth/validation";
import { requireDocumentId } from "@/lib/documents/validation";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors/app-error";
import { requireDocumentAccess } from "@/lib/permissions/access";

export type ShareUser = {
  id: string;
  name: string;
  email: string;
};

export type DocumentShareEntry = {
  userId: string;
  createdAt: string;
  user: ShareUser;
};

export type DocumentSharesPayload = {
  document: {
    id: string;
    title: string;
  };
  owner: ShareUser;
  shares: DocumentShareEntry[];
  currentUser: {
    id: string;
    role: "owner";
  };
  /** Users who can still be added (not owner, not already shared). */
  shareableUsers: ShareUser[];
};

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

/**
 * Owner-only: list shares + candidates for the share dialog.
 */
export async function listDocumentShares(
  documentId: string,
  ownerUserId: string,
): Promise<DocumentSharesPayload> {
  const id = requireDocumentId(documentId);
  const access = await requireDocumentAccess(id, ownerUserId, "share");

  const [shares, allUsers] = await Promise.all([
    prisma.documentShare.findMany({
      where: { documentId: id },
      orderBy: { createdAt: "asc" },
      select: {
        userId: true,
        createdAt: true,
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { email: "asc" },
    }),
  ]);

  const sharedIds = new Set(shares.map((share) => share.userId));

  const shareableUsers = allUsers.filter(
    (user) => user.id !== access.ownerId && !sharedIds.has(user.id),
  );

  return {
    document: {
      id: access.id,
      title: access.title,
    },
    owner: access.owner,
    shares: shares.map((share) => ({
      userId: share.userId,
      createdAt: share.createdAt.toISOString(),
      user: share.user,
    })),
    currentUser: {
      id: ownerUserId,
      role: "owner",
    },
    shareableUsers,
  };
}

/**
 * Owner-only: create a DocumentShare for a target user.
 */
export async function createDocumentShare(
  documentId: string,
  ownerUserId: string,
  targetUserIdInput: unknown,
): Promise<DocumentShareEntry> {
  const id = requireDocumentId(documentId);
  const access = await requireDocumentAccess(id, ownerUserId, "share");

  if (targetUserIdInput === undefined || targetUserIdInput === null || targetUserIdInput === "") {
    throw new AppError("VALIDATION", "userId is required");
  }

  if (!isPlausibleUserId(targetUserIdInput)) {
    throw new AppError("VALIDATION", "userId is invalid");
  }

  const targetUserId = targetUserIdInput;

  if (targetUserId === access.ownerId) {
    throw new AppError(
      "VALIDATION",
      "Cannot share a document with its owner",
    );
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, name: true, email: true },
  });

  if (!targetUser) {
    throw new AppError("NOT_FOUND", "That user could not be found.");
  }

  const existing = await prisma.documentShare.findUnique({
    where: {
      documentId_userId: {
        documentId: id,
        userId: targetUserId,
      },
    },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      "CONFLICT",
      "This document is already shared with this user.",
    );
  }

  try {
    const share = await prisma.documentShare.create({
      data: {
        documentId: id,
        userId: targetUserId,
      },
      select: {
        userId: true,
        createdAt: true,
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return {
      userId: share.userId,
      createdAt: share.createdAt.toISOString(),
      user: share.user,
    };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new AppError(
        "CONFLICT",
        "This document is already shared with this user.",
      );
    }
    throw error;
  }
}

/**
 * Owner-only: remove a shared user's access.
 */
export async function removeDocumentShare(
  documentId: string,
  ownerUserId: string,
  targetUserIdInput: unknown,
): Promise<{ removed: boolean; userId: string }> {
  const id = requireDocumentId(documentId);
  const access = await requireDocumentAccess(id, ownerUserId, "share");

  if (
    targetUserIdInput === undefined ||
    targetUserIdInput === null ||
    targetUserIdInput === ""
  ) {
    throw new AppError("VALIDATION", "userId is required");
  }

  if (!isPlausibleUserId(targetUserIdInput)) {
    throw new AppError("VALIDATION", "userId is invalid");
  }

  const targetUserId = targetUserIdInput;

  if (targetUserId === access.ownerId) {
    throw new AppError(
      "VALIDATION",
      "Cannot remove the document owner from sharing",
    );
  }

  const result = await prisma.documentShare.deleteMany({
    where: {
      documentId: id,
      userId: targetUserId,
    },
  });

  if (result.count === 0) {
    return { removed: false, userId: targetUserId };
  }

  return { removed: true, userId: targetUserId };
}
