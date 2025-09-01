import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('api_service_configs')
export class ApiServiceConfig {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('varchar', { length: 50 })
  type!: string; // 'rest', 'graphql', 'soap', 'openapi'

  @Column('varchar', { length: 500 })
  baseUrl!: string;

  @Column('varchar', { length: 500, nullable: true })
  schemaUrl?: string; // OpenAPI spec URL, GraphQL schema endpoint, WSDL URL

  @Column('text', { nullable: true })
  schemaDefinition?: string; // Cached schema/specification content

  @Column('varchar', { length: 50, nullable: true })
  schemaVersion?: string; // OpenAPI version, GraphQL schema version

  // Authentication
  @Column('varchar', { length: 50, nullable: true })
  authentication?: string; // 'none', 'bearer', 'basic', 'api-key', 'oauth2', 'custom'

  @Column('varchar', { length: 500, nullable: true })
  authValue?: string; // Encrypted auth token/key

  @Column('varchar', { length: 100, nullable: true })
  authHeader?: string; // Header name for API key auth

  @Column('varchar', { length: 255, nullable: true })
  authUsername?: string; // For basic auth

  @Column('varchar', { length: 500, nullable: true })
  authPassword?: string; // Encrypted password

  // OAuth2 specific
  @Column('varchar', { length: 500, nullable: true })
  clientId?: string; // Encrypted

  @Column('varchar', { length: 500, nullable: true })
  clientSecret?: string; // Encrypted

  @Column('varchar', { length: 500, nullable: true })
  tokenUrl?: string;

  @Column('varchar', { length: 500, nullable: true })
  refreshToken?: string; // Encrypted

  @Column('varchar', { length: 1000, nullable: true })
  scopes?: string; // Comma-separated scopes

  // Request settings
  @Column('json', { nullable: true })
  defaultHeaders?: Record<string, string>;

  @Column('json', { nullable: true })
  defaultParams?: Record<string, string>;

  @Column('int', { default: 30000 })
  timeout!: number;

  @Column('boolean', { default: true })
  followRedirects!: boolean;

  @Column('boolean', { default: true })
  verifySSL!: boolean;

  @Column('int', { default: 3 })
  maxRetries!: number;

  @Column('int', { default: 1000 })
  retryDelay!: number; // milliseconds

  // Rate limiting
  @Column('int', { default: 0 })
  rateLimitRequests!: number; // 0 = no limit

  @Column('int', { default: 60000 })
  rateLimitWindow!: number; // milliseconds

  // Response handling
  @Column('boolean', { default: true })
  enableCaching!: boolean;

  @Column('int', { default: 300000 })
  cacheTimeout!: number; // milliseconds

  @Column('json', { nullable: true })
  responseTransforms?: any[]; // Array of transformation rules

  @Column('json', { nullable: true })
  errorMapping?: Record<string, string>; // Map error codes to messages

  // Service discovery
  @Column('boolean', { default: false })
  autoDiscovery!: boolean; // Auto-discover endpoints from schema

  @Column('timestamp', { nullable: true })
  lastSchemaUpdate?: Date;

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('int', { default: 0 })
  priority!: number;

  // Statistics
  @Column('int', { default: 0 })
  totalRequests!: number;

  @Column('int', { default: 0 })
  successfulRequests!: number;

  @Column('int', { default: 0 })
  failedRequests!: number;

  @Column('int', { default: 0 })
  cacheHits!: number;

  @Column('int', { default: 0 })
  cacheMisses!: number;

  @Column('bigint', { default: 0 })
  totalResponseTime!: number; // Total response time in milliseconds

  @Column('timestamp', { nullable: true })
  lastUsedAt?: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => User, user => user.id)
  @JoinColumn({ name: 'userId' })
  user!: User;
}