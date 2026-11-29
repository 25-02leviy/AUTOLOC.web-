// =============================================================================
// src/modules/reservations/dto/update-reservation.dto.ts
// =============================================================================

import { IsDateString, IsEnum, IsNumber, IsOptional, Min } from 'class-validator';
import { ReservationStatus } from '../reservation.entity';

// Les champs sont déclarés ici pour éviter une dépendance cachée à mapped-types.
export class UpdateReservationDto {
  @IsOptional() @IsNumber() @Min(1) clientId?: number;
  @IsOptional() @IsNumber() @Min(1) vehicleId?: number;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsDateString() endDate?: string;
  @IsOptional() @IsNumber() @Min(0) dailyRate?: number;
  @IsOptional() @IsNumber() @Min(0) estimatedAmount?: number;
  @IsOptional()
  @IsEnum(ReservationStatus)
  status?: ReservationStatus;
}
