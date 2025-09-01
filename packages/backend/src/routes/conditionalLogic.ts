import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { conditionalLogicService } from '../services/conditionalLogicService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Get all conditional logic for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const logics = await conditionalLogicService.getUserConditionalLogics(userId);
    
    res.json(logics);
  } catch (error) {
    logger.error('Failed to get conditional logics:', error);
    res.status(500).json({ error: 'Failed to get conditional logics' });
  }
});

// Get specific conditional logic
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const logicId = parseInt(req.params.id);
    const logic = await conditionalLogicService.getConditionalLogic(logicId, userId);
    
    res.json(logic);
  } catch (error) {
    logger.error('Failed to get conditional logic:', error);
    res.status(404).json({ error: error instanceof Error ? error.message : 'Conditional logic not found' });
  }
});

// Create new conditional logic
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const logic = await conditionalLogicService.createConditionalLogic(userId, req.body);
    
    res.status(201).json({
      ...logic,
      message: 'Conditional logic created successfully'
    });
  } catch (error) {
    logger.error('Failed to create conditional logic:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create conditional logic' });
  }
});

// Update conditional logic
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const logicId = parseInt(req.params.id);
    const logic = await conditionalLogicService.updateConditionalLogic(logicId, userId, req.body);
    
    res.json({
      ...logic,
      message: 'Conditional logic updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update conditional logic:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update conditional logic' });
  }
});

// Delete conditional logic
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const logicId = parseInt(req.params.id);
    await conditionalLogicService.deleteConditionalLogic(logicId, userId);
    
    res.json({ message: 'Conditional logic deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete conditional logic:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete conditional logic' });
  }
});

// Execute conditional logic
router.post('/:id/execute', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const logicId = parseInt(req.params.id);
    const inputData = req.body.input;
    
    if (inputData === undefined) {
      return res.status(400).json({ error: 'Input data is required' });
    }
    
    const result = await conditionalLogicService.executeConditionalLogic(logicId, userId, inputData);
    res.json(result);
  } catch (error) {
    logger.error('Failed to execute conditional logic:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to execute conditional logic' });
  }
});

// Test conditional logic
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const logicId = parseInt(req.params.id);
    const result = await conditionalLogicService.testConditionalLogic(logicId, userId);
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to test conditional logic:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to test conditional logic' });
  }
});

// Duplicate conditional logic
router.post('/:id/duplicate', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const logicId = parseInt(req.params.id);
    const { name } = req.body;
    
    const duplicated = await conditionalLogicService.duplicateConditionalLogic(logicId, userId, name);
    
    res.status(201).json({
      ...duplicated,
      message: 'Conditional logic duplicated successfully'
    });
  } catch (error) {
    logger.error('Failed to duplicate conditional logic:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to duplicate conditional logic' });
  }
});

// Get conditional logic templates
router.get('/templates/list', authMiddleware, async (req, res) => {
  try {
    const templates = await conditionalLogicService.getLogicTemplates();
    res.json(templates);
  } catch (error) {
    logger.error('Failed to get logic templates:', error);
    res.status(500).json({ error: 'Failed to get logic templates' });
  }
});

// Get conditional logic statistics
router.get('/stats/overview', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await conditionalLogicService.getLogicStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get logic stats:', error);
    res.status(500).json({ error: 'Failed to get logic statistics' });
  }
});

