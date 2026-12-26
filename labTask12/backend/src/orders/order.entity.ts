import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'uuid', nullable: true })
  customerId!: string | null;

  @Column({ type: 'varchar', nullable: true })
  customerEmail!: string | null;

  @Column({ type: 'uuid', unique: true })
  checkoutId!: string;

  // Keep historical names and prices even if the catalog changes.
  @Column('jsonb')
  items!: { id: number; quantity: number; name: string; unitPriceCents: number }[];

  @Column({ type: 'bigint', transformer: { to: Number, from: Number } })
  totalCents!: number;

  @CreateDateColumn()
  createdAt!: Date;
}
