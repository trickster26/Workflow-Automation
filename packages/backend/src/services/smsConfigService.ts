import { Repository } from 'typeorm';
import { SmsConfig } from '../entities/SmsConfig.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';
import crypto from 'crypto';

export interface SMSMessage {
  to: string | string[];
  message: string;
  from?: string;
}

export class SmsConfigService {
  private smsConfigRepo?: Repository<SmsConfig>;
  private roundRobinCounters: Map<number, number> = new Map();
  private twilioClients: Map<number, any> = new Map();

  private getRepository(): Repository<SmsConfig> {
    if (!this.smsConfigRepo) {
      this.smsConfigRepo = getAppDataSource().getRepository(SmsConfig);
    }
    return this.smsConfigRepo;
  }

  // Encrypt auth token before storing
  private encryptToken(token: string): string {
    const algorithm = 'aes-256-cbc';
    const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipher(algorithm, key);
    let encrypted = cipher.update(token, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }

  // Decrypt auth token when retrieving
  private decryptToken(encryptedToken: string): string {
    try {
      const algorithm = 'aes-256-cbc';
      const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
      const parts = encryptedToken.split(':');
      const iv = Buffer.from(parts[0], 'hex');
      const encrypted = parts[1];
      const decipher = crypto.createDecipher(algorithm, key);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch (error) {
      logger.error('Failed to decrypt token:', error);
      return encryptedToken; // Fallback to original
    }
  }

  // Create SMS configuration
  async createSmsConfig(userId: number, config: Partial<SmsConfig>): Promise<SmsConfig> {
    const smsConfig = this.getRepository().create({
      ...config,
      userId,
      authToken: this.encryptToken(config.authToken || ''),
    });

    const saved = await this.getRepository().save(smsConfig);
    
    // Test the configuration
    await this.testSmsConfig(saved.id);
    
    logger.info('SMS configuration created:', { configId: saved.id, name: saved.name });
    return saved;
  }

  // Get all SMS configurations for a user
  async getUserSmsConfigs(userId: number): Promise<SmsConfig[]> {
    return this.getRepository().find({
      where: { userId, isActive: true },
      order: { priority: 'ASC', id: 'ASC' },
    });
  }

  // Update SMS configuration
  async updateSmsConfig(configId: number, userId: number, updates: Partial<SmsConfig>): Promise<SmsConfig> {
    const config = await this.getRepository().findOne({
      where: { id: configId, userId },
    });

    if (!config) {
      throw new Error('SMS configuration not found');
    }

    if (updates.authToken) {
      updates.authToken = this.encryptToken(updates.authToken);
    }

    await this.getRepository().update(configId, updates);
    
    // Remove cached client
    this.twilioClients.delete(configId);
    
    const updated = await this.getRepository().findOneOrFail({
      where: { id: configId },
    });

    logger.info('SMS configuration updated:', { configId, name: updated.name });
    return updated;
  }

  // Delete SMS configuration
  async deleteSmsConfig(configId: number, userId: number): Promise<void> {
    const result = await this.getRepository().delete({ id: configId, userId });
    
    if (result.affected === 0) {
      throw new Error('SMS configuration not found');
    }

    // Remove cached client
    this.twilioClients.delete(configId);
    this.roundRobinCounters.delete(configId);
    
    logger.info('SMS configuration deleted:', { configId });
  }

  // Create client for SMS config
  private async createSmsClient(config: SmsConfig): Promise<any> {
    const decryptedToken = this.decryptToken(config.authToken);
    
    switch (config.provider.toLowerCase()) {
      case 'twilio':
        try {
          const twilio = await import('twilio');
          return twilio.default(config.accountSid, decryptedToken);
        } catch (error) {
          logger.error('Failed to initialize Twilio client:', error);
          throw new Error('Twilio client initialization failed');
        }

      case 'rackspace':
        return {
          username: config.accountSid, // For Rackspace, accountSid is username
          password: decryptedToken,
          apiEndpoint: config.apiEndpoint || 'https://api.rackspace.com/v1.0/sms',
          fromNumber: config.fromNumber,
        };

      default:
        throw new Error(`Unsupported SMS provider: ${config.provider}`);
    }
  }

  // Test SMS configuration
  async testSmsConfig(configId: number): Promise<boolean> {
    const config = await this.getRepository().findOne({
      where: { id: configId },
    });

    if (!config) {
      throw new Error('SMS configuration not found');
    }

    try {
      const client = await this.createSmsClient(config);
      
      if (config.provider.toLowerCase() === 'twilio') {
        // Test Twilio connection
        await client.api.accounts(config.accountSid).fetch();
      } else if (config.provider.toLowerCase() === 'rackspace') {
        // Test Rackspace connection with a simple API call
        const response = await fetch(`${client.apiEndpoint}/test`, {
          method: 'GET',
          headers: {
            'Authorization': `Basic ${Buffer.from(`${client.username}:${client.password}`).toString('base64')}`,
          },
        });
        
        if (!response.ok && response.status !== 404) {
          throw new Error('Rackspace API connection failed');
        }
      }
      
      // Cache the client
      this.twilioClients.set(configId, client);
      
      logger.info('SMS configuration test successful:', { configId, name: config.name });
      return true;
    } catch (error) {
      logger.error('SMS configuration test failed:', { configId, error });
      throw new Error(`SMS configuration test failed: ${error}`);
    }
  }

  // Get next SMS config using round-robin
  async getNextSmsConfig(userId: number, configs?: SmsConfig[]): Promise<SmsConfig> {
    if (!configs) {
      configs = await this.getUserSmsConfigs(userId);
    }

    if (configs.length === 0) {
      throw new Error('No active SMS configurations found');
    }

    // Filter configs that haven't exceeded daily limit
    const availableConfigs = configs.filter(config => 
      config.dailyLimit === 0 || config.dailyUsed < config.dailyLimit
    );

    if (availableConfigs.length === 0) {
      throw new Error('All SMS configurations have exceeded their daily limits');
    }

    // Round-robin selection
    const currentCounter = this.roundRobinCounters.get(userId) || 0;
    const selectedConfig = availableConfigs[currentCounter % availableConfigs.length];
    
    // Update counter
    this.roundRobinCounters.set(userId, (currentCounter + 1) % availableConfigs.length);

    return selectedConfig;
  }

  // Send SMS using Twilio
  private async sendTwilioSMS(client: any, config: SmsConfig, message: SMSMessage): Promise<any> {
    const recipients = Array.isArray(message.to) ? message.to : [message.to];
    const results = [];

    for (const recipient of recipients) {
      const result = await client.messages.create({
        body: message.message,
        from: message.from || config.fromNumber,
        to: recipient,
      });
      results.push(result);
    }

    return results;
  }

  // Send SMS using Rackspace
  private async sendRackspaceSMS(client: any, message: SMSMessage): Promise<any> {
    const recipients = Array.isArray(message.to) ? message.to : [message.to];
    const results = [];

    for (const recipient of recipients) {
      const requestBody = {
        from: message.from || client.fromNumber,
        to: recipient,
        text: message.message,
      };

      const auth = Buffer.from(`${client.username}:${client.password}`).toString('base64');

      const response = await fetch(client.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${auth}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Rackspace SMS API error: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      results.push(result);
    }

    return results;
  }

  // Send SMS using specified config or round-robin
  async sendSMS(userId: number, message: SMSMessage, configId?: number): Promise<boolean> {
    try {
      let config: SmsConfig;

      if (configId) {
        const foundConfig = await this.getRepository().findOne({
          where: { id: configId, userId, isActive: true },
        });
        
        if (!foundConfig) {
          throw new Error('Specified SMS configuration not found or inactive');
        }
        
        config = foundConfig;
      } else {
        config = await this.getNextSmsConfig(userId);
      }

      // Get or create client
      let client = this.twilioClients.get(config.id);
      if (!client) {
        client = await this.createSmsClient(config);
        this.twilioClients.set(config.id, client);
      }

      // Send SMS based on provider
      let results;
      if (config.provider.toLowerCase() === 'twilio') {
        results = await this.sendTwilioSMS(client, config, message);
      } else if (config.provider.toLowerCase() === 'rackspace') {
        results = await this.sendRackspaceSMS(client, message);
      } else {
        throw new Error(`Unsupported SMS provider: ${config.provider}`);
      }

      // Update daily usage
      const recipientCount = Array.isArray(message.to) ? message.to.length : 1;
      await this.getRepository().increment(
        { id: config.id },
        'dailyUsed',
        recipientCount
      );

      logger.info('SMS sent successfully:', {
        configId: config.id,
        configName: config.name,
        provider: config.provider,
        to: message.to,
        count: recipientCount,
      });

      return true;
    } catch (error) {
      logger.error('Failed to send SMS:', error);
      throw error;
    }
  }

  // Send bulk SMS with load balancing
  async sendBulkSMS(userId: number, messages: SMSMessage[]): Promise<{ success: number; failed: number }> {
    const results = { success: 0, failed: 0 };
    const configs = await this.getUserSmsConfigs(userId);

    for (const message of messages) {
      try {
        await this.sendSMS(userId, message);
        results.success++;
      } catch (error) {
        logger.error('Bulk SMS send failed:', { message: message.message.substring(0, 50), error });
        results.failed++;
      }
    }

    return results;
  }

  // Reset daily usage counters (run at midnight)
  async resetDailyUsage(): Promise<void> {
    await this.getRepository().update({}, { dailyUsed: 0 });
    logger.info('Daily SMS usage counters reset');
  }

  // Get SMS sending statistics
  async getSmsStats(userId: number): Promise<any> {
    const configs = await this.getUserSmsConfigs(userId);
    
    return configs.map(config => ({
      id: config.id,
      name: config.name,
      provider: config.provider,
      fromNumber: config.fromNumber,
      isActive: config.isActive,
      dailyLimit: config.dailyLimit,
      dailyUsed: config.dailyUsed,
      remainingQuota: config.dailyLimit === 0 ? 'Unlimited' : config.dailyLimit - config.dailyUsed,
    }));
  }
}

// Export singleton instance
export const smsConfigService = new SmsConfigService();