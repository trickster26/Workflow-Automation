import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('schedule_triggers')
export class ScheduleTrigger {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('varchar', { length: 200 })
  cronExpression!: string;

  @Column('varchar', { length: 50 })
  timezone!: string;

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('int', { nullable: true })
  workflowId?: number;

  @Column('json', { nullable: true })
  payload?: Record<string, any>;

  @Column('json', { nullable: true })
  webhookUrl?: string;

  @Column('varchar', { length: 50, default: 'workflow' })
  triggerType!: string; // 'workflow', 'webhook', 'email'

  @Column('json', { nullable: true })
  config?: Record<string, any>;

  @Column('timestamp', { nullable: true })
  nextRunAt?: Date;

  @Column('timestamp', { nullable: true })
  lastRunAt?: Date;

  @Column('varchar', { length: 50, nullable: true })
  lastRunStatus?: string; // 'success', 'failed', 'timeout'

  @Column('text', { nullable: true })
  lastErrorMessage?: string;

  @Column('int', { default: 0 })
  totalRuns!: number;

  @Column('int', { default: 0 })
  successfulRuns!: number;

  @Column('int', { default: 0 })
  failedRuns!: number;

  @Column('int', { default: 60000 })
  timeoutMs!: number;

  @Column('int', { default: 3 })
  maxRetries!: number;

  @Column('int', { default: 1000 })
  retryDelay!: number;

  @Column('boolean', { default: false })
  runOnStartup!: boolean;

  @Column('boolean', { default: false })
  runOnce!: boolean;

  @Column('timestamp', { nullable: true })
  startDate?: Date;

  @Column('timestamp', { nullable: true })
  endDate?: Date;

  @Column('bigint', { default: 0 })
  totalExecutionTime!: number;

  @Column('int', { default: 0 })
  averageExecutionTime!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;
}