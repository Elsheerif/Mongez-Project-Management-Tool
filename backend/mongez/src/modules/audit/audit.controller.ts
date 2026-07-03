import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { SpaceMemberGuard } from '../spaces/guards/space-member.guard';
import { AuditService } from './audit.service';
import { SpaceAccessService } from '../../common/services/space-access.service';

@ApiTags('Audit')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller()
export class AuditController {
  constructor(
    private readonly auditService: AuditService,
    private readonly spaceAccess: SpaceAccessService,
  ) {}

  @Get('spaces/:spaceId/audit-logs')
  @UseGuards(SpaceMemberGuard, PermissionsGuard)
  @RequirePermissions(['read', 'audit'])
  @ApiOperation({ summary: 'List audit logs for a space (admin only)' })
  async listForSpace(
    @Req() req: any,
    @Param('spaceId') spaceId: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Query('dateRange') dateRange?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const departmentId = await this.spaceAccess.resolveAnalyticsDepartmentScope(
      req.user.userId,
      spaceId,
    );

    return this.auditService.findBySpace(spaceId, {
      action,
      entityType,
      dateRange,
      search,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : pageSize ? Number(pageSize) : undefined,
      departmentId,
    });
  }

  @Get('audit-logs/me')
  @ApiOperation({ summary: "Current user's own activity" })
  async listMine(
    @Req() req: any,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Query('dateRange') dateRange?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.auditService.findByUser(req.user.userId, {
      action,
      entityType,
      dateRange,
      search,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get('audit-logs/:id')
  @ApiOperation({ summary: 'Get a single audit log entry (own)' })
  async getOne(@Req() req: any, @Param('id') id: string) {
    return this.auditService.findByIdForUser(id, req.user.userId);
  }
}