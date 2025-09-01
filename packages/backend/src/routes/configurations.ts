import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { emailConfigService } from '../services/emailConfigService.js';
import { smsConfigService } from '../services/smsConfigService.js';
import { databaseConfigService } from '../services/databaseConfigService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Email Configuration Routes
router.get('/email', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configs = await emailConfigService.getUserEmailConfigs(userId);
    
    // Remove sensitive data from response
    const sanitizedConfigs = configs.map(config => ({
      id: config.id,
      name: config.name,
      provider: config.provider,
      host: config.host,
      port: config.port,
      secure: config.secure,
      username: config.username,
      fromEmail: config.fromEmail,
      fromName: config.fromName,
      isActive: config.isActive,
      priority: config.priority,
      dailyLimit: config.dailyLimit,
      dailyUsed: config.dailyUsed,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    }));

    res.json(sanitizedConfigs);
  } catch (error) {
    logger.error('Failed to get email configurations:', error);
    res.status(500).json({ error: 'Failed to get email configurations' });
  }
});

router.post('/email', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const config = await emailConfigService.createEmailConfig(userId, req.body);
    
    res.status(201).json({
      id: config.id,
      name: config.name,
      provider: config.provider,
      fromEmail: config.fromEmail,
      message: 'Email configuration created and tested successfully',
    });
  } catch (error) {
    logger.error('Failed to create email configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create email configuration' });
  }
});

router.put('/email/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const config = await emailConfigService.updateEmailConfig(configId, userId, req.body);
    
    res.json({
      id: config.id,
      name: config.name,
      provider: config.provider,
      fromEmail: config.fromEmail,
      message: 'Email configuration updated successfully',
    });
  } catch (error) {
    logger.error('Failed to update email configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update email configuration' });
  }
});

router.delete('/email/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    await emailConfigService.deleteEmailConfig(configId, userId);
    
    res.json({ message: 'Email configuration deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete email configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete email configuration' });
  }
});

router.post('/email/:id/test', authMiddleware, async (req, res) => {
  try {
    const configId = parseInt(req.params.id);
    await emailConfigService.testEmailConfig(configId);
    
    res.json({ message: 'Email configuration test successful' });
  } catch (error) {
    logger.error('Email configuration test failed:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Email configuration test failed' });
  }
});

router.get('/email/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await emailConfigService.getEmailStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get email stats:', error);
    res.status(500).json({ error: 'Failed to get email statistics' });
  }
});

// SMS Configuration Routes
router.get('/sms', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configs = await smsConfigService.getUserSmsConfigs(userId);
    
    // Remove sensitive data from response
    const sanitizedConfigs = configs.map(config => ({
      id: config.id,
      name: config.name,
      provider: config.provider,
      accountSid: config.accountSid,
      fromNumber: config.fromNumber,
      apiEndpoint: config.apiEndpoint,
      isActive: config.isActive,
      priority: config.priority,
      dailyLimit: config.dailyLimit,
      dailyUsed: config.dailyUsed,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    }));

    res.json(sanitizedConfigs);
  } catch (error) {
    logger.error('Failed to get SMS configurations:', error);
    res.status(500).json({ error: 'Failed to get SMS configurations' });
  }
});

router.post('/sms', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const config = await smsConfigService.createSmsConfig(userId, req.body);
    
    res.status(201).json({
      id: config.id,
      name: config.name,
      provider: config.provider,
      fromNumber: config.fromNumber,
      message: 'SMS configuration created and tested successfully',
    });
  } catch (error) {
    logger.error('Failed to create SMS configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create SMS configuration' });
  }
});

router.put('/sms/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const config = await smsConfigService.updateSmsConfig(configId, userId, req.body);
    
    res.json({
      id: config.id,
      name: config.name,
      provider: config.provider,
      fromNumber: config.fromNumber,
      message: 'SMS configuration updated successfully',
    });
  } catch (error) {
    logger.error('Failed to update SMS configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update SMS configuration' });
  }
});

