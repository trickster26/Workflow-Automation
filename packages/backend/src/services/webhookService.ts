import { Repository } from 'typeorm';
import { WebhookConfig } from '../entities/WebhookConfig.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';
import crypto from 'crypto';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

export interface WebhookPayload {
  data: any;
  headers?: Record<string, string>;
  query?: Record<string, string>;
  timestamp: string;
  webhookId: string;
}

export interface WebhookResponse {
  success: boolean;
  statusCode?: number;
  data?: any;
  error?: string;
  timestamp: string;
}

export class WebhookService {
  private webhookConfigRepo?: Repository<WebhookConfig>;

  private getRepository(): Repository<WebhookConfig> {
    if (!this.webhookConfigRepo) {
      this.webhookConfigRepo = getAppDataSource().getRepository(WebhookConfig);
    }
    return this.webhookConfigRepo;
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

  // Generate unique webhook URL for incoming webhooks
  private generateWebhookUrl(userId: number): string {
    const uniqueId = uuidv4();
    return `/webhook/${userId}/${uniqueId}`;
  }

  // Create webhook configuration
  async createWebhookConfig(userId: number, config: Partial<WebhookConfig>): Promise<WebhookConfig> {
    const webhookConfig = this.getRepository().create({
      ...config,
      userId,
      authValue: config.authValue ? this.encryptValue(config.authValue) : undefined,
      webhookUrl: config.type === 'incoming' 
        ? this.generateWebhookUrl(userId)
        : config.webhookUrl,
    });

    const saved = await this.getRepository().save(webhookConfig);
    logger.info('Webhook configuration created:', { configId: saved.id, name: saved.name, type: saved.type });
    return saved;
  }

  // Get all webhook configurations for a user
  async getUserWebhookConfigs(userId: number): Promise<WebhookConfig[]> {
    return this.getRepository().find({
      where: { userId, isActive: true },
      order: { id: 'DESC' },
    });
  }

  // Get webhook config by URL (for incoming webhooks)
  async getWebhookByUrl(webhookUrl: string): Promise<WebhookConfig | null> {
    return this.getRepository().findOne({
      where: { webhookUrl, isActive: true },
    });
  }

  // Update webhook configuration
  async updateWebhookConfig(configId: number, userId: number, updates: Partial<WebhookConfig>): Promise<WebhookConfig> {
    const config = await this.getRepository().findOne({
      where: { id: configId, userId },
    });

    if (!config) {
      throw new Error('Webhook configuration not found');
    }

    if (updates.authValue) {
      updates.authValue = this.encryptValue(updates.authValue);
    }

    await this.getRepository().update(configId, updates);
    
    const updated = await this.getRepository().findOneOrFail({
      where: { id: configId },
    });

    logger.info('Webhook configuration updated:', { configId, name: updated.name });
    return updated;
  }

  // Delete webhook configuration
  async deleteWebhookConfig(configId: number, userId: number): Promise<void> {
    const result = await this.getRepository().delete({ id: configId, userId });
    
    if (result.affected === 0) {
      throw new Error('Webhook configuration not found');
    }

    logger.info('Webhook configuration deleted:', { configId });
  }

  // Execute outgoing webhook
  async executeOutgoingWebhook(configId: number, payload: any, retryCount: number = 0): Promise<WebhookResponse> {
    const config = await this.getRepository().findOne({
      where: { id: configId, isActive: true },
    });

    if (!config) {
      throw new Error('Webhook configuration not found or inactive');
    }

    if (config.type !== 'outgoing') {
      throw new Error('Invalid webhook type for execution');
    }

    const startTime = Date.now();
    
    try {
      // Prepare headers
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'WorkflowPlatform-Webhook/1.0',
        ...config.headers,
      };

      // Add authentication
      if (config.authentication && config.authValue) {
        const authValue = this.decryptValue(config.authValue);
        
        switch (config.authentication) {
          case 'bearer':
            headers['Authorization'] = `Bearer ${authValue}`;
            break;
          case 'basic':
            headers['Authorization'] = `Basic ${authValue}`;
            break;
          case 'api-key':
            headers[config.authHeader || 'X-API-Key'] = authValue;
            break;
        }
      }

      // Execute webhook
      const response = await axios({
        method: config.method.toLowerCase() as any,
        url: config.webhookUrl,
        data: payload,
        headers,
        timeout: 30000, // 30 seconds
        validateStatus: () => true, // Don't throw on HTTP errors
      });

      const success = response.status >= 200 && response.status < 300;
      const responseTime = Date.now() - startTime;

      // Update statistics
      await this.updateWebhookStats(configId, success);

      const result: WebhookResponse = {
        success,
        statusCode: response.status,
        data: response.data,
        timestamp: new Date().toISOString(),
      };

      logger.info('Outgoing webhook executed:', {
        configId,
        success,
        statusCode: response.status,
        responseTime,
      });

      return result;

    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      
      // Handle retries
      if (config.retryEnabled && retryCount < config.maxRetries) {
        logger.warn('Webhook failed, retrying:', {
          configId,
          retryCount,
          maxRetries: config.maxRetries,
          error: error.message,
        });

        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, config.retryDelay));
        return this.executeOutgoingWebhook(configId, payload, retryCount + 1);
      }

