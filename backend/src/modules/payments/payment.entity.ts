// =============================================================================
// src/modules/payments/payment.entity.ts
// =============================================================================


import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Rental } from '../rentals/rental.entity';

export enum PaymentMethod {
  ESPECES = 'ESPECES',
  CARTE_BANCAIRE = 'CARTE_BANCAIRE',
  VIREMENT = 'VIREMENT',
  CHEQUE = 'CHEQUE',
  AUTRE = 'AUTRE',
}

@Entity({ name: 'payments' })
export class Payment {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'rental_id' })
  rentalId!: number;

  @ManyToOne(() => Rental, (rental) => rental.payments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'rental_id' })
  rental!: Rental;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number; // Montant encaissé en USD ($)

  @Column({
    type: 'enum',
    enum: PaymentMethod,
    default: PaymentMethod.CARTE_BANCAIRE,
  })
  paymentMethod!: PaymentMethod;

  @Column({ type: 'varchar', length: 100, nullable: true })
  reference!: string | null; // N° de transaction ou reçu bancaire

  @Column({ type: 'date' })
  date!: string; // Date de l'encaissement (YYYY-MM-DD)

  // Le type SQL est explicite, car TypeScript number | null devient Object
  // dans les métadonnées réfléchies et MySQL ne peut pas l'interpréter.
  @Column({ name: 'received_by_user_id', type: 'int', nullable: true })
  receivedByUserId!: number | null;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}
