import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

export type ErrorSeverity = 'low' | 'medium' | 'high' | 'critical';
export type ErrorStatus = 'new' | 'acknowledged' | 'in_progress' | 'resolved' | 'ignored';
export type RetryStrategy = 'exponential' | 'linear' | 'fixed' | 'immediate' | 'custom';

@Entity('error_handlers')
export class ErrorHandler {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('varchar', { length: 50, default: 'new' })
  status!: ErrorStatus;

  @Column('varchar', { length: 50, default: 'medium' })
  severity!: ErrorSeverity;

  @Column('varchar', { length: 100, nullable: true })
  errorType?: string; // 'network', 'validation', 'authentication', 'timeout', 'rate_limit', etc.

  @Column('json', { nullable: true })
  errorPatterns?: Array<{
    pattern: string;
    type: 'regex' | 'contains' | 'equals' | 'starts_with' | 'ends_with';
    field: 'message' | 'code' | 'stack' | 'type';
  }>;

  @Column('boolean', { default: true })
  enableRetries!: boolean;

  @Column('varchar', { length: 50, default: 'exponential' })
  retryStrategy!: RetryStrategy;

  @Column('int', { default: 3 })
  maxRetries!: number;

  @Column('int', { default: 1000 })
  initialDelay!: number; // milliseconds

  @Column('float', { default: 2.0 })
  backoffMultiplier!: number;

  @Column('int', { default: 30000 })
  maxDelay!: number; // milliseconds

  @Column('int', { default: 300000 })
  timeoutDuration!: number; // milliseconds

  @Column('json', { nullable: true })
  customDelaySequence?: number[]; // For custom retry strategy

  @Column('json', { nullable: true })
  retryConditions?: Array<{
    field: 'statusCode' | 'errorType' | 'message';
    operator: 'equals' | 'not_equals' | 'in' | 'not_in' | 'contains';
    value: any;
  }>;

  @Column('boolean', { default: false })
  enableCircuitBreaker!: boolean;

  @Column('int', { default: 5 })
  circuitBreakerThreshold!: number; // Number of failures to trigger circuit breaker

  @Column('int', { default: 60000 })
  circuitBreakerTimeout!: number; // Time to keep circuit open (milliseconds)

  @Column('boolean', { default: false })
  enableNotifications!: boolean;

  @Column('json', { nullable: true })
  notificationChannels?: Array<{
    type: 'email' | 'slack' | 'discord' | 'webhook';
    config: Record<string, any>;
    severity?: ErrorSeverity[];
  }>;

  @Column('boolean', { default: false })
  enableLogging!: boolean;

  @Column('varchar', { length: 50, default: 'error' })
  logLevel!: string; // 'debug', 'info', 'warn', 'error'

  @Column('boolean', { default: false })
  logStackTrace!: boolean;

  @Column('json', { nullable: true })
  logFilters?: Array<{
    field: string;
    exclude?: boolean;
  }>;

  @Column('boolean', { default: false })
  enableRecoveryActions!: boolean;

  @Column('json', { nullable: true })
  recoveryActions?: Array<{
    type: 'restart' | 'reset' | 'rollback' | 'custom';
    config: Record<string, any>;
    condition?: Record<string, any>;
  }>;

  @Column('boolean', { default: false })
  enableAutoResolution!: boolean;

  @Column('int', { default: 3 })
  autoResolutionThreshold!: number; // Number of successful attempts after error

  @Column('int', { default: 3600000 })
  autoResolutionTimeout!: number; // Time window for auto resolution (milliseconds)

  @Column('json', { nullable: true })
  metadata?: Record<string, any>;

  @Column('int', { default: 0 })
  totalErrors!: number;

  @Column('int', { default: 0 })
  resolvedErrors!: number;

  @Column('int', { default: 0 })
  retriedErrors!: number;

  @Column('int', { default: 0 })
  circuitBreakerTriggered!: number;

  @Column('timestamp', { nullable: true })
  lastErrorAt?: Date;

  @Column('timestamp', { nullable: true })
  lastResolutionAt?: Date;

  @Column('timestamp', { nullable: true })
  circuitOpenedAt?: Date;

  @Column('bigint', { default: 0 })
  totalDowntime!: number; // milliseconds

  @Column('float', { default: 0 })
  errorRate!: number; // errors per minute

  @Column('int', { default: 0 })
  avgResolutionTime!: number; // milliseconds

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;
}

@Entity('error_logs')
export class ErrorLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('int', { nullable: true })
  errorHandlerId?: number;

  @Column('varchar', { length: 100, nullable: true })
  workflowId?: string;

  @Column('varchar', { length: 100, nullable: true })
  nodeId?: string;

  @Column('varchar', { length: 100, nullable: true })
  executionId?: string;

  @Column('varchar', { length: 50, default: 'medium' })
  severity!: ErrorSeverity;

  @Column('varchar', { length: 100, nullable: true })
  errorType?: string;

  @Column('varchar', { length: 50, nullable: true })
  errorCode?: string;

  @Column('text')
  errorMessage!: string;

  @Column('text', { nullable: true })
  stackTrace?: string;

  @Column('json', { nullable: true })
  context?: Record<string, any>;

  @Column('json', { nullable: true })
  requestData?: Record<string, any>;

  @Column('json', { nullable: true })
  responseData?: Record<string, any>;

  @Column('varchar', { length: 50, default: 'new' })
  status!: ErrorStatus;

  @Column('int', { default: 0 })
  retryCount!: number;

  @Column('int', { default: 0 })
  maxRetries!: number;

  @Column('timestamp', { nullable: true })
  nextRetryAt?: Date;

  @Column('timestamp', { nullable: true })
  resolvedAt?: Date;

  @Column('text', { nullable: true })
  resolutionNotes?: string;

  @Column('varchar', { length: 100, nullable: true })
  resolvedBy?: string;

  @Column('boolean', { default: false })
  isAutoResolved!: boolean;

  @Column('json', { nullable: true })
  retryHistory?: Array<{
    attempt: number;
    timestamp: Date;
    delay: number;
    success: boolean;
    error?: string;
  }>;

  @Column('json', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;

  @ManyToOne(() => ErrorHandler, handler => handler.id)
  @JoinColumn({ name: 'errorHandlerId' })
  errorHandler?: ErrorHandler;
}