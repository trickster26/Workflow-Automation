import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

export type TemplateStatus = 'draft' | 'published' | 'archived' | 'rejected';
export type TemplateCategory = 
  | 'automation' 
  | 'integration' 
  | 'data-processing' 
  | 'notification' 
  | 'monitoring' 
  | 'marketing' 
  | 'productivity' 
  | 'finance' 
  | 'e-commerce' 
  | 'social-media' 
  | 'analytics' 
  | 'utility';

export interface TemplateNode {
  id: string;
  type: string;
  name: string;
  position: { x: number; y: number };
  config: Record<string, any>;
  description?: string;
}

export interface TemplateConnection {
  source: string;
  target: string;
  sourceOutput?: string;
  targetInput?: string;
}

export interface TemplateVariable {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  description: string;
  defaultValue?: any;
  required: boolean;
  validation?: {
    pattern?: string;
    min?: number;
    max?: number;
    options?: any[];
  };
}

@Entity('workflow_templates')
export class WorkflowTemplate {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  authorId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('text')
  description!: string;

  @Column('text', { nullable: true })
  longDescription?: string;

  @Column('varchar', { length: 50, default: 'draft' })
  status!: TemplateStatus;

  @Column('varchar', { length: 50, default: 'automation' })
  category!: TemplateCategory;

  @Column('json', { nullable: true })
  subcategories?: string[];

  @Column('json', { nullable: true })
  tags?: string[];

  @Column('varchar', { length: 10, default: '1.0.0' })
  version!: string;

  @Column('json', { nullable: true })
  versionHistory?: Array<{
    version: string;
    date: Date;
    changes: string;
    breaking?: boolean;
  }>;

  @Column('json')
  workflow!: {
    nodes: TemplateNode[];
    connections: TemplateConnection[];
  };

  @Column('json', { nullable: true })
  variables?: TemplateVariable[];

  @Column('json', { nullable: true })
  requiredIntegrations?: Array<{
    type: string;
    name: string;
    optional?: boolean;
    description?: string;
  }>;

  @Column('json', { nullable: true })
  setupInstructions?: Array<{
    step: number;
    title: string;
    description: string;
    type: 'text' | 'code' | 'image' | 'link';
    content?: string;
  }>;

  @Column('text', { nullable: true })
  previewImage?: string; // Base64 or URL

  @Column('json', { nullable: true })
  screenshots?: string[]; // Array of URLs or base64

  @Column('text', { nullable: true })
  demoUrl?: string;

  @Column('text', { nullable: true })
  documentationUrl?: string;

  @Column('text', { nullable: true })
  sourceCodeUrl?: string;

  @Column('varchar', { length: 20, default: 'free' })
  pricing!: string; // 'free', 'premium', 'custom'

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  price?: number;

  @Column('varchar', { length: 20, nullable: true })
  currency?: string;

  @Column('varchar', { length: 50, nullable: true })
  license?: string; // 'MIT', 'GPL', 'Commercial', etc.

  @Column('varchar', { length: 50, default: 'beginner' })
  difficulty!: string; // 'beginner', 'intermediate', 'advanced', 'expert'

  @Column('int', { default: 0 })
  estimatedSetupTime!: number; // minutes

  @Column('boolean', { default: true })
  isPublic!: boolean;

  @Column('boolean', { default: false })
  isFeatured!: boolean;

  @Column('boolean', { default: false })
  isOfficial!: boolean; // Created by platform team

  @Column('boolean', { default: true })
  allowComments!: boolean;

  @Column('boolean', { default: true })
  allowRatings!: boolean;

  @Column('int', { default: 0 })
  downloadCount!: number;

  @Column('int', { default: 0 })
  installCount!: number;

  @Column('int', { default: 0 })
  likeCount!: number;

  @Column('int', { default: 0 })
  viewCount!: number;

  @Column('int', { default: 0 })
  forkCount!: number;

  @Column('float', { default: 0 })
  averageRating!: number;

  @Column('int', { default: 0 })
  ratingCount!: number;

  @Column('json', { nullable: true })
  ratingDistribution?: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };

  @Column('varchar', { length: 100, nullable: true })
  minimumPlatformVersion?: string;

  @Column('json', { nullable: true })
  compatibility?: {
    platforms: string[];
    nodeVersions: string[];
    features: string[];
  };

  @Column('json', { nullable: true })
  keywords?: string[];

  @Column('json', { nullable: true })
  relatedTemplates?: number[];

  @Column('timestamp', { nullable: true })
  publishedAt?: Date;

  @Column('timestamp', { nullable: true })
  lastUsedAt?: Date;

  @Column('varchar', { length: 100, nullable: true })
  reviewedBy?: string;

  @Column('timestamp', { nullable: true })
  reviewedAt?: Date;

  @Column('text', { nullable: true })
  reviewNotes?: string;

  @Column('json', { nullable: true })
  metrics?: {
    successRate: number;
    avgExecutionTime: number;
    popularityScore: number;
    qualityScore: number;
  };

  @Column('json', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'authorId' })
  author!: User;
}

@Entity('template_reviews')
export class TemplateReview {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  templateId!: number;

  @Column('int')
  userId!: number;

  @Column('int')
  rating!: number; // 1-5

  @Column('text', { nullable: true })
  title?: string;

  @Column('text', { nullable: true })
  comment?: string;

  @Column('json', { nullable: true })
  pros?: string[];

  @Column('json', { nullable: true })
  cons?: string[];

  @Column('boolean', { default: false })
  isVerifiedPurchase!: boolean;

  @Column('varchar', { length: 100, nullable: true })
  usedVersion?: string;

  @Column('int', { default: 0 })
  helpfulCount!: number;

  @Column('int', { default: 0 })
  reportCount!: number;

  @Column('boolean', { default: false })
  isHidden!: boolean;

  @Column('varchar', { length: 100, nullable: true })
  moderatedBy?: string;

  @Column('text', { nullable: true })
  moderationReason?: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => WorkflowTemplate, template => template.id)
  @JoinColumn({ name: 'templateId' })
  template!: WorkflowTemplate;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;
}

@Entity('template_installations')
export class TemplateInstallation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  templateId!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  templateVersion!: string;

  @Column('varchar', { length: 100, nullable: true })
  workflowId?: string; // Generated workflow ID after installation

  @Column('varchar', { length: 50, default: 'installed' })
  status!: string; // 'installed', 'updated', 'removed', 'failed'

  @Column('json', { nullable: true })
  customVariables?: Record<string, any>; // User's custom variable values

  @Column('json', { nullable: true })
  modifications?: Array<{
    nodeId: string;
    field: string;
    originalValue: any;
    newValue: any;
  }>;

  @Column('boolean', { default: false })
  isActive!: boolean;

  @Column('timestamp', { nullable: true })
  lastRunAt?: Date;

  @Column('int', { default: 0 })
  executionCount!: number;

  @Column('int', { default: 0 })
  successCount!: number;

  @Column('int', { default: 0 })
  errorCount!: number;

  @Column('text', { nullable: true })
  installationNotes?: string;

  @Column('json', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => WorkflowTemplate, template => template.id)
  @JoinColumn({ name: 'templateId' })
  template!: WorkflowTemplate;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;
}