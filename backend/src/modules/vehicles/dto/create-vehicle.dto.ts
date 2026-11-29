// =============================================================================
// src/modules/vehicles/dto/create-vehicle.dto.ts
// =============================================================================
// DTO (Data Transfer Object) pour la CRÉATION d'un véhicule.
//
// Un DTO est une classe qui décrit exactement ce qu'on attend dans le Body
// d'une requête HTTP POST. Les décorateurs de class-validator valident
// automatiquement les données AVANT qu'elles n'atteignent le service.
//
// COMMENT L'UTILISER (Postman) :
// - Route  : POST http://localhost:3000/vehicles (avec multipart/form-data)
// - Champs requis dans form-data :
//     brand, model, plateNumber, year, color, fuelType, seatCount,
//     dailyRate, mileage, condition, status, categoryId
//     + un fichier "image" (obligatoire)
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

export class CreateVehicleDto {
  // Marque du véhicule (ex: "Toyota") — au moins 1 caractère
  @IsString()
  @MinLength(1)
  brand!: string;

  // Modèle du véhicule (ex: "RAV4 Hybride AWD")
  @IsString()
  @MinLength(1)
  model!: string;

  // Plaque d'immatriculation — doit être unique en base
  @IsString()
  @MinLength(2)
  plateNumber!: string;

  // Année de fabrication — converti automatiquement en nombre par @Type
  @Type(() => Number)
  @IsInt()
  @Min(1990)
  year!: number;

  // Couleur de la carrosserie
  @IsString()
  @MinLength(2)
  color!: string;

  // Type de carburant — uniquement les valeurs autorisées
  @IsIn(['Essence', 'Diesel', 'Hybride', 'Electrique'])
  fuelType!: string;

  // Nombre de places assises (minimum 2 pour un véhicule de location)
  @Type(() => Number)
  @IsInt()
  @Min(2)
  seatCount!: number;

  // Tarif journalier en dollars américains (USD) avec au plus 3 décimales
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(5)
  dailyRate!: number;

  // Kilométrage actuel inscrit au compteur
  @Type(() => Number)
  @IsInt()
  @Min(0)
  mileage!: number;

  // État mécanique — uniquement les valeurs définies dans le cahier des charges
  @IsOptional()
  @IsIn(['Excellent', 'Bon', 'Moyen', 'En révision'])
  condition?: string;

  // Statut de disponibilité initial
  @IsOptional()
  @IsIn(['DISPONIBLE', 'LOUE', 'EN_MAINTENANCE', 'RESERVE'])
  status?: string;

  // Identifiant de la catégorie (doit exister en base) — ex: 1 pour "Économique"
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId!: number;

  // imageUrl sera renseigné par le contrôleur après traitement du fichier uploadé.
  // On ne l'attend PAS dans le body : multer le gère séparément.
  imageUrl?: string;
}
