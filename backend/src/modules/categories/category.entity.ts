import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Vehicle } from '../vehicles/vehicle.entity';

@Entity()
export class Category {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  name!: string;
  @OneToMany(() => Vehicle, (vehicle) => vehicle.category)
  vehicles!: Vehicle[];

  @CreateDateColumn()
  createdAt!: Date;
}
