import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

const decimalNumberTransformer = {
  to: (value: number): number => value,
  from: (value: string | number): number => Number(value),
};

@Entity()
export class Expense {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('decimal', {
    precision: 10,
    scale: 2,
    transformer: decimalNumberTransformer,
  })
  amount!: number;

  // Catégorie sous forme de libellé libre, par exemple « Transport ».
  @Column()
  category!: string;

  @CreateDateColumn({
    type: 'timestamp',
    precision: 0,
    default: () => 'CURRENT_TIMESTAMP',
  })
  date!: Date;
}
