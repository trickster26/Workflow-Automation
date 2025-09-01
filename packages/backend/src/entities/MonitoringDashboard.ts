import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

export type MetricType = 'counter' | 'gauge' | 'histogram' | 'summary';
export type AlertSeverity = 'info' | 'warning' | 'critical' | 'emergency';
export type AlertStatus = 'active' | 'resolved' | 'acknowledged' | 'suppressed';
export type DashboardType = 'system' | 'workflow' | 'integration' | 'custom';

export interface MetricDataPoint {
  timestamp: Date;
  value: number;
  labels?: Record<string, string>;
}

export interface ChartConfig {
  type: 'line' | 'bar' | 'pie' | 'gauge' | 'table' | 'stat';
  title: string;
  description?: string;
  query: string;
  timeRange: string;
  refreshInterval: number;
  thresholds?: Array<{
    value: number;
    color: string;
    label?: string;
  }>;
  displayOptions?: {
    showLegend?: boolean;
    showGrid?: boolean;
    yAxisLabel?: string;
    xAxisLabel?: string;
    unit?: string;
    decimals?: number;
  };
}

@Entity('monitoring_dashboards')
export class MonitoringDashboard {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('varchar', { length: 50, default: 'custom' })
  type!: DashboardType;

  @Column('json')
  layout!: {
    panels: Array<{
      id: string;
      title: string;
      type: string;
      position: { x: number; y: number; w: number; h: number };
      config: ChartConfig;
    }>;
    settings: {
      theme: 'light' | 'dark';
      autoRefresh: boolean;
      refreshInterval: number;
      timeZone: string;
    };
  };

  @Column('json', { nullable: true })
  variables?: Array<{
    name: string;
    type: 'query' | 'constant' | 'interval' | 'custom';
    query?: string;
    options?: string[];
    defaultValue?: string;
    label: string;
    description?: string;
  }>;

  @Column('json', { nullable: true })
  alerts?: Array<{
    id: string;
    name: string;
    condition: string;
    severity: AlertSeverity;
    enabled: boolean;
    notificationChannels: string[];
    description?: string;
  }>;

  @Column('boolean', { default: false })
  isPublic!: boolean;

  @Column('boolean', { default: false })
  isTemplate!: boolean;

  @Column('json', { nullable: true })
  tags?: string[];

  @Column('varchar', { length: 100, nullable: true })
  category?: string;

  @Column('int', { default: 0 })
  viewCount!: number;

  @Column('int', { default: 0 })
  cloneCount!: number;

  @Column('timestamp', { nullable: true })
  lastViewedAt?: Date;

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

@Entity('system_metrics')
export class SystemMetric {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('varchar', { length: 50, default: 'gauge' })
  type!: MetricType;

  @Column('text', { nullable: true })
  description?: string;

  @Column('varchar', { length: 100, nullable: true })
  unit?: string;

  @Column('json', { nullable: true })
  labels?: Record<string, string>;

  @Column('float')
  value!: number;

  @Column('timestamp', { default: () => 'CURRENT_TIMESTAMP' })
  timestamp!: Date;

  @Column('varchar', { length: 100, nullable: true })
  source?: string; // workflow, integration, system

  @Column('varchar', { length: 100, nullable: true })
  sourceId?: string; // workflow ID, integration ID, etc.

  @Column('json', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;
}

@Entity('system_alerts')
export class SystemAlert {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('text')
  description!: string;

  @Column('varchar', { length: 50, default: 'warning' })
  severity!: AlertSeverity;

  @Column('varchar', { length: 50, default: 'active' })
  status!: AlertStatus;

  @Column('text')
  condition!: string; // Query or rule that triggered the alert

  @Column('json', { nullable: true })
  labels?: Record<string, string>;

  @Column('float', { nullable: true })
  currentValue?: number;

  @Column('float', { nullable: true })
  thresholdValue?: number;

