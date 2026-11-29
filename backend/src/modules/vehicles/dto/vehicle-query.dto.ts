// =============================================================================
// src/modules/vehicles/dto/vehicle-query.dto.ts
// =============================================================================
// DTO pour les FILTRES de recherche appliqués à la liste des véhicules (GET).
//
// Ces paramètres sont passés dans l'URL sous forme de query string.
// Exemple : GET http://localhost:3000/vehicles?status=DISPONIBLE&categoryId=3
// =============================================================================

import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class VehicleQueryDto {
  // Recherche textuelle sur la marque ou le modèle (ex: ?search=toyota)
  @IsOptional()
  @IsString()
  search?: string;

  // Filtrer par identifiant de catégorie (ex: ?categoryId=2)
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoryId?: number;

  // Filtrer par statut exact (ex: ?status=DISPONIBLE)
  @IsOptional()
  @IsIn(['DISPONIBLE', 'LOUE', 'EN_MAINTENANCE', 'RESERVE'])
  status?: string;

  // Tarif journalier minimum en USD (ex: ?minRate=50)
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  minRate?: number;

  // Tarif journalier maximum en USD (ex: ?maxRate=200)
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  maxRate?: number;
}
