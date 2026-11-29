// =============================================================================
// src/modules/rentals/rentals.module.ts
// =============================================================================

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Rental } from './rental.entity';
import { RentalsService } from './rentals.service';
import { RentalsController } from './rentals.controller';
import { Vehicle } from '../vehicles/vehicle.entity';
import { Client } from '../clients/client.entity';
import { Reservation } from '../reservations/reservation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Rental, Vehicle, Client, Reservation])],
  controllers: [RentalsController],
  providers: [RentalsService],
  exports: [RentalsService],
})
export class RentalsModule {}
