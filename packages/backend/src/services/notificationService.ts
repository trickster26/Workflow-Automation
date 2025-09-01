import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source.js';
import { NotificationConfig } from '../entities/NotificationConfig.js';
import { logger } from '../config/logger.js';
import axios from 'axios';
import * as crypto from 'crypto';

export interface CreateNotificationConfigData {
  name: string;
  description?: string;
  platform: 'slack' | 'discord' | 'teams' | 'telegram';
  authType?: 'webhook' | 'bot-token' | 'oauth';
  webhookUrl?: string;
  botToken?: string;
  channelId?: string;
  channelName?: string;
  teamId?: string;
  userId_platform?: string;
  defaultTemplate?: {
    title?: string;
    message: string;
    color?: string;
    emoji?: string;
    mention?: string[];
  };
  enableRichFormatting?: boolean;
  enableThreads?: boolean;
  enableMentions?: boolean;
  allowedMentions?: string[];
  rateLimitPerMinute?: number;
  enableRetries?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  metadata?: Record<string, any>;
}

export interface UpdateNotificationConfigData extends Partial<CreateNotificationConfigData> {
  isActive?: boolean;
}

export interface NotificationMessage {
  title?: string;
  message: string;
  color?: string;
  emoji?: string;
  attachments?: Array<{
    title?: string;
    text?: string;
    color?: string;
    fields?: Array<{
      title: string;
      value: string;
      short?: boolean;
    }>;
    imageUrl?: string;
    thumbUrl?: string;
  }>;
  mentions?: string[];
  threadId?: string;
  replyTo?: string;
  buttons?: Array<{
    text: string;
    url?: string;
    style?: 'primary' | 'danger';
  }>;
}

export interface NotificationResult {
  success: boolean;
  messageId?: string;
  threadId?: string;
  error?: string;
  executionTime: number;
  retryCount?: number;
}

class NotificationService {
  private repository?: Repository<NotificationConfig>;
  private encryptionKey = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
  private rateLimitMap = new Map<number, { count: number; resetTime: number }>();

  private getRepository(): Repository<NotificationConfig> {
    if (!this.repository) {
      this.repository = AppDataSource.getRepository(NotificationConfig);
    }
    return this.repository;
  }

  async getUserNotificationConfigs(userId: number): Promise<NotificationConfig[]> {
    return this.getRepository().find({
      where: { userId },
      order: { createdAt: 'DESC' }
    });
  }

  async getNotificationConfig(id: number, userId: number): Promise<NotificationConfig> {
    const config = await this.getRepository().findOne({
      where: { id, userId }
    });

    if (!config) {
      throw new Error('Notification configuration not found');
    }

    return config;
  }

  async createNotificationConfig(userId: number, data: CreateNotificationConfigData): Promise<NotificationConfig> {
    // Encrypt sensitive data
    const encryptedData = { ...data };
    if (data.webhookUrl) {
      encryptedData.webhookUrl = this.encrypt(data.webhookUrl);
    }
    if (data.botToken) {
      encryptedData.botToken = this.encrypt(data.botToken);
    }

    const config = this.getRepository().create({
      userId,
      ...encryptedData,
      authType: data.authType || 'webhook',
      enableRichFormatting: data.enableRichFormatting !== false,
      rateLimitPerMinute: data.rateLimitPerMinute || 5,
      enableRetries: data.enableRetries !== false,
      maxRetries: data.maxRetries || 3,
      retryDelay: data.retryDelay || 1000,
      isActive: true
    });

    const savedConfig = await this.getRepository().save(config);
    
    // Test connection
    try {
      await this.testNotification(savedConfig.id, userId);
    } catch (error) {
      logger.warn(`Notification test failed for config ${savedConfig.id}:`, error);
    }

    logger.info(`Notification configuration created: ${savedConfig.name}`);
    return savedConfig;
  }

  async updateNotificationConfig(id: number, userId: number, data: UpdateNotificationConfigData): Promise<NotificationConfig> {
    const config = await this.getNotificationConfig(id, userId);

    // Encrypt sensitive data if provided
    const updateData = { ...data };
    if (data.webhookUrl) {
      updateData.webhookUrl = this.encrypt(data.webhookUrl);
    }
    if (data.botToken) {
      updateData.botToken = this.encrypt(data.botToken);
    }

    Object.assign(config, updateData);
    const updatedConfig = await this.getRepository().save(config);

    logger.info(`Notification configuration updated: ${updatedConfig.name}`);
    return updatedConfig;
  }

