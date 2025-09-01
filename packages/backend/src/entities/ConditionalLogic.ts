import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('conditional_logic')
export class ConditionalLogic {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('varchar', { length: 50 })
  logicType!: string; // 'if-then-else', 'switch', 'loop', 'filter', 'router', 'merger', 'splitter'

  @Column('json')
  configuration!: Record<string, any>;

  @Column('json', { nullable: true })
  conditions!: Array<{
    id: string;
    type: 'if' | 'elseif' | 'else' | 'case' | 'default';
    condition?: {
      field: string;
      operator: string;
      value: any;
      dataType?: string;
    };
    actions: Array<{
      type: string;
      target?: string;
      parameters?: any;
    }>;
    priority?: number;
  }>;

  @Column('json', { nullable: true })
  inputSchema?: Record<string, any>;

  @Column('json', { nullable: true })
  outputSchema?: Record<string, any>;

  @Column('json', { nullable: true })
  testCases?: Array<{
    input: any;
    expectedOutputs: Record<string, any>;
    description?: string;
  }>;

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('varchar', { length: 20, default: 'draft' })
  status!: string; // 'draft', 'published', 'deprecated'

  @Column('boolean', { default: false })
  isTemplate!: boolean;

  @Column('varchar', { length: 100, nullable: true })
  category?: string;

  @Column('json', { nullable: true })
  tags?: string[];

  @Column('int', { default: 1 })
  version!: number;

  @Column('boolean', { default: false })
  enableLogging!: boolean;

  @Column('boolean', { default: false })
  enableMetrics!: boolean;

  @Column('int', { default: 10000 })
  executionTimeout!: number; // milliseconds

  @Column('int', { default: 1000 })
  maxIterations!: number; // For loops

  @Column('boolean', { default: false })
  allowParallelExecution!: boolean;

  @Column('int', { default: 5 })
  maxParallelBranches!: number;

  @Column('int', { default: 0 })
  executionCount!: number;

  @Column('int', { default: 0 })
  successCount!: number;

  @Column('int', { default: 0 })
  errorCount!: number;

  @Column('bigint', { default: 0 })
  totalExecutionTime!: number;

  @Column('int', { default: 0 })
  averageExecutionTime!: number;

  @Column('json', { nullable: true })
  branchStatistics?: Record<string, {
    executionCount: number;
    successCount: number;
    errorCount: number;
    averageExecutionTime: number;
  }>;

  @Column('timestamp', { nullable: true })
  lastExecutedAt?: Date;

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