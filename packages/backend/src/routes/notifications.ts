import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { notificationService } from '../services/notificationService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Get all notification configurations for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configs = await notificationService.getUserNotificationConfigs(userId);
    
    // Remove sensitive data from response
    const sanitizedConfigs = configs.map(config => ({
      id: config.id,
      name: config.name,
      description: config.description,
      platform: config.platform,
      authType: config.authType,
      channelId: config.channelId,
      channelName: config.channelName,
      teamId: config.teamId,
      defaultTemplate: config.defaultTemplate,
      enableRichFormatting: config.enableRichFormatting,
      enableThreads: config.enableThreads,
      enableMentions: config.enableMentions,
      allowedMentions: config.allowedMentions,
      rateLimitPerMinute: config.rateLimitPerMinute,
      enableRetries: config.enableRetries,
      maxRetries: config.maxRetries,
      retryDelay: config.retryDelay,
      isActive: config.isActive,
      totalNotifications: config.totalNotifications,
      successfulNotifications: config.successfulNotifications,
      failedNotifications: config.failedNotifications,
      rateLimitHits: config.rateLimitHits,
      averageResponseTime: config.averageResponseTime,
      lastUsedAt: config.lastUsedAt,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt
    }));

    res.json(sanitizedConfigs);
  } catch (error) {
    logger.error('Failed to get notification configurations:', error);
    res.status(500).json({ error: 'Failed to get notification configurations' });
  }
});

// Get specific notification configuration
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const config = await notificationService.getNotificationConfig(configId, userId);
    
    // Remove sensitive data
    const sanitizedConfig = {
      id: config.id,
      name: config.name,
      description: config.description,
      platform: config.platform,
      authType: config.authType,
      channelId: config.channelId,
      channelName: config.channelName,
      teamId: config.teamId,
      defaultTemplate: config.defaultTemplate,
      enableRichFormatting: config.enableRichFormatting,
      enableThreads: config.enableThreads,
      enableMentions: config.enableMentions,
      allowedMentions: config.allowedMentions,
      rateLimitPerMinute: config.rateLimitPerMinute,
      enableRetries: config.enableRetries,
      maxRetries: config.maxRetries,
      retryDelay: config.retryDelay,
      isActive: config.isActive,
      totalNotifications: config.totalNotifications,
      successfulNotifications: config.successfulNotifications,
      failedNotifications: config.failedNotifications,
      rateLimitHits: config.rateLimitHits,
      averageResponseTime: config.averageResponseTime,
      lastUsedAt: config.lastUsedAt,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt
    };
    
    res.json(sanitizedConfig);
  } catch (error) {
    logger.error('Failed to get notification configuration:', error);
    res.status(404).json({ error: error instanceof Error ? error.message : 'Notification configuration not found' });
  }
});

// Create new notification configuration
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const config = await notificationService.createNotificationConfig(userId, req.body);
    
    res.status(201).json({
      id: config.id,
      name: config.name,
      platform: config.platform,
      message: 'Notification configuration created successfully'
    });
  } catch (error) {
    logger.error('Failed to create notification configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create notification configuration' });
  }
});

// Update notification configuration
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const config = await notificationService.updateNotificationConfig(configId, userId, req.body);
    
    res.json({
      id: config.id,
      name: config.name,
      platform: config.platform,
      message: 'Notification configuration updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update notification configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update notification configuration' });
  }
});

// Delete notification configuration
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    await notificationService.deleteNotificationConfig(configId, userId);
    
    res.json({ message: 'Notification configuration deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete notification configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete notification configuration' });
  }
});

// Send notification
router.post('/:id/send', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const message = req.body;
    
    if (!message || !message.message) {
      return res.status(400).json({ error: 'Message content is required' });
    }
    
    const result = await notificationService.sendNotification(configId, userId, message);
    res.json(result);
  } catch (error) {
    logger.error('Failed to send notification:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to send notification' });
  }
});

// Test notification
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const result = await notificationService.testNotification(configId, userId);
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to test notification:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to test notification' });
  }
});

