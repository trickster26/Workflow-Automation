import { Repository } from 'typeorm';
import nodemailer from 'nodemailer';
import { createTransport, Transporter } from 'nodemailer';
import { EmailAutomation } from '../entities/EmailAutomation.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';
import { encryptData, decryptData } from '../utils/encryption.js';

export interface EmailMessage {
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  subject: string;
  htmlBody?: string;
  textBody?: string;
  attachments?: Array<{
    filename: string;
    content: string | Buffer;
    encoding?: string;
    contentType?: string;
    path?: string;
    href?: string;
  }>;
  headers?: Record<string, string>;
  priority?: 'high' | 'normal' | 'low';
  template?: string;
  templateData?: Record<string, any>;
}

export interface EmailSendResult {
  messageId: string;
  status: 'sent' | 'failed' | 'queued';
  recipients: string[];
  rejectedRecipients?: string[];
  response?: string;
  error?: string;
  timestamp: Date;
}

export interface BulkEmailResult {
  total: number;
  successful: number;
  failed: number;
  results: EmailSendResult[];
}

export interface EmailStats {
  totalEmails: number;
  successfulEmails: number;
  failedEmails: number;
  bouncedEmails: number;
  deliveredEmails: number;
  openedEmails: number;
  clickedEmails: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
  averageSendTime: number;
  rateLimitHits: number;
  lastSentAt?: Date;
}

class EmailAutomationService {
  private repository: Repository<EmailAutomation> | null = null;
  private transporters: Map<number, Transporter> = new Map();
  private rateLimits: Map<number, { count: number; resetTime: number }> = new Map();

  private getRepository(): Repository<EmailAutomation> {
    if (!this.repository) {
      this.repository = getAppDataSource().getRepository(EmailAutomation);
    }
    return this.repository;
  }

  private async createTransporter(config: EmailAutomation): Promise<Transporter> {
    try {
      const decryptedPassword = decryptData(config.smtpPassword);
      let transportConfig: any;

      switch (config.providerType) {
        case 'smtp':
          transportConfig = {
            host: config.smtpHost,
            port: config.smtpPort,
            secure: config.smtpSecure,
            auth: {
              user: config.smtpUsername,
              pass: decryptedPassword
            }
          };
          break;

        case 'sendgrid':
          const sgApiKey = config.apiKey ? decryptData(config.apiKey) : '';
          transportConfig = {
            service: 'SendGrid',
            auth: {
              user: 'apikey',
              pass: sgApiKey
            }
          };
          break;

        case 'mailgun':
          const mgApiKey = config.apiKey ? decryptData(config.apiKey) : '';
          transportConfig = {
            service: 'Mailgun',
            auth: {
              user: config.smtpUsername,
              pass: mgApiKey
            }
          };
          break;

        case 'ses':
          const sesAccessKey = config.apiKey ? decryptData(config.apiKey) : '';
          const sesSecretKey = config.apiSecret ? decryptData(config.apiSecret) : '';
          transportConfig = {
            service: 'SES',
            auth: {
              user: sesAccessKey,
              pass: sesSecretKey
            },
            region: config.region || 'us-east-1'
          };
          break;

        case 'outlook365':
          transportConfig = {
            service: 'hotmail',
            auth: {
              user: config.smtpUsername,
              pass: decryptedPassword
            }
          };
          break;

        default:
          throw new Error(`Unsupported provider type: ${config.providerType}`);
      }

      const transporter = createTransport(transportConfig);
      await transporter.verify();
      
      this.transporters.set(config.id, transporter);
      return transporter;
    } catch (error) {
      logger.error('Failed to create email transporter:', error);
      throw new Error('Failed to create email transporter');
    }
  }

  private checkRateLimit(configId: number, perMinute: number, perHour: number): boolean {
    const now = Date.now();
    const limit = this.rateLimits.get(configId);

    if (!limit || now >= limit.resetTime) {
      this.rateLimits.set(configId, { count: 1, resetTime: now + 60000 }); // Reset every minute
      return true;
    }

    if (limit.count >= perMinute) {
      return false;
    }

    limit.count++;
    return true;
  }

