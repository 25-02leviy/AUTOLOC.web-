import { Exclude } from 'class-transformer';
import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';

export enum UserRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  EMPLOYE = 'EMPLOYE',
  USER = 'USER',
}

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ nullable: false })
  fullname!: string;

  @Column({ unique: true, nullable: false })
  username!: string;

  @Column({ unique: true, nullable: false })
  email!: string;

  @Column({ nullable: false })
  @Exclude()
  password!: string;

  @Column({ default: UserRole.EMPLOYE })
  role!: UserRole;

  @Column({ default: "1" })
  isActive!: "0" | "1";

  // Vaut true uniquement pour le compte créé par POST /auth/setup-admin.
  // Cette marque sert à empêcher sa désactivation ou sa suppression.
  @Column({ type: 'boolean', default: false })
  isPrimaryAdmin!: boolean;

  // Version de session stockée en base : chaque nouvelle connexion l'incrémente
  // pour rendre inutilisables les JWT émis lors des connexions précédentes.
  @Column({ type: 'int', default: 0 })
  tokenVersion!: number;
}
