import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('database_connectors')
export class DatabaseConnector {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('varchar', { length: 50 })
  databaseType!: string; // 'postgresql', 'mongodb', 'mysql', 'redis', 'sqlite'

  @Column('varchar', { length: 255 })
  host!: string;

  @Column('int', { default: 5432 })
  port!: number;

  @Column('varchar', { length: 100, nullable: true })
  database?: string;

  @Column('varchar', { length: 100 })
  username!: string;

  @Column('varchar', { length: 500 })
  password!: string; // Encrypted

  @Column('boolean', { default: false })
  useSSL!: boolean;

  @Column('json', { nullable: true })
  sslConfig?: Record<string, any>;

  @Column('varchar', { length: 500, nullable: true })
  connectionString?: string; // Encrypted, for MongoDB URI

  @Column('int', { default: 10 })
  maxConnections!: number;

  @Column('int', { default: 30000 })
  connectionTimeout!: number; // milliseconds

  @Column('int', { default: 60000 })
  idleTimeout!: number; // milliseconds

  @Column('boolean', { default: true })
  enableConnectionPooling!: boolean;

  @Column('json', { nullable: true })
  additionalOptions?: Record<string, any>;

  @Column('boolean', { default: true })
  enableQueryLogging!: boolean;

  @Column('boolean', { default: false })
  enableSlowQueryLogging!: boolean;

  @Column('int', { default: 1000 })
  slowQueryThreshold!: number; // milliseconds

  @Column('boolean', { default: true })
  enableRetries!: boolean;

  @Column('int', { default: 3 })
  maxRetries!: number;

  @Column('int', { default: 1000 })
  retryDelay!: number; // milliseconds

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('int', { default: 0 })
  totalQueries!: number;

  @Column('int', { default: 0 })
  successfulQueries!: number;

  @Column('int', { default: 0 })
  failedQueries!: number;

  @Column('bigint', { default: 0 })
  totalExecutionTime!: number;

  @Column('int', { default: 0 })
  averageExecutionTime!: number;

  @Column('int', { default: 0 })
  slowQueries!: number;

  @Column('int', { default: 0 })
  connectionErrors!: number;

  @Column('timestamp', { nullable: true })
  lastConnectionAt?: Date;

  @Column('timestamp', { nullable: true })
  lastQueryAt?: Date;

  @Column('text', { nullable: true })
  lastError?: string;

  @Column('json', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;
}