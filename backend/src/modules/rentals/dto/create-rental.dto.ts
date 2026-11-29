// =============================================================================
// src/modules/rentals/dto/create-rental.dto.ts
// =============================================================================

import {
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsDateString,
  IsOptional,
  Min,
} from 'class-validator';

export class CreateRentalDto {
  @IsNotEmpty({ message: 'Le client locataire est obligatoire.' })
  @IsNumber()
  clientId!: number;

  @IsNotEmpty({ message: 'Le véhicule à louer est obligatoire.' })
  @IsNumber()
  vehicleId!: number;

  @IsOptional()
  @IsNumber()
  reservationId?: number;

  @IsNotEmpty({ message: 'La date de départ est obligatoire.' })
  @IsDateString()
  startDate!: string;

  @IsNotEmpty({ message: 'La date de retour prévue est obligatoire.' })
  @IsDateString()
  expectedEndDate!: string;

  @IsNotEmpty({ message: 'Le kilométrage de départ est obligatoire.' })
  @IsNumber()
  @Min(0)
  startMileage!: number;

  @IsNotEmpty({ message: 'Le tarif journalier convenu est obligatoire.' })
  @IsNumber()
  @IsPositive()
  dailyRate!: number;

  @IsOptional()
  @IsNumber()
  totalAmount?: number;
}
