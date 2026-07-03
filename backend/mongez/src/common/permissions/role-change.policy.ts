import { ForbiddenException } from '@nestjs/common';
import { normalizeSpaceRole, isHeadRole } from '../utils/department-scope.util';

const ASSIGNABLE_ROLES: Record<string, string[]> = {
  OWNER: ['ADMIN', 'HEAD', 'MEMBER', 'VIEWER'],
  ADMIN: ['HEAD', 'MEMBER', 'VIEWER'],
  HEAD: ['MEMBER', 'VIEWER'],
};

export interface RoleChangeContext {
  requesterRole: string;
  requesterDepartmentId?: string | null;
  targetRole: string;
  targetDepartmentId?: string | null;
  nextRole: string;
  nextDepartmentId?: string | null;
}

export function getAssignableRoles(requesterRole: string): string[] {
  return ASSIGNABLE_ROLES[normalizeSpaceRole(requesterRole)] || [];
}

export function assertCanChangeMemberRole(context: RoleChangeContext): void {
  const requesterRole = normalizeSpaceRole(context.requesterRole);
  const targetRole = normalizeSpaceRole(context.targetRole);
  const nextRole = normalizeSpaceRole(context.nextRole);

  if (targetRole === 'OWNER') {
    throw new ForbiddenException('The owner role cannot be changed.');
  }

  if (nextRole === 'OWNER') {
    throw new ForbiddenException('Use transfer ownership to assign a new workspace owner.');
  }

  const allowedRoles = getAssignableRoles(requesterRole);
  if (!allowedRoles.includes(nextRole)) {
    throw new ForbiddenException(
      `Your role cannot assign the ${nextRole} role.`,
    );
  }

  if (requesterRole === 'ADMIN' && targetRole === 'ADMIN') {
    throw new ForbiddenException('Admins cannot change the role of another admin.');
  }

  if (requesterRole === 'ADMIN' && nextRole === 'ADMIN') {
    throw new ForbiddenException('Only the workspace owner can assign the admin role.');
  }

  if (isHeadRole(requesterRole)) {
    if (!context.requesterDepartmentId) {
      throw new ForbiddenException('Department head must be assigned to a department.');
    }

    if (context.targetDepartmentId !== context.requesterDepartmentId) {
      throw new ForbiddenException('You can only manage members in your department.');
    }

    if (['ADMIN', 'HEAD'].includes(targetRole)) {
      throw new ForbiddenException('Department heads can only manage members and viewers.');
    }
  }

  if (nextRole === 'HEAD' && !context.nextDepartmentId) {
    throw new ForbiddenException('A department is required when assigning the department head role.');
  }
}

export function assertCanInviteWithRole(requesterRole: string, inviteRole: string): void {
  const role = normalizeSpaceRole(inviteRole);
  const allowedRoles = getAssignableRoles(requesterRole);

  if (!allowedRoles.includes(role)) {
    throw new ForbiddenException(
      `Your role cannot invite users as ${role}.`,
    );
  }
}
