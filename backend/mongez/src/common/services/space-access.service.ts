import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CacheService } from '../../infrastructure/cache/cache.service';
import {
  assertDepartmentAccess,
  isHeadRole,
  isSpaceWideRole,
  resolveScopedDepartmentId,
} from '../utils/department-scope.util';

export interface SpaceMembershipContext {
  role: string;
  departmentId: string | null;
}

/**
 * SpaceAccessService — service-level tenant-isolation helper.
 *
 * `SpaceMemberGuard` protects controller routes that carry a `spaceId` in the
 * request (params/body/query). Many routes instead operate on a resource by its
 * own id (e.g. `DELETE /workflow/instances/:id`) where the owning space is only
 * known after loading the resource. This service centralizes the membership /
 * role check for those cases so every module enforces isolation identically.
 *
 * It reuses the same `membership:{userId}:{spaceId}` cache key as the guard.
 */
@Injectable()
export class SpaceAccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  /**
   * Assert that `userId` is a member of `spaceId`. If `requiredRoles` is
   * provided, also assert the member holds one of those space roles.
   * Returns the member's role name.
   *
   * @throws ForbiddenException when not a member or lacking the required role.
   */
  async assertMember(
    userId: string,
    spaceId: string | null | undefined,
    requiredRoles?: string[],
  ): Promise<string> {
    const membership = await this.getMembershipContext(userId, spaceId);
    const roleName = membership.role;

    if (requiredRoles?.length && !requiredRoles.includes(roleName)) {
      throw new ForbiddenException(
        `This action requires space role: ${requiredRoles.join(' or ')}`,
      );
    }

    return roleName;
  }

  async getMembershipContext(
    userId: string,
    spaceId: string | null | undefined,
  ): Promise<SpaceMembershipContext> {
    if (!userId || !spaceId) {
      throw new ForbiddenException('Space context is required for this request');
    }

    const cacheKey = `membership:${userId}:${spaceId}`;
    const membership = await this.cache.getOrSet<{
      role: { name: string };
      departmentId: string | null;
    } | null>(
      cacheKey,
      () =>
        this.prisma.membership.findFirst({
          where: { userId, spaceId },
          select: {
            departmentId: true,
            role: { select: { name: true } },
          },
        }),
      300,
    );

    if (!membership) {
      throw new ForbiddenException('You are not a member of this space');
    }

    return {
      role: membership.role.name,
      departmentId: membership.departmentId,
    };
  }

  async assertDepartmentAccess(
    userId: string,
    spaceId: string,
    targetDepartmentId: string | null | undefined,
  ): Promise<SpaceMembershipContext> {
    const membership = await this.getMembershipContext(userId, spaceId);
    assertDepartmentAccess(membership.role, membership.departmentId, targetDepartmentId);
    return membership;
  }

  async resolveAnalyticsDepartmentScope(
    userId: string,
    spaceId: string,
    requestedDepartmentId?: string,
  ): Promise<string | undefined> {
    const membership = await this.getMembershipContext(userId, spaceId);
    return resolveScopedDepartmentId(
      membership.role,
      membership.departmentId,
      requestedDepartmentId,
    );
  }

  isDepartmentScopedRole(role: string): boolean {
    return isHeadRole(role);
  }

  isSpaceWideRole(role: string): boolean {
    return isSpaceWideRole(role);
  }
}
