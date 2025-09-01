import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { authMiddleware } from '../middleware/auth.js';
import { getEmailService } from '../services/email.js';
import { getSMSService } from '../services/sms.js';
import { logger } from '../config/logger.js';

const router = Router();

// Email endpoints
router.post('/email/send',
  authMiddleware,
  [
    body('to').isEmail().withMessage('Valid email address required'),
    body('subject').notEmpty().withMessage('Subject is required'),
    body('message').notEmpty().withMessage('Message is required'),
    body('from').optional().isEmail().withMessage('Valid from email required if provided'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const emailService = getEmailService();
    if (!emailService) {
      return res.status(503).json({ error: 'Email service not available' });
    }

    const { to, subject, message, from, html, cc, bcc } = req.body;

    try {
      const sent = await emailService.sendEmail({
        to,
        subject,
        text: message,
        html: html || undefined,
        from: from || process.env.DEFAULT_FROM_EMAIL || 'noreply@workflow-platform.com',
        cc: cc || undefined,
        bcc: bcc || undefined,
      });

      if (sent) {
        res.json({ success: true, message: 'Email sent successfully' });
      } else {
        res.status(500).json({ error: 'Failed to send email' });
      }
    } catch (error) {
      logger.error('Email send error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.post('/email/send-template',
  authMiddleware,
  [
    body('to').isEmail().withMessage('Valid email address required'),
    body('subject').notEmpty().withMessage('Subject is required'),
    body('template').notEmpty().withMessage('Template is required'),
    body('data').isObject().withMessage('Template data must be an object'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const emailService = getEmailService();
    if (!emailService) {
      return res.status(503).json({ error: 'Email service not available' });
    }

    const { to, subject, template, data, from, cc, bcc } = req.body;

    try {
      const sent = await emailService.sendTemplateEmail(
        template,
        data,
        {
          to,
          subject,
          from: from || process.env.DEFAULT_FROM_EMAIL || 'noreply@workflow-platform.com',
          cc: cc || undefined,
          bcc: bcc || undefined,
        }
      );

      if (sent) {
        res.json({ success: true, message: 'Template email sent successfully' });
      } else {
        res.status(500).json({ error: 'Failed to send template email' });
      }
    } catch (error) {
      logger.error('Template email send error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// SMS endpoints
router.post('/sms/send',
  authMiddleware,
  [
    body('to').isMobilePhone().withMessage('Valid phone number required'),
    body('message').notEmpty().withMessage('Message is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const smsService = getSMSService();
    if (!smsService) {
      return res.status(503).json({ error: 'SMS service not available' });
    }

    const { to, message, from } = req.body;

    try {
      const sent = await smsService.sendSMS({
        to,
        message,
        from: from || undefined,
      });

      if (sent) {
        res.json({ success: true, message: 'SMS sent successfully' });
      } else {
        res.status(500).json({ error: 'Failed to send SMS' });
      }
    } catch (error) {
      logger.error('SMS send error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

router.post('/sms/send-bulk',
  authMiddleware,
  [
    body('messages').isArray().withMessage('Messages must be an array'),
    body('messages.*.to').isMobilePhone().withMessage('Valid phone number required'),
    body('messages.*.message').notEmpty().withMessage('Message is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const smsService = getSMSService();
    if (!smsService) {
      return res.status(503).json({ error: 'SMS service not available' });
    }

    const { messages } = req.body;

    try {
      const results = await smsService.sendBulkSMS(messages);
      res.json({ 
        success: true, 
        message: 'Bulk SMS processed', 
        results 
      });
    } catch (error) {
      logger.error('Bulk SMS send error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get available email templates
router.get('/email/templates',
  authMiddleware,
  (req, res) => {
    const templates = {
      welcome: {
        name: 'Welcome Email',
        description: 'Welcome new users to the platform',
        variables: ['platformName', 'firstName'],
        template: `
          <h2>Welcome to {{platformName}}!</h2>
          <p>Hello {{firstName}},</p>
          <p>Welcome to our workflow automation platform.</p>
        `,
      },
      notification: {
        name: 'Notification Email',
        description: 'Send notification emails',
        variables: ['title', 'message', 'actionUrl', 'actionText', 'platformName'],
        template: `
          <h2>{{title}}</h2>
          <p>{{message}}</p>
          <p><a href="{{actionUrl}}">{{actionText}}</a></p>
        `,
      },
      workflowResult: {
        name: 'Workflow Result Email',
        description: 'Send workflow execution results',
        variables: ['workflowName', 'status', 'executionTime', 'results'],
        template: `
          <h2>Workflow Execution: {{workflowName}}</h2>
          <p>Status: {{status}}</p>
          <p>Execution Time: {{executionTime}}</p>
          <p>Results: {{results}}</p>
        `,
      },
    };

    res.json({ templates });
  }
);

export default router;