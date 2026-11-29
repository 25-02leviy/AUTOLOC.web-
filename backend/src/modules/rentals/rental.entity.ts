// =============================================================================
// src/modules/rentals/rental.entity.ts
// =============================================================================


import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Client } from '../clients/client.entity';
import { Vehicle } from '../vehicles/vehicle.entity';
import { Payment } from '../payments/payment.entity';

export enum RentalStatus {
  EN_COURS = 'EN_COURS',
  TERMINEE = 'TERMINEE',
  EN_RETARD = 'EN_RETARD',
  ANNULEE = 'ANNULEE',
}

@Entity({ name: 'rentals' })
export class Rental {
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

  @Column({ name: 'reservation_id', type: 'int', nullable: true })
  reservationId!: number | null;

  @Column({ type: 'date' })
  startDate!: string; // Date de départ effective (YYYY-MM-DD)

  @Column({ type: 'date' })
  expectedEndDate!: string; // Date de retour prévue (YYYY-MM-DD)

  @Column({ type: 'date', nullable: true })
  actualEndDate!: string | null; // Date de retour réelle (si clôturée)

  @Column({ type: 'int' })
  startMileage!: number; // Kilométrage au compteur au départ

  @Column({ type: 'int', nullable: true })
  endMileage!: number | null; // Kilométrage au compteur au retour

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  dailyRate!: number; // Tarif journalier appliqué en USD ($)

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalAmount!: number; // Montant total de la location

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  paidAmount!: number; // Cumul des règlements enregistrés

  @Column({
    type: 'enum',
    enum: RentalStatus,
    default: RentalStatus.EN_COURS,
  })
  status!: RentalStatus;

  @OneToMany(() => Payment, (p) => p.rental)
  payments!: Payment[];

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}
