import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentStatus, SubscriptionTier } from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../../infrastructure/database/prisma.service';

const PLAN_PRICES_CENTS: Record<SubscriptionTier, number> = {
  FREE: 0,
  PRO: 49900,
  ENTERPRISE: 199900,
};

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async createCheckout(userId: string, dto: { spaceId: string; tier: SubscriptionTier; currency?: string }) {
    if (!dto.spaceId) {
      throw new BadRequestException('spaceId is required');
    }
    if (!dto.tier || dto.tier === 'FREE') {
      throw new BadRequestException('Choose a paid plan to checkout');
    }

    const currency = dto.currency || 'EGP';
    const mode = this.config.get<string>('PAYMENTS_MODE') || process.env.PAYMENTS_MODE || 'mock';
    const amountCents = PLAN_PRICES_CENTS[dto.tier];

    const transaction = await this.prisma.paymentTransaction.create({
      data: {
        spaceId: dto.spaceId,
        userId,
        provider: 'paymob',
        providerRef: `mock_${Date.now()}`,
        amountCents,
        currency,
        tier: dto.tier,
        status: mode === 'mock' ? PaymentStatus.SUCCESS : PaymentStatus.PENDING,
        mode,
        metadata: {
          provider: 'paymob',
          readyForLiveIntegration: true,
        },
      },
    });

    if (mode === 'mock') {
      await this.applySuccessfulPayment(transaction.id);
      return {
        transactionId: transaction.id,
        status: PaymentStatus.SUCCESS,
        checkoutUrl: null,
        mode,
        message: 'Mock payment succeeded and the workspace plan was upgraded.',
      };
    }

    // Live Paymob integration is intentionally scaffolded but not executed until
    // credentials/endpoint access are available.
    return {
      transactionId: transaction.id,
      status: PaymentStatus.PENDING,
      checkoutUrl: null,
      mode,
      message: 'Paymob live checkout is configured as pending until provider credentials are available.',
    };
  }

  async listTransactions(spaceId: string) {
    return this.prisma.paymentTransaction.findMany({
      where: { spaceId },
      include: { invoice: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async handleWebhook(headers: Record<string, string | string[] | undefined>, payload: any) {
    if (!this.verifyPaymobHmac(headers, payload)) {
      throw new BadRequestException('Invalid Paymob webhook signature');
    }

    const transactionId = payload?.transactionId || payload?.merchant_order_id || payload?.obj?.merchant_order_id;
    const success = Boolean(payload?.success ?? payload?.obj?.success);

    if (!transactionId) {
      throw new BadRequestException('Webhook missing transaction id');
    }

    const transaction = await this.prisma.paymentTransaction.findUnique({
      where: { id: String(transactionId) },
    });
    if (!transaction) {
      throw new BadRequestException('Unknown payment transaction');
    }

    if (transaction.status === PaymentStatus.SUCCESS) {
      return { ok: true, alreadyProcessed: true };
    }

    await this.prisma.paymentTransaction.update({
      where: { id: transaction.id },
      data: {
        status: success ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
        metadata: {
          ...(transaction.metadata as Record<string, unknown> | null),
          webhook: payload,
        },
      },
    });

    if (success) {
      await this.applySuccessfulPayment(transaction.id);
    }

    return { ok: true };
  }

  private async applySuccessfulPayment(transactionId: string) {
    const transaction = await this.prisma.paymentTransaction.findUnique({
      where: { id: transactionId },
    });
    if (!transaction || transaction.status !== PaymentStatus.SUCCESS) {
      return;
    }

    const plan = await this.prisma.subscriptionPlan.upsert({
      where: { name: transaction.tier },
      create: {
        name: transaction.tier,
        maxSpaces: transaction.tier === 'ENTERPRISE' ? 100 : 10,
        maxUsers: transaction.tier === 'ENTERPRISE' ? 500 : 50,
        maxBoards: transaction.tier === 'ENTERPRISE' ? 500 : 100,
        aiEnabled: true,
        price: transaction.amountCents / 100,
      },
      update: {},
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.space.update({
        where: { id: transaction.spaceId },
        data: { subscriptionPlanId: plan.id },
      });

      const current = await tx.subscription.findFirst({
        where: { userId: transaction.userId },
        orderBy: { createdAt: 'desc' },
      });
      if (current) {
        await tx.subscription.update({
          where: { id: current.id },
          data: { tier: transaction.tier, isAutoRenew: true },
        });
      } else {
        await tx.subscription.create({
          data: {
            userId: transaction.userId,
            tier: transaction.tier,
            isAutoRenew: true,
          },
        });
      }

      await tx.invoice.upsert({
        where: { transactionId: transaction.id },
        create: {
          transactionId: transaction.id,
          spaceId: transaction.spaceId,
          number: `INV-${Date.now()}-${transaction.id.slice(-6).toUpperCase()}`,
          amountCents: transaction.amountCents,
          currency: transaction.currency,
          tier: transaction.tier,
          status: PaymentStatus.SUCCESS,
        },
        update: { status: PaymentStatus.SUCCESS },
      });
    });

    this.logger.log(`Applied payment ${transaction.id} for ${transaction.tier}`);
  }

  private verifyPaymobHmac(headers: Record<string, string | string[] | undefined>, payload: any) {
    const mode = this.config.get<string>('PAYMENTS_MODE') || process.env.PAYMENTS_MODE || 'mock';
    if (mode === 'mock') {
      return true;
    }

    const hmacSecret = this.config.get<string>('PAYMOB_HMAC') || process.env.PAYMOB_HMAC;
    if (!hmacSecret) {
      return false;
    }

    const provided = String(headers['x-paymob-hmac'] || payload?.hmac || '');
    const expected = crypto
      .createHmac('sha512', hmacSecret)
      .update(JSON.stringify(payload))
      .digest('hex');

    return (
      provided.length === expected.length &&
      provided.length > 0 &&
      crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected))
    );
  }
}
