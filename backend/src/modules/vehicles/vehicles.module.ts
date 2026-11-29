// =============================================================================
// src/modules/vehicles/vehicles.module.ts
// =============================================================================
// MODULE NESTJS : Regroupe et configure les pièces du module véhicules.
//
// Un module NestJS est comme un "bac" qui assemble :
// - Les entités TypeORM (Vehicle, Category) enregistrées pour ce module
// - Le contrôleur (VehiclesController) qui expose les routes HTTP
// - Le service (VehiclesService) qui contient la logique métier
//
// EXPORTS : VehiclesService est exporté pour être réutilisé par d'autres
// modules (ex: ReservationsModule ou RentalsModule qui ont besoin de vérifier
// la disponibilité d'un véhicule).
// =============================================================================

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';
import { Vehicle } from './vehicle.entity';
import { Category } from '../categories/category.entity';
import { MulterModule } from '@nestjs/platform-express';

@Module({
  imports: [
    // Enregistre les entités Vehicle et Category dans TypeORM pour ce module.
    // Vehicle : table principale des véhicules.
    // Category : nécessaire pour la relation ManyToOne et pour vérifier l'existence.
    TypeOrmModule.forFeature([Vehicle, Category]),

    // Configuration de Multer pour les uploads de fichiers.
    // Les détails fins (destination, nommage) sont définis dans le contrôleur
    // via diskStorage, mais MulterModule doit être importé ici.
    MulterModule.register({ dest: './uploads/vehicles' }),
  ],
  controllers: [VehiclesController],
  providers: [VehiclesService],

  // Exporte le service pour qu'il soit injectable dans d'autres modules
  exports: [VehiclesService],
})
export class VehiclesModule {}
