// =============================================================================
// src/modules/reservations/reservation.entity.ts
// =============================================================================
// ENTITÉ TYPEORM : Réservations de véhicules 
// =============================================================================

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Client } from '../clients/client.entity';
import { Vehicle } from '../vehicles/vehicle.entity';

export enum ReservationStatus {
  EN_ATTENTE = 'EN_ATTENTE',
  CONFIRMEE = 'CONFIRMEE',
  ANNULEE = 'ANNULEE',
  CONVERTIE = 'CONVERTIE', 
}

@Entity({ name: 'reservations' })
export class Reservation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'client_id' })
  clientId!: number;

  @ManyToOne(() => Client, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'client_id' })
  client!: Client;

  @Column({ name: 'vehicle_id' })
  vehicleId!: number;

  @ManyToOne(() => Vehicle, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'vehicle_id' })
  vehicle!: Vehicle;

  @Column({ type: 'date' })
  startDate!: string; // Date de début (YYYY-MM-DD)

  @Column({ type: 'date' })
  endDate!: string; // Date de fin (YYYY-MM-DD)

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  dailyRate!: number; // Prix journalier convenu en USD ($)

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  estimatedAmount!: number; // Montant estimé de la réservation

  @Column({
    type: 'enum',
    enum: ReservationStatus,
    default: ReservationStatus.EN_ATTENTE,
  })
  status!: ReservationStatus;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}
