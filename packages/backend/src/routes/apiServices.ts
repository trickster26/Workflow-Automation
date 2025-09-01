import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { apiService } from '../services/apiService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Get all API service configurations for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configs = await apiService.getUserApiServiceConfigs(userId);
    
    // Remove sensitive data from response
    const sanitizedConfigs = configs.map(config => ({
      id: config.id,
      name: config.name,
      type: config.type,
      baseUrl: config.baseUrl,
      schemaUrl: config.schemaUrl,
      schemaVersion: config.schemaVersion,
      authentication: config.authentication,
      authHeader: config.authHeader,
      authUsername: config.authUsername,
      timeout: config.timeout,
      followRedirects: config.followRedirects,
      verifySSL: config.verifySSL,
      maxRetries: config.maxRetries,
      retryDelay: config.retryDelay,
      rateLimitRequests: config.rateLimitRequests,
      rateLimitWindow: config.rateLimitWindow,
      enableCaching: config.enableCaching,
      cacheTimeout: config.cacheTimeout,
      autoDiscovery: config.autoDiscovery,
      lastSchemaUpdate: config.lastSchemaUpdate,
      isActive: config.isActive,
      priority: config.priority,
      totalRequests: config.totalRequests,
      successfulRequests: config.successfulRequests,
      failedRequests: config.failedRequests,
      cacheHits: config.cacheHits,
      cacheMisses: config.cacheMisses,
      lastUsedAt: config.lastUsedAt,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    }));

    res.json(sanitizedConfigs);
  } catch (error) {
    logger.error('Failed to get API service configurations:', error);
    res.status(500).json({ error: 'Failed to get API service configurations' });
  }
});

// Create new API service configuration
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const config = await apiService.createApiServiceConfig(userId, req.body);
    
    res.status(201).json({
      id: config.id,
      name: config.name,
      type: config.type,
      baseUrl: config.baseUrl,
      message: 'API service configuration created successfully',
    });
  } catch (error) {
    logger.error('Failed to create API service configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create API service configuration' });
  }
});

// Update API service configuration
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const config = await apiService.updateApiServiceConfig(configId, userId, req.body);
    
    res.json({
      id: config.id,
      name: config.name,
      type: config.type,
      baseUrl: config.baseUrl,
      message: 'API service configuration updated successfully',
    });
  } catch (error) {
    logger.error('Failed to update API service configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update API service configuration' });
  }
});

// Delete API service configuration
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    await apiService.deleteApiServiceConfig(configId, userId);
    
    res.json({ message: 'API service configuration deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete API service configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete API service configuration' });
  }
});

// Test API service configuration
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const result = await apiService.testApiServiceConfig(configId, userId);
    
    res.json(result);
  } catch (error) {
    logger.error('API service test failed:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'API service test failed' });
  }
});

// Execute API request
router.post('/:id/execute', authMiddleware, async (req, res) => {
  try {
    const configId = parseInt(req.params.id);
    const request = req.body;
    
    const result = await apiService.executeApiRequest(configId, request);
    res.json(result);
  } catch (error) {
    logger.error('Failed to execute API request:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to execute API request' });
  }
});

// Update schema for API service
router.post('/:id/update-schema', authMiddleware, async (req, res) => {
  try {
    const configId = parseInt(req.params.id);
    const schemaInfo = await apiService.updateSchema(configId);
    
    res.json({
      message: 'Schema updated successfully',
      schemaInfo,
    });
  } catch (error) {
    logger.error('Failed to update schema:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update schema' });
  }
});

// Get API service statistics
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await apiService.getApiServiceStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get API service stats:', error);
    res.status(500).json({ error: 'Failed to get API service statistics' });
  }
});

// GraphQL playground/explorer (for GraphQL APIs)
router.get('/:id/graphql-explorer', authMiddleware, async (req, res) => {
  try {
    // This would serve a GraphQL explorer interface
    res.json({ message: 'GraphQL Explorer - Not implemented yet' });
  } catch (error) {
    logger.error('Failed to load GraphQL explorer:', error);
    res.status(500).json({ error: 'Failed to load GraphQL explorer' });
  }
});

// Get API documentation/schema
router.get('/:id/schema', authMiddleware, async (req, res) => {
  try {
    const configId = parseInt(req.params.id);
    const userId = req.user.id;
    
    // This would return the parsed schema for the API
    res.json({ message: 'Schema endpoint - Not implemented yet' });
  } catch (error) {
    logger.error('Failed to get API schema:', error);
    res.status(500).json({ error: 'Failed to get API schema' });
  }
});

export { router as apiServicesRouter };