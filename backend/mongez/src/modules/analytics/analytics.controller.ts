import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { SpaceAccessService } from '../../common/services/space-access.service';
import { AnalyticsService } from './analytics.service';
import { MessagingAnalyticsService } from '../messaging/analytics/messaging-analytics.service';

interface AnalyticsQueryScope {
  departmentId?: string;
  boardId?: string;
  userId?: string;
}

@ApiTags('Analytics')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller()
export class AnalyticsController {
  constructor(
    private readonly analytics: AnalyticsService,
    private readonly messagingAnalytics: MessagingAnalyticsService,
    private readonly spaceAccess: SpaceAccessService,
  ) {}

  @Get('analytics/overview')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Project health score + key KPIs' })
  async getOverview(
    @Req() req: any,
    @Query('spaceId') spaceId: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const scope = await this.resolveScope(req.user.userId, spaceId, { departmentId, boardId, userId });
    return this.analytics.getOverview(spaceId, scope, this.toPeriod(period, from, to));
  }

  @Get('analytics/executive')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Executive summary metrics' })
  async getExecutiveMetrics(
    @Req() req: any,
    @Query('spaceId') spaceId: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
  ) {
    const scope = await this.resolveScope(req.user.userId, spaceId, { departmentId, boardId });
    return this.analytics.getExecutiveMetrics(spaceId, scope);
  }

  @Get('analytics/tasks')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Task velocity & completion rate' })
  async getTaskMetrics(
    @Req() req: any,
    @Query('spaceId') spaceId: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('groupBy') groupBy?: string,
  ) {
    const scope = await this.resolveScope(req.user.userId, spaceId, { departmentId, boardId, userId });
    return this.analytics.getTaskMetrics(
      spaceId,
      this.toPeriod(period, from, to),
      groupBy,
      scope,
    );
  }

  @Get('analytics/team')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Per-member performance' })
  async getTeamMetrics(
    @Req() req: any,
    @Query('spaceId') spaceId: string,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('role') role?: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
  ) {
    const scope = await this.resolveScope(req.user.userId, spaceId, { departmentId, boardId, userId });
    return this.analytics.getTeamMetrics(
      spaceId,
      this.toPeriod(period, from, to),
      role,
      scope,
    );
  }

  @Get('analytics/workflows')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Workflow analytics' })
  async getWorkflowAnalytics(
    @Req() req: any,
    @Query('spaceId') spaceId: string,
    @Query('period') period: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
  ) {
    const scope = await this.resolveScope(req.user.userId, spaceId, { departmentId, boardId });
    return this.analytics.getWorkflowAnalytics(spaceId, this.toPeriod(period), scope);
  }

  @Get('analytics/approvals')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Approval SLA metrics' })
  async getApprovalMetrics(
    @Req() req: any,
    @Query('spaceId') spaceId: string,
    @Query('period') period: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
  ) {
    const scope = await this.resolveScope(req.user.userId, spaceId, { departmentId, boardId });
    return this.analytics.getApprovalMetrics(spaceId, this.toPeriod(period), scope);
  }

  @Get('analytics/flow')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Cumulative flow diagram data' })
  async getFlowMetrics(
    @Req() req: any,
    @Query('spaceId') spaceId: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const scope = await this.resolveScope(req.user.userId, spaceId, { departmentId, boardId, userId });
    return this.analytics.getFlowMetrics(spaceId, this.toPeriod(period, from, to), scope);
  }

  @Get('analytics/performers')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Top performers based on completed tasks' })
  async getTopPerformers(
    @Req() req: any,
    @Query('spaceId') spaceId: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const scope = await this.resolveScope(req.user.userId, spaceId, { departmentId, boardId, userId });
    return this.analytics.getTopPerformers(spaceId, this.toPeriod(period, from, to), scope);
  }

  @Get('analytics/insights')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'AI generated insights text for dashboard' })
  async getAiInsights(
    @Req() req: any,
    @Query('spaceId') spaceId: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
  ) {
    const scope = await this.resolveScope(req.user.userId, spaceId, { departmentId, boardId, userId });
    return this.analytics.getDashboardAiInsights(spaceId, scope);
  }

  @Get('analytics/ai')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'AI usage and cost estimation' })
  async getAiMetrics(
    @Query('spaceId') spaceId: string,
    @Query('period') period: string,
  ) {
    return this.analytics.getAiMetrics(spaceId, this.toPeriod(period));
  }

  @Get('analytics/export')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Export raw task data (CSV-able rows) asynchronously' })
  async exportData(@Req() req: any, @Query('spaceId') spaceId: string) {
    const userId = req.user?.id || req.user?.sub;
    return this.analytics.queueExportData(spaceId, userId);
  }

  @Get('analytics/adoption')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'User adoption insights and telemetry' })
  async getAdoptionInsights(@Query('spaceId') spaceId: string) {
    return this.analytics.getAdoptionInsights(spaceId);
  }


  @Get('analytics/messaging/funnel')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Messaging funnel metrics (SENT→DELIVERED→OPENED→ACTED_UPON)' })
  async getMessagingFunnel(
    @Query('spaceId') spaceId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('eventType') eventType?: string,
  ) {
    const fromDate = from ? new Date(from) : undefined;
    const toDate = to ? new Date(to) : undefined;
    return this.messagingAnalytics.getFunnelMetrics(spaceId, {
      from: fromDate,
      to: toDate,
      eventType,
    });
  }

  private async resolveScope(
    userId: string,
    spaceId: string,
    scope: AnalyticsQueryScope,
  ): Promise<AnalyticsQueryScope> {
    if (!spaceId || !userId) {
      return scope;
    }

    const departmentId = await this.spaceAccess.resolveAnalyticsDepartmentScope(
      userId,
      spaceId,
      scope.departmentId,
    );

    return {
      ...scope,
      departmentId,
    };
  }

  private toPeriod(period?: string, fromParam?: string, toParam?: string) {
    const to = new Date();
    if (period === 'custom' && fromParam && toParam) {
      const from = new Date(fromParam);
      const customTo = new Date(toParam);
      customTo.setHours(23, 59, 59, 999);
      return { from, to: customTo };
    }

    const from = new Date();
    switch (period) {
      case 'week':
        from.setDate(from.getDate() - 7);
        break;
      case 'quarter':
        from.setMonth(from.getMonth() - 3);
        break;
      case 'year':
        from.setFullYear(from.getFullYear() - 1);
        break;
      case 'month':
      default:
        from.setMonth(from.getMonth() - 1);
        break;
    }
    return { from, to };
  }
}