  async deleteNotificationConfig(id: number, userId: number): Promise<void> {
    const config = await this.getNotificationConfig(id, userId);
    await this.getRepository().remove(config);
    logger.info(`Notification configuration deleted: ${config.name}`);
  }

  async sendNotification(
    id: number, 
    userId: number, 
    message: NotificationMessage
  ): Promise<NotificationResult> {
    const startTime = Date.now();
    const config = await this.getNotificationConfig(id, userId);

    // Check rate limiting
    if (!this.checkRateLimit(config.id, config.rateLimitPerMinute)) {
      return {
        success: false,
        error: 'Rate limit exceeded',
        executionTime: Date.now() - startTime
      };
    }

    let retryCount = 0;
    let lastError: string | undefined;

    while (retryCount <= config.maxRetries) {
      try {
        const result = await this.sendNotificationToPlatform(config, message);
        const executionTime = Date.now() - startTime;
        
        await this.updateConfigStats(config, true, executionTime);
        
        return {
          success: true,
          messageId: result.messageId,
          threadId: result.threadId,
          executionTime,
          retryCount
        };
      } catch (error) {
        lastError = error instanceof Error ? error.message : 'Unknown error';
        
        if (retryCount < config.maxRetries && config.enableRetries) {
          retryCount++;
          await new Promise(resolve => setTimeout(resolve, config.retryDelay * retryCount));
        } else {
          break;
        }
      }
    }

    const executionTime = Date.now() - startTime;
    await this.updateConfigStats(config, false, executionTime, lastError);
    
    return {
      success: false,
      error: lastError,
      executionTime,
      retryCount
    };
  }

  async testNotification(id: number, userId: number): Promise<NotificationResult> {
    const config = await this.getNotificationConfig(id, userId);
    
    const testMessage: NotificationMessage = {
      title: 'Test Notification',
      message: `Test message from ${config.name} configuration`,
      color: '#00ff00',
      emoji: '✅'
    };

    return this.sendNotification(id, userId, testMessage);
  }

