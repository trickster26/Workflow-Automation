import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  Index,
} from 'typeorm';

export enum ExecutionMode {
  MANUAL = 'manual',
  TRIGGER = 'trigger',
  WEBHOOK = 'webhook',
  ERROR_TRIGGER = 'error-trigger',
  RETRY = 'retry',
}

export enum ExecutionStatus {
  RUNNING = 'running',
  SUCCESS = 'success',
  ERROR = 'error',
  CANCELED = 'canceled',
  WAITING = 'waiting',
  WARNING = 'warning',
}

@Entity('workflow_executions')
@Index(['workflowId', 'status'])
@Index(['userId', 'status'])
@Index(['startedAt'])
export class WorkflowExecution {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: ExecutionMode,
  })
  mode: ExecutionMode;

  @Column({
    type: 'enum',
    enum: ExecutionStatus,
  })
  status: ExecutionStatus;

  @CreateDateColumn()
  startedAt: Date;

  @Column({ type: 'datetime', nullable: true })
  stoppedAt?: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'longtext', nullable: true })
  data?: string; // JSON stringified execution data

  @Column({ type: 'text', nullable: true })
  error?: string; // JSON stringified error

  @Column({ type: 'datetime', nullable: true })
  waitTill?: Date;

  @ManyToOne('Workflow', (workflow: any) => workflow.executions, { onDelete: 'CASCADE' })
  workflow: any;

  @Column({ type: 'varchar', length: 36 })
  workflowId: string;

  @ManyToOne('User', (user: any) => user.executions, { onDelete: 'CASCADE' })
  user: any;

  @Column({ type: 'varchar', length: 36 })
  userId: string;

  @Column({ type: 'int', default: 0 })
  retryCount: number;

  @Column({ type: 'json', nullable: true })
  metadata?: {
    executionTime?: number;
    nodeExecutionOrder?: string[];
    lastNodeExecuted?: string;
  };

  get executionData(): any {
    return this.data ? JSON.parse(this.data) : null;
  }

  set executionData(data: any) {
    this.data = data ? JSON.stringify(data) : undefined;
  }

  get executionError(): any {
    return this.error ? JSON.parse(this.error) : null;
  }

  set executionError(error: any) {
    this.error = error ? JSON.stringify(error) : undefined;
  }
}