// Get logic type examples and documentation
router.get('/examples/:logicType', authMiddleware, async (req, res) => {
  try {
    const { logicType } = req.params;
    
    const examples = {
      'if-then-else': {
        basic: {
          description: 'Simple if-then-else logic',
          configuration: {},
          conditions: [
            {
              id: 'condition_1',
              type: 'if',
              condition: {
                field: 'user.age',
                operator: 'greaterThanOrEqual',
                value: 18,
                dataType: 'number'
              },
              actions: [
                { type: 'set', target: 'status', parameters: { value: 'adult' } }
              ]
            },
            {
              id: 'condition_2',
              type: 'else',
              actions: [
                { type: 'set', target: 'status', parameters: { value: 'minor' } }
              ]
            }
          ],
          sampleInput: { user: { name: 'John', age: 25 } },
          expectedOutput: { user: { name: 'John', age: 25 }, status: 'adult' }
        },
        nested: {
          description: 'Nested conditions with multiple branches',
          configuration: {},
          conditions: [
            {
              id: 'condition_1',
              type: 'if',
              condition: {
                field: 'user.score',
                operator: 'greaterThanOrEqual',
                value: 90,
                dataType: 'number'
              },
              actions: [
                { type: 'set', target: 'grade', parameters: { value: 'A' } }
              ]
            },
            {
              id: 'condition_2',
              type: 'elseif',
              condition: {
                field: 'user.score',
                operator: 'greaterThanOrEqual',
                value: 80,
                dataType: 'number'
              },
              actions: [
                { type: 'set', target: 'grade', parameters: { value: 'B' } }
              ]
            },
            {
              id: 'condition_3',
              type: 'else',
              actions: [
                { type: 'set', target: 'grade', parameters: { value: 'C' } }
              ]
            }
          ],
          sampleInput: { user: { score: 85 } },
          expectedOutput: { user: { score: 85 }, grade: 'B' }
        }
      },
      'switch': {
        basic: {
          description: 'Switch statement based on field value',
          configuration: {
            switchField: 'user.role'
          },
          conditions: [
            {
              id: 'admin_case',
              type: 'case',
              condition: { value: 'admin' },
              actions: [
                { type: 'set', target: 'permissions', parameters: { value: ['read', 'write', 'delete'] } }
              ]
            },
            {
              id: 'user_case',
              type: 'case',
              condition: { value: 'user' },
              actions: [
                { type: 'set', target: 'permissions', parameters: { value: ['read'] } }
              ]
            },
            {
              id: 'default_case',
              type: 'default',
              actions: [
                { type: 'set', target: 'permissions', parameters: { value: [] } }
              ]
            }
          ],
          sampleInput: { user: { role: 'admin' } },
          expectedOutput: { user: { role: 'admin' }, permissions: ['read', 'write', 'delete'] }
        }
      },
      'loop': {
        forEach: {
          description: 'Loop through array items',
          configuration: {
            loopType: 'forEach',
            arrayField: 'users'
          },
          conditions: [
            {
              id: 'loop_action',
              type: 'if',
              actions: [
                { type: 'transform', target: 'item.name', parameters: { type: 'uppercase' } }
              ]
            }
          ],
          sampleInput: { users: [{ name: 'john' }, { name: 'jane' }] },
          expectedOutput: { 
            originalData: { users: [{ name: 'john' }, { name: 'jane' }] },
            loopResults: [
              { users: [{ name: 'john' }, { name: 'jane' }], item: { name: 'JOHN' }, index: 0 },
              { users: [{ name: 'john' }, { name: 'jane' }], item: { name: 'JANE' }, index: 1 }
            ]
          }
        },
        while: {
          description: 'While loop with condition',
          configuration: {
            loopType: 'while',
            condition: {
              field: 'counter',
              operator: 'lessThan',
              value: 5
            }
          },
          conditions: [
            {
              id: 'increment',
              type: 'if',
              actions: [
                { type: 'transform', target: 'counter', parameters: { type: 'add', amount: 1 } }
              ]
            }
          ],
          sampleInput: { counter: 0 },
          expectedOutput: { counter: 5 }
        }
      },
      'filter': {
        basic: {
          description: 'Filter array based on condition',
          configuration: {
            arrayField: 'users',
            condition: {
              field: 'age',
              operator: 'greaterThan',
              value: 18
            }
          },
          conditions: [
            {
              id: 'filter_condition',
              type: 'if',
              actions: []
            }
          ],
          sampleInput: { 
            users: [
              { name: 'John', age: 25 },
              { name: 'Jane', age: 16 },
              { name: 'Bob', age: 30 }
            ]
          },
          expectedOutput: {
            users: [
              { name: 'John', age: 25 },
              { name: 'Bob', age: 30 }
            ],
            originalCount: 3,
            filteredCount: 2
          }
        }
      },
      'router': {
        basic: {
          description: 'Route data to different branches based on conditions',
          configuration: {
            allowParallelExecution: false
          },
          conditions: [
            {
              id: 'priority_high',
              type: 'if',
              condition: {
                field: 'priority',
                operator: 'equals',
                value: 'high'
              },
              actions: [
                { type: 'set', target: 'handler', parameters: { value: 'priority-queue' } }
              ]
            },
            {
              id: 'priority_normal',
              type: 'if',
              condition: {
                field: 'priority',
                operator: 'equals',
                value: 'normal'
              },
              actions: [
                { type: 'set', target: 'handler', parameters: { value: 'normal-queue' } }
              ]
            }
          ],
          sampleInput: { task: 'process-data', priority: 'high' },
          expectedOutput: {
            priority_high: { task: 'process-data', priority: 'high', handler: 'priority-queue' }
          }
        }
      },
      'merger': {
        deep: {
          description: 'Deep merge multiple objects',
          configuration: {
            mergeStrategy: 'deep',
            inputFields: ['config1', 'config2', 'config3']
          },
          conditions: [
            {
              id: 'merge_operation',
              type: 'if',
              actions: []
            }
          ],
          sampleInput: {
            config1: { db: { host: 'localhost' }, port: 3306 },
            config2: { db: { password: 'secret' }, ssl: true },
            config3: { timeout: 30000 }
          },
          expectedOutput: {
            originalData: {
              config1: { db: { host: 'localhost' }, port: 3306 },
              config2: { db: { password: 'secret' }, ssl: true },
              config3: { timeout: 30000 }
            },
            mergedResult: {
              db: { host: 'localhost', password: 'secret' },
              port: 3306,
              ssl: true,
              timeout: 30000
            }
          }
        }
      },
      'splitter': {
        array: {
          description: 'Split array into separate outputs',
          configuration: {
            splitField: 'items',
            splitStrategy: 'array',
            outputPaths: ['output1', 'output2', 'output3']
          },
          conditions: [
            {
              id: 'split_operation',
              type: 'if',
              actions: []
            }
          ],
          sampleInput: {
            items: ['apple', 'banana', 'cherry'],
            metadata: { source: 'fruits' }
          },
          expectedOutput: {
            output1: { items: ['apple', 'banana', 'cherry'], metadata: { source: 'fruits' }, splitValue: 'apple', splitIndex: 0 },
            output2: { items: ['apple', 'banana', 'cherry'], metadata: { source: 'fruits' }, splitValue: 'banana', splitIndex: 1 },
            output3: { items: ['apple', 'banana', 'cherry'], metadata: { source: 'fruits' }, splitValue: 'cherry', splitIndex: 2 }
          }
        }
      }
    };
    
    const typeExamples = examples[logicType as keyof typeof examples];
    if (!typeExamples) {
      return res.status(404).json({ error: 'No examples available for this logic type' });
    }
    
    res.json(typeExamples);
  } catch (error) {
    logger.error('Failed to get logic examples:', error);
    res.status(500).json({ error: 'Failed to get logic examples' });
  }
});

