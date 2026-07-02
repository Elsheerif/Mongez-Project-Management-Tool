import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AnalyticsService } from './analytics.service';
import { MessagingAnalyticsService } from '../messaging/analytics/messaging-analytics.service';

@ApiTags('Analytics')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller()
export class AnalyticsController {
  constructor(
    private readonly analytics: AnalyticsService,
    private readonly messagingAnalytics: MessagingAnalyticsService,
  ) {}

  @Get('analytics/overview')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Project health score + key KPIs' })
  async getOverview(
    @Query('spaceId') spaceId: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.analytics.getOverview(
      spaceId,
      { departmentId, boardId, userId },
      this.toPeriod(period, from, to),
    );
  }

  @Get('analytics/executive')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Executive summary metrics' })
  async getExecutiveMetrics(@Query('spaceId') spaceId: string) {
    return this.analytics.getExecutiveMetrics(spaceId);
  }

  @Get('analytics/tasks')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Task velocity & completion rate' })
  async getTaskMetrics(
    @Query('spaceId') spaceId: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('groupBy') groupBy?: string,
  ) {
    return this.analytics.getTaskMetrics(
      spaceId,
      this.toPeriod(period, from, to),
      groupBy,
      { departmentId, boardId, userId },
    );
  }

  @Get('analytics/team')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Per-member performance' })
  async getTeamMetrics(
    @Query('spaceId') spaceId: string,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('role') role?: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
  ) {
    return this.analytics.getTeamMetrics(
      spaceId,
      this.toPeriod(period, from, to),
      role,
      { departmentId, boardId, userId },
    );
  }

  @Get('analytics/workflows')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Workflow analytics' })
  async getWorkflowAnalytics(
    @Query('spaceId') spaceId: string,
    @Query('period') period: string,
  ) {
    return this.analytics.getWorkflowAnalytics(spaceId, this.toPeriod(period));
  }

  @Get('analytics/approvals')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Approval SLA metrics' })
  async getApprovalMetrics(
    @Query('spaceId') spaceId: string,
    @Query('period') period: string,
  ) {
    return this.analytics.getApprovalMetrics(spaceId, this.toPeriod(period));
  }

  @Get('analytics/flow')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Cumulative flow diagram data' })
  async getFlowMetrics(
    @Query('spaceId') spaceId: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.analytics.getFlowMetrics(
      spaceId,
      this.toPeriod(period, from, to),
      { departmentId, boardId, userId },
    );
  }

  @Get('analytics/performers')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'Top performers based on completed tasks' })
  async getTopPerformers(
    @Query('spaceId') spaceId: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.analytics.getTopPerformers(
      spaceId,
      this.toPeriod(period, from, to),
      { departmentId, boardId, userId },
    );
  }

  @Get('analytics/insights')
  @RequirePermissions(['read', 'analytics'])
  @ApiOperation({ summary: 'AI generated insights text for dashboard' })
  async getAiInsights(
    @Query('spaceId') spaceId: string,
    @Query('departmentId') departmentId?: string,
    @Query('boardId') boardId?: string,
    @Query('userId') userId?: string,
  ) {
    return this.analytics.getDashboardAiInsights(spaceId, { departmentId, boardId, userId });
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