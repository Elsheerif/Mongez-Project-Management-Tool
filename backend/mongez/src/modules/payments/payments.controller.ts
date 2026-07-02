import { Body, Controller, Get, Headers, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SubscriptionTier } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SpaceMemberGuard, SpaceRoles } from '../spaces/guards/space-member.guard';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('checkout')
  @UseGuards(JwtAuthGuard, SpaceMemberGuard)
  @SpaceRoles('OWNER', 'ADMIN')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a Paymob checkout transaction for a workspace plan' })
  async checkout(
    @Req() req: any,
    @Body() dto: { spaceId: string; tier: SubscriptionTier; currency?: string },
  ) {
    return this.payments.createCheckout(req.user.userId, dto);
  }

  @Get('transactions')
  @UseGuards(JwtAuthGuard, SpaceMemberGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List workspace payment transactions' })
  async transactions(@Query('spaceId') spaceId: string) {
    return this.payments.listTransactions(spaceId);
  }

  @Post('webhook')
  @ApiOperation({ summary: 'Paymob webhook receiver' })
  async webhook(@Headers() headers: Record<string, string | string[] | undefined>, @Body() body: any) {
    return this.payments.handleWebhook(headers, body);
  }
}
