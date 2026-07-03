import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CacheService } from '../../infrastructure/cache/cache.service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES, JOB_NAMES } from '../../infrastructure/queue/queue.constants';
import { TraceContextService } from '../../infrastructure/logging/trace-context.service';
import {
  SpaceRepository,
  DepartmentRepository,
  MembershipRepository,
  InvitationRepository,
} from './repositories/spaces.repositories';
import { CreateSpaceDto } from './dto/create-space.dto';
import { UpdateSpaceDto } from './dto/update-space.dto';
import { CreateDepartmentDto, UpdateDepartmentDto } from './dto/department.dto';
import { InviteMemberDto, UpdateMemberRoleDto } from './dto/membership.dto';
import { TransferOwnershipDto } from './dto/transfer-ownership.dto';
import { paginate } from '../../shared/dto/pagination.dto';
import {
  assertDepartmentAccess,
  isHeadRole,
  isSpaceWideRole,
} from '../../common/utils/department-scope.util';
import { resolveRolePermissions } from '../../common/permissions/role-permissions.registry';
import {
  assertCanChangeMemberRole,
  assertCanInviteWithRole,
} from '../../common/permissions/role-change.policy';
import { SpaceAccessService } from '../../common/services/space-access.service';

@Injectable()
export class SpacesService {
  private readonly CACHE_PREFIX = 'space';
  private readonly CACHE_TTL = 180;
  private readonly logger = new Logger(SpacesService.name);

  constructor(
    private readonly spaceRepo: SpaceRepository,
    private readonly deptRepo: DepartmentRepository,
    private readonly memberRepo: MembershipRepository,
    private readonly invitationRepo: InvitationRepository,
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    @InjectQueue(QUEUE_NAMES.WORKSPACE_EXPORT) private readonly workspaceExportQueue: Queue,
    @InjectQueue(QUEUE_NAMES.EMAILS) private readonly emailsQueue: Queue,
    private readonly traceContext: TraceContextService,
    private readonly spaceAccess: SpaceAccessService,
  ) {}

  // ─── Spaces ────────────────────────────────────────────────

  async getById(id: string) {
    return this.cache.getOrSet(
      `${this.CACHE_PREFIX}:${id}`,
      async () => {
        const space = await this.spaceRepo.findById(id);
        if (!space) throw new NotFoundException('Space not found');
        return space;
      },
      this.CACHE_TTL,
    );
  }

  async getAll(userId: string, page: number, limit: number) {
    const { data, total } = await this.spaceRepo.findAllForUser(userId, page, limit);
    return paginate(data, total, page, limit);
  }

  async create(dto: CreateSpaceDto, userId: string) {
    // Enforce subscription limit
    const subscription = await this.prisma.subscription.findFirst({ where: { userId } });
    const tier = subscription?.tier || 'FREE';
    const plan = await this.prisma.subscriptionPlan.findFirst({
      where: { name: tier },
    });
    if (plan) {
      const ownedCount = await this.prisma.membership.count({
        where: { userId, role: { name: 'OWNER' } },
      });
      if (plan.maxSpaces !== -1 && ownedCount >= plan.maxSpaces) {
        throw new ForbiddenException(
          `Your plan allows a maximum of ${plan.maxSpaces} spaces. Please upgrade.`,
        );
      }
    }

    const space = await this.spaceRepo.create(dto, userId);
    await this.cache.invalidateEntityType(this.CACHE_PREFIX);
    return space;
  }

  // async update(id: string, dto: UpdateSpaceDto) {
  //   const space = await this.spaceRepo.update(id, dto);
  //   await this.cache.invalidateEntity(this.CACHE_PREFIX, id);
  //   await this.invalidateDependentCaches(id);
  //   return space;
  // }

  async update(id: string, dto: UpdateSpaceDto) {
    const existing = await this.spaceRepo.findById(id);
  
    if (!existing) {
      throw new NotFoundException('Space not found');
    }
  
    const space = await this.spaceRepo.update(id, dto);
    await this.cache.invalidateEntity(this.CACHE_PREFIX, id);
    return space;
  }

  // async delete(id: string) {
  //   await this.spaceRepo.delete(id);
  //   await this.cache.invalidateEntity(this.CACHE_PREFIX, id);
  //   await this.invalidateDependentCaches(id);
  // }

  async delete(id: string) {
  const existing = await this.spaceRepo.findById(id);

  if (!existing) {
    throw new NotFoundException('Space not found');
  }

  await this.spaceRepo.delete(id);
  await this.cache.invalidateEntity(this.CACHE_PREFIX, id);
}