  private async updateStats(configId: number, success: boolean, sendTime: number): Promise<void> {
    try {
      const repo = this.getRepository();
      const config = await repo.findOne({ where: { id: configId } });
      
      if (config) {
        config.totalEmails++;
        if (success) {
          config.successfulEmails++;
        } else {
          config.failedEmails++;
        }
        
        config.totalSendTime = Number(config.totalSendTime) + sendTime;
        config.averageSendTime = Math.round(Number(config.totalSendTime) / config.totalEmails);
        config.lastSentAt = new Date();
        
        await repo.save(config);
      }
    } catch (error) {
      logger.error('Failed to update email stats:', error);
    }
  }

  async createEmailAutomation(userId: number, data: Partial<EmailAutomation>): Promise<EmailAutomation> {
    try {
      const repo = this.getRepository();
      
      // Encrypt sensitive data
      const encryptedData = { ...data };
      if (data.smtpPassword) {
        encryptedData.smtpPassword = encryptData(data.smtpPassword);
      }
      if (data.apiKey) {
        encryptedData.apiKey = encryptData(data.apiKey);
      }
      if (data.apiSecret) {
        encryptedData.apiSecret = encryptData(data.apiSecret);
      }
      
      const config = repo.create({
        userId,
        ...encryptedData
      });
      
      const savedConfig = await repo.save(config);
      logger.info(`Email automation created: ${savedConfig.name} (ID: ${savedConfig.id})`);
      
      return savedConfig;
    } catch (error) {
      logger.error('Failed to create email automation:', error);
      throw new Error('Failed to create email automation');
    }
  }

  async getEmailAutomation(id: number, userId: number): Promise<EmailAutomation> {
    try {
      const repo = this.getRepository();
      const config = await repo.findOne({
        where: { id, userId }
      });
      
      if (!config) {
        throw new Error('Email automation not found');
      }
      
      return config;
    } catch (error) {
      logger.error('Failed to get email automation:', error);
      throw error;
    }
  }

  async getUserEmailAutomations(userId: number): Promise<EmailAutomation[]> {
    try {
      const repo = this.getRepository();
      return await repo.find({
        where: { userId },
        order: { updatedAt: 'DESC' }
      });
    } catch (error) {
      logger.error('Failed to get user email automations:', error);
      throw new Error('Failed to get user email automations');
    }
  }

  async updateEmailAutomation(id: number, userId: number, data: Partial<EmailAutomation>): Promise<EmailAutomation> {
    try {
      const repo = this.getRepository();
      const config = await this.getEmailAutomation(id, userId);
      
      // Encrypt sensitive data
      const encryptedData = { ...data };
      if (data.smtpPassword) {
        encryptedData.smtpPassword = encryptData(data.smtpPassword);
      }
      if (data.apiKey) {
        encryptedData.apiKey = encryptData(data.apiKey);
      }
      if (data.apiSecret) {
        encryptedData.apiSecret = encryptData(data.apiSecret);
      }
      
      Object.assign(config, encryptedData);
      const updatedConfig = await repo.save(config);
      
      // Clear cached transporter
      this.transporters.delete(id);
      
      logger.info(`Email automation updated: ${updatedConfig.name} (ID: ${updatedConfig.id})`);
      return updatedConfig;
    } catch (error) {
      logger.error('Failed to update email automation:', error);
      throw error;
    }
  }

  async deleteEmailAutomation(id: number, userId: number): Promise<void> {
    try {
      const repo = this.getRepository();
      const config = await this.getEmailAutomation(id, userId);
      
      await repo.remove(config);
      this.transporters.delete(id);
      this.rateLimits.delete(id);
      
      logger.info(`Email automation deleted: ${config.name} (ID: ${config.id})`);
    } catch (error) {
      logger.error('Failed to delete email automation:', error);
      throw error;
    }
  }

