import { Repository } from 'typeorm';
import { FileStorageConfig } from '../entities/FileStorageConfig.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';

// AWS S3
import AWS from 'aws-sdk';

// Google Drive
import { google } from 'googleapis';
import { JWT } from 'google-auth-library';

// Dropbox
import { Dropbox } from 'dropbox';
import fetch from 'node-fetch';

export interface FileUploadOptions {
  filename: string;
  contentType?: string;
  folder?: string;
  metadata?: Record<string, string>;
}

export interface FileUploadResult {
  success: boolean;
  fileId?: string;
  url?: string;
  size?: number;
  error?: string;
  provider: string;
  uploadTime: number;
}

export interface FileDownloadResult {
  success: boolean;
  stream?: Readable;
  buffer?: Buffer;
  contentType?: string;
  size?: number;
  error?: string;
}

export class FileStorageService {
  private fileStorageConfigRepo?: Repository<FileStorageConfig>;

  private getRepository(): Repository<FileStorageConfig> {
    if (!this.fileStorageConfigRepo) {
      this.fileStorageConfigRepo = getAppDataSource().getRepository(FileStorageConfig);
    }
    return this.fileStorageConfigRepo;
  }

  // Encrypt sensitive data
  private encryptValue(value: string): string {
    const algorithm = 'aes-256-cbc';
    const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipher(algorithm, key);
    let encrypted = cipher.update(value, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }

  // Decrypt sensitive data
  private decryptValue(encryptedValue: string): string {
    try {
      const algorithm = 'aes-256-cbc';
      const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
      const parts = encryptedValue.split(':');
      const iv = Buffer.from(parts[0], 'hex');
      const encrypted = parts[1];
      const decipher = crypto.createDecipher(algorithm, key);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch (error) {
      logger.error('Failed to decrypt value:', error);
      return encryptedValue;
    }
  }

  // Create file storage configuration
  async createFileStorageConfig(userId: number, config: Partial<FileStorageConfig>): Promise<FileStorageConfig> {
    const fileStorageConfig = this.getRepository().create({
      ...config,
      userId,
      // Encrypt sensitive fields
      accessKeyId: config.accessKeyId ? this.encryptValue(config.accessKeyId) : undefined,
      secretAccessKey: config.secretAccessKey ? this.encryptValue(config.secretAccessKey) : undefined,
      serviceAccountKey: config.serviceAccountKey ? this.encryptValue(config.serviceAccountKey) : undefined,
      accessToken: config.accessToken ? this.encryptValue(config.accessToken) : undefined,
      refreshToken: config.refreshToken ? this.encryptValue(config.refreshToken) : undefined,
      appKey: config.appKey ? this.encryptValue(config.appKey) : undefined,
      appSecret: config.appSecret ? this.encryptValue(config.appSecret) : undefined,
    });

    const saved = await this.getRepository().save(fileStorageConfig);
    logger.info('File storage configuration created:', { configId: saved.id, name: saved.name, provider: saved.provider });
    return saved;
  }

  // Get all file storage configurations for a user
  async getUserFileStorageConfigs(userId: number): Promise<FileStorageConfig[]> {
    return this.getRepository().find({
      where: { userId, isActive: true },
      order: { priority: 'ASC', id: 'DESC' },
    });
  }

  // Update file storage configuration
  async updateFileStorageConfig(configId: number, userId: number, updates: Partial<FileStorageConfig>): Promise<FileStorageConfig> {
    const config = await this.getRepository().findOne({
      where: { id: configId, userId },
    });

    if (!config) {
      throw new Error('File storage configuration not found');
    }

    // Encrypt sensitive fields if they are being updated
    if (updates.accessKeyId) {
      updates.accessKeyId = this.encryptValue(updates.accessKeyId);
    }
    if (updates.secretAccessKey) {
      updates.secretAccessKey = this.encryptValue(updates.secretAccessKey);
    }
    if (updates.serviceAccountKey) {
      updates.serviceAccountKey = this.encryptValue(updates.serviceAccountKey);
    }
    if (updates.accessToken) {
      updates.accessToken = this.encryptValue(updates.accessToken);
    }
    if (updates.refreshToken) {
      updates.refreshToken = this.encryptValue(updates.refreshToken);
    }
    if (updates.appKey) {
      updates.appKey = this.encryptValue(updates.appKey);
    }
    if (updates.appSecret) {
      updates.appSecret = this.encryptValue(updates.appSecret);
    }

    await this.getRepository().update(configId, updates);
    
    const updated = await this.getRepository().findOneOrFail({
      where: { id: configId },
    });

    logger.info('File storage configuration updated:', { configId, name: updated.name });
    return updated;
  }

  // Delete file storage configuration
  async deleteFileStorageConfig(configId: number, userId: number): Promise<void> {
    const result = await this.getRepository().delete({ id: configId, userId });
    
    if (result.affected === 0) {
      throw new Error('File storage configuration not found');
    }

    logger.info('File storage configuration deleted:', { configId });
  }

  // Upload file using specified configuration
  async uploadFile(configId: number, fileBuffer: Buffer, options: FileUploadOptions): Promise<FileUploadResult> {
    const config = await this.getRepository().findOne({
      where: { id: configId, isActive: true },
    });

    if (!config) {
      throw new Error('File storage configuration not found or inactive');
    }

    // Check daily limit
    const today = new Date().toISOString().split('T')[0];
    const lastResetDate = config.lastResetDate ? config.lastResetDate.toISOString().split('T')[0] : null;
    
    if (lastResetDate !== today) {
      // Reset daily counter
      config.dailyUsed = 0;
      config.lastResetDate = new Date();
      await this.getRepository().save(config);
    }

    if (config.dailyUsed >= config.dailyLimit) {
      throw new Error('Daily upload limit exceeded for this configuration');
    }

    // Check file size
    if (fileBuffer.length > config.maxFileSize) {
      throw new Error(`File size exceeds maximum allowed size of ${config.maxFileSize} bytes`);
    }

    // Check file extension
    if (config.allowedExtensions) {
      const allowedExts = config.allowedExtensions.split(',').map(ext => ext.trim().toLowerCase());
      const fileExt = path.extname(options.filename).toLowerCase().substring(1);
      
      if (allowedExts.length > 0 && !allowedExts.includes(fileExt)) {
        throw new Error(`File extension '.${fileExt}' is not allowed`);
      }
    }

    const startTime = Date.now();

    try {
      let result: FileUploadResult;

      switch (config.provider) {
        case 's3':
          result = await this.uploadToS3(config, fileBuffer, options);
          break;
        case 'google-drive':
          result = await this.uploadToGoogleDrive(config, fileBuffer, options);
          break;
        case 'dropbox':
          result = await this.uploadToDropbox(config, fileBuffer, options);
          break;
        case 'local':
          result = await this.uploadToLocal(config, fileBuffer, options);
          break;
        default:
          throw new Error(`Unsupported provider: ${config.provider}`);
      }

      result.uploadTime = Date.now() - startTime;
      result.provider = config.provider;

      // Update statistics
      await this.updateFileStorageStats(configId, true, fileBuffer.length);

      return result;

    } catch (error: any) {
      // Update statistics
      await this.updateFileStorageStats(configId, false, 0);

      return {
        success: false,
        error: error.message,
        provider: config.provider,
        uploadTime: Date.now() - startTime,
      };
    }
  }

  // AWS S3 Upload
  private async uploadToS3(config: FileStorageConfig, fileBuffer: Buffer, options: FileUploadOptions): Promise<FileUploadResult> {
    const s3Config = {
      accessKeyId: this.decryptValue(config.accessKeyId!),
      secretAccessKey: this.decryptValue(config.secretAccessKey!),
      region: config.region!,
    };

    if (config.endpoint) {
      (s3Config as any).endpoint = config.endpoint;
    }

    const s3 = new AWS.S3(s3Config);

    const folder = options.folder || config.defaultPath || '';
    const key = folder ? `${folder.replace(/^\/+|\/+$/g, '')}/${options.filename}` : options.filename;

    const uploadParams = {
      Bucket: config.bucket!,
      Key: key,
      Body: fileBuffer,
      ContentType: options.contentType || 'application/octet-stream',
      Metadata: options.metadata || {},
    };

    const result = await s3.upload(uploadParams).promise();

    return {
      success: true,
      fileId: result.Key,
      url: result.Location,
      size: fileBuffer.length,
    };
  }

  // Google Drive Upload
  private async uploadToGoogleDrive(config: FileStorageConfig, fileBuffer: Buffer, options: FileUploadOptions): Promise<FileUploadResult> {
    const serviceAccount = JSON.parse(this.decryptValue(config.serviceAccountKey!));
    
    const jwtClient = new JWT({
      email: serviceAccount.client_email,
      key: serviceAccount.private_key,
      scopes: ['https://www.googleapis.com/auth/drive.file'],
    });

    const drive = google.drive({ version: 'v3', auth: jwtClient });

    const folder = options.folder || config.defaultPath;
    let parentId = config.driveId; // Shared drive ID if specified

    // Create folder if specified and doesn't exist
    if (folder && folder !== '/') {
      // This is a simplified version - in production, you'd want to check if folder exists first
      const folderResult = await drive.files.create({
        requestBody: {
          name: folder,
          mimeType: 'application/vnd.google-apps.folder',
          parents: parentId ? [parentId] : undefined,
        },
      });
      parentId = folderResult.data.id!;
    }

    const fileMetadata = {
      name: options.filename,
      parents: parentId ? [parentId] : undefined,
    };

    const media = {
      mimeType: options.contentType || 'application/octet-stream',
      body: Readable.from(fileBuffer),
    };

    const result = await drive.files.create({
      requestBody: fileMetadata,
      media: media,
    });

    // Make file publicly readable (optional)
    await drive.permissions.create({
      fileId: result.data.id!,
      requestBody: {
        role: 'reader',
        type: 'anyone',
      },
    });

    return {
      success: true,
      fileId: result.data.id!,
      url: `https://drive.google.com/file/d/${result.data.id}/view`,
      size: fileBuffer.length,
    };
  }

  // Dropbox Upload
  private async uploadToDropbox(config: FileStorageConfig, fileBuffer: Buffer, options: FileUploadOptions): Promise<FileUploadResult> {
    const dbx = new Dropbox({
      accessToken: this.decryptValue(config.accessToken!),
      fetch: fetch as any,
    });

    const folder = options.folder || config.defaultPath || '';
    const path = folder ? `/${folder.replace(/^\/+|\/+$/g, '')}/${options.filename}` : `/${options.filename}`;

    const result = await dbx.filesUpload({
      path: path,
      contents: fileBuffer,
      mode: 'add',
      autorename: true,
    });

    // Create a shared link
    const linkResult = await dbx.sharingCreateSharedLinkWithSettings({
      path: path,
    });

    return {
      success: true,
      fileId: result.result.id,
      url: linkResult.result.url,
      size: fileBuffer.length,
    };
  }

  // Local Upload
  private async uploadToLocal(config: FileStorageConfig, fileBuffer: Buffer, options: FileUploadOptions): Promise<FileUploadResult> {
    const basePath = config.basePath || './uploads';
    const folder = options.folder || config.defaultPath || '';
    const fullPath = path.join(basePath, folder);

    // Ensure directory exists
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }

    const filePath = path.join(fullPath, options.filename);
    
    // Write file
    fs.writeFileSync(filePath, fileBuffer);

    return {
      success: true,
      fileId: filePath,
      url: filePath,
      size: fileBuffer.length,
    };
  }

  // Update file storage statistics
  private async updateFileStorageStats(configId: number, success: boolean, bytesUploaded: number): Promise<void> {
    const config = await this.getRepository().findOne({ where: { id: configId } });
    if (!config) return;

    config.totalUploads += 1;
    config.dailyUsed += 1;
    
    if (success) {
      config.successfulUploads += 1;
      config.totalBytesUploaded += bytesUploaded;
    } else {
      config.failedUploads += 1;
    }
    
    config.lastUsedAt = new Date();

    await this.getRepository().save(config);
  }

  // Test file storage configuration
  async testFileStorageConfig(configId: number, userId: number): Promise<FileUploadResult> {
    const testFile = Buffer.from('Test file content for configuration validation');
    const testOptions: FileUploadOptions = {
      filename: `test-${Date.now()}.txt`,
      contentType: 'text/plain',
      folder: 'test',
    };

    return this.uploadFile(configId, testFile, testOptions);
  }

  // Get file storage statistics
  async getFileStorageStats(userId: number): Promise<any> {
    const configs = await this.getUserFileStorageConfigs(userId);
    
    return configs.map(config => ({
      id: config.id,
      name: config.name,
      provider: config.provider,
      isActive: config.isActive,
      totalUploads: config.totalUploads,
      successfulUploads: config.successfulUploads,
      failedUploads: config.failedUploads,
      successRate: config.totalUploads > 0 
        ? Math.round((config.successfulUploads / config.totalUploads) * 100) 
        : 0,
      totalBytesUploaded: config.totalBytesUploaded,
      dailyUsed: config.dailyUsed,
      dailyLimit: config.dailyLimit,
      lastUsedAt: config.lastUsedAt,
      createdAt: config.createdAt,
    }));
  }
}

// Export singleton instance
export const fileStorageService = new FileStorageService();