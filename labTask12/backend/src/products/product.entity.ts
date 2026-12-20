import {
  Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { ProductCategory } from './product-category.enum';

@Entity({ name: 'products' })
export class Product {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 120 })
  name!: string;

  @Column({ type: 'enum', enum: ProductCategory })
  category!: ProductCategory;

  // numeric keeps exact money values; the transformer returns JS numbers to clients.
  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: { to: (value: number) => value, from: (value: string) => Number(value) },
  })
  price!: number;

  @Column({ type: 'text', nullable: true })
  image?: string | null;

  @Column({ type: 'int', default: 0 })
  stock!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
