import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SpaceMemberGuard } from '../spaces/guards/space-member.guard';
import { SpaceAccessService } from '../../common/services/space-access.service';
import { SearchService } from './search.service';
import { SearchOptionsDto } from './dto/search-options.dto';

@ApiTags('Search')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, SpaceMemberGuard)
@Controller()
export class SearchController {
  constructor(
    private readonly searchService: SearchService,
    private readonly spaceAccess: SpaceAccessService,
  ) {}

  @Get('search')
  @ApiOperation({ summary: 'Unified global search across entities' })
  async globalSearch(@Req() req: any, @Query() options: SearchOptionsDto) {
    const departmentId = options.spaceId
      ? await this.spaceAccess.resolveAnalyticsDepartmentScope(
          req.user.userId,
          options.spaceId,
          options.departmentId,
        )
      : options.departmentId;

    return this.searchService.globalSearch(req.user.userId, {
      ...options,
      departmentId,
    });
  }

  @Get('search/suggestions')
  @ApiOperation({ summary: 'Autocomplete suggestions' })
  async suggestions(
    @Req() req: any,
    @Query('q') q: string,
    @Query('spaceId') spaceId: string,
  ) {
    const departmentId = spaceId
      ? await this.spaceAccess.resolveAnalyticsDepartmentScope(req.user.userId, spaceId)
      : undefined;

    return this.searchService.suggestions(q, spaceId, departmentId);
  }

  @Get('search/filters')
  @ApiOperation({ summary: 'Available filter options for a space' })
  async getFilters(@Req() req: any, @Query('spaceId') spaceId: string) {
    const departmentId = spaceId
      ? await this.spaceAccess.resolveAnalyticsDepartmentScope(req.user.userId, spaceId)
      : undefined;

    return this.searchService.getFilters(spaceId, departmentId);
  }
}