// =============================================================================
// src/modules/activity-logs/activity-log.entity.ts
// =============================================================================
// ENTITÉ TYPEORM : Journal d'activité et d'audit infalsifiable
// =============================================================================

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

@Entity({ name: 'activity_logs' })
export class ActivityLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'user_id', type: 'int', nullable: true })
  userId!: number | null;

  @ManyToOne(() => User, { eager: true, nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user!: User | null;

  @Column({ type: 'varchar', length: 150 })
  action!: string; // Ex: "Connexion", "Ajout véhicule", "Validation location"

  @Column({ type: 'text' })
  details!: string; // Description détaillée de l'opération

  @Column({ type: 'varchar', length: 50, nullable: true })
  ipAddress!: string | null;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;
}
