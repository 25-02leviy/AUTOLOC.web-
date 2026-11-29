// =============================================================================
// src/app.module.ts
// =============================================================================
// MODULE RACINE DE L'APPLICATION NESTJS
//
// C'est ici que l'on assemble TOUS les modules de l'application.
// Chaque module représente un "domaine" (Vehicles, Clients, Auth, etc.).
//
// CONFIGURATION TYPEORM :
// - autoLoadEntities:true  → NestJS détecte automatiquement les @Entity()
//   enregistrées dans les modules avec TypeOrmModule.forFeature([...])
// - synchronize:true       → TypeORM met à jour le schéma de la DB
//   automatiquement au démarrage (utile en développement, désactiver en production).
//
// CORS : configuré dans main.ts pour autoriser le frontend React (localhost:5173).
// =============================================================================

import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { ClientsModule } from './modules/clients/clients.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { SuppliersModule } from './modules/suppliers/suppliers.module';
import { ExpensesModule } from './modules/expenses/expenses.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ReportsModule } from './modules/reports/reports.module';
// NOUVEAU MODULE : Gestion de la flotte automobile avec upload de photos
import { VehiclesModule } from './modules/vehicles/vehicles.module';
import { ActivityLogsModule } from './modules/activity-logs/activity-logs.module';
import { ReservationsModule } from './modules/reservations/reservations.module';
import { RentalsModule } from './modules/rentals/rentals.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [
    // Variables d'environnement (.env) disponibles globalement dans toute l'app
    ConfigModule.forRoot({ isGlobal: true }),

    // Configuration de la base de données MySQL via TypeORM
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: 'localhost',
      port: 3306,
      database: 'backend',
      username: 'root',
      password: '',
      // autoLoadEntities charge automatiquement les entités déclarées dans les modules
      autoLoadEntities: true,
      // synchronize:true crée/met à jour les tables automatiquement (dev uniquement)
      synchronize: true,
    }),

    // Modules fonctionnels de l'application
    UsersModule,         // Gestion des comptes utilisateurs et rôles
    AuthModule,          // Authentification JWT (login, register)
    ClientsModule,       // Fichier des clients (locataires)
    CategoriesModule,    // Classification des véhicules (Économique, SUV, etc.)
    SuppliersModule,     // Fournisseurs et prestataires
    ExpensesModule,      // Dépenses d'exploitation de l'agence
    DashboardModule,     // Métriques et indicateurs du tableau de bord
    ReportsModule,       // Rapports financiers et analytiques
    VehiclesModule,      // NOUVEAU : Flotte de véhicules avec photos
    ActivityLogsModule,  // Consultation paginée et traçabilité du journal d'activité
    ReservationsModule,  // Réservations de véhicules
    RentalsModule,       // Contrats et retours de location
    PaymentsModule,      // Encaissements liés aux locations
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
