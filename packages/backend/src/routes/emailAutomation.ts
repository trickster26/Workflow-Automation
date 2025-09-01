import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { emailAutomationService } from '../services/emailAutomationService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Get all email automations for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const automations = await emailAutomationService.getUserEmailAutomations(userId);
    
    // Remove sensitive data from response
    const sanitizedAutomations = automations.map(automation => ({
      id: automation.id,
      name: automation.name,
      description: automation.description,
      providerType: automation.providerType,
      smtpHost: automation.smtpHost,
      smtpPort: automation.smtpPort,
      smtpSecure: automation.smtpSecure,
      smtpUsername: automation.smtpUsername,
      region: automation.region,
      domain: automation.domain,
      fromEmail: automation.fromEmail,
      fromName: automation.fromName,
      replyToEmail: automation.replyToEmail,
      replyToName: automation.replyToName,
      defaultTemplate: automation.defaultTemplate,
      enableHtml: automation.enableHtml,
      enableAttachments: automation.enableAttachments,
      enableTracking: automation.enableTracking,
      enableClickTracking: automation.enableClickTracking,
      enableOpenTracking: automation.enableOpenTracking,
      rateLimitPerMinute: automation.rateLimitPerMinute,
      rateLimitPerHour: automation.rateLimitPerHour,
      enableRetries: automation.enableRetries,
      maxRetries: automation.maxRetries,
      retryDelay: automation.retryDelay,
      connectionTimeout: automation.connectionTimeout,
      enableDeliveryStatus: automation.enableDeliveryStatus,
      enableBounceHandling: automation.enableBounceHandling,
      customHeaders: automation.customHeaders,
      isActive: automation.isActive,
      totalEmails: automation.totalEmails,
      successfulEmails: automation.successfulEmails,
      failedEmails: automation.failedEmails,
      bouncedEmails: automation.bouncedEmails,
      deliveredEmails: automation.deliveredEmails,
      openedEmails: automation.openedEmails,
      clickedEmails: automation.clickedEmails,
      rateLimitHits: automation.rateLimitHits,
      averageSendTime: automation.averageSendTime,
      lastSentAt: automation.lastSentAt,
      createdAt: automation.createdAt,
      updatedAt: automation.updatedAt
    }));

    res.json(sanitizedAutomations);
  } catch (error) {
    logger.error('Failed to get email automations:', error);
    res.status(500).json({ error: 'Failed to get email automations' });
  }
});

// Get specific email automation
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const automationId = parseInt(req.params.id);
    const automation = await emailAutomationService.getEmailAutomation(automationId, userId);
    
    // Remove sensitive data
    const sanitizedAutomation = {
      id: automation.id,
      name: automation.name,
      description: automation.description,
      providerType: automation.providerType,
      smtpHost: automation.smtpHost,
      smtpPort: automation.smtpPort,
      smtpSecure: automation.smtpSecure,
      smtpUsername: automation.smtpUsername,
      region: automation.region,
      domain: automation.domain,
      fromEmail: automation.fromEmail,
      fromName: automation.fromName,
      replyToEmail: automation.replyToEmail,
      replyToName: automation.replyToName,
      defaultTemplate: automation.defaultTemplate,
      enableHtml: automation.enableHtml,
      enableAttachments: automation.enableAttachments,
      enableTracking: automation.enableTracking,
      enableClickTracking: automation.enableClickTracking,
      enableOpenTracking: automation.enableOpenTracking,
      rateLimitPerMinute: automation.rateLimitPerMinute,
      rateLimitPerHour: automation.rateLimitPerHour,
      enableRetries: automation.enableRetries,
      maxRetries: automation.maxRetries,
      retryDelay: automation.retryDelay,
      connectionTimeout: automation.connectionTimeout,
      enableDeliveryStatus: automation.enableDeliveryStatus,
      enableBounceHandling: automation.enableBounceHandling,
      customHeaders: automation.customHeaders,
      isActive: automation.isActive,
      totalEmails: automation.totalEmails,
      successfulEmails: automation.successfulEmails,
      failedEmails: automation.failedEmails,
      bouncedEmails: automation.bouncedEmails,
      deliveredEmails: automation.deliveredEmails,
      openedEmails: automation.openedEmails,
      clickedEmails: automation.clickedEmails,
      rateLimitHits: automation.rateLimitHits,
      averageSendTime: automation.averageSendTime,
      lastSentAt: automation.lastSentAt,
      createdAt: automation.createdAt,
      updatedAt: automation.updatedAt
    };
    
    res.json(sanitizedAutomation);
  } catch (error) {
    logger.error('Failed to get email automation:', error);
    res.status(404).json({ error: error instanceof Error ? error.message : 'Email automation not found' });
  }
});

// Create new email automation
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const automation = await emailAutomationService.createEmailAutomation(userId, req.body);
    
    res.status(201).json({
      id: automation.id,
      name: automation.name,
      providerType: automation.providerType,
      message: 'Email automation created successfully'
    });
  } catch (error) {
    logger.error('Failed to create email automation:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create email automation' });
  }
});

// Update email automation
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const automationId = parseInt(req.params.id);
    const automation = await emailAutomationService.updateEmailAutomation(automationId, userId, req.body);
    
    res.json({
      id: automation.id,
      name: automation.name,
      providerType: automation.providerType,
      message: 'Email automation updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update email automation:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update email automation' });
  }
});

// Delete email automation
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const automationId = parseInt(req.params.id);
    await emailAutomationService.deleteEmailAutomation(automationId, userId);
    
    res.json({ message: 'Email automation deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete email automation:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete email automation' });
  }
});

