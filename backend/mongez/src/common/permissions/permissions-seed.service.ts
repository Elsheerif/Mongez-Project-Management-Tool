import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import {
  CANONICAL_PERMISSIONS,
  CANONICAL_ROLES,
  ROLE_PERMISSION_MATRIX,
} from './role-permissions.registry';

@Injectable()
export class PermissionsSeedService implements OnModuleInit {
  private readonly logger = new Logger(PermissionsSeedService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit(): Promise<void> {
    if (process.env.APP_MODE === 'worker') {
      return;
    }

    if (process.env.SKIP_PERMISSIONS_SEED === 'true') {
      this.logger.log('Skipping permissions seed (SKIP_PERMISSIONS_SEED=true).');
      return;
    }

    try {
      await this.seedPermissions();
      this.logger.log('Canonical permissions and role mappings are up to date.');
    } catch (error) {
      this.logger.error('Failed to seed permissions on boot', error as Error);
    }
  }

  async seedPermissions(): Promise<void> {
    const permMap = new Map<string, string>();

    for (const [action, resource, description] of CANONICAL_PERMISSIONS) {
      const permission = await this.prisma.permission.upsert({
        where: { action_resource: { action, resource } },
        update: { description },
        create: { action, resource, description },
      });
      permMap.set(`${action}:${resource}`, permission.id);
    }

    const roleMap = new Map<string, string>();

    for (const role of CANONICAL_ROLES) {
      const record = await this.prisma.role.upsert({
        where: { name: role.name },
        update: { description: role.description },
        create: role,
      });
      roleMap.set(record.name, record.id);
    }

    for (const [roleName, permissions] of Object.entries(ROLE_PERMISSION_MATRIX)) {
      const roleId = roleMap.get(roleName);
      if (!roleId) {
        continue;
      }

      for (const [action, resource] of permissions) {
        const permissionId = permMap.get(`${action}:${resource}`);
        if (!permissionId) {
          continue;
        }

        await this.prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId, permissionId } },
          update: {},
          create: { roleId, permissionId },
        });
      }
    }
  }
}
