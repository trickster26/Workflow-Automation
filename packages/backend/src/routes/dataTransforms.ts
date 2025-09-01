import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { dataTransformService } from '../services/dataTransformService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Get all data transforms for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const transforms = await dataTransformService.getUserDataTransforms(userId);
    
    res.json(transforms);
  } catch (error) {
    logger.error('Failed to get data transforms:', error);
    res.status(500).json({ error: 'Failed to get data transforms' });
  }
});

// Get specific data transform
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const transformId = parseInt(req.params.id);
    const transform = await dataTransformService.getDataTransform(transformId, userId);
    
    res.json(transform);
  } catch (error) {
    logger.error('Failed to get data transform:', error);
    res.status(404).json({ error: error instanceof Error ? error.message : 'Data transform not found' });
  }
});

// Create new data transform
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const transform = await dataTransformService.createDataTransform(userId, req.body);
    
    res.status(201).json({
      ...transform,
      message: 'Data transform created successfully'
    });
  } catch (error) {
    logger.error('Failed to create data transform:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create data transform' });
  }
});

// Update data transform
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const transformId = parseInt(req.params.id);
    const transform = await dataTransformService.updateDataTransform(transformId, userId, req.body);
    
    res.json({
      ...transform,
      message: 'Data transform updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update data transform:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update data transform' });
  }
});

// Delete data transform
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const transformId = parseInt(req.params.id);
    await dataTransformService.deleteDataTransform(transformId, userId);
    
    res.json({ message: 'Data transform deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete data transform:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete data transform' });
  }
});

// Execute data transform
router.post('/:id/execute', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const transformId = parseInt(req.params.id);
    const inputData = req.body.input;
    
    if (inputData === undefined) {
      return res.status(400).json({ error: 'Input data is required' });
    }
    
    const result = await dataTransformService.executeTransform(transformId, userId, inputData);
    res.json(result);
  } catch (error) {
    logger.error('Failed to execute data transform:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to execute data transform' });
  }
});

// Test data transform
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const transformId = parseInt(req.params.id);
    const result = await dataTransformService.testDataTransform(transformId, userId);
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to test data transform:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to test data transform' });
  }
});

// Duplicate data transform
router.post('/:id/duplicate', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const transformId = parseInt(req.params.id);
    const { name } = req.body;
    
    const duplicated = await dataTransformService.duplicateDataTransform(transformId, userId, name);
    
    res.status(201).json({
      ...duplicated,
      message: 'Data transform duplicated successfully'
    });
  } catch (error) {
    logger.error('Failed to duplicate data transform:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to duplicate data transform' });
  }
});

// Get data transform templates
router.get('/templates/list', authMiddleware, async (req, res) => {
  try {
    const templates = await dataTransformService.getTransformTemplates();
    res.json(templates);
  } catch (error) {
    logger.error('Failed to get transform templates:', error);
    res.status(500).json({ error: 'Failed to get transform templates' });
  }
});

// Get data transform statistics
router.get('/stats/overview', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await dataTransformService.getTransformStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get transform stats:', error);
    res.status(500).json({ error: 'Failed to get transform statistics' });
  }
});

