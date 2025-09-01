import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { webhookService } from '../services/webhookService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Webhook Configuration Routes (require authentication)

// Get all webhook configurations for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configs = await webhookService.getUserWebhookConfigs(userId);
    
    // Remove sensitive data from response
    const sanitizedConfigs = configs.map(config => ({
      id: config.id,
      name: config.name,
      type: config.type,
      webhookUrl: config.webhookUrl,
      method: config.method,
      headers: config.headers,
      authentication: config.authentication,
      authHeader: config.authHeader,
      responseMapping: config.responseMapping,
      isActive: config.isActive,
      retryEnabled: config.retryEnabled,
      maxRetries: config.maxRetries,
      retryDelay: config.retryDelay,
      workflowId: config.workflowId,
      totalCalls: config.totalCalls,
      successfulCalls: config.successfulCalls,
      failedCalls: config.failedCalls,
      lastCalledAt: config.lastCalledAt,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    }));

    res.json(sanitizedConfigs);
  } catch (error) {
    logger.error('Failed to get webhook configurations:', error);
    res.status(500).json({ error: 'Failed to get webhook configurations' });
  }
});

// Create new webhook configuration
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const config = await webhookService.createWebhookConfig(userId, req.body);
    
    res.status(201).json({
      id: config.id,
      name: config.name,
      type: config.type,
      webhookUrl: config.webhookUrl,
      message: 'Webhook configuration created successfully',
    });
  } catch (error) {
    logger.error('Failed to create webhook configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create webhook configuration' });
  }
});

// Update webhook configuration
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const config = await webhookService.updateWebhookConfig(configId, userId, req.body);
    
    res.json({
      id: config.id,
      name: config.name,
      type: config.type,
      webhookUrl: config.webhookUrl,
      message: 'Webhook configuration updated successfully',
    });
  } catch (error) {
    logger.error('Failed to update webhook configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update webhook configuration' });
  }
});

// Delete webhook configuration
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    await webhookService.deleteWebhookConfig(configId, userId);
    
    res.json({ message: 'Webhook configuration deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete webhook configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete webhook configuration' });
  }
});

// Test webhook configuration
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const result = await webhookService.testWebhook(configId, userId);
    
    res.json(result);
  } catch (error) {
    logger.error('Webhook test failed:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Webhook test failed' });
  }
});

// Execute outgoing webhook (for manual triggers)
router.post('/:id/execute', authMiddleware, async (req, res) => {
  try {
    const configId = parseInt(req.params.id);
    const payload = req.body.payload || req.body;
    
    const result = await webhookService.executeOutgoingWebhook(configId, payload);
    res.json(result);
  } catch (error) {
    logger.error('Failed to execute webhook:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to execute webhook' });
  }
});

// Get webhook statistics
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await webhookService.getWebhookStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get webhook stats:', error);
    res.status(500).json({ error: 'Failed to get webhook statistics' });
  }
});

// Public webhook endpoints (no authentication required)

// Handle incoming webhook calls
router.all('/webhook/:userId/:webhookId', async (req, res) => {
  try {
    const webhookUrl = `/webhook/${req.params.userId}/${req.params.webhookId}`;
    const payload = req.method === 'GET' ? req.query : req.body;
    const headers = req.headers as Record<string, string>;
    const query = req.query as Record<string, string>;
    
    const result = await webhookService.handleIncomingWebhook(webhookUrl, payload, headers, query);
    
    if (result.success) {
      res.status(result.statusCode || 200).json(result.data);
    } else {
      res.status(400).json({ error: result.error });
    }
  } catch (error) {
    logger.error('Failed to handle incoming webhook:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Webhook health check endpoint
router.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'webhook-service',
    timestamp: new Date().toISOString() 
  });
});

export { router as webhooksRouter };