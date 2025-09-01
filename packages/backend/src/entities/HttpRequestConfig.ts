import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('http_request_configs')
export class HttpRequestConfig {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('varchar', { length: 500 })
  baseUrl!: string;

  @Column('varchar', { length: 50, default: 'GET' })
  method!: string; // GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS

  @Column('json', { nullable: true })
  headers?: Record<string, string>; // Default headers

  @Column('varchar', { length: 50, nullable: true })
  authentication?: string; // 'none', 'bearer', 'basic', 'api-key', 'oauth2', 'digest'

  @Column('varchar', { length: 500, nullable: true })
  authValue?: string; // Encrypted auth token/key/credentials

  @Column('varchar', { length: 100, nullable: true })
  authHeader?: string; // Header name for API key auth

  @Column('varchar', { length: 255, nullable: true })
  authUsername?: string; // For basic/digest auth

  @Column('varchar', { length: 500, nullable: true })
  authPassword?: string; // Encrypted password for basic/digest auth

  @Column('json', { nullable: true })
  queryParams?: Record<string, string>; // Default query parameters

  @Column('varchar', { length: 50, default: 'application/json' })
  contentType!: string;

  @Column('boolean', { default: true })
  followRedirects!: boolean;

  @Column('int', { default: 30000 })
  timeout!: number; // milliseconds

  @Column('boolean', { default: true })
  verifySSL!: boolean;

  @Column('json', { nullable: true })
  proxy?: {
    host: string;
    port: number;
    auth?: {
      username: string;
      password: string;
    };
  };

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('int', { default: 0 })
  totalRequests!: number;

  @Column('int', { default: 0 })
  successfulRequests!: number;

  @Column('int', { default: 0 })
  failedRequests!: number;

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