// =============================================================================
// src/modules/vehicles/vehicle.entity.ts
// =============================================================================
// ENTITÉ TYPEORM : Représentation d'un véhicule en base de données MySQL.
//
// Chaque propriété annotée avec @Column correspond à une colonne de la table
// "vehicle" (auto-créée par TypeORM grâce à synchronize:true dans app.module).
//
// RELATIONS :
// - Un véhicule appartient à UNE catégorie (ManyToOne vers Category).
//   On ne peut pas supprimer une catégorie si elle a des véhicules (RESTRICT).
// =============================================================================

import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Category } from '../categories/category.entity';

// Valeurs utilisées par les règles de disponibilité des réservations/locations.
export enum VehicleStatus {
  DISPONIBLE = 'DISPONIBLE',
  LOUE = 'LOUE',
  EN_MAINTENANCE = 'EN_MAINTENANCE',
  RESERVE = 'RESERVE',
}

// Transformateur décimal : TypeORM retourne les DECIMAL comme string depuis MySQL,
// ce transformateur reconvertit la valeur en nombre JavaScript au moment de la lecture.
const decimalTransformer = {
  to: (value: number): number => value,
  from: (value: string | number): number => Number(value),
};

@Entity()
export class Vehicle {
  // Clé primaire auto-incrémentée par la base de données
  @PrimaryGeneratedColumn()
  id!: number;

  // Marque du véhicule (ex: Toyota, Mercedes, Peugeot)
  @Column()
  brand!: string;

  // Modèle du véhicule (ex: RAV4, Classe C, 208)
  @Column()
  model!: string;

  // Numéro d'immatriculation officiel (doit être unique)
  @Column({ unique: true })
  plateNumber!: string;

  // Année de fabrication du véhicule
  @Column({ type: 'int' })
  year!: number;

  // Couleur de la carrosserie (ex: Blanc Nacré, Noir Obsidienne)
  @Column()
  color!: string;

  // Type de carburant : Essence | Diesel | Hybride | Electrique
  @Column()
  fuelType!: string;

  // Nombre de places assises (ex: 5, 7, 9)
  @Column({ type: 'int', default: 5 })
  seatCount!: number;

  // Tarif de location journalier en dollars américains (USD)
  @Column('decimal', { precision: 10, scale: 3, transformer: decimalTransformer })
  dailyRate!: number;

  // Kilométrage actuel inscrit au compteur (mise à jour après chaque location)
  @Column({ type: 'int', default: 0 })
  mileage!: number;

  // État mécanique et carrosserie : Excellent | Bon | Moyen | En révision
  @Column({ default: 'Excellent' })
  condition!: string;

  // Statut de disponibilité :
  //   DISPONIBLE    → peut être loué immédiatement
  //   LOUE          → en cours de location, non disponible
  //   EN_MAINTENANCE → en atelier, non disponible
  //   RESERVE        → pré-réservé, temporairement indisponible
  @Column({ default: 'DISPONIBLE' })
  status!: VehicleStatus | string;

  // Chemin relatif vers la photo du véhicule (obligatoire à l'ajout).
  // Stockée dans /uploads/vehicles/ sur le serveur.
  // Ex: "uploads/vehicles/1234567890-peugeot.jpg"
  @Column({ nullable: false })
  imageUrl!: string;

  // Date d'enregistrement dans le système (générée automatiquement par MySQL)
  @CreateDateColumn({
    type: 'timestamp',
    precision: 0,
    default: () => 'CURRENT_TIMESTAMP',
  })
  registeredAt!: Date;

  // RELATION : Chaque véhicule appartient à une catégorie.
  // Si on tente de supprimer une catégorie qui contient des véhicules → erreur RESTRICT.
  @ManyToOne(() => Category, (category) => category.vehicles, {
    nullable: false,
    onDelete: 'RESTRICT',
    eager: false,
  })
  category!: Category;
}