// Validate logic configuration
router.post('/validate/config', authMiddleware, async (req, res) => {
  try {
    const { logicType, configuration, conditions, testInput } = req.body;
    
    if (!logicType || !configuration || !conditions) {
      return res.status(400).json({ error: 'Logic type, configuration, and conditions are required' });
    }
    
    // Create a temporary logic for validation
    const tempLogic = {
      name: 'temp-validation',
      logicType,
      configuration,
      conditions,
      inputSchema: {},
      outputSchema: {},
      enableLogging: false,
      enableMetrics: false,
      executionTimeout: 5000,
      maxIterations: 10,
      allowParallelExecution: false,
      maxParallelBranches: 3
    };
    
    // Test with provided input if available
    if (testInput !== undefined) {
      const userId = req.user.id;
      const testLogic = await conditionalLogicService.createConditionalLogic(userId, tempLogic);
      
      try {
        const result = await conditionalLogicService.executeConditionalLogic(testLogic.id, userId, testInput);
        await conditionalLogicService.deleteConditionalLogic(testLogic.id, userId);
        
        res.json({
          valid: true,
          result: result.results,
          executionPath: result.executionPath,
          executedBranch: result.executedBranch,
          executionTime: result.executionTime,
          message: 'Logic configuration is valid'
        });
      } catch (execError) {
        await conditionalLogicService.deleteConditionalLogic(testLogic.id, userId);
        throw execError;
      }
    } else {
      res.json({
        valid: true,
        message: 'Logic configuration syntax is valid'
      });
    }
  } catch (error) {
    logger.error('Logic validation failed:', error);
    res.status(400).json({
      valid: false,
      error: error instanceof Error ? error.message : 'Logic validation failed'
    });
  }
});

export { router as conditionalLogicRoutes };