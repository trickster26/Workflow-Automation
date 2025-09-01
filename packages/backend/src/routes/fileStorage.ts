import { Router } from 'express';
import multer from 'multer';
import { authMiddleware } from '../middleware/auth.js';
import { fileStorageService } from '../services/fileStorageService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Configure multer for file uploads (in-memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB max file size
  },
});

// Get all file storage configurations for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configs = await fileStorageService.getUserFileStorageConfigs(userId);
    
    // Remove sensitive data from response
    const sanitizedConfigs = configs.map(config => ({
      id: config.id,
      name: config.name,
      provider: config.provider,
      bucket: config.bucket,
      region: config.region,
      defaultPath: config.defaultPath,
      maxFileSize: config.maxFileSize,
      allowedExtensions: config.allowedExtensions,
      isActive: config.isActive,
      priority: config.priority,
      dailyLimit: config.dailyLimit,
      dailyUsed: config.dailyUsed,
      totalUploads: config.totalUploads,
      successfulUploads: config.successfulUploads,
      failedUploads: config.failedUploads,
      totalBytesUploaded: config.totalBytesUploaded,
      lastUsedAt: config.lastUsedAt,
      createdAt: config.createdAt,
      updatedAt: config.updatedAt,
    }));

    res.json(sanitizedConfigs);
  } catch (error) {
    logger.error('Failed to get file storage configurations:', error);
    res.status(500).json({ error: 'Failed to get file storage configurations' });
  }
});

// Create new file storage configuration
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const config = await fileStorageService.createFileStorageConfig(userId, req.body);
    
    res.status(201).json({
      id: config.id,
      name: config.name,
      provider: config.provider,
      message: 'File storage configuration created successfully',
    });
  } catch (error) {
    logger.error('Failed to create file storage configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create file storage configuration' });
  }
});

// Update file storage configuration
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const config = await fileStorageService.updateFileStorageConfig(configId, userId, req.body);
    
    res.json({
      id: config.id,
      name: config.name,
      provider: config.provider,
      message: 'File storage configuration updated successfully',
    });
  } catch (error) {
    logger.error('Failed to update file storage configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update file storage configuration' });
  }
});

// Delete file storage configuration
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    await fileStorageService.deleteFileStorageConfig(configId, userId);
    
    res.json({ message: 'File storage configuration deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete file storage configuration:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete file storage configuration' });
  }
});

// Test file storage configuration
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const configId = parseInt(req.params.id);
    const result = await fileStorageService.testFileStorageConfig(configId, userId);
    
    res.json(result);
  } catch (error) {
    logger.error('File storage test failed:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'File storage test failed' });
  }
});

// Upload file using specific configuration
router.post('/:id/upload', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    const configId = parseInt(req.params.id);
    
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const options = {
      filename: req.body.filename || req.file.originalname,
      contentType: req.file.mimetype,
      folder: req.body.folder,
      metadata: req.body.metadata ? JSON.parse(req.body.metadata) : undefined,
    };

    const result = await fileStorageService.uploadFile(configId, req.file.buffer, options);
    res.json(result);
  } catch (error) {
    logger.error('Failed to upload file:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to upload file' });
  }
});

// Upload file using round-robin selection
router.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    const userId = req.user.id;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    // Get available configurations for round-robin selection
    const configs = await fileStorageService.getUserFileStorageConfigs(userId);
    const activeConfigs = configs.filter(config => 
      config.isActive && config.dailyUsed < config.dailyLimit
    );

    if (activeConfigs.length === 0) {
      return res.status(400).json({ error: 'No active file storage configurations available' });
    }

    // Simple round-robin selection (can be enhanced with priority-based selection)
    const selectedConfig = activeConfigs[0];

    const options = {
      filename: req.body.filename || req.file.originalname,
      contentType: req.file.mimetype,
      folder: req.body.folder,
      metadata: req.body.metadata ? JSON.parse(req.body.metadata) : undefined,
    };

    const result = await fileStorageService.uploadFile(selectedConfig.id, req.file.buffer, options);
    res.json(result);
  } catch (error) {
    logger.error('Failed to upload file:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to upload file' });
  }
});

// Get file storage statistics
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await fileStorageService.getFileStorageStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get file storage stats:', error);
    res.status(500).json({ error: 'Failed to get file storage statistics' });
  }
});

export { router as fileStorageRouter };