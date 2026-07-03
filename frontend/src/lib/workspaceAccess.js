import {
  canManageDepartmentStructure as canManageDepartmentStructureForDept,
  getScopedDepartmentId,
  isDepartmentScopedUser,
} from "./permissions";

export function isTaskReadOnly(flags) {
  return Boolean(flags?.isViewer || !flags?.canUpdateTask);
}

export function canManageWorkspaceStructure(flags) {
  return Boolean(flags?.canManageBoards || flags?.canManageDepartmentStructure);
}

export function canManageDepartmentStructure(flags, departmentId, capabilities) {
  return canManageDepartmentStructureForDept(flags, departmentId, capabilities);
}

export function canCreateWorkspaceDepartment(flags) {
  return Boolean(flags?.canCreateDepartment);
}

export function canDeleteWorkspaceDepartment(flags) {
  return Boolean(flags?.canDeleteDepartment);
}

export function canEditWorkspaceSettings(flags) {
  return Boolean(flags?.canUpdateSpace && !flags?.isHead);
}

export function canInviteWorkspaceMembers(flags) {
  return Boolean(flags?.canManageMembers || flags?.canManageDepartmentMembers);
}

export function shouldFilterToScopedDepartment(capabilities) {
  return isDepartmentScopedUser(capabilities);
}

export function getActiveScopedDepartmentId(capabilities) {
  return getScopedDepartmentId(capabilities);
}
