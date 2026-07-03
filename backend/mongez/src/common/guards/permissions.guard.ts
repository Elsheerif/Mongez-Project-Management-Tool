import { Injectable, CanActivate, ExecutionContext, ForbiddenException, BadRequestException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { resolveRolePermissions } from '../permissions/role-permissions.registry';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[][]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required?.length) return true;

    const request = context.switchToHttp().getRequest();
    const userId: string | undefined = request.user?.userId;

    if (!userId) {
      throw new ForbiddenException('Authentication required to access this resource.');
    }

    const spaceId: string | undefined =
      request.params?.spaceId ??
      (request.params?.id && request.path.includes('/spaces/') ? request.params.id : undefined) ??
      request.body?.spaceId ??
      request.query?.spaceId ??
      request.taskSpaceId ??
      request.boardSpaceId;

    if (!spaceId) {
      throw new BadRequestException(
        'A spaceId is required to verify permissions for this action.',
      );
    }

    const membership = await this.prisma.membership.findUnique({
      where: { userId_spaceId: { userId, spaceId } },
      select: {
        role: {
          select: {
            name: true,
            permissions: {
              select: {
                permission: {
                  select: { action: true, resource: true },
                },
              },
            },
          },
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this space.');
    }

    const roleName = membership.role.name;
    const dbPermissions = membership.role.permissions.map(
      (entry) => `${entry.permission.action}:${entry.permission.resource}`,
    );
    const granted = new Set(resolveRolePermissions(roleName, dbPermissions));

    const missing = required.filter(([action, resource]) => !granted.has(`${action}:${resource}`));

    if (missing.length > 0) {
      const missingStr = missing.map(([a, r]) => `${a}:${r}`).join(', ');
      throw new ForbiddenException(
        `You do not have the required permissions: ${missingStr}`,
      );
    }

    return true;
  }
}
