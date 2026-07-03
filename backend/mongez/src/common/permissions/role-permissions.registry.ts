export type PermissionTuple = [action: string, resource: string];

export const CANONICAL_PERMISSIONS: Array<[string, string, string]> = [
  ['create', 'task', 'Create new tasks in any board'],
  ['read', 'task', 'View tasks and their details'],
  ['update', 'task', 'Edit task title, description, status, priority'],
  ['delete', 'task', 'Archive or delete tasks'],
  ['manage', 'task', 'Full task management including bulk operations'],
  ['create', 'board', 'Create boards and departments'],
  ['read', 'board', 'View boards and their configuration'],
  ['update', 'board', 'Edit board settings and columns'],
  ['delete', 'board', 'Delete or archive boards and departments'],
  ['manage', 'board', 'Full board management including department operations'],
  ['read', 'space', 'View space details and settings'],
  ['update', 'space', 'Edit space name, icon, color, settings'],
  ['delete', 'space', 'Delete the space and all its data'],
  ['manage', 'space', 'Full space management including dangerous operations'],
  ['read', 'member', 'View member list and their roles'],
  ['manage', 'member', 'Invite, remove, and change roles of members'],
  ['read', 'report', 'View analytics and generated reports'],
  ['create', 'report', 'Generate new reports'],
  ['read', 'ai_action', 'View AI proposed actions'],
  ['approve', 'ai_action', 'Approve or reject AI proposed actions'],
  ['manage', 'ai_action', 'Full AI action management'],
  ['manage', 'workflow', 'Full workflow management'],
  ['read', 'audit', 'View space audit logs'],
  ['read', 'analytics', 'View space analytics'],
];

export const CANONICAL_ROLES: Array<{ name: string; description: string }> = [
  { name: 'OWNER', description: 'Full control over the space — cannot be removed.' },
  { name: 'ADMIN', description: 'Manages members, boards, and tasks. Cannot delete the space.' },
  { name: 'HEAD', description: 'Department lead — manages boards and tasks within their department.' },
  { name: 'MEMBER', description: 'Regular team member — creates and manages tasks.' },
  { name: 'VIEWER', description: 'Read-only observer — cannot create or edit anything.' },
];

export const ROLE_PERMISSION_MATRIX: Record<string, PermissionTuple[]> = {
  OWNER: CANONICAL_PERMISSIONS.map(([action, resource]) => [action, resource]),
  ADMIN: [
    ['create', 'task'],
    ['read', 'task'],
    ['update', 'task'],
    ['delete', 'task'],
    ['manage', 'task'],
    ['create', 'board'],
    ['read', 'board'],
    ['update', 'board'],
    ['delete', 'board'],
    ['manage', 'board'],
    ['read', 'space'],
    ['update', 'space'],
    ['read', 'member'],
    ['manage', 'member'],
    ['read', 'report'],
    ['create', 'report'],
    ['read', 'ai_action'],
    ['approve', 'ai_action'],
    ['manage', 'ai_action'],
    ['manage', 'workflow'],
    ['read', 'audit'],
    ['read', 'analytics'],
  ],
  HEAD: [
    ['create', 'task'],
    ['read', 'task'],
    ['update', 'task'],
    ['delete', 'task'],
    ['manage', 'task'],
    ['create', 'board'],
    ['read', 'board'],
    ['update', 'board'],
    ['delete', 'board'],
    ['read', 'space'],
    ['update', 'space'],
    ['read', 'member'],
    ['manage', 'member'],
    ['read', 'report'],
    ['create', 'report'],
    ['read', 'ai_action'],
    ['approve', 'ai_action'],
    ['manage', 'workflow'],
    ['read', 'audit'],
    ['read', 'analytics'],
  ],
  MEMBER: [
    ['create', 'task'],
    ['read', 'task'],
    ['update', 'task'],
    ['read', 'board'],
    ['read', 'space'],
    ['read', 'member'],
    ['read', 'ai_action'],
    ['read', 'analytics'],
  ],
  VIEWER: [
    ['read', 'task'],
    ['read', 'board'],
    ['read', 'space'],
    ['read', 'member'],
    ['read', 'analytics'],
  ],
};

export const ALL_PERMISSION_KEYS = CANONICAL_PERMISSIONS.map(
  ([action, resource]) => `${action}:${resource}`,
);

export function formatPermissionKey(action: string, resource: string): string {
  return `${action}:${resource}`;
}

export function resolveRolePermissions(
  roleName: string,
  dbPermissions: string[] = [],
): string[] {
  const role = String(roleName || 'MEMBER').toUpperCase();

  if (role === 'OWNER') {
    return [...ALL_PERMISSION_KEYS];
  }

  if (dbPermissions.length > 0) {
    return dbPermissions;
  }

  const fallback = ROLE_PERMISSION_MATRIX[role] || [];
  return fallback.map(([action, resource]) => formatPermissionKey(action, resource));
}

export function roleHasPermission(
  roleName: string,
  dbPermissions: string[],
  action: string,
  resource: string,
): boolean {
  const permissions = resolveRolePermissions(roleName, dbPermissions);
  return permissions.includes(formatPermissionKey(action, resource));
}
