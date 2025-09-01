import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('webhook_configs')
export class WebhookConfig {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('varchar', { length: 50 })
  type!: string; // 'incoming', 'outgoing'

  @Column('varchar', { length: 500, unique: true })
  webhookUrl!: string; // For incoming: generated URL, for outgoing: target URL

  @Column('varchar', { length: 50 })
  method!: string; // GET, POST, PUT, DELETE, PATCH

  @Column('json', { nullable: true })
  headers?: Record<string, string>; // Custom headers for outgoing webhooks

  @Column('varchar', { length: 50, nullable: true })
  authentication?: string; // 'none', 'bearer', 'basic', 'api-key'

  @Column('varchar', { length: 500, nullable: true })
  authValue?: string; // Encrypted auth token/key

  @Column('varchar', { length: 100, nullable: true })
  authHeader?: string; // Header name for API key auth

  @Column('json', { nullable: true })
  responseMapping?: Record<string, any>; // How to map response data

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('boolean', { default: false })
  retryEnabled!: boolean;

  @Column('int', { default: 3 })
  maxRetries!: number;

  @Column('int', { default: 1000 })
  retryDelay!: number; // milliseconds

  @Column('varchar', { length: 500, nullable: true })
  workflowId?: string; // Associated workflow for incoming webhooks

  @Column('int', { default: 0 })
  totalCalls!: number;

  @Column('int', { default: 0 })
  successfulCalls!: number;

  @Column('int', { default: 0 })
  failedCalls!: number;

  @Column('timestamp', { nullable: true })
  lastCalledAt?: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;
}