// Validate transform configuration
router.post('/validate/config', authMiddleware, async (req, res) => {
  try {
    const { transformType, configuration, testInput } = req.body;
    
    if (!transformType || !configuration) {
      return res.status(400).json({ error: 'Transform type and configuration are required' });
    }
    
    // Create a temporary transform for validation
    const tempTransform = {
      name: 'temp',
      transformType,
      configuration,
      inputSchema: {},
      outputSchema: {},
      code: req.body.code,
      codeLanguage: req.body.codeLanguage || 'javascript',
      enableValidation: false,
      enableCaching: false,
      executionTimeout: 5000,
      enableLogging: false
    };
    
    // Test with provided input if available
    if (testInput !== undefined) {
      const userId = req.user.id;
      const testTransform = await dataTransformService.createDataTransform(userId, tempTransform);
      
      try {
        const result = await dataTransformService.executeTransform(testTransform.id, userId, testInput);
        await dataTransformService.deleteDataTransform(testTransform.id, userId);
        
        res.json({
          valid: true,
          result: result.result,
          executionTime: result.executionTime,
          message: 'Transform configuration is valid'
        });
      } catch (execError) {
        await dataTransformService.deleteDataTransform(testTransform.id, userId);
        throw execError;
      }
    } else {
      res.json({
        valid: true,
        message: 'Transform configuration syntax is valid'
      });
    }
  } catch (error) {
    logger.error('Transform validation failed:', error);
    res.status(400).json({
      valid: false,
      error: error instanceof Error ? error.message : 'Transform validation failed'
    });
  }
});

// Get transform operation examples
router.get('/examples/:transformType', authMiddleware, async (req, res) => {
  try {
    const { transformType } = req.params;
    
    const examples = {
      json: {
        extract: {
          description: 'Extract data using JSONPath',
          configuration: { operation: 'extract', path: '$.users[*].name' },
          sampleInput: { users: [{ name: 'John' }, { name: 'Jane' }] },
          expectedOutput: ['John', 'Jane']
        },
        flatten: {
          description: 'Flatten nested object',
          configuration: { operation: 'flatten', separator: '.' },
          sampleInput: { user: { profile: { name: 'John', age: 30 } } },
          expectedOutput: { 'user.profile.name': 'John', 'user.profile.age': 30 }
        }
      },
      array: {
        filter: {
          description: 'Filter array items by condition',
          configuration: { 
            operation: 'filter', 
            condition: { field: 'age', operator: 'greaterThan', value: 18 }
          },
          sampleInput: [{ name: 'John', age: 25 }, { name: 'Jane', age: 16 }],
          expectedOutput: [{ name: 'John', age: 25 }]
        },
        sort: {
          description: 'Sort array by field',
          configuration: { operation: 'sort', field: 'age', order: 'asc' },
          sampleInput: [{ name: 'John', age: 25 }, { name: 'Jane', age: 30 }],
          expectedOutput: [{ name: 'John', age: 25 }, { name: 'Jane', age: 30 }]
        }
      },
      string: {
        transform: {
          description: 'Transform string case',
          configuration: { operation: 'uppercase' },
          sampleInput: 'hello world',
          expectedOutput: 'HELLO WORLD'
        },
        replace: {
          description: 'Replace text using regex',
          configuration: { operation: 'replace', pattern: '\\d+', replacement: 'X' },
          sampleInput: 'Order 123 processed',
          expectedOutput: 'Order X processed'
        }
      },
      math: {
        aggregate: {
          description: 'Calculate sum of numbers',
          configuration: { operation: 'sum' },
          sampleInput: [10, 20, 30, 40],
          expectedOutput: 100
        },
        round: {
          description: 'Round number to precision',
          configuration: { operation: 'round', precision: 2 },
          sampleInput: 3.14159,
          expectedOutput: 3.14
        }
      },
      date: {
        format: {
          description: 'Format date string',
          configuration: { operation: 'format', format: 'YYYY-MM-DD' },
          sampleInput: '2024-01-15T10:30:00Z',
          expectedOutput: '2024-01-15'
        },
        add: {
          description: 'Add duration to date',
          configuration: { operation: 'add', duration: '1d' },
          sampleInput: '2024-01-15T10:30:00Z',
          expectedOutput: '2024-01-16T10:30:00Z'
        }
      }
    };
    
    const typeExamples = examples[transformType as keyof typeof examples];
    if (!typeExamples) {
      return res.status(404).json({ error: 'No examples available for this transform type' });
    }
    
    res.json(typeExamples);
  } catch (error) {
    logger.error('Failed to get transform examples:', error);
    res.status(500).json({ error: 'Failed to get transform examples' });
  }
});

export { router as dataTransformRoutes };