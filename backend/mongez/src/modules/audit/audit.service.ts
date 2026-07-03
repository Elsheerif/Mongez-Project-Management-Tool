import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES, JOB_NAMES } from '../../infrastructure/queue/queue.constants';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AuditLogInput } from './dto/audit-log-input.dto';
import { TraceContextService } from '../../infrastructure/logging/trace-context.service';
import { redactPrivateIp } from '../../common/security/ip-redaction.util';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectQueue(QUEUE_NAMES.ACTIVITY_LOG) private readonly auditQueue: Queue,
    private readonly prisma: PrismaService,
    private readonly traceContext: TraceContextService,
  ) {}

  /**
   * Fire-and-forget audit log entry. Never blocks the calling service.
   * Payload is validated lightly before queueing.
   */
  log(input: AuditLogInput): void {
    if (!input?.userId || !input?.action || !input?.entityType || !input?.entityId) {
      this.logger.warn(`Invalid audit input dropped: ${JSON.stringify(input)}`);
      return;
    }
    const payload = { ...input, correlationId: this.traceContext.correlationId };
    this.auditQueue.add(JOB_NAMES.LOG_ACTIVITY, payload, { removeOnComplete: 500 }).catch((err) => {
      this.logger.error(`Failed to enqueue audit log: ${err.message}`);
    });
  }

  /**
   * Persist the audit log entry. Called by the queue processor.
   */
  async record(input: AuditLogInput): Promise<void> {
    try {
      // Guard against FK violation: user may have been deleted before the queued job runs
      const userExists = await this.prisma.user.findUnique({
        where: { id: input.userId },
        select: { id: true },
      });
      if (!userExists) {
        this.logger.warn(`Skipping audit log for deleted user ${input.userId} (action: ${input.action})`);
        return;
      }

      await this.prisma.auditLog.create({
        data: {
          userId: input.userId,
          action: input.action,
          entityType: input.entityType,
          entityId: input.entityId,
          diff: (input.diff ?? undefined) as any,
          ipAddress: input.ipAddress,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to record audit log: ${(err as Error).message}`);
    }
  }

  /**
   * Persist user activity log. Called by the queue processor.
   */
  async recordUserActivity(data: any): Promise<void> {
    try {
      await this.prisma.userActivity.create({
        data: {
          userId: data.userId,
          action: data.action,
          feature: data.feature,
          spaceId: data.spaceId,
          metadata: data.metadata,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to record user activity: ${(err as Error).message}`);
    }
  }

  /**
   * Query audit logs for a space (ADMIN only). Space-scoped via entity lookups.
   */
  async findBySpace(
    spaceId: string,
    options: {
      action?: string;
      entityType?: string;
      dateRange?: string;
      search?: string;
      page?: number;
      limit?: number;
      departmentId?: string;
    },
  ) {
    const page = Math.max(1, options.page ?? 1);
    const limit = Math.min(Math.max(1, options.limit ?? 10), 200);
    const skip = (page - 1) * limit;

    const membershipWhere: { spaceId: string; departmentId?: string } = { spaceId };
    if (options.departmentId) {
      membershipWhere.departmentId = options.departmentId;
    }

    const memberIds = (
      await this.prisma.membership.findMany({
        where: membershipWhere,
        select: { userId: true },
      })
    ).map((m) => m.userId);

    if (!memberIds.length) {
      return {
        logs: [],
        meta: {
          total: 0,
          page,
          pageSize: limit,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    }

    const where = this.buildAuditWhere({ userIds: memberIds }, options);

    const [total, logs] = await this.prisma.$transaction([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
        orderBy: { timestamp: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

    return {
      logs: this.redactPrivateIps(logs),
      meta: {
        total,
        page,
        pageSize: limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  /**
   * Query audit logs for a specific user (their own activity).
   * Supports action/date-range/free-text filtering and paginated `{ logs, meta }`.
   */
  async findByUser(
    userId: string,
    options: {
      action?: string;
      entityType?: string;
      dateRange?: string;
      search?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const page = Math.max(1, options.page ?? 1);
    const limit = Math.min(Math.max(1, options.limit ?? 10), 200);
    const skip = (page - 1) * limit;

    const where = this.buildAuditWhere({ userId }, options);

    const [total, logs] = await this.prisma.$transaction([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
        orderBy: { timestamp: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const totalPages = total > 0 ? Math.ceil(total / limit) : 0;

    return {
      logs: this.redactPrivateIps(logs),
      meta: {
        total,
        page,
        pageSize: limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  /**
   * Fetch a single audit log entry the user is allowed to see (their own).
   */
  async findByIdForUser(id: string, userId: string) {
    const log = await this.prisma.auditLog.findFirst({
      where: { id, userId },
      include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
    });

    if (!log) {
      throw new NotFoundException('Audit log entry not found');
    }

    return this.redactPrivateIps([log])[0];
  }

  /**
   * Build a Prisma where-clause from the audit filter options.
   * `action` is matched case-insensitively as a substring so UI stems like
   * "create"/"update"/"delete"/"login" match stored actions such as
   * "task.created", "space.updated", "LOGIN_SUCCESS", etc.
   */
  private buildAuditWhere(
    base: { userId?: string; userIds?: string[] },
    options: { action?: string; entityType?: string; dateRange?: string; search?: string },
  ) {
    const where: any = {};

    if (base.userId) {
      where.userId = base.userId;
    }
    if (base.userIds) {
      where.userId = { in: base.userIds };
    }

    if (options.action && options.action !== 'all') {
      where.action = { contains: options.action, mode: 'insensitive' };
    }

    if (options.entityType) {
      where.entityType = options.entityType;
    }

    const since = this.resolveDateRangeStart(options.dateRange);
    if (since) {
      where.timestamp = { gte: since };
    }

    const search = options.search?.trim();
    if (search) {
      where.OR = [
        { action: { contains: search, mode: 'insensitive' } },
        { entityType: { contains: search, mode: 'insensitive' } },
        { entityId: { contains: search, mode: 'insensitive' } },
      ];
    }

    return where;
  }

  /**
   * Translate a UI date-range token ("24h", "7d", "30d", "90d") into a start date.
   * Returns null for "all"/"custom"/unknown so no time filter is applied.
   */
  private resolveDateRangeStart(dateRange?: string): Date | null {
    if (!dateRange || dateRange === 'all' || dateRange === 'custom') {
      return null;
    }

    const match = /^(\d+)([hdwm])$/.exec(dateRange.trim());
    if (!match) {
      return null;
    }

    const amount = Number(match[1]);
    if (!Number.isFinite(amount) || amount <= 0) {
      return null;
    }

    const unitMs: Record<string, number> = {
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
      w: 7 * 24 * 60 * 60 * 1000,
      m: 30 * 24 * 60 * 60 * 1000,
    };

    return new Date(Date.now() - amount * unitMs[match[2]]);
  }

  private redactPrivateIps<T extends { ipAddress?: string | null }>(logs: T[]): T[] {
    return logs.map((log) => ({
      ...log,
      ipAddress: redactPrivateIp(log.ipAddress),
    }));
  }
}
