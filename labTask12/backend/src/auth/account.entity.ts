import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, length: 254 })
  email!: string;

  @Column({ select: false })
  passwordHash!: string;
}

@Entity('sessions')
export class Session {
  @Column({ primary: true })
  digest!: string;

  @Column('uuid')
  accountId!: string;

  @Column('timestamptz')
  expires!: Date;
}
