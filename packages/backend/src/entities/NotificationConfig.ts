import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('notification_configs')
export class NotificationConfig {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('varchar', { length: 50 })
  platform!: string; // 'slack', 'discord', 'teams', 'telegram'

  @Column('varchar', { length: 50, default: 'webhook' })
  authType!: string; // 'webhook', 'bot-token', 'oauth'

  @Column('varchar', { length: 500, nullable: true })
  webhookUrl?: string; // Encrypted

  @Column('varchar', { length: 500, nullable: true })
  botToken?: string; // Encrypted

  @Column('varchar', { length: 200, nullable: true })
  channelId?: string;

  @Column('varchar', { length: 200, nullable: true })
  channelName?: string;

  @Column('varchar', { length: 200, nullable: true })
  teamId?: string;

  @Column('varchar', { length: 200, nullable: true })
  userId_platform?: string; // Platform-specific user ID

  @Column('json', { nullable: true })
  defaultTemplate?: {
    title?: string;
    message: string;
    color?: string;
    emoji?: string;
    mention?: string[];
  };

  @Column('boolean', { default: true })
  enableRichFormatting!: boolean;

  @Column('boolean', { default: false })
  enableThreads!: boolean;

  @Column('boolean', { default: false })
  enableMentions!: boolean;

  @Column('json', { nullable: true })
  allowedMentions?: string[];

  @Column('int', { default: 5 })
  rateLimitPerMinute!: number;

  @Column('boolean', { default: true })
  enableRetries!: boolean;

  @Column('int', { default: 3 })
  maxRetries!: number;

  @Column('int', { default: 1000 })
  retryDelay!: number; // milliseconds

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('int', { default: 0 })
  totalNotifications!: number;

  @Column('int', { default: 0 })
  successfulNotifications!: number;

  @Column('int', { default: 0 })
  failedNotifications!: number;

  @Column('int', { default: 0 })
  rateLimitHits!: number;

  @Column('bigint', { default: 0 })
  totalResponseTime!: number;

  @Column('int', { default: 0 })
  averageResponseTime!: number;

  @Column('timestamp', { nullable: true })
  lastUsedAt?: Date;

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