// Send bulk notifications
router.post('/:id/send-bulk', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const { messages } = req.body;
    
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }
    
    const result = await notificationService.sendBulkNotifications(configId, userId, messages);
    res.json(result);
  } catch (error) {
    logger.error('Failed to send bulk notifications:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to send bulk notifications' });
  }
});

// Get notification statistics
router.get('/stats/overview', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await notificationService.getNotificationStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get notification stats:', error);
    res.status(500).json({ error: 'Failed to get notification statistics' });
  }
});

// Get platform-specific examples
router.get('/examples/:platform', authMiddleware, async (req, res) => {
  try {
    const { platform } = req.params;
    
    const examples = {
      slack: {
        webhook: {
          description: 'Slack webhook integration',
          configuration: {
            platform: 'slack',
            authType: 'webhook',
            webhookUrl: 'https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXXXXXX',
            channelName: '#general',
            enableRichFormatting: true,
            enableMentions: true
          },
          sampleMessage: {
            title: 'Alert: High CPU Usage',
            message: 'Server CPU usage has exceeded 80% for the past 5 minutes',
            color: '#ff0000',
            emoji: '🚨',
            mentions: ['channel', 'user123']
          }
        },
        botToken: {
          description: 'Slack bot token integration',
          configuration: {
            platform: 'slack',
            authType: 'bot-token',
            botToken: 'xoxb-your-bot-token-here',
            channelId: 'C1234567890',
            enableThreads: true
          },
          sampleMessage: {
            message: 'Workflow completed successfully!',
            attachments: [{
              title: 'Execution Summary',
              text: 'All steps completed without errors',
              color: '#36a64f',
              fields: [
                { title: 'Duration', value: '2.5 seconds', short: true },
                { title: 'Status', value: 'Success', short: true }
              ]
            }]
          }
        }
      },
      discord: {
        webhook: {
          description: 'Discord webhook integration',
          configuration: {
            platform: 'discord',
            authType: 'webhook',
            webhookUrl: 'https://discord.com/api/webhooks/123456789012345678/abcdefghijklmnopqrstuvwxyz',
            enableRichFormatting: true
          },
          sampleMessage: {
            title: 'New User Registration',
            message: 'A new user has registered on the platform',
            color: '#0099ff',
            attachments: [{
              fields: [
                { title: 'Username', value: 'john_doe', short: true },
                { title: 'Email', value: 'john@example.com', short: true }
              ]
            }]
          }
        },
        botToken: {
          description: 'Discord bot integration',
          configuration: {
            platform: 'discord',
            authType: 'bot-token',
            botToken: 'your-bot-token-here',
            channelId: '123456789012345678'
          },
          sampleMessage: {
            message: '📊 Daily report is ready!',
            attachments: [{
              title: 'Report Summary',
              text: 'Generated on ' + new Date().toLocaleDateString()
            }]
          }
        }
      },
      teams: {
        webhook: {
          description: 'Microsoft Teams webhook integration',
          configuration: {
            platform: 'teams',
            authType: 'webhook',
            webhookUrl: 'https://outlook.office.com/webhook/your-webhook-url',
            enableRichFormatting: true
          },
          sampleMessage: {
            title: 'Build Status Update',
            message: 'The latest build has completed successfully',
            color: '#00ff00',
            buttons: [
              { text: 'View Build', url: 'https://ci.example.com/build/123' },
              { text: 'View Logs', url: 'https://ci.example.com/logs/123' }
            ]
          }
        }
      },
      telegram: {
        botToken: {
          description: 'Telegram bot integration',
          configuration: {
            platform: 'telegram',
            authType: 'bot-token',
            botToken: 'your-bot-token-here',
            userId_platform: '123456789' // Chat ID or user ID
          },
          sampleMessage: {
            title: 'System Alert',
            message: 'Database backup completed successfully'
          }
        }
      }
    };
    
    const platformExamples = examples[platform as keyof typeof examples];
    if (!platformExamples) {
      return res.status(404).json({ error: 'No examples available for this platform' });
    }
    
    res.json(platformExamples);
  } catch (error) {
    logger.error('Failed to get notification examples:', error);
    res.status(500).json({ error: 'Failed to get notification examples' });
  }
});

export { router as notificationRoutes };