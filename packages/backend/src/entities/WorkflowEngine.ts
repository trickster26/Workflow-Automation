import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';
import { Workflow } from './Workflow.js';

export type NodeType = 
  | 'trigger' 
  | 'action' 
  | 'condition' 
  | 'transform' 
  | 'loop' 
  | 'delay' 
  | 'webhook' 
  | 'schedule' 
  | 'email' 
  | 'notification' 
  | 'database' 
  | 'api' 
  | 'file' 
  | 'sheets';

export type ExecutionStatus = 
  | 'pending' 
  | 'running' 
  | 'completed' 
  | 'failed' 
  | 'cancelled' 
  | 'timeout' 
  | 'partial';

export interface WorkflowNode {
  id: string;
  type: NodeType;
  name: string;
  description?: string;
  position: { x: number; y: number };
  config: Record<string, any>;
  inputs: string[];
  outputs: string[];
  retryAttempts?: number;
  timeout?: number;
  enabled: boolean;
}

export interface NodeExecution {
  nodeId: string;
  status: ExecutionStatus;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  input?: any;
  output?: any;
  error?: string;
  retryCount: number;
  logs: Array<{
    timestamp: Date;
    level: 'info' | 'warn' | 'error' | 'debug';
    message: string;
    data?: any;
  }>;
}

@Entity('workflow_executions')
export class WorkflowEngine {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('int')
  workflowId!: number;

  @Column('varchar', { length: 100, nullable: true })
  name?: string;

  @Column('varchar', { length: 50, default: 'pending' })
  status!: ExecutionStatus;

  @Column('varchar', { length: 50, default: 'manual' })
  triggerType!: string; // 'manual', 'schedule', 'webhook', 'api'

  @Column('json', { nullable: true })
  triggerData?: Record<string, any>;

  @Column('json')
  workflowDefinition!: {
    nodes: WorkflowNode[];
    connections: Array<{
      source: string;
      target: string;
      sourceOutput?: string;
      targetInput?: string;
    }>;
  };

  @Column('json', { default: () => "'[]'" })
  nodeExecutions!: NodeExecution[];

  @Column('timestamp', { nullable: true })
  startTime?: Date;

  @Column('timestamp', { nullable: true })
  endTime?: Date;

  @Column('bigint', { nullable: true })
  duration?: number; // milliseconds

  @Column('int', { default: 0 })
  totalNodes!: number;

  @Column('int', { default: 0 })
  completedNodes!: number;

  @Column('int', { default: 0 })
  failedNodes!: number;

  @Column('int', { default: 0 })
  skippedNodes!: number;

  @Column('float', { default: 0 })
  progressPercent!: number;

  @Column('varchar', { length: 50, default: 'sequential' })
  executionMode!: string; // 'sequential', 'parallel', 'conditional'

  @Column('int', { default: 1 })
  maxParallelNodes!: number;

  @Column('int', { default: 300000 })
  executionTimeout!: number; // milliseconds

  @Column('boolean', { default: true })
  enableRetries!: boolean;

  @Column('int', { default: 3 })
  maxRetries!: number;

  @Column('int', { default: 1000 })
  retryDelay!: number; // milliseconds

  @Column('boolean', { default: false })
  enableBreakpoints!: boolean;

  @Column('json', { nullable: true })
  breakpoints?: string[]; // Node IDs where execution should pause

  @Column('json', { nullable: true })
  variables?: Record<string, any>; // Global workflow variables

  @Column('json', { nullable: true })
  environment?: Record<string, any>; // Environment variables for this execution

  @Column('text', { nullable: true })
  executionPlan?: string; // JSON string of planned execution order

  @Column('json', { nullable: true })
  performance?: {
    memoryUsage: number;
    cpuUsage: number;
    networkRequests: number;
    databaseQueries: number;
    apiCalls: number;
  };

  @Column('boolean', { default: false })
  isPaused!: boolean;

  @Column('varchar', { length: 100, nullable: true })
  pausedAt?: string; // Node ID where execution is paused

  @Column('text', { nullable: true })
  errorMessage?: string;

  @Column('json', { nullable: true })
  errorStack?: string[];

  @Column('json', { nullable: true })
  logs?: Array<{
    timestamp: Date;
    level: 'info' | 'warn' | 'error' | 'debug';
    nodeId?: string;
    message: string;
    data?: any;
  }>;

  @Column('int', { default: 1 })
  priority!: number; // 1-10, higher is more priority

  @Column('json', { nullable: true })
  tags?: string[];

  @Column('varchar', { length: 255, nullable: true })
  executionContext?: string; // Additional context about how this was triggered

  @Column('boolean', { default: false })
  isDebugMode!: boolean;

  @Column('json', { nullable: true })
  debugData?: Record<string, any>;

  @Column('json', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;

  @ManyToOne(() => Workflow, workflow => workflow.id)
  @JoinColumn({ name: 'workflowId' })
  workflow!: Workflow;
}