import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class Supplier {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  // Peut contenir un nom, un téléphone ou une adresse e-mail de contact.
  @Column()
  contact!: string;
}
