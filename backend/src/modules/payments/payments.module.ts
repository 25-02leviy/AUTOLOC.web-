// =============================================================================
// src/modules/payments/payments.module.ts
// =============================================================================

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from './payment.entity';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { Rental } from '../rentals/rental.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Payment, Rental])],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
