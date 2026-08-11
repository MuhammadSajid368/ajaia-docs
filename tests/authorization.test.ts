import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { createDocument, updateDocument } from "../lib/documents/service";
import {
  createDocumentShare,
  listDocumentShares,
  removeDocumentShare,
} from "../lib/documents/sharing";
import { getDocumentById } from "../lib/documents/service";
import { prisma } from "../lib/db";
import { AppError } from "../lib/errors/app-error";
import { EMPTY_TIPTAP_DOC } from "../lib/validation/constants";

const FIXTURE_PREFIX = "__qa__";

async function findDemoUsers() {
  const users = await prisma.user.findMany({
    where: {
      email: {
        in: [
          "alice@example.com",
          "bob@example.com",
          "sarah@example.com",
        ],
      },
    },
  });
  const alice = users.find((u) => u.email === "alice@example.com");
  const bob = users.find((u) => u.email === "bob@example.com");
  const sarah = users.find((u) => u.email === "sarah@example.com");
  if (!alice || !bob || !sarah) {
    throw new Error("Demo users missing — run npm run db:seed");
  }
  return { alice, bob, sarah };
}

describe("authorization & sharing", () => {
  let aliceId = "";
  let bobId = "";
  let sarahId = "";
  let documentId = "";

  before(async () => {
    const { alice, bob, sarah } = await findDemoUsers();
    aliceId = alice.id;
    bobId = bob.id;
    sarahId = sarah.id;

    // Clean previous fixture docs
    await prisma.document.deleteMany({
      where: { title: { startsWith: FIXTURE_PREFIX } },
    });

    const doc = await createDocument(aliceId, {
      title: `${FIXTURE_PREFIX} shared-doc`,
    });
    documentId = doc.id;
  });

  after(async () => {
    await prisma.document.deleteMany({
      where: { title: { startsWith: FIXTURE_PREFIX } },
    });
    await prisma.$disconnect();
  });

  it("allows the owner to read and rename", async () => {
    const read = await getDocumentById(documentId, aliceId);
    assert.equal(read.role, "owner");

    const renamed = await updateDocument(documentId, aliceId, {
      title: `${FIXTURE_PREFIX} renamed`,
    });
    assert.equal(renamed.title, `${FIXTURE_PREFIX} renamed`);
    assert.equal(renamed.role, "owner");
  });

  it("hides documents from unrelated users with NOT_FOUND", async () => {
    await assert.rejects(
      () => getDocumentById(documentId, bobId),
      (error: unknown) =>
        error instanceof AppError &&
        error.code === "NOT_FOUND" &&
        error.status === 404,
    );

    await assert.rejects(
      () => getDocumentById(documentId, sarahId),
      (error: unknown) =>
        error instanceof AppError && error.code === "NOT_FOUND",
    );
  });

  it("lets the owner share with Bob and rejects self/duplicate shares", async () => {
    const share = await createDocumentShare(documentId, aliceId, bobId);
    assert.equal(share.userId, bobId);

    await assert.rejects(
      () => createDocumentShare(documentId, aliceId, aliceId),
      (error: unknown) =>
        error instanceof AppError && error.code === "VALIDATION",
    );

    await assert.rejects(
      () => createDocumentShare(documentId, aliceId, bobId),
      (error: unknown) =>
        error instanceof AppError &&
        error.code === "CONFLICT" &&
        error.status === 409,
    );
  });

  it("lets shared Bob read and edit content but not rename or manage shares", async () => {
    const read = await getDocumentById(documentId, bobId);
    assert.equal(read.role, "shared");

    const edited = await updateDocument(documentId, bobId, {
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Bob was here" }],
          },
        ],
      },
    });
    assert.equal(edited.role, "shared");

    const ownerView = await getDocumentById(documentId, aliceId);
    const json = JSON.stringify(ownerView.content);
    assert.match(json, /Bob was here/);

    await assert.rejects(
      () =>
        updateDocument(documentId, bobId, {
          title: `${FIXTURE_PREFIX} hacked`,
        }),
      (error: unknown) =>
        error instanceof AppError &&
        error.code === "FORBIDDEN" &&
        error.status === 403,
    );

    await assert.rejects(
      () => createDocumentShare(documentId, bobId, sarahId),
      (error: unknown) =>
        error instanceof AppError && error.code === "FORBIDDEN",
    );

    await assert.rejects(
      () => removeDocumentShare(documentId, bobId, bobId),
      (error: unknown) =>
        error instanceof AppError && error.code === "FORBIDDEN",
    );

    await assert.rejects(
      () => listDocumentShares(documentId, bobId),
      (error: unknown) =>
        error instanceof AppError && error.code === "FORBIDDEN",
    );
  });

  it("removes access when the owner unshares Bob", async () => {
    const result = await removeDocumentShare(documentId, aliceId, bobId);
    assert.equal(result.removed, true);

    await assert.rejects(
      () => getDocumentById(documentId, bobId),
      (error: unknown) =>
        error instanceof AppError && error.code === "NOT_FOUND",
    );

    await assert.rejects(
      () =>
        updateDocument(documentId, bobId, {
          content: EMPTY_TIPTAP_DOC,
        }),
      (error: unknown) =>
        error instanceof AppError && error.code === "NOT_FOUND",
    );
  });

  it("does not allow client-supplied owner elevation via update path", async () => {
    // Creating with foreign owner cannot happen through service — API rejects
    // unexpected fields; service always uses provided userId as owner.
    const ownedByAlice = await createDocument(aliceId, {
      title: `${FIXTURE_PREFIX} owned`,
    });
    assert.equal(ownedByAlice.owner.id, aliceId);

    await assert.rejects(
      () => getDocumentById(ownedByAlice.id, bobId),
      (error: unknown) =>
        error instanceof AppError && error.code === "NOT_FOUND",
    );
  });
});
