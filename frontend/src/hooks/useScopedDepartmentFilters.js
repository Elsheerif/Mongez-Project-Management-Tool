import { useMemo } from "react";
import { useSpacePermissionHelpers } from "./useSpaceCapabilities";
import {
  getActiveScopedDepartmentId,
  shouldFilterToScopedDepartment,
} from "../lib/workspaceAccess";

export function useScopedDepartmentFilters(spaceId) {
  const caps = useSpacePermissionHelpers(spaceId);

  const isScopeLocked = useMemo(
    () => shouldFilterToScopedDepartment(caps.capabilities),
    [caps.capabilities],
  );

  const lockedDepartmentId = useMemo(
    () => getActiveScopedDepartmentId(caps.capabilities),
    [caps.capabilities],
  );

  return {
    ...caps,
    isScopeLocked,
    lockedDepartmentId,
  };
}

export function withLockedDepartmentScope(filters, lockedDepartmentId, isScopeLocked) {
  if (!isScopeLocked || !lockedDepartmentId) {
    return filters;
  }

  return {
    ...filters,
    departmentId: lockedDepartmentId,
    boardId: null,
  };
}
