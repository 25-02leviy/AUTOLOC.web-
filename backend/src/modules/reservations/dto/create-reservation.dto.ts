// =============================================================================
// src/modules/reservations/dto/create-reservation.dto.ts
// =============================================================================

import {
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsDateString,
  IsEnum,
  IsOptional,
} from 'class-validator';
import { ReservationStatus } from '../reservation.entity';

export class CreateReservationDto {
  @IsNotEmpty({ message: 'Le client concerné est obligatoire.' })
  @IsNumber()
  clientId!: number;

  @IsNotEmpty({ message: 'Le véhicule demandé est obligatoire.' })
  @IsNumber()
  vehicleId!: number;

  @IsNotEmpty({ message: 'La date de début est obligatoire.' })
  @IsDateString({}, { message: 'La date de début doit être au format YYYY-MM-DD.' })
  startDate!: string;

  @IsNotEmpty({ message: 'La date de fin est obligatoire.' })
  @IsDateString({}, { message: 'La date de fin doit être au format YYYY-MM-DD.' })
  endDate!: string;

  @IsNotEmpty({ message: 'Le prix journalier est obligatoire.' })
  @IsNumber()
  @IsPositive({ message: 'Le prix journalier doit être supérieur à zéro.' })
  dailyRate!: number;

  @IsOptional()
  @IsNumber()
  estimatedAmount?: number;

  @IsOptional()
  @IsEnum(ReservationStatus)
  status?: ReservationStatus;
}
