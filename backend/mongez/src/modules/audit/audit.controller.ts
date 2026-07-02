import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AuditService } from './audit.service';

@ApiTags('Audit')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller()
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('spaces/:spaceId/audit-logs')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(['read', 'audit'])
  @ApiOperation({ summary: 'List audit logs for a space (admin only)' })
  async listForSpace(
    @Param('spaceId') spaceId: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.auditService.findBySpace(spaceId, {
      action,
      entityType,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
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