import { Repository } from 'typeorm';
import { EmailConfig } from '../entities/EmailConfig.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';
import nodemailer, { Transporter } from 'nodemailer';
import crypto from 'crypto';

export interface EmailMessage {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  from?: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: any[];
}

export class EmailConfigService {
  private emailConfigRepo?: Repository<EmailConfig>;
  private transporters: Map<number, Transporter> = new Map();
  private roundRobinCounters: Map<number, number> = new Map();

  private getRepository(): Repository<EmailConfig> {
    if (!this.emailConfigRepo) {
      this.emailConfigRepo = getAppDataSource().getRepository(EmailConfig);
    }
    return this.emailConfigRepo;
  }

  // Encrypt password before storing
  private encryptPassword(password: string): string {
    const algorithm = 'aes-256-cbc';
    const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipher(algorithm, key);
    let encrypted = cipher.update(password, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }

  // Decrypt password when retrieving
  private decryptPassword(encryptedPassword: string): string {
    try {
      const algorithm = 'aes-256-cbc';
      const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
      const parts = encryptedPassword.split(':');
      const iv = Buffer.from(parts[0], 'hex');
      const encrypted = parts[1];
      const decipher = crypto.createDecipher(algorithm, key);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch (error) {
      logger.error('Failed to decrypt password:', error);
      return encryptedPassword; // Fallback to original
    }
  }

  // Create email configuration
  async createEmailConfig(userId: number, config: Partial<EmailConfig>): Promise<EmailConfig> {
    const emailConfig = this.getRepository().create({
      ...config,
      userId,
      password: this.encryptPassword(config.password || ''),
    });

    const saved = await this.getRepository().save(emailConfig);
    
    // Test the configuration
    await this.testEmailConfig(saved.id);
    
    logger.info('Email configuration created:', { configId: saved.id, name: saved.name });
    return saved;
  }

  // Get all email configurations for a user
  async getUserEmailConfigs(userId: number): Promise<EmailConfig[]> {
    return this.getRepository().find({
      where: { userId, isActive: true },
      order: { priority: 'ASC', id: 'ASC' },
    });
  }

  // Update email configuration
  async updateEmailConfig(configId: number, userId: number, updates: Partial<EmailConfig>): Promise<EmailConfig> {
    const config = await this.getRepository().findOne({
      where: { id: configId, userId },
    });

    if (!config) {
      throw new Error('Email configuration not found');
    }

    if (updates.password) {
      updates.password = this.encryptPassword(updates.password);
    }

    await this.getRepository().update(configId, updates);
    
    // Remove cached transporter
    this.transporters.delete(configId);
    
    const updated = await this.getRepository().findOneOrFail({
      where: { id: configId },
    });

    logger.info('Email configuration updated:', { configId, name: updated.name });
    return updated;
  }

  // Delete email configuration
  async deleteEmailConfig(configId: number, userId: number): Promise<void> {
    const result = await this.getRepository().delete({ id: configId, userId });
    
    if (result.affected === 0) {
      throw new Error('Email configuration not found');
    }

    // Remove cached transporter
    this.transporters.delete(configId);
    this.roundRobinCounters.delete(configId);
    
    logger.info('Email configuration deleted:', { configId });
  }

  // Create transporter for email config
  private async createTransporter(config: EmailConfig): Promise<Transporter> {
    const decryptedPassword = this.decryptPassword(config.password);
    
    const transportConfig: any = {
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.username,
        pass: decryptedPassword,
      },
    };

    // Provider-specific configurations
    switch (config.provider.toLowerCase()) {
      case 'gmail':
        transportConfig.service = 'gmail';
        break;
      case 'outlook':
        transportConfig.service = 'hotmail';
        break;
      case 'sendgrid':
        transportConfig.host = 'smtp.sendgrid.net';
        transportConfig.port = 587;
        break;
    }

    return nodemailer.createTransporter(transportConfig);
  }

  // Test email configuration
  async testEmailConfig(configId: number): Promise<boolean> {
    const config = await this.getRepository().findOne({
      where: { id: configId },
    });

    if (!config) {
      throw new Error('Email configuration not found');
    }

    try {
      const transporter = await this.createTransporter(config);
      await transporter.verify();
      
      // Cache the transporter
      this.transporters.set(configId, transporter);
      
      logger.info('Email configuration test successful:', { configId, name: config.name });
      return true;
    } catch (error) {
      logger.error('Email configuration test failed:', { configId, error });
      throw new Error(`Email configuration test failed: ${error}`);
    }
  }

  // Get next email config using round-robin
  async getNextEmailConfig(userId: number, configs?: EmailConfig[]): Promise<EmailConfig> {
    if (!configs) {
      configs = await this.getUserEmailConfigs(userId);
    }

    if (configs.length === 0) {
      throw new Error('No active email configurations found');
    }

    // Filter configs that haven't exceeded daily limit
    const availableConfigs = configs.filter(config => 
      config.dailyLimit === 0 || config.dailyUsed < config.dailyLimit
    );

    if (availableConfigs.length === 0) {
      throw new Error('All email configurations have exceeded their daily limits');
    }

    // Round-robin selection
    const currentCounter = this.roundRobinCounters.get(userId) || 0;
    const selectedConfig = availableConfigs[currentCounter % availableConfigs.length];
    
    // Update counter
    this.roundRobinCounters.set(userId, (currentCounter + 1) % availableConfigs.length);

    return selectedConfig;
  }

  // Send email using specified config or round-robin
  async sendEmail(userId: number, message: EmailMessage, configId?: number): Promise<boolean> {
    try {
      let config: EmailConfig;

      if (configId) {
        const foundConfig = await this.getRepository().findOne({
          where: { id: configId, userId, isActive: true },
        });
        
        if (!foundConfig) {
          throw new Error('Specified email configuration not found or inactive');
        }
        
        config = foundConfig;
      } else {
        config = await this.getNextEmailConfig(userId);
      }

      // Get or create transporter
      let transporter = this.transporters.get(config.id);
      if (!transporter) {
        transporter = await this.createTransporter(config);
        this.transporters.set(config.id, transporter);
      }

      // Prepare email
      const emailOptions = {
        ...message,
        from: message.from || `${config.fromName || 'System'} <${config.fromEmail}>`,
      };

      // Send email
      const result = await transporter.sendMail(emailOptions);

      // Update daily usage
      await this.getRepository().increment(
        { id: config.id },
        'dailyUsed',
        1
      );

      logger.info('Email sent successfully:', {
        configId: config.id,
        configName: config.name,
        to: message.to,
        messageId: result.messageId,
      });

      return true;
    } catch (error) {
      logger.error('Failed to send email:', error);
      throw error;
    }
  }

  // Send bulk emails with load balancing
  async sendBulkEmails(userId: number, messages: EmailMessage[]): Promise<{ success: number; failed: number }> {
    const results = { success: 0, failed: 0 };
    const configs = await this.getUserEmailConfigs(userId);

    for (const message of messages) {
      try {
        await this.sendEmail(userId, message);
        results.success++;
      } catch (error) {
        logger.error('Bulk email send failed:', { message: message.subject, error });
        results.failed++;
      }
    }

    return results;
  }

  // Reset daily usage counters (run at midnight)
  async resetDailyUsage(): Promise<void> {
    await this.getRepository().update({}, { dailyUsed: 0 });
    logger.info('Daily email usage counters reset');
  }

  // Get email sending statistics
  async getEmailStats(userId: number): Promise<any> {
    const configs = await this.getUserEmailConfigs(userId);
    
    return configs.map(config => ({
      id: config.id,
      name: config.name,
      provider: config.provider,
      fromEmail: config.fromEmail,
      isActive: config.isActive,
      dailyLimit: config.dailyLimit,
      dailyUsed: config.dailyUsed,
      remainingQuota: config.dailyLimit === 0 ? 'Unlimited' : config.dailyLimit - config.dailyUsed,
    }));
  }
}

// Export singleton instance
export const emailConfigService = new EmailConfigService();