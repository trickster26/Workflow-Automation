import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('sms_configs')
export class SmsConfig {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('varchar', { length: 50 })
  provider!: string;

  @Column('varchar', { length: 255 })
  accountSid!: string; // For Twilio: Account SID, For Rackspace: Email/Username

  @Column('varchar', { length: 500 })
  authToken!: string; // For Twilio: Auth Token, For Rackspace: Password

  @Column('varchar', { length: 500, nullable: true })
  apiKey?: string; // For providers that use API keys instead of tokens

  @Column('varchar', { length: 255, nullable: true })
  region?: string; // For AWS SNS, Azure SMS

  @Column('varchar', { length: 20 })
  fromNumber!: string;

  @Column('varchar', { length: 255, nullable: true })
  apiEndpoint?: string;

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