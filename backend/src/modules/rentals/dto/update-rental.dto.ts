// =============================================================================
// src/modules/rentals/dto/update-rental.dto.ts
// =============================================================================

import { IsOptional, IsEnum, IsNumber, IsDateString, Min, IsString } from 'class-validator';
import { RentalStatus } from '../rental.entity';

// Champs modifiables d'un contrat; les décorateurs valident aussi les PATCH.
export class UpdateRentalDto {
  @IsOptional() @IsNumber() @Min(1) clientId?: number;
  @IsOptional() @IsNumber() @Min(1) vehicleId?: number;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsDateString() expectedEndDate?: string;
  @IsOptional() @IsNumber() @Min(0) dailyRate?: number;
  @IsOptional() @IsNumber() @Min(0) totalAmount?: number;
  @IsOptional() @IsNumber() @Min(0) startMileage?: number;
  @IsOptional() @IsString() notes?: string;
  @IsOptional()
  @IsDateString()
  actualEndDate?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  endMileage?: number;

  @IsOptional()
  @IsNumber()
  paidAmount?: number;

  @IsOptional()
  @IsEnum(RentalStatus)
  status?: RentalStatus;
}