  @Column('varchar', { length: 100, nullable: true })
  source?: string; // workflow, integration, system

  @Column('varchar', { length: 100, nullable: true })
  sourceId?: string;

  @Column('timestamp', { nullable: true })
  triggeredAt?: Date;

  @Column('timestamp', { nullable: true })
  resolvedAt?: Date;

  @Column('timestamp', { nullable: true })
  acknowledgedAt?: Date;

  @Column('varchar', { length: 100, nullable: true })
  acknowledgedBy?: string;

  @Column('text', { nullable: true })
  acknowledgedNote?: string;

  @Column('int', { default: 0 })
  escalationLevel!: number;

  @Column('json', { nullable: true })
  notificationsSent?: Array<{
    channel: string;
    sentAt: Date;
    success: boolean;
    error?: string;
  }>;

  @Column('json', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}

@Entity('system_logs')
export class SystemLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('varchar', { length: 50, default: 'info' })
  level!: string; // debug, info, warn, error, fatal

  @Column('text')
  message!: string;

  @Column('varchar', { length: 100, nullable: true })
  logger?: string; // service name or module

  @Column('varchar', { length: 100, nullable: true })
  source?: string; // workflow, integration, system

  @Column('varchar', { length: 100, nullable: true })
  sourceId?: string;

  @Column('varchar', { length: 100, nullable: true })
  userId?: string;

  @Column('varchar', { length: 100, nullable: true })
  correlationId?: string; // For tracing requests across services

  @Column('text', { nullable: true })
  stackTrace?: string;

  @Column('json', { nullable: true })
  context?: Record<string, any>; // Additional context data

  @Column('json', { nullable: true })
  labels?: Record<string, string>;

  @Column('varchar', { length: 200, nullable: true })
  requestId?: string;

  @Column('varchar', { length: 100, nullable: true })
  sessionId?: string;

  @Column('varchar', { length: 45, nullable: true })
  ipAddress?: string;

  @Column('varchar', { length: 500, nullable: true })
  userAgent?: string;

  @Column('varchar', { length: 10, nullable: true })
  httpMethod?: string;

  @Column('varchar', { length: 500, nullable: true })
  httpUrl?: string;

  @Column('int', { nullable: true })
  httpStatusCode?: number;

  @Column('int', { nullable: true })
  responseTime?: number; // milliseconds

  @Column('timestamp', { default: () => 'CURRENT_TIMESTAMP' })
  timestamp!: Date;

  @CreateDateColumn()
  createdAt!: Date;
}

@Entity('performance_metrics')
export class PerformanceMetric {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('varchar', { length: 100 })
  category!: string; // system, workflow, integration, api

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('float')
  value!: number;

  @Column('varchar', { length: 50, nullable: true })
  unit?: string;

  @Column('json', { nullable: true })
  dimensions?: Record<string, string>; // Additional categorization

  @Column('varchar', { length: 100, nullable: true })
  source?: string;

  @Column('varchar', { length: 100, nullable: true })
  sourceId?: string;

  @Column('timestamp', { default: () => 'CURRENT_TIMESTAMP' })
  timestamp!: Date;

  @Column('json', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;
}

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  action!: string; // create, update, delete, execute, etc.

  @Column('varchar', { length: 100 })
  entityType!: string; // workflow, user, integration, etc.

  @Column('varchar', { length: 100, nullable: true })
  entityId?: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('json', { nullable: true })
  oldValues?: Record<string, any>;

  @Column('json', { nullable: true })
  newValues?: Record<string, any>;

  @Column('varchar', { length: 45, nullable: true })
  ipAddress?: string;

  @Column('varchar', { length: 500, nullable: true })
  userAgent?: string;

  @Column('varchar', { length: 100, nullable: true })
  sessionId?: string;

  @Column('boolean', { default: true })
  success!: boolean;

  @Column('text', { nullable: true })
  errorMessage?: string;

  @Column('json', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;
}