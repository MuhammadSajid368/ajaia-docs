export type {
  DocumentPermission,
  DocumentRole,
} from "@/lib/permissions/types";
export {
  OWNER_PERMISSIONS,
  SHARED_PERMISSIONS,
  can,
  permissionsForRole,
} from "@/lib/permissions/types";
export {
  getDocumentAccess,
  requireDocumentAccess,
} from "@/lib/permissions/access";
