import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { googleSheetsService } from '../services/googleSheetsService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Get all Google Sheets configurations for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configs = await googleSheetsService.getUserGoogleSheetsConfigs(userId);
    
    // Remove sensitive data from response
    const sanitizedConfigs = configs.map(config => ({
      id: config.id,
      name: config.name,
      description: config.description,
      spreadsheetId: config.spreadsheetId,
      spreadsheetName: config.spreadsheetName,
      sheetName: config.sheetName,
      authType: config.authType,
      permissions: config.permissions,
      defaultRange: config.defaultRange,
      includeHeaders: config.includeHeaders,
      dataFormat: config.dataFormat,
      autoCreateSheets: config.autoCreateSheets,
      columnMappings: config.columnMappings,
      isActive: config.isActive,
      totalRequests: config.totalRequests,
      successfulRequests: config.successfulRequests,
      failedRequests: config.failedRequests,
      averageResponseTime: config.averageResponseTime,
      rateLimitHits: config.rateLimitHits,
      lastUsedAt: config.lastUsedAt,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt
    }));

    res.json(sanitizedConfigs);
  } catch (error) {
    logger.error('Failed to get Google Sheets configurations:', error);
    res.status(500).json({ error: 'Failed to get Google Sheets configurations' });
  }
});

// Get specific Google Sheets configuration
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const config = await googleSheetsService.getGoogleSheetsConfig(configId, userId);
    
    // Remove sensitive data
    const sanitizedConfig = {
      id: config.id,
      name: config.name,
      description: config.description,
      spreadsheetId: config.spreadsheetId,
      spreadsheetName: config.spreadsheetName,
      sheetName: config.sheetName,
      authType: config.authType,
      permissions: config.permissions,
      defaultRange: config.defaultRange,
      includeHeaders: config.includeHeaders,
      dataFormat: config.dataFormat,
      autoCreateSheets: config.autoCreateSheets,
      columnMappings: config.columnMappings,
      isActive: config.isActive,
      totalRequests: config.totalRequests,
      successfulRequests: config.successfulRequests,
      failedRequests: config.failedRequests,
      averageResponseTime: config.averageResponseTime,
      rateLimitHits: config.rateLimitHits,
      lastUsedAt: config.lastUsedAt,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt
    };
    
    res.json(sanitizedConfig);
  } catch (error) {
    logger.error('Failed to get Google Sheets configuration:', error);
    res.status(404).json({ error: error instanceof Error ? error.message : 'Google Sheets configuration not found' });
  }
});

// Create new Google Sheets configuration
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const config = await googleSheetsService.createGoogleSheetsConfig(userId, req.body);
    
    res.status(201).json({
      id: config.id,
      name: config.name,
      spreadsheetId: config.spreadsheetId,
      message: 'Google Sheets configuration created successfully'
    });
  } catch (error) {
    logger.error('Failed to create Google Sheets configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create Google Sheets configuration' });
  }
});

// Update Google Sheets configuration
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const config = await googleSheetsService.updateGoogleSheetsConfig(configId, userId, req.body);
    
    res.json({
      id: config.id,
      name: config.name,
      spreadsheetId: config.spreadsheetId,
      message: 'Google Sheets configuration updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update Google Sheets configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update Google Sheets configuration' });
  }
});

// Delete Google Sheets configuration
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    await googleSheetsService.deleteGoogleSheetsConfig(configId, userId);
    
    res.json({ message: 'Google Sheets configuration deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete Google Sheets configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete Google Sheets configuration' });
  }
});

// Test Google Sheets connection
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const result = await googleSheetsService.testConnection(configId, userId);
    
    res.json(result);
  } catch (error) {
    logger.error('Google Sheets connection test failed:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Google Sheets connection test failed' });
  }
});

// Read data from Google Sheets
router.post('/:id/read', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const { sheetName, range, includeHeaders, dataFormat } = req.body;
    
    const result = await googleSheetsService.readSheet(configId, userId, {
      sheetName,
      range,
      includeHeaders,
      dataFormat
    });
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to read Google Sheets:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to read Google Sheets' });
  }
});

// Write data to Google Sheets
router.post('/:id/write', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const { data, sheetName, range, append, includeHeaders, clearFirst } = req.body;
    
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({ error: 'Data array is required' });
    }
    
    const result = await googleSheetsService.writeSheet(configId, userId, data, {
      sheetName,
      range,
      append,
      includeHeaders,
      clearFirst
    });
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to write to Google Sheets:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to write to Google Sheets' });
  }
});

// Update specific cells in Google Sheets
router.post('/:id/update', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const { updates, sheetName } = req.body;
    
    if (!updates || !Array.isArray(updates)) {
      return res.status(400).json({ error: 'Updates array is required' });
    }
    
    const result = await googleSheetsService.updateSheet(configId, userId, updates, {
      sheetName
    });
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to update Google Sheets:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update Google Sheets' });
  }
});

// Clear Google Sheets data
router.post('/:id/clear', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const { sheetName, range } = req.body;
    
    const result = await googleSheetsService.clearSheet(configId, userId, {
      sheetName,
      range
    });
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to clear Google Sheets:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to clear Google Sheets' });
  }
});

// Create new sheet in Google Sheets
router.post('/:id/create-sheet', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const { sheetName, rowCount, columnCount } = req.body;
    
    if (!sheetName) {
      return res.status(400).json({ error: 'Sheet name is required' });
    }
    
    const result = await googleSheetsService.createSheet(configId, userId, sheetName, {
      rowCount,
      columnCount
    });
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to create Google Sheets sheet:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create Google Sheets sheet' });
  }
});

// Get Google Sheets statistics
router.get('/stats/overview', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await googleSheetsService.getGoogleSheetsStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get Google Sheets stats:', error);
    res.status(500).json({ error: 'Failed to get Google Sheets statistics' });
  }
});

export { router as googleSheetsRoutes };