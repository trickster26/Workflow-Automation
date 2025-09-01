import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source.js';
import { GoogleSheetsConfig } from '../entities/GoogleSheetsConfig.js';
import { logger } from '../config/logger.js';
import { google } from 'googleapis';
import * as crypto from 'crypto';

export interface CreateGoogleSheetsConfigData {
  name: string;
  description?: string;
  spreadsheetId: string;
  spreadsheetName?: string;
  sheetName?: string;
  authType?: 'service-account' | 'oauth2';
  serviceAccountKey?: string;
  accessToken?: string;
  refreshToken?: string;
  permissions?: string[];
  defaultRange?: string;
  includeHeaders?: boolean;
  dataFormat?: 'rows' | 'columns' | 'formatted';
  autoCreateSheets?: boolean;
  columnMappings?: Record<string, string>;
  metadata?: Record<string, any>;
}

export interface UpdateGoogleSheetsConfigData extends Partial<CreateGoogleSheetsConfigData> {
  isActive?: boolean;
}

export interface SheetsOperationResult {
  success: boolean;
  data?: any;
  rowsAffected?: number;
  error?: string;
  executionTime: number;
  operationType: string;
}

class GoogleSheetsService {
  private repository?: Repository<GoogleSheetsConfig>;
  private encryptionKey = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';

  private getRepository(): Repository<GoogleSheetsConfig> {
    if (!this.repository) {
      this.repository = AppDataSource.getRepository(GoogleSheetsConfig);
    }
    return this.repository;
  }

  async getUserGoogleSheetsConfigs(userId: number): Promise<GoogleSheetsConfig[]> {
    return this.getRepository().find({
      where: { userId },
      order: { createdAt: 'DESC' }
    });
  }

  async getGoogleSheetsConfig(id: number, userId: number): Promise<GoogleSheetsConfig> {
    const config = await this.getRepository().findOne({
      where: { id, userId }
    });

    if (!config) {
      throw new Error('Google Sheets configuration not found');
    }

    return config;
  }

  async createGoogleSheetsConfig(userId: number, data: CreateGoogleSheetsConfigData): Promise<GoogleSheetsConfig> {
    // Encrypt sensitive data
    const encryptedData = { ...data };
    if (data.serviceAccountKey) {
      encryptedData.serviceAccountKey = this.encrypt(data.serviceAccountKey);
    }
    if (data.accessToken) {
      encryptedData.accessToken = this.encrypt(data.accessToken);
    }
    if (data.refreshToken) {
      encryptedData.refreshToken = this.encrypt(data.refreshToken);
    }

    const config = this.getRepository().create({
      userId,
      ...encryptedData,
      authType: data.authType || 'service-account',
      dataFormat: data.dataFormat || 'rows',
      includeHeaders: data.includeHeaders !== false,
      isActive: true
    });

    const savedConfig = await this.getRepository().save(config);
    
    // Test connection
    try {
      await this.testConnection(savedConfig.id, userId);
    } catch (error) {
      logger.warn(`Google Sheets connection test failed for config ${savedConfig.id}:`, error);
    }

    logger.info(`Google Sheets configuration created: ${savedConfig.name}`);
    return savedConfig;
  }

  async updateGoogleSheetsConfig(id: number, userId: number, data: UpdateGoogleSheetsConfigData): Promise<GoogleSheetsConfig> {
    const config = await this.getGoogleSheetsConfig(id, userId);

    // Encrypt sensitive data if provided
    const updateData = { ...data };
    if (data.serviceAccountKey) {
      updateData.serviceAccountKey = this.encrypt(data.serviceAccountKey);
    }
    if (data.accessToken) {
      updateData.accessToken = this.encrypt(data.accessToken);
    }
    if (data.refreshToken) {
      updateData.refreshToken = this.encrypt(data.refreshToken);
    }

    Object.assign(config, updateData);
    const updatedConfig = await this.getRepository().save(config);

    logger.info(`Google Sheets configuration updated: ${updatedConfig.name}`);
    return updatedConfig;
  }

