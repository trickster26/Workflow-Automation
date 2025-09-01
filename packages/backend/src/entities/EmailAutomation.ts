import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('email_automations')
export class EmailAutomation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('varchar', { length: 50, default: 'smtp' })
  providerType!: string; // 'smtp', 'sendgrid', 'mailgun', 'ses', 'outlook365'

  @Column('varchar', { length: 255 })
  smtpHost!: string;

  @Column('int', { default: 587 })
  smtpPort!: number;

  @Column('boolean', { default: true })
  smtpSecure!: boolean;

  @Column('varchar', { length: 255 })
  smtpUsername!: string;

  @Column('varchar', { length: 500 })
  smtpPassword!: string; // Encrypted

  @Column('varchar', { length: 500, nullable: true })
  apiKey?: string; // Encrypted, for SendGrid, Mailgun, etc.

  @Column('varchar', { length: 255, nullable: true })
  apiSecret?: string; // Encrypted

  @Column('varchar', { length: 255, nullable: true })
  region?: string; // For AWS SES

  @Column('varchar', { length: 255, nullable: true })
  domain?: string; // For Mailgun

  @Column('varchar', { length: 255 })
  fromEmail!: string;

  @Column('varchar', { length: 255, nullable: true })
  fromName?: string;

  @Column('varchar', { length: 255, nullable: true })
  replyToEmail?: string;

  @Column('varchar', { length: 255, nullable: true })
  replyToName?: string;

  @Column('json', { nullable: true })
  defaultTemplate?: {
    subject: string;
    htmlBody: string;
    textBody?: string;
    attachments?: Array<{
      filename: string;
      content: string;
      encoding?: string;
      contentType?: string;
    }>;
  };

  @Column('boolean', { default: true })
  enableHtml!: boolean;

  @Column('boolean', { default: true })
  enableAttachments!: boolean;

  @Column('boolean', { default: false })
  enableTracking!: boolean;

  @Column('boolean', { default: false })
  enableClickTracking!: boolean;

  @Column('boolean', { default: false })
  enableOpenTracking!: boolean;

  @Column('int', { default: 10 })
  rateLimitPerMinute!: number;

  @Column('int', { default: 1000 })
  rateLimitPerHour!: number;

  @Column('boolean', { default: true })
  enableRetries!: boolean;

  @Column('int', { default: 3 })
  maxRetries!: number;

  @Column('int', { default: 5000 })
  retryDelay!: number; // milliseconds

  @Column('int', { default: 30000 })
  connectionTimeout!: number; // milliseconds

  @Column('boolean', { default: true })
  enableDeliveryStatus!: boolean;

  @Column('boolean', { default: false })
  enableBounceHandling!: boolean;

  @Column('varchar', { length: 500, nullable: true })
  bounceWebhookUrl?: string;

  @Column('json', { nullable: true })
  customHeaders?: Record<string, string>;

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('int', { default: 0 })
  totalEmails!: number;

  @Column('int', { default: 0 })
  successfulEmails!: number;

  @Column('int', { default: 0 })
  failedEmails!: number;

  @Column('int', { default: 0 })
  bouncedEmails!: number;

  @Column('int', { default: 0 })
  deliveredEmails!: number;

  @Column('int', { default: 0 })
  openedEmails!: number;

  @Column('int', { default: 0 })
  clickedEmails!: number;

  @Column('int', { default: 0 })
  rateLimitHits!: number;

  @Column('bigint', { default: 0 })
  totalSendTime!: number;

  @Column('int', { default: 0 })
  averageSendTime!: number;

  @Column('timestamp', { nullable: true })
  lastSentAt?: Date;

  @Column('text', { nullable: true })
  lastError?: string;

  @Column('json', { nullable: true })
  deliveryStats?: {
    hourly: Record<string, number>;
    daily: Record<string, number>;
    monthly: Record<string, number>;
  };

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