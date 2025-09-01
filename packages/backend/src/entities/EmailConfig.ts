import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('email_configs')
export class EmailConfig {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('varchar', { length: 50 })
  provider!: string;

  @Column('varchar', { length: 255 })
  host!: string;

  @Column('int')
  port!: number;

  @Column('boolean', { default: true })
  secure!: boolean;

  @Column('varchar', { length: 255 })
  username!: string;

  @Column('varchar', { length: 500 })
  password!: string; // For SMTP: app password, For SendGrid: API key, For Mailgun: API key

  @Column('varchar', { length: 500, nullable: true })
  apiKey?: string; // Alternative to password for some providers

  @Column('varchar', { length: 255, nullable: true })
  domain?: string; // For Mailgun, SES domain

  @Column('varchar', { length: 255 })
  fromEmail!: string;

  @Column('varchar', { length: 255, nullable: true })
  fromName?: string;

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('int', { default: 0 })
  priority!: number;

  @Column('int', { default: 0 })
  dailyLimit!: number;

  @Column('int', { default: 0 })
  dailyUsed!: number;

  @Column('json', { nullable: true })
  additionalSettings?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;
}