  async getStats(spaceId: string, userId?: string) {
    let departmentId: string | undefined;

    if (userId) {
      departmentId = await this.spaceAccess.resolveAnalyticsDepartmentScope(userId, spaceId);
    }

    return this.spaceRepo.getStats(spaceId, departmentId);
  }


  // ─── Departments ───────────────────────────────────────────

  async getDepartments(spaceId: string, userId?: string) {
    const departments = await this.deptRepo.findBySpace(spaceId);

    if (!userId) {
      return departments;
    }

    const membership = await this.prisma.membership.findUnique({
      where: { userId_spaceId: { userId, spaceId } },
      select: {
        departmentId: true,
        role: { select: { name: true } },
      },
    });

    if (!membership || !isHeadRole(membership.role.name) || !membership.departmentId) {
      return departments;
    }

    return departments.filter((department) => department.id === membership.departmentId);
  }

  async createDepartment(spaceId: string, dto: CreateDepartmentDto) {
    return this.deptRepo.create(spaceId, dto);
  }

  // async updateDepartment(id: string, dto: UpdateDepartmentDto) {
  //   return this.deptRepo.update(id, dto);
  // }

  
  async updateDepartment(id: string, dto: UpdateDepartmentDto, userId?: string) {
    const department = await this.deptRepo.findById(id);

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    if (userId) {
      const membership = await this.prisma.membership.findUnique({
        where: { userId_spaceId: { userId, spaceId: department.spaceId } },
        select: {
          departmentId: true,
          role: { select: { name: true } },
        },
      });

      if (!membership) {
        throw new ForbiddenException('You are not a member of this space.');
      }

      assertDepartmentAccess(membership.role.name, membership.departmentId, id);
    }

    return this.deptRepo.update(id, dto);
  }

  async deleteDepartment(id: string) {
    return this.deptRepo.delete(id); // throws if boards exist
  }

  // ─── Members ───────────────────────────────────────────────

  async getMembers(spaceId: string, userId?: string) {
    const members = await this.memberRepo.findBySpace(spaceId);

    if (!userId) {
      return members;
    }

    const membership = await this.prisma.membership.findUnique({
      where: { userId_spaceId: { userId, spaceId } },
      select: {
        departmentId: true,
        role: { select: { name: true } },
      },
    });

    if (!membership || !isHeadRole(membership.role.name) || !membership.departmentId) {
      return members;
    }

    return members.filter((member) => member.departmentId === membership.departmentId);
  }