  async sendBulkNotifications(
    id: number, 
    userId: number, 
    messages: NotificationMessage[]
  ): Promise<{ results: NotificationResult[]; summary: any }> {
    const results: NotificationResult[] = [];
    
    for (const message of messages) {
      const result = await this.sendNotification(id, userId, message);
      results.push(result);
      
      // Small delay between bulk messages
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    return {
      results,
      summary: {
        total: messages.length,
        successful,
        failed,
        successRate: (successful / messages.length) * 100
      }
    };
  }

  async getNotificationStats(userId: number): Promise<any> {
    const configs = await this.getRepository().find({ where: { userId } });

    const totalConfigs = configs.length;
    const activeConfigs = configs.filter(c => c.isActive).length;
    const totalNotifications = configs.reduce((sum, c) => sum + c.totalNotifications, 0);
    const successfulNotifications = configs.reduce((sum, c) => sum + c.successfulNotifications, 0);
    const failedNotifications = configs.reduce((sum, c) => sum + c.failedNotifications, 0);
    const rateLimitHits = configs.reduce((sum, c) => sum + c.rateLimitHits, 0);

    const byPlatform = configs.reduce((acc, c) => {
      acc[c.platform] = (acc[c.platform] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const averageResponseTime = totalNotifications > 0 ? 
      configs.reduce((sum, c) => sum + Number(c.totalResponseTime), 0) / totalNotifications : 0;

    return {
      totalConfigs,
      activeConfigs,
      totalNotifications,
      successfulNotifications,
      failedNotifications,
      successRate: totalNotifications > 0 ? (successfulNotifications / totalNotifications) * 100 : 0,
      averageResponseTime: Math.round(averageResponseTime),
      rateLimitHits,
      byPlatform,
      mostUsed: configs
        .filter(c => c.totalNotifications > 0)
        .sort((a, b) => b.totalNotifications - a.totalNotifications)
        .slice(0, 5)
        .map(c => ({ 
          name: c.name, 
          platform: c.platform,
          notifications: c.totalNotifications, 
          successRate: c.totalNotifications > 0 ? (c.successfulNotifications / c.totalNotifications) * 100 : 0
        }))
    };
  }

  private async sendNotificationToPlatform(
    config: NotificationConfig, 
    message: NotificationMessage
  ): Promise<{ messageId?: string; threadId?: string }> {
    switch (config.platform) {
      case 'slack':
        return this.sendSlackNotification(config, message);
      case 'discord':
        return this.sendDiscordNotification(config, message);
      case 'teams':
        return this.sendTeamsNotification(config, message);
      case 'telegram':
        return this.sendTelegramNotification(config, message);
      default:
        throw new Error(`Unsupported platform: ${config.platform}`);
    }
  }

  private async sendSlackNotification(
    config: NotificationConfig, 
    message: NotificationMessage
  ): Promise<{ messageId?: string; threadId?: string }> {
    const webhookUrl = config.webhookUrl ? this.decrypt(config.webhookUrl) : '';
    const botToken = config.botToken ? this.decrypt(config.botToken) : '';

    if (config.authType === 'webhook' && webhookUrl) {
      // Webhook approach
      const payload: any = {
        text: message.message,
        channel: config.channelName || config.channelId,
        username: 'N8N Clone Bot',
        icon_emoji: message.emoji || ':robot_face:'
      };

      if (message.title && config.enableRichFormatting) {
        payload.attachments = [{
          color: message.color || '#36a64f',
          title: message.title,
          text: message.message,
          fields: message.attachments?.[0]?.fields || [],
          image_url: message.attachments?.[0]?.imageUrl,
          thumb_url: message.attachments?.[0]?.thumbUrl
        }];
        payload.text = message.title;
      }

      if (message.mentions && config.enableMentions) {
        const mentions = message.mentions
          .filter(mention => !config.allowedMentions || config.allowedMentions.includes(mention))
          .map(mention => `<@${mention}>`)
          .join(' ');
        payload.text = `${mentions} ${payload.text}`;
      }

      const response = await axios.post(webhookUrl, payload);
      return { messageId: response.data.ts };
    } else if (config.authType === 'bot-token' && botToken) {
      // Bot token approach
      const payload: any = {
        channel: config.channelId || config.channelName,
        text: message.message,
        thread_ts: message.threadId
      };

      if (message.title && config.enableRichFormatting) {
        payload.attachments = JSON.stringify([{
          color: message.color || '#36a64f',
          title: message.title,
          text: message.message,
          fields: message.attachments?.[0]?.fields || []
        }]);
      }

      const response = await axios.post('https://slack.com/api/chat.postMessage', payload, {
        headers: {
          'Authorization': `Bearer ${botToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.data.ok) {
        throw new Error(`Slack API error: ${response.data.error}`);
      }

      return { 
        messageId: response.data.ts, 
        threadId: response.data.message.thread_ts 
      };
    }

    throw new Error('Invalid Slack configuration');
  }

  private async sendDiscordNotification(
    config: NotificationConfig, 
    message: NotificationMessage
  ): Promise<{ messageId?: string; threadId?: string }> {
    const webhookUrl = config.webhookUrl ? this.decrypt(config.webhookUrl) : '';
    const botToken = config.botToken ? this.decrypt(config.botToken) : '';

    if (config.authType === 'webhook' && webhookUrl) {
      // Discord webhook
      const payload: any = {
        content: message.message,
        username: 'N8N Clone Bot'
      };

      if (message.title && config.enableRichFormatting) {
        payload.embeds = [{
          title: message.title,
          description: message.message,
          color: message.color ? parseInt(message.color.replace('#', ''), 16) : 0x36a64f,
          fields: message.attachments?.[0]?.fields?.map(field => ({
            name: field.title,
            value: field.value,
            inline: field.short
          })) || [],
          image: message.attachments?.[0]?.imageUrl ? { url: message.attachments[0].imageUrl } : undefined,
          thumbnail: message.attachments?.[0]?.thumbUrl ? { url: message.attachments[0].thumbUrl } : undefined
        }];
        payload.content = '';
      }

      if (message.mentions && config.enableMentions) {
        const mentions = message.mentions
          .filter(mention => !config.allowedMentions || config.allowedMentions.includes(mention))
          .map(mention => `<@${mention}>`)
          .join(' ');
        payload.content = `${mentions} ${payload.content}`;
      }

      const response = await axios.post(webhookUrl, payload);
      return { messageId: response.data.id };
    } else if (config.authType === 'bot-token' && botToken) {
      // Discord bot API
      const payload: any = {
        content: message.message
      };

      if (message.title && config.enableRichFormatting) {
        payload.embeds = [{
          title: message.title,
          description: message.message,
          color: message.color ? parseInt(message.color.replace('#', ''), 16) : 0x36a64f
        }];
        payload.content = '';
      }

      const response = await axios.post(
        `https://discord.com/api/v10/channels/${config.channelId}/messages`,
        payload,
        {
          headers: {
            'Authorization': `Bot ${botToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return { messageId: response.data.id };
    }

    throw new Error('Invalid Discord configuration');
  }

  private async sendTeamsNotification(
    config: NotificationConfig, 
    message: NotificationMessage
  ): Promise<{ messageId?: string; threadId?: string }> {
    const webhookUrl = config.webhookUrl ? this.decrypt(config.webhookUrl) : '';

    if (!webhookUrl) {
      throw new Error('Teams webhook URL is required');
    }

    const payload: any = {
      '@type': 'MessageCard',
      '@context': 'https://schema.org/extensions',
      summary: message.title || 'Notification',
      themeColor: message.color?.replace('#', '') || '36a64f',
      sections: [{
        activityTitle: message.title || 'Notification',
        activitySubtitle: message.message,
        facts: message.attachments?.[0]?.fields?.map(field => ({
          name: field.title,
          value: field.value
        })) || []
      }]
    };

    if (message.buttons && message.buttons.length > 0) {
      payload.potentialAction = message.buttons.map(button => ({
        '@type': 'OpenUri',
        name: button.text,
        targets: [{ os: 'default', uri: button.url }]
      }));
    }

    const response = await axios.post(webhookUrl, payload);
    return { messageId: response.headers['request-id'] };
  }

  private async sendTelegramNotification(
    config: NotificationConfig, 
    message: NotificationMessage
  ): Promise<{ messageId?: string; threadId?: string }> {
    const botToken = config.botToken ? this.decrypt(config.botToken) : '';
    const chatId = config.channelId || config.userId_platform;

    if (!botToken || !chatId) {
      throw new Error('Telegram bot token and chat ID are required');
    }

    let text = message.message;
    if (message.title) {
      text = `*${message.title}*\n${message.message}`;
    }

    const payload: any = {
      chat_id: chatId,
      text,
      parse_mode: 'Markdown'
    };

    if (message.threadId) {
      payload.reply_to_message_id = message.threadId;
    }

    const response = await axios.post(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      payload
    );

    if (!response.data.ok) {
      throw new Error(`Telegram API error: ${response.data.description}`);
    }

    return { messageId: response.data.result.message_id.toString() };
  }

  private checkRateLimit(configId: number, limitPerMinute: number): boolean {
    const now = Date.now();
    const windowStart = now - 60000; // 1 minute window
    
    if (!this.rateLimitMap.has(configId)) {
      this.rateLimitMap.set(configId, { count: 1, resetTime: now + 60000 });
      return true;
    }
    
    const rateLimitInfo = this.rateLimitMap.get(configId)!;
    
    if (now > rateLimitInfo.resetTime) {
      // Reset window
      rateLimitInfo.count = 1;
      rateLimitInfo.resetTime = now + 60000;
      return true;
    }
    
    if (rateLimitInfo.count >= limitPerMinute) {
      return false;
    }
    
    rateLimitInfo.count++;
    return true;
  }

  private async updateConfigStats(
    config: NotificationConfig,
    success: boolean,
    responseTime: number,
    error?: string
  ): Promise<void> {
    config.totalNotifications++;
    config.totalResponseTime = Number(config.totalResponseTime) + responseTime;
    config.averageResponseTime = Number(config.totalResponseTime) / config.totalNotifications;
    config.lastUsedAt = new Date();

    if (success) {
      config.successfulNotifications++;
      config.lastError = null;
    } else {
      config.failedNotifications++;
      config.lastError = error || null;
      
      if (error?.includes('rate limit') || error?.includes('quota')) {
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
}

export const notificationService = new NotificationService();