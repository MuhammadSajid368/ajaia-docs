import {
  convertMarkdownToTipTap,
  convertTxtToTipTap,
} from "@/lib/documents/import-convert";
import type { DocumentDetail } from "@/lib/documents/types";
import { parseTipTapContent, type TipTapJSON } from "@/lib/documents/tiptap";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors/app-error";
import {
  getImportExtension,
  titleFromFilename,
  validateImportFile,
} from "@/lib/validation/file";

export { titleFromFilename } from "@/lib/validation/file";

export function convertImportTextToTipTap(
  text: string,
  filename: string,
): TipTapJSON {
  const extension = getImportExtension(filename);
  if (extension === ".txt") {
    return convertTxtToTipTap(text);
  }
  return convertMarkdownToTipTap(text);
}

/**
 * Create a document owned by `userId` from an uploaded text/markdown file.
 * The original file is not stored — only TipTap JSON content is persisted.
 */
export async function importDocumentFromFile(
  userId: string,
  file: File,
): Promise<DocumentDetail> {
  const validated = validateImportFile(file);

  let text: string;
  try {
    text = await file.text();
  } catch {
    throw new AppError("VALIDATION", "Unable to read the uploaded file");
  }

  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }

  const title = titleFromFilename(validated.filename);
  const rawContent = convertImportTextToTipTap(text, validated.filename);
  const content = parseTipTapContent(rawContent);

  const document = await prisma.document.create({
    data: {
      title,
      ownerId: userId,
      content: JSON.parse(JSON.stringify(content)),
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
    id: document.id,
    title: document.title,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
    role: "owner",
    owner: document.owner,
    content: document.content,
  };
}
