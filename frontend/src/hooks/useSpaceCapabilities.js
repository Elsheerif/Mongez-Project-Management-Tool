import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import spacesService from "../services/api/spacesService";
import {
  DEFAULT_CAPABILITY_FLAGS,
  hasPermission,
  normalizeRole,
} from "../lib/permissions";

export const SPACE_CAPABILITIES_QUERY_KEY = (spaceId) => ["spaces", spaceId, "capabilities"];

export function useSpaceCapabilities(spaceId) {
  return useQuery({
    queryKey: SPACE_CAPABILITIES_QUERY_KEY(spaceId),
    queryFn: () => spacesService.getMyCapabilities(spaceId),
    enabled: Boolean(spaceId),
    staleTime: 60_000,
  });
}

export function useSpacePermissionHelpers(spaceId, capabilitiesQuery) {
  const query = capabilitiesQuery || useSpaceCapabilities(spaceId);
  const capabilities = query.data || null;
  const flags = capabilities?.flags || DEFAULT_CAPABILITY_FLAGS;
  const permissions = capabilities?.permissions || [];
  const role = normalizeRole(capabilities?.role);

  const can = useCallback(
    (action, resource) => hasPermission(permissions, action, resource),
    [permissions],
  );

  return useMemo(
    () => ({
      ...query,
      capabilities,
      flags,
      permissions,
      role,
      departmentId: capabilities?.departmentId || flags?.scopedDepartmentId || null,
      can,
    }),
    [query, capabilities, flags, permissions, role, can],
  );
}
