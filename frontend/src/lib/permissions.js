export const INVITE_ROLE_OPTIONS = ["MEMBER", "ADMIN", "VIEWER"];
export const HEAD_INVITE_ROLE_OPTIONS = ["MEMBER", "VIEWER"];
export const ADMIN_INVITE_ROLE_OPTIONS = ["MEMBER", "ADMIN", "VIEWER", "HEAD"];

export const DEFAULT_CAPABILITY_FLAGS = {
  isOwner: false,
  isAdmin: false,
  isHead: false,
  isViewer: false,
  scopedDepartmentId: null,
  canManageMembers: false,
  canManageDepartmentMembers: false,
  canDeleteSpace: false,
  canUpdateSpace: false,
  canManageBilling: false,
  canManageIntegrations: false,
  canReadAudit: false,
  canManageWorkflows: false,
  canCreateTask: false,
  canUpdateTask: false,
  canDeleteTask: false,
  canManageBoards: false,
  canManageDepartmentStructure: false,
  canCreateDepartment: false,
  canDeleteDepartment: false,
  canExportWorkspace: false,
  canAccessTrash: false,
};

export function formatPermission(action, resource) {
  return `${action}:${resource}`;
}

export function hasPermission(permissions, action, resource) {
  if (!permissions?.length) {
    return false;
  }

  if (permissions.includes("*")) {
    return true;
  }

  return permissions.includes(formatPermission(action, resource));
}

export function getMemberRole(member) {
  return member?.role?.name || member?.role || member?.spaceRole || member?.membershipRole || "MEMBER";
}

export function normalizeRole(role) {
  return String(role || "MEMBER").toUpperCase();
}

export function isHeadRole(role) {
  return normalizeRole(role) === "HEAD";
}

export function getScopedDepartmentId(capabilities) {
  return capabilities?.departmentId || capabilities?.flags?.scopedDepartmentId || null;
}

export function isDepartmentScopedUser(capabilities) {
  return Boolean(capabilities?.flags?.isHead && getScopedDepartmentId(capabilities));
}

export function filterDepartmentsForUser(departments, capabilities) {
  const list = Array.isArray(departments) ? departments : [];
  const scopedDepartmentId = getScopedDepartmentId(capabilities);

  if (!isDepartmentScopedUser(capabilities) || !scopedDepartmentId) {
    return list;
  }

  return list.filter((department) => department.id === scopedDepartmentId);
}

export function canManageDepartmentStructure(flags, departmentId, capabilities) {
  if (!departmentId) {
    return false;
  }

  if (flags?.canManageDepartmentStructure && getScopedDepartmentId(capabilities) === departmentId) {
    return true;
  }

  return Boolean(flags?.canManageBoards || flags?.canCreateDepartment);
}

export function canManageMembersFromFlags(flags) {
  return Boolean(
    flags?.canManageMembers ||
      flags?.canManageDepartmentMembers ||
      flags?.isOwner ||
      flags?.isAdmin,
  );
}

export function getInviteRoleOptions(flags) {
  if (flags?.isHead) {
    return HEAD_INVITE_ROLE_OPTIONS;
  }

  if (flags?.isOwner || flags?.isAdmin) {
    return ADMIN_INVITE_ROLE_OPTIONS;
  }

  return INVITE_ROLE_OPTIONS;
}

export function canAccessWorkspaceNavItem(item, capabilities) {
  const flags = capabilities?.flags || DEFAULT_CAPABILITY_FLAGS;
  const permissions = capabilities?.permissions || [];

  if (item.id === "billing" || item.id === "integrations") {
    return Boolean(flags[item.requiredFlag]);
  }

  if (flags.isHead && item.id === "audit") {
    return Boolean(flags.canReadAudit);
  }

  if (item.requiredFlag === "canAccessTrash") {
    return Boolean(flags.canAccessTrash);
  }

  if (item.requiredFlag === "canExportWorkspace") {
    return Boolean(flags.canExportWorkspace);
  }

  if (item.requiredFlag) {
    return Boolean(flags[item.requiredFlag]);
  }

  if (item.requiredPermission) {
    const [action, resource] = item.requiredPermission;
    return hasPermission(permissions, action, resource);
  }

  return true;
}
