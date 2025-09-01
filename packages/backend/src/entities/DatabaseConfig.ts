import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('database_configs')
export class DatabaseConfig {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('varchar', { length: 50 })
  provider!: string; // 'mysql', 'postgresql', 'mongodb', 'sqlite', 'redis', 'mssql'

  @Column('varchar', { length: 255 })
  host!: string;

  @Column('int')
  port!: number;

  @Column('varchar', { length: 100 })
  database!: string;

  @Column('varchar', { length: 255 })
  username!: string;

  @Column('varchar', { length: 500 })
  password!: string; // Encrypted

  @Column('boolean', { default: false })
  ssl!: boolean;

  @Column('varchar', { length: 500, nullable: true })
  connectionString?: string; // For MongoDB or custom connections

  @Column('json', { nullable: true })
  additionalOptions?: Record<string, any>; // Provider-specific options

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('int', { default: 0 })
  priority!: number;

  @Column('int', { default: 10 })
  maxConnections!: number;

  @Column('int', { default: 30000 })
  connectionTimeout!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;
}