  async testConnection(id: number, userId: number): Promise<{ success: boolean; message: string }> {
    try {
      const config = await this.getEmailAutomation(id, userId);
      
      if (!config.isActive) {
        return { success: false, message: 'Email automation is inactive' };
      }
      
      const transporter = await this.createTransporter(config);
      
      return {
        success: true,
        message: 'Connection successful'
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connection failed';
      return {
        success: false,
        message
      };
    }
  }

  async sendEmail(id: number, userId: number, message: EmailMessage): Promise<EmailSendResult> {
    const startTime = Date.now();
    
    try {
      const config = await this.getEmailAutomation(id, userId);
      
      if (!config.isActive) {
        throw new Error('Email automation is inactive');
      }
      
      // Check rate limits
      if (!this.checkRateLimit(id, config.rateLimitPerMinute, config.rateLimitPerHour)) {
        config.rateLimitHits++;
        await this.getRepository().save(config);
        throw new Error('Rate limit exceeded');
      }
      
      let transporter = this.transporters.get(id);
      if (!transporter) {
        transporter = await this.createTransporter(config);
      }
      
      // Build mail options
      const mailOptions: any = {
        from: config.fromName ? `${config.fromName} <${config.fromEmail}>` : config.fromEmail,
        to: Array.isArray(message.to) ? message.to.join(', ') : message.to,
        subject: message.subject,
        replyTo: config.replyToEmail
      };
      
      if (message.cc) {
        mailOptions.cc = Array.isArray(message.cc) ? message.cc.join(', ') : message.cc;
      }
      
      if (message.bcc) {
        mailOptions.bcc = Array.isArray(message.bcc) ? message.bcc.join(', ') : message.bcc;
      }
      
      if (message.htmlBody && config.enableHtml) {
        mailOptions.html = message.htmlBody;
      }
      
      if (message.textBody) {
        mailOptions.text = message.textBody;
      }
      
      if (message.attachments && config.enableAttachments) {
        mailOptions.attachments = message.attachments;
      }
      
      if (message.headers || config.customHeaders) {
        mailOptions.headers = { ...config.customHeaders, ...message.headers };
      }
      
      if (message.priority) {
        mailOptions.priority = message.priority;
      }
      
      const info = await transporter.sendMail(mailOptions);
      const sendTime = Date.now() - startTime;
      
      await this.updateStats(id, true, sendTime);
      
      return {
        messageId: info.messageId,
        status: 'sent',
        recipients: Array.isArray(message.to) ? message.to : [message.to],
        response: info.response,
        timestamp: new Date()
      };
    } catch (error) {
      const sendTime = Date.now() - startTime;
      await this.updateStats(id, false, sendTime);
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to send email:', error);
      
      return {
        messageId: '',
        status: 'failed',
        recipients: Array.isArray(message.to) ? message.to : [message.to],
        error: errorMessage,
        timestamp: new Date()
      };
    }
  }

  async sendBulkEmails(id: number, userId: number, messages: EmailMessage[]): Promise<BulkEmailResult> {
    try {
      const results: EmailSendResult[] = [];
      let successful = 0;
      let failed = 0;
      
      // Send emails sequentially to respect rate limits
      for (const message of messages) {
        const result = await this.sendEmail(id, userId, message);
        results.push(result);
        
        if (result.status === 'sent') {
          successful++;
        } else {
          failed++;
        }
        
        // Small delay between emails to help with rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      return {
        total: messages.length,
        successful,
        failed,
        results
      };
    } catch (error) {
      logger.error('Failed to send bulk emails:', error);
      throw new Error('Failed to send bulk emails');
    }
  }

  async getEmailStats(userId: number): Promise<EmailStats[]> {
    try {
      const repo = this.getRepository();
      const configs = await repo.find({
        where: { userId },
        select: [
          'id', 'name', 'totalEmails', 'successfulEmails', 'failedEmails',
          'bouncedEmails', 'deliveredEmails', 'openedEmails', 'clickedEmails',
          'averageSendTime', 'rateLimitHits', 'lastSentAt'
        ]
      });
      
      return configs.map(config => ({
        totalEmails: config.totalEmails,
        successfulEmails: config.successfulEmails,
        failedEmails: config.failedEmails,
        bouncedEmails: config.bouncedEmails,
        deliveredEmails: config.deliveredEmails,
        openedEmails: config.openedEmails,
        clickedEmails: config.clickedEmails,
        deliveryRate: config.totalEmails > 0 ? (config.deliveredEmails / config.totalEmails) * 100 : 0,
        openRate: config.deliveredEmails > 0 ? (config.openedEmails / config.deliveredEmails) * 100 : 0,
        clickRate: config.openedEmails > 0 ? (config.clickedEmails / config.openedEmails) * 100 : 0,
        averageSendTime: config.averageSendTime,
        rateLimitHits: config.rateLimitHits,
        lastSentAt: config.lastSentAt
      }));
    } catch (error) {
      logger.error('Failed to get email stats:', error);
      throw new Error('Failed to get email statistics');
    }
  }
}

export const emailAutomationService = new EmailAutomationService();