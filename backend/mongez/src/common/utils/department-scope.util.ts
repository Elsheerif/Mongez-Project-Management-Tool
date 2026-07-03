import { ForbiddenException } from '@nestjs/common';

export const SPACE_WIDE_ROLES = ['OWNER', 'ADMIN'] as const;

export function normalizeSpaceRole(role: string | null | undefined): string {
  return String(role || 'MEMBER').toUpperCase();
}

export function isSpaceWideRole(role: string | null | undefined): boolean {
  return SPACE_WIDE_ROLES.includes(normalizeSpaceRole(role) as (typeof SPACE_WIDE_ROLES)[number]);
}

export function isHeadRole(role: string | null | undefined): boolean {
  return normalizeSpaceRole(role) === 'HEAD';
}

export function assertHeadHasDepartment(departmentId: string | null | undefined): void {
  if (!departmentId) {
    throw new ForbiddenException(
      'Department heads must be assigned to a department before performing this action.',
    );
  }
}

export function assertDepartmentAccess(
  role: string,
  membershipDepartmentId: string | null | undefined,
  targetDepartmentId: string | null | undefined,
): void {
  if (!targetDepartmentId) {
    return;
  }

  if (isSpaceWideRole(role)) {
    return;
  }

  if (isHeadRole(role)) {
    assertHeadHasDepartment(membershipDepartmentId);
    if (membershipDepartmentId !== targetDepartmentId) {
      throw new ForbiddenException('You do not have access to this department.');
    }
  }
}

export function resolveScopedDepartmentId(
  role: string,
  membershipDepartmentId: string | null | undefined,
  requestedDepartmentId?: string,
): string | undefined {
  if (isHeadRole(role)) {
    assertHeadHasDepartment(membershipDepartmentId);
    return membershipDepartmentId || undefined;
  }

  return requestedDepartmentId;
}