      // Update statistics
      await this.updateWebhookStats(configId, false);

      const result: WebhookResponse = {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      };

      logger.error('Outgoing webhook failed:', {
        configId,
        retryCount,
        error: error.message,
        responseTime,
      });

      return result;
    }
  }

  // Handle incoming webhook
  async handleIncomingWebhook(webhookUrl: string, payload: any, headers: Record<string, string>, query: Record<string, string>): Promise<WebhookResponse> {
    const config = await this.getWebhookByUrl(webhookUrl);
    
    if (!config) {
      return {
        success: false,
        error: 'Webhook not found',
        timestamp: new Date().toISOString(),
      };
    }

    if (config.type !== 'incoming') {
      return {
        success: false,
        error: 'Invalid webhook type',
        timestamp: new Date().toISOString(),
      };
    }

    try {
      // Update statistics
      await this.updateWebhookStats(config.id, true);

      // Process the webhook payload
      const webhookPayload: WebhookPayload = {
        data: payload,
        headers,
        query,
        timestamp: new Date().toISOString(),
        webhookId: config.id.toString(),
      };

      // TODO: Trigger associated workflow if workflowId is set
      // This would integrate with the workflow execution engine

      logger.info('Incoming webhook processed:', {
        configId: config.id,
        name: config.name,
        dataSize: JSON.stringify(payload).length,
      });

      return {
        success: true,
        statusCode: 200,
        data: { message: 'Webhook received successfully', webhookId: config.id },
        timestamp: new Date().toISOString(),
      };

    } catch (error: any) {
      await this.updateWebhookStats(config.id, false);

      logger.error('Incoming webhook processing failed:', {
        configId: config.id,
        error: error.message,
      });

      return {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  // Update webhook statistics
  private async updateWebhookStats(configId: number, success: boolean): Promise<void> {
    const config = await this.getRepository().findOne({ where: { id: configId } });
    if (!config) return;

    config.totalCalls += 1;
    if (success) {
      config.successfulCalls += 1;
    } else {
      config.failedCalls += 1;
    }
    config.lastCalledAt = new Date();

    await this.getRepository().save(config);
  }

  // Test webhook configuration
  async testWebhook(configId: number, userId: number): Promise<WebhookResponse> {
    const config = await this.getRepository().findOne({
      where: { id: configId, userId },
    });

    if (!config) {
      throw new Error('Webhook configuration not found');
    }

    if (config.type === 'outgoing') {
      // Test outgoing webhook with dummy data
      const testPayload = {
        test: true,
        message: 'This is a test webhook call',
        timestamp: new Date().toISOString(),
      };

      return this.executeOutgoingWebhook(configId, testPayload);
    } else {
      // For incoming webhooks, just return the webhook URL
      return {
        success: true,
        statusCode: 200,
        data: {
          webhookUrl: config.webhookUrl,
          message: 'Incoming webhook is ready to receive data',
          fullUrl: `${process.env.BASE_URL || 'http://localhost:3000'}${config.webhookUrl}`,
        },
        timestamp: new Date().toISOString(),
      };
    }
  }

  // Get webhook statistics
  async getWebhookStats(userId: number): Promise<any> {
    const configs = await this.getUserWebhookConfigs(userId);
    
    return configs.map(config => ({
      id: config.id,
      name: config.name,
      type: config.type,
      isActive: config.isActive,
      totalCalls: config.totalCalls,
      successfulCalls: config.successfulCalls,
      failedCalls: config.failedCalls,
      successRate: config.totalCalls > 0 
        ? Math.round((config.successfulCalls / config.totalCalls) * 100) 
        : 0,
      lastCalledAt: config.lastCalledAt,
      createdAt: config.createdAt,
    }));
  }
}

// Export singleton instance
export const webhookService = new WebhookService();