  async deleteGoogleSheetsConfig(id: number, userId: number): Promise<void> {
    const config = await this.getGoogleSheetsConfig(id, userId);
    await this.getRepository().remove(config);
    logger.info(`Google Sheets configuration deleted: ${config.name}`);
  }

  async testConnection(id: number, userId: number): Promise<SheetsOperationResult> {
    const startTime = Date.now();
    const config = await this.getGoogleSheetsConfig(id, userId);

    try {
      const sheets = await this.getAuthenticatedSheetsClient(config);
      
      // Test by getting spreadsheet metadata
      const response = await sheets.spreadsheets.get({
        spreadsheetId: config.spreadsheetId
      });

      const executionTime = Date.now() - startTime;
      await this.updateConfigStats(config, true, executionTime);

      return {
        success: true,
        data: {
          title: response.data.properties?.title,
          sheetCount: response.data.sheets?.length,
          url: response.data.spreadsheetUrl
        },
        executionTime,
        operationType: 'test-connection'
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Connection test failed';
      
      await this.updateConfigStats(config, false, executionTime, errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        executionTime,
        operationType: 'test-connection'
      };
    }
  }

  async readSheet(
    id: number, 
    userId: number, 
    options: {
      sheetName?: string;
      range?: string;
      includeHeaders?: boolean;
      dataFormat?: 'rows' | 'columns' | 'formatted';
    } = {}
  ): Promise<SheetsOperationResult> {
    const startTime = Date.now();
    const config = await this.getGoogleSheetsConfig(id, userId);

    try {
      const sheets = await this.getAuthenticatedSheetsClient(config);
      const sheetName = options.sheetName || config.sheetName || 'Sheet1';
      const range = options.range || config.defaultRange || `${sheetName}!A:Z`;

      const response = await sheets.spreadsheets.values.get({
        spreadsheetId: config.spreadsheetId,
        range,
        valueRenderOption: options.dataFormat === 'formatted' ? 'FORMATTED_VALUE' : 'UNFORMATTED_VALUE'
      });

      let data = response.data.values || [];
      
      // Process data based on format
      if (options.dataFormat === 'columns') {
        data = this.transposeArray(data);
      } else if (options.includeHeaders !== false && config.includeHeaders && data.length > 0) {
        const headers = data[0];
        const rows = data.slice(1);
        data = rows.map(row => {
          const obj: Record<string, any> = {};
          headers.forEach((header, index) => {
            obj[header] = row[index] || '';
          });
          return obj;
        });
      }

      const executionTime = Date.now() - startTime;
      await this.updateConfigStats(config, true, executionTime);

      return {
        success: true,
        data,
        rowsAffected: Array.isArray(data) ? data.length : 0,
        executionTime,
        operationType: 'read'
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Failed to read sheet';
      
      await this.updateConfigStats(config, false, executionTime, errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        executionTime,
        operationType: 'read'
      };
    }
  }

  async writeSheet(
    id: number, 
    userId: number, 
    data: any[], 
    options: {
      sheetName?: string;
      range?: string;
      append?: boolean;
      includeHeaders?: boolean;
      clearFirst?: boolean;
    } = {}
  ): Promise<SheetsOperationResult> {
    const startTime = Date.now();
    const config = await this.getGoogleSheetsConfig(id, userId);

    try {
      const sheets = await this.getAuthenticatedSheetsClient(config);
      const sheetName = options.sheetName || config.sheetName || 'Sheet1';
      
      // Prepare data
      let values: any[][] = [];
      if (Array.isArray(data) && data.length > 0) {
        if (typeof data[0] === 'object' && !Array.isArray(data[0])) {
          // Convert objects to arrays
          const headers = Object.keys(data[0]);
          if (options.includeHeaders !== false && config.includeHeaders) {
            values.push(headers);
          }
          values.push(...data.map(item => headers.map(header => item[header] || '')));
        } else {
          values = data;
        }
      }

      let range = options.range;
      if (!range) {
        range = options.append ? `${sheetName}!A:A` : `${sheetName}!A1`;
      }

      // Clear sheet first if requested
      if (options.clearFirst && !options.append) {
        await sheets.spreadsheets.values.clear({
          spreadsheetId: config.spreadsheetId,
          range: `${sheetName}!A:Z`
        });
      }

      // Write data
      const response = options.append 
        ? await sheets.spreadsheets.values.append({
            spreadsheetId: config.spreadsheetId,
            range,
            valueInputOption: 'RAW',
            requestBody: { values }
          })
        : await sheets.spreadsheets.values.update({
            spreadsheetId: config.spreadsheetId,
            range,
            valueInputOption: 'RAW',
            requestBody: { values }
          });

      const executionTime = Date.now() - startTime;
      await this.updateConfigStats(config, true, executionTime);

      return {
        success: true,
        data: response.data,
        rowsAffected: values.length,
        executionTime,
        operationType: options.append ? 'append' : 'write'
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Failed to write to sheet';
      
      await this.updateConfigStats(config, false, executionTime, errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        executionTime,
        operationType: options.append ? 'append' : 'write'
      };
    }
  }

  async updateSheet(
    id: number, 
    userId: number, 
    updates: Array<{
      range: string;
      values: any[][];
    }>, 
    options: {
      sheetName?: string;
    } = {}
  ): Promise<SheetsOperationResult> {
    const startTime = Date.now();
    const config = await this.getGoogleSheetsConfig(id, userId);

    try {
      const sheets = await this.getAuthenticatedSheetsClient(config);
      const sheetName = options.sheetName || config.sheetName || 'Sheet1';
      
      // Prepare batch update request
      const requests = updates.map(update => ({
        range: update.range.includes('!') ? update.range : `${sheetName}!${update.range}`,
        values: update.values
      }));

      const response = await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId: config.spreadsheetId,
        requestBody: {
          valueInputOption: 'RAW',
          data: requests
        }
      });

      const executionTime = Date.now() - startTime;
      await this.updateConfigStats(config, true, executionTime);

      return {
        success: true,
        data: response.data,
        rowsAffected: updates.reduce((sum, update) => sum + update.values.length, 0),
        executionTime,
        operationType: 'batch-update'
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Failed to update sheet';
      
      await this.updateConfigStats(config, false, executionTime, errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        executionTime,
        operationType: 'batch-update'
      };
    }
  }

  async clearSheet(
    id: number, 
    userId: number, 
    options: {
      sheetName?: string;
      range?: string;
    } = {}
  ): Promise<SheetsOperationResult> {
    const startTime = Date.now();
    const config = await this.getGoogleSheetsConfig(id, userId);

    try {
      const sheets = await this.getAuthenticatedSheetsClient(config);
      const sheetName = options.sheetName || config.sheetName || 'Sheet1';
      const range = options.range || `${sheetName}!A:Z`;

      const response = await sheets.spreadsheets.values.clear({
        spreadsheetId: config.spreadsheetId,
        range
      });

      const executionTime = Date.now() - startTime;
      await this.updateConfigStats(config, true, executionTime);

      return {
        success: true,
        data: response.data,
        executionTime,
        operationType: 'clear'
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Failed to clear sheet';
      
      await this.updateConfigStats(config, false, executionTime, errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        executionTime,
        operationType: 'clear'
      };
    }
  }

  async createSheet(
    id: number, 
    userId: number, 
    sheetName: string, 
    options: {
      rowCount?: number;
      columnCount?: number;
    } = {}
  ): Promise<SheetsOperationResult> {
    const startTime = Date.now();
    const config = await this.getGoogleSheetsConfig(id, userId);

    try {
      const sheets = await this.getAuthenticatedSheetsClient(config);
      
      const response = await sheets.spreadsheets.batchUpdate({
        spreadsheetId: config.spreadsheetId,
        requestBody: {
          requests: [{
            addSheet: {
              properties: {
                title: sheetName,
                gridProperties: {
                  rowCount: options.rowCount || 1000,
                  columnCount: options.columnCount || 26
                }
              }
            }
          }]
        }
      });

      const executionTime = Date.now() - startTime;
      await this.updateConfigStats(config, true, executionTime);

      return {
        success: true,
        data: response.data,
        executionTime,
        operationType: 'create-sheet'
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Failed to create sheet';
      
      await this.updateConfigStats(config, false, executionTime, errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        executionTime,
        operationType: 'create-sheet'
      };
    }
  }

  async getGoogleSheetsStats(userId: number): Promise<any> {
    const configs = await this.getRepository().find({ where: { userId } });

    const totalConfigs = configs.length;
    const activeConfigs = configs.filter(c => c.isActive).length;
    const totalRequests = configs.reduce((sum, c) => sum + c.totalRequests, 0);
    const successfulRequests = configs.reduce((sum, c) => sum + c.successfulRequests, 0);
    const failedRequests = configs.reduce((sum, c) => sum + c.failedRequests, 0);
    const averageResponseTime = totalRequests > 0 ? 
      configs.reduce((sum, c) => sum + Number(c.totalResponseTime), 0) / totalRequests : 0;

    return {
      totalConfigs,
      activeConfigs,
      totalRequests,
      successfulRequests,
      failedRequests,
      successRate: totalRequests > 0 ? (successfulRequests / totalRequests) * 100 : 0,
      averageResponseTime: Math.round(averageResponseTime),
      rateLimitHits: configs.reduce((sum, c) => sum + c.rateLimitHits, 0),
      mostUsed: configs
        .filter(c => c.totalRequests > 0)
        .sort((a, b) => b.totalRequests - a.totalRequests)
        .slice(0, 5)
        .map(c => ({ 
          name: c.name, 
          requests: c.totalRequests, 
          successRate: c.totalRequests > 0 ? (c.successfulRequests / c.totalRequests) * 100 : 0
        }))
    };
  }

  private async getAuthenticatedSheetsClient(config: GoogleSheetsConfig): Promise<any> {
    if (config.authType === 'service-account' && config.serviceAccountKey) {
      const credentials = JSON.parse(this.decrypt(config.serviceAccountKey));
      const auth = new google.auth.JWT(
        credentials.client_email,
        undefined,
        credentials.private_key,
        ['https://www.googleapis.com/auth/spreadsheets']
      );
      
      return google.sheets({ version: 'v4', auth });
    } else if (config.authType === 'oauth2' && config.accessToken) {
      const oauth2Client = new google.auth.OAuth2();
      oauth2Client.setCredentials({
        access_token: this.decrypt(config.accessToken),
        refresh_token: config.refreshToken ? this.decrypt(config.refreshToken) : undefined
      });
      
      return google.sheets({ version: 'v4', auth: oauth2Client });
    }
    
    throw new Error('Invalid authentication configuration');
  }

  private async updateConfigStats(
    config: GoogleSheetsConfig,
    success: boolean,
    responseTime: number,
    error?: string
  ): Promise<void> {
    config.totalRequests++;
    config.totalResponseTime = Number(config.totalResponseTime) + responseTime;
    config.averageResponseTime = Number(config.totalResponseTime) / config.totalRequests;
    config.lastUsedAt = new Date();

    if (success) {
      config.successfulRequests++;
      config.lastError = null;
    } else {
      config.failedRequests++;
      config.lastError = error || null;
      
      if (error?.includes('quota') || error?.includes('rate limit')) {
        config.rateLimitHits++;
      }
    }

    await this.getRepository().save(config);
  }

  private encrypt(text: string): string {
    const cipher = crypto.createCipher('aes-256-cbc', this.encryptionKey);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  }

  private decrypt(text: string): string {
    const decipher = crypto.createDecipher('aes-256-cbc', this.encryptionKey);
    let decrypted = decipher.update(text, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  private transposeArray(array: any[][]): any[][] {
    return array[0].map((_, colIndex) => array.map(row => row[colIndex]));
  }
}

export const googleSheetsService = new GoogleSheetsService();