export type {
  AccessibleDocuments,
  DocumentDetail,
  DocumentOwnerSummary,
  DocumentSummary,
} from "@/lib/documents/types";
export {
  createDocument,
  getDocumentById,
  listAccessibleDocuments,
  renameDocument,
  updateDocument,
  userCanAccessDocument,
} from "@/lib/documents/service";
export {
  isPlausibleDocumentId,
  parseCreateTitle,
  parseRenameTitle,
  requireDocumentId,
} from "@/lib/documents/validation";
export {
  coerceTipTapContent,
  parseTipTapContent,
  type TipTapJSON,
} from "@/lib/documents/tiptap";
