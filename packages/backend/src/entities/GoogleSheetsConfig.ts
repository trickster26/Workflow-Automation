import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('google_sheets_configs')
export class GoogleSheetsConfig {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('varchar', { length: 500 })
  spreadsheetId!: string;

  @Column('varchar', { length: 200, nullable: true })
  spreadsheetName?: string;

  @Column('varchar', { length: 100, nullable: true })
  sheetName?: string;

  @Column('varchar', { length: 50, default: 'service-account' })
  authType!: string; // 'service-account', 'oauth2'

  @Column('text', { nullable: true })
  serviceAccountKey?: string; // Encrypted JSON key

  @Column('varchar', { length: 500, nullable: true })
  accessToken?: string; // Encrypted OAuth2 token

  @Column('varchar', { length: 500, nullable: true })
  refreshToken?: string; // Encrypted refresh token

  @Column('timestamp', { nullable: true })
  tokenExpiresAt?: Date;

  @Column('json', { nullable: true })
  permissions?: string[]; // 'read', 'write', 'share'

  @Column('json', { nullable: true })
  defaultRange?: string; // e.g., 'A1:Z1000'

  @Column('boolean', { default: true })
  includeHeaders!: boolean;

  @Column('varchar', { length: 50, default: 'rows' })
  dataFormat!: string; // 'rows', 'columns', 'formatted'

  @Column('boolean', { default: false })
  autoCreateSheets!: boolean;

  @Column('json', { nullable: true })
  columnMappings?: Record<string, string>;

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('int', { default: 0 })
  totalRequests!: number;

  @Column('int', { default: 0 })
  successfulRequests!: number;

  @Column('int', { default: 0 })
  failedRequests!: number;

  @Column('bigint', { default: 0 })
  totalResponseTime!: number;

  @Column('int', { default: 0 })
  averageResponseTime!: number;

  @Column('int', { default: 0 })
  rateLimitHits!: number;

  @Column('timestamp', { nullable: true })
  lastUsedAt?: Date;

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