router.delete('/sms/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    await smsConfigService.deleteSmsConfig(configId, userId);
    
    res.json({ message: 'SMS configuration deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete SMS configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete SMS configuration' });
  }
});

router.post('/sms/:id/test', authMiddleware, async (req, res) => {
  try {
    const configId = parseInt(req.params.id);
    await smsConfigService.testSmsConfig(configId);
    
    res.json({ message: 'SMS configuration test successful' });
  } catch (error) {
    logger.error('SMS configuration test failed:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'SMS configuration test failed' });
  }
});

router.get('/sms/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await smsConfigService.getSmsStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get SMS stats:', error);
    res.status(500).json({ error: 'Failed to get SMS statistics' });
  }
});

// Test sending functionality
router.post('/email/test-send', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { to, subject, text, configId } = req.body;
    
    await emailConfigService.sendEmail(userId, {
      to,
      subject: subject || 'Test Email',
      text: text || 'This is a test email from your workflow platform.',
    }, configId);
    
    res.json({ message: 'Test email sent successfully' });
  } catch (error) {
    logger.error('Failed to send test email:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to send test email' });
  }
});

router.post('/sms/test-send', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { to, message, configId } = req.body;
    
    await smsConfigService.sendSMS(userId, {
      to,
      message: message || 'This is a test SMS from your workflow platform.',
    }, configId);
    
    res.json({ message: 'Test SMS sent successfully' });
  } catch (error) {
    logger.error('Failed to send test SMS:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to send test SMS' });
  }
});

// Database Configuration Routes
router.get('/database', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configs = await databaseConfigService.getUserDatabaseConfigs(userId);
    
    // Remove sensitive data from response
    const sanitizedConfigs = configs.map(config => ({
      id: config.id,
      name: config.name,
      provider: config.provider,
      host: config.host,
      port: config.port,
      database: config.database,
      username: config.username,
      ssl: config.ssl,
      isActive: config.isActive,
      priority: config.priority,
      maxConnections: config.maxConnections,
      connectionTimeout: config.connectionTimeout,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    }));

    res.json(sanitizedConfigs);
  } catch (error) {
    logger.error('Failed to get database configurations:', error);
    res.status(500).json({ error: 'Failed to get database configurations' });
  }
});

router.post('/database', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const config = await databaseConfigService.createDatabaseConfig(userId, req.body);
    
    res.status(201).json({
      id: config.id,
      name: config.name,
      provider: config.provider,
      host: config.host,
      database: config.database,
      message: 'Database configuration created and tested successfully',
    });
  } catch (error) {
    logger.error('Failed to create database configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create database configuration' });
  }
});

router.put('/database/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const config = await databaseConfigService.updateDatabaseConfig(configId, userId, req.body);
    
    res.json({
      id: config.id,
      name: config.name,
      provider: config.provider,
      host: config.host,
      database: config.database,
      message: 'Database configuration updated successfully',
    });
  } catch (error) {
    logger.error('Failed to update database configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update database configuration' });
  }
});

router.delete('/database/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    await databaseConfigService.deleteDatabaseConfig(configId, userId);
    
    res.json({ message: 'Database configuration deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete database configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete database configuration' });
  }
});

router.post('/database/:id/test', authMiddleware, async (req, res) => {
  try {
    const configId = parseInt(req.params.id);
    await databaseConfigService.testDatabaseConfig(configId);
    
    res.json({ message: 'Database configuration test successful' });
  } catch (error) {
    logger.error('Database configuration test failed:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Database configuration test failed' });
  }
});

router.get('/database/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await databaseConfigService.getDatabaseStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get database stats:', error);
    res.status(500).json({ error: 'Failed to get database statistics' });
  }
});

// Database query execution
router.post('/database/:id/query', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const { query, parameters } = req.body;
    
    const result = await databaseConfigService.executeQuery(configId, userId, { query, parameters });
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to execute database query:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to execute database query' });
  }
});

export { router as configurationsRouter };