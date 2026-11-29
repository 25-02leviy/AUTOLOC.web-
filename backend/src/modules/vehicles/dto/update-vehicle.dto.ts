// =============================================================================
// src/modules/vehicles/dto/update-vehicle.dto.ts
// =============================================================================
// DTO pour la MISE À JOUR partielle d'un véhicule (PATCH).
//
// Tous les champs sont optionnels : on envoie uniquement ce qu'on veut modifier.
// @IsOptional garantit qu'un champ absent ne lève pas d'erreur de validation.
//
// COMMENT L'UTILISER (Postman) :
// - Route : PATCH http://localhost:3000/vehicles/1 (multipart/form-data)
// - Exemple : mettre à jour uniquement le kilométrage et le statut
//     mileage=52000
//     status=EN_MAINTENANCE
// =============================================================================

import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class UpdateVehicleDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  brand?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  model?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  plateNumber?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1990)
  year?: number;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsIn(['Essence', 'Diesel', 'Hybride', 'Electrique'])
  fuelType?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2)
  seatCount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(5)
  dailyRate?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  mileage?: number;

  @IsOptional()
  @IsIn(['Excellent', 'Bon', 'Moyen', 'En révision'])
  condition?: string;

  @IsOptional()
  @IsIn(['DISPONIBLE', 'LOUE', 'EN_MAINTENANCE', 'RESERVE'])
  status?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId?: number;

  // Nouveau chemin d'image si l'utilisateur uploade une nouvelle photo
  @IsOptional()
  @IsString()
  imageUrl?: string;
}
