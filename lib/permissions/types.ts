/**
 * Document access model (enforced server-side in later phases).
 *
 * OWNER:  read | edit | rename | share | view shares
 * SHARED: read | edit
 * NONE:   no access
 */
export type DocumentRole = "owner" | "shared" | "none";

export type DocumentPermission =
  | "read"
  | "edit"
  | "rename"
  | "share"
  | "viewShares";

export const OWNER_PERMISSIONS: readonly DocumentPermission[] = [
  "read",
  "edit",
  "rename",
  "share",
  "viewShares",
] as const;

export const SHARED_PERMISSIONS: readonly DocumentPermission[] = [
  "read",
  "edit",
] as const;

export function permissionsForRole(
  role: DocumentRole,
): readonly DocumentPermission[] {
  switch (role) {
    case "owner":
      return OWNER_PERMISSIONS;
    case "shared":
      return SHARED_PERMISSIONS;
    case "none":
      return [];
  }
}

export function can(
  role: DocumentRole,
  permission: DocumentPermission,
): boolean {
  return permissionsForRole(role).includes(permission);
}
