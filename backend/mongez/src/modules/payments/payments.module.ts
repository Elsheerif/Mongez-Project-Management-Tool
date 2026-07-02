import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { SpaceMemberGuard } from '../spaces/guards/space-member.guard';

@Module({
  controllers: [PaymentsController],
  providers: [PaymentsService, SpaceMemberGuard],
  exports: [PaymentsService],
})
export class PaymentsModule {}
