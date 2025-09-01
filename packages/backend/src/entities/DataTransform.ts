import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('data_transforms')
export class DataTransform {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('varchar', { length: 50 })
  transformType!: string; // 'json', 'array', 'string', 'math', 'date', 'conditional', 'mapping', 'validation'

  @Column('json')
  configuration!: Record<string, any>;

  @Column('json', { nullable: true })
  inputSchema?: Record<string, any>;

  @Column('json', { nullable: true })
  outputSchema?: Record<string, any>;

  @Column('json', { nullable: true })
  sampleInput?: any;

  @Column('json', { nullable: true })
  sampleOutput?: any;

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('varchar', { length: 20, default: 'draft' })
  status!: string; // 'draft', 'published', 'deprecated'

  @Column('text', { nullable: true })
  code?: string; // Custom JavaScript/Python code for advanced transformations

  @Column('varchar', { length: 50, default: 'javascript' })
  codeLanguage!: string; // 'javascript', 'python', 'jsonpath', 'jmespath'

  @Column('json', { nullable: true })
  testCases?: Array<{
    input: any;
    expectedOutput: any;
    description?: string;
  }>;

  @Column('boolean', { default: false })
  isTemplate!: boolean;

  @Column('varchar', { length: 100, nullable: true })
  category?: string;

  @Column('json', { nullable: true })
  tags?: string[];

  @Column('int', { default: 1 })
  version!: number;

  @Column('int', { default: 0 })
  usageCount!: number;

  @Column('int', { default: 0 })
  successCount!: number;

  @Column('int', { default: 0 })
  errorCount!: number;

  @Column('bigint', { default: 0 })
  totalExecutionTime!: number;

  @Column('int', { default: 0 })
  averageExecutionTime!: number;

  @Column('timestamp', { nullable: true })
  lastUsedAt?: Date;

  @Column('text', { nullable: true })
  lastError?: string;

  @Column('boolean', { default: false })
  enableCaching!: boolean;

  @Column('int', { default: 300000 })
  cacheTimeout!: number; // milliseconds

  @Column('int', { default: 10000 })
  executionTimeout!: number; // milliseconds

  @Column('boolean', { default: true })
  enableValidation!: boolean;

  @Column('boolean', { default: true })
  enableLogging!: boolean;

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