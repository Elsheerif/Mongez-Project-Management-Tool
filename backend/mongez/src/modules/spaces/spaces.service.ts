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
import { paginate } from '../../shared/dto/pagination.dto';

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

  async getStats(spaceId: string) {
    return this.spaceRepo.getStats(spaceId);
  }


  // ─── Departments ───────────────────────────────────────────

  async getDepartments(spaceId: string) {
    return this.deptRepo.findBySpace(spaceId);
  }

  async createDepartment(spaceId: string, dto: CreateDepartmentDto) {
    return this.deptRepo.create(spaceId, dto);
  }

  // async updateDepartment(id: string, dto: UpdateDepartmentDto) {
  //   return this.deptRepo.update(id, dto);
  // }

  
  async updateDepartment(id: string, dto: UpdateDepartmentDto) {
  const department = await this.deptRepo.findById(id);

  if (!department) {
    throw new NotFoundException('Department not found');
  }

  return this.deptRepo.update(id, dto);
}

  async deleteDepartment(id: string) {
    return this.deptRepo.delete(id); // throws if boards exist
  }

  // ─── Members ───────────────────────────────────────────────

  async getMembers(spaceId: string) {
    return this.memberRepo.findBySpace(spaceId);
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

  // Company owner cannot be demoted or have their role changed
  if (membership.role.name === 'OWNER') {
    throw new ForbiddenException(
      'The owner role cannot be changed.',
    );
  }

  return this.memberRepo.changeRole(
    targetUserId,
    spaceId,
    dto.role,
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

  // Step 7: pass target membership directly to repo to avoid double DB call
  return this.memberRepo.removeWithMembership(target, spaceId);
}

  async leaveSpace(spaceId: string, userId: string) {
    const result = await this.memberRepo.remove(userId, spaceId);
    await this.cache.del(`membership:${userId}:${spaceId}`).catch(() => {});
    return result;
  }

  // ─── Invitations ───────────────────────────────────────────

  async getPendingInvitations(spaceId: string) {
    return this.invitationRepo.findPendingBySpace(spaceId);
  }

  async inviteMember(spaceId: string, dto: InviteMemberDto) {
  const email = dto.email.trim().toLowerCase();
  const role = (dto.role ?? 'MEMBER').toUpperCase();

  const allowedRoles = ['OWNER', 'ADMIN', 'MEMBER'];
  if (!allowedRoles.includes(role)) {
    throw new ForbiddenException('Invalid role');
  }

  // Check if user is already a member
  const existingMember = await this.prisma.user.findFirst({
    where: {
      email,
      memberships: { some: { spaceId } },
    },
  });

  if (existingMember) {
    throw new ConflictException(
      'This user is already a member of the space',
    );
  }

  // Check if there's already a pending invitation
  const pending = await this.prisma.invitation.findFirst({
    where: {
      email,
      spaceId,
      accepted: false,
      expiresAt: { gt: new Date() },
    },
  });

  if (pending) {
    throw new ConflictException(
      'A pending invitation already exists for this email',
    );
  }

  const invitation = await this.invitationRepo.create(
    spaceId,
    email,
    role,
  );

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

  async cancelInvitation(inviteId: string) {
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
        data: { userId, spaceId: invitation.spaceId, roleId: role.id },
      });

      await tx.invitation.update({ where: { token }, data: { accepted: true } });
      return { message: 'Successfully joined the space', spaceId: invitation.spaceId };
    });

    await this.cache.del(`membership:${userId}:${invitation.spaceId}`).catch(() => {});
    return result;
  }

  async requestExport(spaceId: string, userId: string) {
    const space = await this.prisma.space.findUnique({ where: { id: spaceId } });
    if (!space) throw new NotFoundException('Space not found');

    await this.workspaceExportQueue.add('workspace-export', {
      spaceId,
      userId,
      correlationId: this.traceContext.correlationId,
    });
    return { message: 'Workspace export started in the background. You will receive a notification when it is complete.' };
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