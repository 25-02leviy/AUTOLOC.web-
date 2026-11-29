import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity()
export class Client {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column({ unique: true })
  email!: string;

  @Column()
  Adresse!: string;

  @Column({ type: 'int', nullable: false, unique: true })
  NIF!: number;

  @Column({ type: 'int', nullable: false, unique: true })
  NoPermis!: number;

  @CreateDateColumn({ type: 'datetime' })
  dateEnregistrement!: Date;

  // Coordonnées de contact du client.
  @Column()
  phone!: string;

  // Champ libre pour conserver les informations utiles sur les achats passés.
  @Column({ type: 'text', nullable: true })
  history!: string | null;

}
