import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User.js';

@Entity('file_storage_configs')
export class FileStorageConfig {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('int')
  userId!: number;

  @Column('varchar', { length: 100 })
  name!: string;

  @Column('varchar', { length: 50 })
  provider!: string; // 's3', 'google-drive', 'dropbox', 'azure-blob', 'local'

  // AWS S3 / Azure Blob Storage
  @Column('varchar', { length: 255, nullable: true })
  accessKeyId?: string; // Encrypted

  @Column('varchar', { length: 500, nullable: true })
  secretAccessKey?: string; // Encrypted

  @Column('varchar', { length: 100, nullable: true })
  region?: string;

  @Column('varchar', { length: 255, nullable: true })
  bucket?: string; // S3 bucket or Azure container

  @Column('varchar', { length: 500, nullable: true })
  endpoint?: string; // Custom S3 endpoint or Azure blob endpoint

  // Google Drive
  @Column('text', { nullable: true })
  serviceAccountKey?: string; // Encrypted JSON key

  @Column('varchar', { length: 255, nullable: true })
  driveId?: string; // Shared drive ID (optional)

  // Dropbox
  @Column('varchar', { length: 500, nullable: true })
  accessToken?: string; // Encrypted

  @Column('varchar', { length: 500, nullable: true })
  refreshToken?: string; // Encrypted

  @Column('varchar', { length: 255, nullable: true })
  appKey?: string; // Encrypted

  @Column('varchar', { length: 255, nullable: true })
  appSecret?: string; // Encrypted

  // Local Storage
  @Column('varchar', { length: 500, nullable: true })
  basePath?: string; // Local file system path

  // Common settings
  @Column('varchar', { length: 255, default: '/' })
  defaultPath!: string; // Default folder/path for uploads

  @Column('int', { default: 104857600 }) // 100MB
  maxFileSize!: number; // Max file size in bytes

  @Column('varchar', { length: 500, nullable: true })
  allowedExtensions?: string; // Comma-separated list of allowed extensions

  @Column('boolean', { default: true })
  isActive!: boolean;

  @Column('int', { default: 0 })
  priority!: number; // For load balancing

  @Column('int', { default: 1000 })
  dailyLimit!: number; // Daily upload limit

  @Column('int', { default: 0 })
  dailyUsed!: number; // Daily uploads used

  @Column('date', { nullable: true })
  lastResetDate?: Date; // For daily limit reset

  // Statistics
  @Column('int', { default: 0 })
  totalUploads!: number;

  @Column('int', { default: 0 })
  successfulUploads!: number;

  @Column('int', { default: 0 })
  failedUploads!: number;

  @Column('bigint', { default: 0 })
  totalBytesUploaded!: number; // Total bytes uploaded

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