// Test email connection
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const automationId = parseInt(req.params.id);
    const result = await emailAutomationService.testConnection(automationId, userId);
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to test email connection:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to test email connection' });
  }
});

// Send single email
router.post('/:id/send', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const automationId = parseInt(req.params.id);
    const message = req.body;
    
    if (!message || !message.to || !message.subject) {
      return res.status(400).json({ error: 'Email recipient, subject are required' });
    }
    
    const result = await emailAutomationService.sendEmail(automationId, userId, message);
    res.json(result);
  } catch (error) {
    logger.error('Failed to send email:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to send email' });
  }
});

// Send bulk emails
router.post('/:id/send-bulk', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const automationId = parseInt(req.params.id);
    const { messages } = req.body;
    
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages array is required' });
    }
    
    // Validate each message
    for (const message of messages) {
      if (!message.to || !message.subject) {
        return res.status(400).json({ error: 'Each message must have recipient and subject' });
      }
    }
    
    const result = await emailAutomationService.sendBulkEmails(automationId, userId, messages);
    res.json(result);
  } catch (error) {
    logger.error('Failed to send bulk emails:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to send bulk emails' });
  }
});

// Get email statistics
router.get('/stats/overview', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await emailAutomationService.getEmailStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get email stats:', error);
    res.status(500).json({ error: 'Failed to get email statistics' });
  }
});

// Get provider-specific examples
router.get('/examples/:provider', authMiddleware, async (req, res) => {
  try {
    const { provider } = req.params;
    
    const examples = {
      smtp: {
        description: 'Generic SMTP server configuration',
        configuration: {
          name: 'Generic SMTP',
          providerType: 'smtp',
          smtpHost: 'smtp.example.com',
          smtpPort: 587,
          smtpSecure: true,
          smtpUsername: 'your-email@example.com',
          smtpPassword: '••••••••',
          fromEmail: 'noreply@example.com',
          fromName: 'Your App Name',
          enableHtml: true,
          rateLimitPerMinute: 10
        },
        sampleEmail: {
          to: 'recipient@example.com',
          subject: 'Welcome to Our Platform',
          htmlBody: '<h1>Welcome!</h1><p>Thank you for signing up.</p>',
          textBody: 'Welcome! Thank you for signing up.'
        }
      },
      sendgrid: {
        description: 'SendGrid email service integration',
        configuration: {
          name: 'SendGrid Integration',
          providerType: 'sendgrid',
          apiKey: 'SG.your-api-key-here',
          fromEmail: 'noreply@example.com',
          fromName: 'Your App Name',
          enableHtml: true,
          enableTracking: true,
          enableClickTracking: true,
          rateLimitPerMinute: 100
        },
        sampleEmail: {
          to: ['recipient1@example.com', 'recipient2@example.com'],
          subject: 'Newsletter - Weekly Updates',
          htmlBody: '<div><h2>Weekly Newsletter</h2><p>Here are this week\'s updates...</p></div>',
          headers: {
            'X-Custom-Header': 'newsletter'
          }
        }
      },
      mailgun: {
        description: 'Mailgun email service integration',
        configuration: {
          name: 'Mailgun Integration',
          providerType: 'mailgun',
          domain: 'mg.example.com',
          apiKey: 'your-mailgun-api-key',
          smtpUsername: 'postmaster@mg.example.com',
          fromEmail: 'noreply@example.com',
          fromName: 'Your App Name',
          enableHtml: true,
          rateLimitPerMinute: 300
        },
        sampleEmail: {
          to: 'user@example.com',
          subject: 'Password Reset Request',
          htmlBody: '<p>Click <a href="https://example.com/reset?token=abc123">here</a> to reset your password.</p>',
          priority: 'high'
        }
      },
      ses: {
        description: 'Amazon SES integration',
        configuration: {
          name: 'Amazon SES',
          providerType: 'ses',
          region: 'us-east-1',
          apiKey: 'your-aws-access-key-id',
          apiSecret: 'your-aws-secret-access-key',
          fromEmail: 'verified@example.com',
          fromName: 'Your App Name',
          enableHtml: true,
          enableBounceHandling: true,
          rateLimitPerMinute: 14
        },
        sampleEmail: {
          to: 'customer@example.com',
          cc: 'support@example.com',
          subject: 'Order Confirmation #12345',
          htmlBody: '<div><h2>Order Confirmed</h2><p>Your order #12345 has been confirmed.</p></div>',
          attachments: [
            {
              filename: 'invoice.pdf',
              content: 'base64-encoded-pdf-content',
              contentType: 'application/pdf'
            }
          ]
        }
      },
      outlook365: {
        description: 'Microsoft Outlook 365 integration',
        configuration: {
          name: 'Outlook 365',
          providerType: 'outlook365',
          smtpUsername: 'your-email@company.com',
          smtpPassword: '••••••••',
          fromEmail: 'noreply@company.com',
          fromName: 'Company Name',
          enableHtml: true,
          rateLimitPerMinute: 30
        },
        sampleEmail: {
          to: 'employee@company.com',
          subject: 'Monthly Report Available',
          htmlBody: '<h2>Monthly Report</h2><p>Your monthly report is now available for download.</p>',
          textBody: 'Monthly Report\n\nYour monthly report is now available for download.'
        }
      }
    };
    
    const providerExamples = examples[provider as keyof typeof examples];
    if (!providerExamples) {
      return res.status(404).json({ error: 'No examples available for this provider' });
    }
    
    res.json(providerExamples);
  } catch (error) {
    logger.error('Failed to get email provider examples:', error);
    res.status(500).json({ error: 'Failed to get email provider examples' });
  }
});

export { router as emailAutomationRoutes };