  async getMyCapabilities(spaceId: string, userId: string) {
    const membership = await this.prisma.membership.findUnique({
      where: { userId_spaceId: { userId, spaceId } },
      select: {
        departmentId: true,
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
      throw new NotFoundException('You are not a member of this space.');
    }

    const role = membership.role.name.toUpperCase();
    const dbPermissions = membership.role.permissions.map(
      (entry) => `${entry.permission.action}:${entry.permission.resource}`,
    );

    const permissions = resolveRolePermissions(role, dbPermissions);
    const has = (action: string, resource: string) =>
      role === 'OWNER' || permissions.includes(`${action}:${resource}`);

    const isHead = role === 'HEAD';
    const scopedDepartmentId = membership.departmentId;
    const canManageBoards =
      has('manage', 'board') || has('create', 'board') || has('delete', 'board');
    const canManageDepartmentStructure =
      isHead && Boolean(scopedDepartmentId)
        ? has('create', 'board') || has('update', 'board') || has('delete', 'board')
        : canManageBoards;

    return {
      role,
      departmentId: membership.departmentId,
      permissions,
      flags: {
        isOwner: role === 'OWNER',
        isAdmin: role === 'ADMIN' || role === 'OWNER',
        isHead,
        isViewer: role === 'VIEWER',
        scopedDepartmentId,
        canManageMembers: has('manage', 'member'),
        canManageDepartmentMembers: isHead ? has('manage', 'member') : has('manage', 'member'),
        canDeleteSpace: has('delete', 'space'),
        canUpdateSpace: has('update', 'space') || has('manage', 'space'),
        canManageBilling: role === 'OWNER' || role === 'ADMIN',
        canManageIntegrations: role === 'OWNER' || role === 'ADMIN',
        canReadAudit: has('read', 'audit'),
        canManageWorkflows: has('manage', 'workflow'),
        canCreateTask: has('create', 'task'),
        canUpdateTask: has('update', 'task'),
        canDeleteTask: has('delete', 'task'),
        canManageBoards,
        canManageDepartmentStructure,
        canCreateDepartment: !isHead && canManageBoards,
        canDeleteDepartment: !isHead && (has('delete', 'board') || has('manage', 'board')),
        canExportWorkspace: role === 'OWNER' || role === 'ADMIN',
        canAccessTrash: canManageBoards || (isHead && Boolean(scopedDepartmentId)),
      },
    };
  }

  // async changeRole(spaceId: string, targetUserId: string, dto: UpdateMemberRoleDto, requesterId: string) {
  //   if (targetUserId === requesterId && dto.role !== 'OWNER') {
  //     throw new ForbiddenException('Owners cannot demote themselves. Please transfer ownership first.');
  //   }
  //   const result = await this.memberRepo.changeRole(targetUserId, spaceId, dto.role);
  //   await this.cache.del(`membership:${targetUserId}:${spaceId}`).catch(() => {});
  //   return result;
  // }

  async changeRole(
    spaceId: string,
    targetUserId: string,
    dto: UpdateMemberRoleDto,
    requesterId?: string,
  ) {
    const membership = await this.prisma.membership.findFirst({
      where: {
        userId: targetUserId,
        spaceId,
      },
      include: {
        role: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!membership) {
      throw new NotFoundException('Membership not found');
    }

    if (membership.role.name === 'OWNER') {
      throw new ForbiddenException('The owner role cannot be changed.');
    }

    const nextRole = dto.role.toUpperCase();

    let nextDepartmentId: string | null | undefined;
    if (nextRole === 'HEAD') {
      nextDepartmentId = dto.departmentId;
    } else if (membership.role.name === 'HEAD') {
      nextDepartmentId = null;
    } else if (dto.departmentId !== undefined) {
      nextDepartmentId = dto.departmentId;
    }

    if (requesterId) {
      const requester = await this.prisma.membership.findFirst({
        where: { userId: requesterId, spaceId },
        include: { role: { select: { name: true } } },
      });

      if (!requester) {
        throw new NotFoundException('Requester membership not found');
      }

      assertCanChangeMemberRole({
        requesterRole: requester.role.name,
        requesterDepartmentId: requester.departmentId,
        targetRole: membership.role.name,
        targetDepartmentId: membership.departmentId,
        nextRole,
        nextDepartmentId,
      });
    }

    return this.memberRepo.changeRole(
      targetUserId,
      spaceId,
      nextRole,
      nextDepartmentId,
    );
  }

  // async removeMember(spaceId: string, targetUserId: string, requesterId: string) {
  //   if (targetUserId === requesterId) {
  //     throw new ForbiddenException('Use the leave endpoint to leave a space');
  //   }
  //   const result = await this.memberRepo.remove(targetUserId, spaceId);
  //   await this.cache.del(`membership:${targetUserId}:${spaceId}`).catch(() => {});
  //   return result;
  // }

  async removeMember(spaceId: string, targetUserId: string, requesterId: string) {
  // Step 1: prevent self-removal
  if (targetUserId === requesterId) {
    throw new ForbiddenException('Use the leave endpoint to leave a space');
  }

  // Step 2: get requester membership + role
  const requester = await this.prisma.membership.findFirst({
    where: { userId: requesterId, spaceId },
    include: { role: { select: { name: true } } },
  });

  // Step 3: make sure requester is actually a member
  if (!requester) {
    throw new NotFoundException('Requester membership not found');
  }

  // Step 4: get target membership + role
  const target = await this.prisma.membership.findFirst({
    where: { userId: targetUserId, spaceId },
    include: { role: { select: { name: true } } },
  });

  // Step 5: make sure target is actually a member
  if (!target) {
    throw new NotFoundException('Member not found');
  }

  // Step 6: ADMIN cannot remove ADMIN or OWNER
  if (
    requester.role.name === 'ADMIN' &&
    ['ADMIN', 'OWNER'].includes(target.role.name)
  ) {
    throw new ForbiddenException('Admins can only remove regular members');
  }

  // Step 6b: HEAD can only remove members in their department
  if (isHeadRole(requester.role.name)) {
    if (!requester.departmentId) {
      throw new ForbiddenException('Department head must be assigned to a department.');
    }

    if (target.departmentId !== requester.departmentId) {
      throw new ForbiddenException('You can only remove members in your department.');
    }

    if (['ADMIN', 'OWNER', 'HEAD'].includes(target.role.name)) {
      throw new ForbiddenException('Department heads can only remove members or viewers.');
    }
  }

  // Step 7: pass target membership directly to repo to avoid double DB call
  return this.memberRepo.removeWithMembership(target, spaceId);
}

  async leaveSpace(spaceId: string, userId: string) {
    const result = await this.memberRepo.remove(userId, spaceId);
    await this.cache.del(`membership:${userId}:${spaceId}`).catch(() => {});
    return result;
  }

  // ─── Invitations ───────────────────────────────────────────

  async getPendingInvitations(spaceId: string, userId?: string) {
    const invitations = await this.invitationRepo.findPendingBySpace(spaceId);

    if (!userId) {
      return invitations;
    }

    const membership = await this.prisma.membership.findUnique({
      where: { userId_spaceId: { userId, spaceId } },
      select: {
        departmentId: true,
        role: { select: { name: true } },
      },
    });

    if (!membership || !isHeadRole(membership.role.name) || !membership.departmentId) {
      return invitations;
    }

    return invitations.filter(
      (invitation) => invitation.departmentId === membership.departmentId,
    );
  }

  async inviteMember(spaceId: string, dto: InviteMemberDto, requesterId?: string) {
    const email = dto.email.trim().toLowerCase();
    const role = (dto.role ?? 'MEMBER').toUpperCase();
    let departmentId = dto.departmentId;

    const requester = requesterId
      ? await this.prisma.membership.findFirst({
          where: { userId: requesterId, spaceId },
          include: { role: { select: { name: true } } },
        })
      : null;

    const requesterRole = requester?.role.name?.toUpperCase();

    if (!requesterRole) {
      throw new ForbiddenException('You must be a workspace member to invite others.');
    }

    assertCanInviteWithRole(requesterRole, role);

    if (isHeadRole(requesterRole)) {
      if (!requester?.departmentId) {
        throw new ForbiddenException('Department head must be assigned to a department.');
      }

      departmentId = requester.departmentId;
    } else if (role === 'HEAD' && !departmentId) {
      throw new ForbiddenException('A department is required when inviting a department head.');
    }

    if (departmentId) {
      const department = await this.prisma.department.findFirst({
        where: { id: departmentId, spaceId },
        select: { id: true },
      });

      if (!department) {
        throw new NotFoundException('Department not found in this workspace.');
      }

      if (requesterRole === 'HEAD' && departmentId !== requester?.departmentId) {
        throw new ForbiddenException('You can only invite members to your department.');
      }
    }

    // Check if user is already a member
    const existingMember = await this.prisma.user.findFirst({
      where: {
        email,
        memberships: { some: { spaceId } },
      },
    });

    if (existingMember) {
      throw new ConflictException('This user is already a member of the space');
    }

    const pending = await this.prisma.invitation.findFirst({
      where: {
        email,
        spaceId,
        accepted: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (pending) {
      throw new ConflictException('A pending invitation already exists for this email');
    }

    const invitation = await this.invitationRepo.create(spaceId, email, role, departmentId);

    await this.emailsQueue.add(JOB_NAMES.SEND_EMAIL, {
      type: 'invitation',
      payload: {
        to: email,
        token: invitation.token,
        spaceId,
      },
    });

    return invitation;
  }

  async cancelInvitation(inviteId: string, requesterId?: string, spaceId?: string) {
    if (requesterId && spaceId) {
      const [requester, invitation] = await Promise.all([
        this.prisma.membership.findFirst({
          where: { userId: requesterId, spaceId },
          include: { role: { select: { name: true } } },
        }),
        this.prisma.invitation.findUnique({ where: { id: inviteId } }),
      ]);

      if (!invitation) {
        throw new NotFoundException('Invitation not found');
      }

      if (isHeadRole(requester?.role.name)) {
        if (!requester?.departmentId || invitation.departmentId !== requester.departmentId) {
          throw new ForbiddenException('You can only cancel invitations for your department.');
        }
      }
    }

    return this.invitationRepo.delete(inviteId);
  }

  async getInvitationDetails(token: string) {
    const invitation = await this.invitationRepo.findByToken(token);
    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.accepted) throw new ConflictException('Invitation already accepted');
    if (invitation.expiresAt < new Date()) {
      throw new ConflictException('Invitation has expired');
    }

    const space = await this.prisma.space.findUnique({
      where: { id: invitation.spaceId },
      select: { name: true },
    });

    return {
      email: invitation.email,
      role: invitation.role,
      departmentId: invitation.departmentId,
      expiresAt: invitation.expiresAt,
      spaceName: space?.name || 'Mongez Workspace',
    };
  }

  async acceptInvitation(token: string, userId: string) {
    const invitation = await this.invitationRepo.findByToken(token);

    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.accepted) throw new ConflictException('Invitation already accepted');
    if (invitation.expiresAt < new Date()) {
      throw new ConflictException('Invitation has expired');
    }

    // Verify user email matches invitation
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (user?.email !== invitation.email) {
      throw new ForbiddenException('This invitation was sent to a different email address');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const role = await tx.role.upsert({
        where: { name: invitation.role },
        update: {},
        create: { name: invitation.role, description: `${invitation.role} role` }
      });

      await tx.membership.create({
        data: {
          userId,
          spaceId: invitation.spaceId,
          roleId: role.id,
          departmentId: invitation.departmentId,
        },
      });

      await tx.invitation.update({ where: { token }, data: { accepted: true } });
      return { message: 'Successfully joined the space', spaceId: invitation.spaceId };
    });

    await this.cache.del(`membership:${userId}:${invitation.spaceId}`).catch(() => {});
    return result;
  }

  async requestExport(spaceId: string, userId: string) {
    const membership = await this.prisma.membership.findUnique({
      where: { userId_spaceId: { userId, spaceId } },
      include: { role: { select: { name: true } } },
    });

    if (!membership || !['OWNER', 'ADMIN'].includes(membership.role.name)) {
      throw new ForbiddenException('Only workspace owners and admins can export workspace data.');
    }

    const space = await this.prisma.space.findUnique({ where: { id: spaceId } });
    if (!space) throw new NotFoundException('Space not found');

    await this.workspaceExportQueue.add('workspace-export', {
      spaceId,
      userId,
      correlationId: this.traceContext.correlationId,
    });
    return {
      message: 'Workspace export started in the background. You will receive a notification when it is complete.',
    };
  }

  async transferOwnership(spaceId: string, ownerUserId: string, dto: TransferOwnershipDto) {
    if (ownerUserId === dto.targetUserId) {
      throw new ForbiddenException('You cannot transfer ownership to yourself.');
    }

    const [ownerMembership, targetMembership] = await Promise.all([
      this.prisma.membership.findUnique({
        where: { userId_spaceId: { userId: ownerUserId, spaceId } },
        include: { role: { select: { name: true } } },
      }),
      this.prisma.membership.findUnique({
        where: { userId_spaceId: { userId: dto.targetUserId, spaceId } },
        include: {
          role: { select: { name: true } },
          user: { select: { name: true, email: true } },
        },
      }),
    ]);

    if (!ownerMembership || ownerMembership.role.name !== 'OWNER') {
      throw new ForbiddenException('Only the workspace owner can transfer ownership.');
    }

    if (!targetMembership) {
      throw new NotFoundException('Target member not found in this workspace.');
    }

    if (targetMembership.role.name === 'OWNER') {
      throw new ConflictException('This member is already the workspace owner.');
    }

    const [ownerRole, adminRole] = await Promise.all([
      this.prisma.role.findUnique({ where: { name: 'OWNER' } }),
      this.prisma.role.findUnique({ where: { name: 'ADMIN' } }),
    ]);

    if (!ownerRole || !adminRole) {
      throw new NotFoundException('Required roles are not configured.');
    }

    await this.prisma.$transaction([
      this.prisma.membership.update({
        where: { userId_spaceId: { userId: dto.targetUserId, spaceId } },
        data: { roleId: ownerRole.id, departmentId: null },
      }),
      this.prisma.membership.update({
        where: { userId_spaceId: { userId: ownerUserId, spaceId } },
        data: { roleId: adminRole.id, departmentId: null },
      }),
    ]);

    await Promise.all([
      this.cache.del(`membership:${ownerUserId}:${spaceId}`).catch(() => {}),
      this.cache.del(`membership:${dto.targetUserId}:${spaceId}`).catch(() => {}),
    ]);

    return {
      message: 'Ownership transferred successfully.',
      newOwner: {
        userId: dto.targetUserId,
        name: targetMembership.user?.name,
        email: targetMembership.user?.email,
      },
    };
  }

  private async invalidateDependentCaches(spaceId: string) {
    try {
      const boards = await this.prisma.board.findMany({
        where: { department: { spaceId } },
        select: { id: true },
      });
      for (const board of boards) {
        await this.cache.invalidateEntity('board', board.id);
      }
    } catch (err: any) {
      this.logger.error(`Failed to invalidate dependent caches for space ${spaceId}: ${err.message}`);
    }
  }
}