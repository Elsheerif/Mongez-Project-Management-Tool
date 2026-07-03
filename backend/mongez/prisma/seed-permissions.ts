/**
 * Permissions Seed Script
 *
 * Seeds the canonical set of roles and permissions into the database.
 * Safe to run multiple times — uses upsert everywhere.
 *
 * Run: npx ts-node -r tsconfig-paths/register prisma/seed-permissions.ts
 * Or:  npm run seed:permissions
 */
import { PrismaClient } from '@prisma/client';
import {
  CANONICAL_PERMISSIONS,
  CANONICAL_ROLES,
  ROLE_PERMISSION_MATRIX,
} from '../src/common/permissions/role-permissions.registry';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding permissions and roles...');

  const permMap = new Map<string, string>();

  for (const [action, resource, description] of CANONICAL_PERMISSIONS) {
    const perm = await prisma.permission.upsert({
      where: { action_resource: { action, resource } },
      update: { description },
      create: { action, resource, description },
    });
    permMap.set(`${action}:${resource}`, perm.id);
    console.log(`  ✓ Permission: ${action}:${resource}`);
  }

  const roleMap = new Map<string, string>();

  for (const role of CANONICAL_ROLES) {
    const r = await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
    roleMap.set(r.name, r.id);
    console.log(`  ✓ Role: ${r.name}`);
  }

  for (const [roleName, perms] of Object.entries(ROLE_PERMISSION_MATRIX)) {
    const roleId = roleMap.get(roleName);
    if (!roleId) continue;

    for (const [action, resource] of perms) {
      const permId = permMap.get(`${action}:${resource}`);
      if (!permId) {
        console.warn(`  ⚠ Permission ${action}:${resource} not found for role ${roleName}`);
        continue;
      }

      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId: permId } },
        update: {},
        create: { roleId, permissionId: permId },
      });
    }
    console.log(`  ✓ Assigned ${perms.length} permissions to role: ${roleName}`);
  }

  console.log('\n✅ Permissions seed complete!');
  console.log(`   ${CANONICAL_PERMISSIONS.length} permissions`);
  console.log(`   ${CANONICAL_ROLES.length} roles`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
