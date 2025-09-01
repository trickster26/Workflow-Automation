import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { httpRequestService } from '../services/httpRequestService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Get all HTTP request configurations for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configs = await httpRequestService.getUserHttpRequestConfigs(userId);
    
    // Remove sensitive data from response
    const sanitizedConfigs = configs.map(config => ({
      id: config.id,
      name: config.name,
      baseUrl: config.baseUrl,
      method: config.method,
      headers: config.headers,
      authentication: config.authentication,
      authHeader: config.authHeader,
      authUsername: config.authUsername,
      queryParams: config.queryParams,
      contentType: config.contentType,
      followRedirects: config.followRedirects,
      timeout: config.timeout,
      verifySSL: config.verifySSL,
      proxy: config.proxy,
      isActive: config.isActive,
      totalRequests: config.totalRequests,
      successfulRequests: config.successfulRequests,
      failedRequests: config.failedRequests,
      lastUsedAt: config.lastUsedAt,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    }));

    res.json(sanitizedConfigs);
  } catch (error) {
    logger.error('Failed to get HTTP request configurations:', error);
    res.status(500).json({ error: 'Failed to get HTTP request configurations' });
  }
});

// Create new HTTP request configuration
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const config = await httpRequestService.createHttpRequestConfig(userId, req.body);
    
    res.status(201).json({
      id: config.id,
      name: config.name,
      baseUrl: config.baseUrl,
      method: config.method,
      message: 'HTTP request configuration created successfully',
    });
  } catch (error) {
    logger.error('Failed to create HTTP request configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create HTTP request configuration' });
  }
});

// Update HTTP request configuration
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const config = await httpRequestService.updateHttpRequestConfig(configId, userId, req.body);
    
    res.json({
      id: config.id,
      name: config.name,
      baseUrl: config.baseUrl,
      method: config.method,
      message: 'HTTP request configuration updated successfully',
    });
  } catch (error) {
    logger.error('Failed to update HTTP request configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update HTTP request configuration' });
  }
});

// Delete HTTP request configuration
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    await httpRequestService.deleteHttpRequestConfig(configId, userId);
    
    res.json({ message: 'HTTP request configuration deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete HTTP request configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete HTTP request configuration' });
  }
});

// Test HTTP request configuration
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const result = await httpRequestService.testHttpRequestConfig(configId, userId);
    
    res.json(result);
  } catch (error) {
    logger.error('HTTP request test failed:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'HTTP request test failed' });
  }
});

// Execute HTTP request
router.post('/:id/execute', authMiddleware, async (req, res) => {
  try {
    const configId = parseInt(req.params.id);
    const options = req.body || {};
    
    const result = await httpRequestService.executeHttpRequest(configId, options);
    res.json(result);
  } catch (error) {
    logger.error('Failed to execute HTTP request:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to execute HTTP request' });
  }
});

// Get HTTP request statistics
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await httpRequestService.getHttpRequestStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get HTTP request stats:', error);
    res.status(500).json({ error: 'Failed to get HTTP request statistics' });
  }
});

export { router as httpRequestsRouter };