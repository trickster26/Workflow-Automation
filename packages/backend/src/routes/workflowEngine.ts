import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { workflowEngineService } from '../services/workflowEngineService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Execute workflow
router.post('/execute/:workflowId', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const workflowId = parseInt(req.params.workflowId);
    const options = req.body;
    
    const execution = await workflowEngineService.executeWorkflow(workflowId, userId, options);
    
    res.status(201).json({
      id: execution.id,
      status: execution.status,
      message: 'Workflow execution started',
      executionId: execution.id
    });
  } catch (error) {
    logger.error('Failed to execute workflow:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to execute workflow' });
  }
});

// Get specific execution
router.get('/executions/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const executionId = parseInt(req.params.id);
    const execution = await workflowEngineService.getExecution(executionId, userId);
    
    // Remove sensitive data
    const sanitizedExecution = {
      id: execution.id,
      name: execution.name,
      status: execution.status,
      triggerType: execution.triggerType,
      triggerData: execution.triggerData,
      workflowDefinition: execution.workflowDefinition,
      nodeExecutions: execution.nodeExecutions,
      startTime: execution.startTime,
      endTime: execution.endTime,
      duration: execution.duration,
      totalNodes: execution.totalNodes,
      completedNodes: execution.completedNodes,
      failedNodes: execution.failedNodes,
      skippedNodes: execution.skippedNodes,
      progressPercent: execution.progressPercent,
      executionMode: execution.executionMode,
      maxParallelNodes: execution.maxParallelNodes,
      executionTimeout: execution.executionTimeout,
      enableRetries: execution.enableRetries,
      maxRetries: execution.maxRetries,
      retryDelay: execution.retryDelay,
      enableBreakpoints: execution.enableBreakpoints,
      breakpoints: execution.breakpoints,
      variables: execution.variables,
      environment: execution.environment,
      executionPlan: execution.executionPlan,
      performance: execution.performance,
      isPaused: execution.isPaused,
      pausedAt: execution.pausedAt,
      errorMessage: execution.errorMessage,
      errorStack: execution.errorStack,
      priority: execution.priority,
      tags: execution.tags,
      executionContext: execution.executionContext,
      isDebugMode: execution.isDebugMode,
      debugData: execution.debugData,
      metadata: execution.metadata,
      createdAt: execution.createdAt,
      updatedAt: execution.updatedAt,
      workflow: execution.workflow ? {
        id: execution.workflow.id,
        name: execution.workflow.name,
        description: execution.workflow.description
      } : undefined
    };
    
    res.json(sanitizedExecution);
  } catch (error) {
    logger.error('Failed to get execution:', error);
    res.status(404).json({ error: error instanceof Error ? error.message : 'Execution not found' });
  }
});

// Get user executions
router.get('/executions', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    const executions = await workflowEngineService.getUserExecutions(userId, limit);
    
    // Remove sensitive data
    const sanitizedExecutions = executions.map(execution => ({
      id: execution.id,
      name: execution.name,
      status: execution.status,
      triggerType: execution.triggerType,
      startTime: execution.startTime,
      endTime: execution.endTime,
      duration: execution.duration,
      totalNodes: execution.totalNodes,
      completedNodes: execution.completedNodes,
      failedNodes: execution.failedNodes,
      progressPercent: execution.progressPercent,
      executionMode: execution.executionMode,
      isPaused: execution.isPaused,
      errorMessage: execution.errorMessage,
      priority: execution.priority,
      tags: execution.tags,
      createdAt: execution.createdAt,
      updatedAt: execution.updatedAt,
      workflow: execution.workflow ? {
        id: execution.workflow.id,
        name: execution.workflow.name,
        description: execution.workflow.description
      } : undefined
    }));
    
    res.json(sanitizedExecutions);
  } catch (error) {
    logger.error('Failed to get executions:', error);
    res.status(500).json({ error: 'Failed to get executions' });
  }
});

// Cancel execution
router.post('/executions/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const executionId = parseInt(req.params.id);
    
    await workflowEngineService.cancelExecution(executionId, userId);
    
    res.json({ message: 'Execution cancelled successfully' });
  } catch (error) {
    logger.error('Failed to cancel execution:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to cancel execution' });
  }
});

// Pause execution
router.post('/executions/:id/pause', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const executionId = parseInt(req.params.id);
    
    await workflowEngineService.pauseExecution(executionId, userId);
    
    res.json({ message: 'Execution paused successfully' });
  } catch (error) {
    logger.error('Failed to pause execution:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to pause execution' });
  }
});

// Resume execution
router.post('/executions/:id/resume', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const executionId = parseInt(req.params.id);
    
    await workflowEngineService.resumeExecution(executionId, userId);
    
    res.json({ message: 'Execution resumed successfully' });
  } catch (error) {
    logger.error('Failed to resume execution:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to resume execution' });
  }
});

// Get execution logs
router.get('/executions/:id/logs', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const executionId = parseInt(req.params.id);
    
    const logs = await workflowEngineService.getExecutionLogs(executionId, userId);
    
    res.json(logs);
  } catch (error) {
    logger.error('Failed to get execution logs:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get execution logs' });
  }
});

// Get execution statistics
router.get('/stats/executions', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await workflowEngineService.getExecutionStats(userId);
    
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get execution stats:', error);
    res.status(500).json({ error: 'Failed to get execution statistics' });
  }
});

// Get node type examples
router.get('/examples/nodes/:nodeType', authMiddleware, async (req, res) => {
  try {
    const { nodeType } = req.params;
    
    const examples = {
      trigger: {
        description: 'Workflow trigger nodes',
        examples: [
          {
            type: 'manual',
            name: 'Manual Trigger',
            config: { allowManualExecution: true },
            description: 'Manually triggered workflow'
          },
          {
            type: 'webhook',
            name: 'Webhook Trigger',
            config: { 
              webhookUrl: '/webhook/abc123',
              method: 'POST',
              authentication: 'none'
            },
            description: 'HTTP webhook trigger'
          },
          {
            type: 'schedule',
            name: 'Schedule Trigger',
            config: {
              cronExpression: '0 9 * * MON-FRI',
              timezone: 'UTC'
            },
            description: 'Time-based trigger'
          }
        ]
      },
      action: {
        description: 'Action nodes for performing operations',
        examples: [
          {
            type: 'http-request',
            name: 'HTTP Request',
            config: {
              url: 'https://api.example.com/data',
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: { message: 'Hello World' }
            },
            description: 'Make HTTP requests to external APIs'
          },
          {
            type: 'file-operation',
            name: 'File Operation',
            config: {
              operation: 'read',
              filePath: '/path/to/file.txt',
              encoding: 'utf8'
            },
            description: 'Perform file system operations'
          }
        ]
      },
      condition: {
        description: 'Conditional logic nodes',
        examples: [
          {
            type: 'simple',
            name: 'Simple Condition',
            config: {
              field: 'user.age',
              operator: 'greater_than',
              value: 18
            },
            description: 'Simple field comparison'
          },
          {
            type: 'javascript',
            name: 'JavaScript Condition',
            config: {
              expression: 'input.temperature > 30 && input.humidity < 60'
            },
            description: 'Complex JavaScript condition'
          }
        ]
      },
      transform: {
        description: 'Data transformation nodes',
        examples: [
          {
            type: 'mapping',
            name: 'Data Mapping',
            config: {
              mappings: [
                { from: 'user.firstName', to: 'name.first' },
                { from: 'user.lastName', to: 'name.last' },
                { from: 'user.email', to: 'contact.email' }
              ]
            },
            description: 'Map data from one structure to another'
          },
          {
            type: 'javascript',
            name: 'JavaScript Transform',
            config: {
              code: `
                return {
                  fullName: input.firstName + ' ' + input.lastName,
                  isAdult: input.age >= 18,
                  processedAt: new Date().toISOString()
                };
              `
            },
            description: 'Custom JavaScript transformation'
          }
        ]
      },
      loop: {
        description: 'Loop and iteration nodes',
        examples: [
          {
            type: 'for_each',
            name: 'For Each',
            config: {
              itemsField: 'users',
              maxIterations: 100
            },
            description: 'Iterate over array items'
          },
          {
            type: 'while',
            name: 'While Loop',
            config: {
              condition: {
                field: 'counter',
                operator: 'less_than',
                value: 10
              },
              maxIterations: 50
            },
            description: 'Loop while condition is true'
          }
        ]
      },
      delay: {
        description: 'Delay and wait nodes',
        examples: [
          {
            type: 'fixed',
            name: 'Fixed Delay',
            config: { delay: 5000 },
            description: 'Wait for fixed amount of time (5 seconds)'
          },
          {
            type: 'dynamic',
            name: 'Dynamic Delay',
            config: {
              delayField: 'waitTime',
              unit: 'seconds'
            },
            description: 'Wait time based on input data'
          }
        ]
      }
    };
    
    const nodeExamples = examples[nodeType as keyof typeof examples];
    if (!nodeExamples) {
      return res.status(404).json({ error: 'No examples available for this node type' });
    }
    
    res.json(nodeExamples);
  } catch (error) {
    logger.error('Failed to get node examples:', error);
    res.status(500).json({ error: 'Failed to get node examples' });
  }
});

// Get workflow execution templates
router.get('/templates/execution', authMiddleware, async (req, res) => {
  try {
    const templates = {
      basic: {
        name: 'Basic Sequential Workflow',
        description: 'Simple sequential workflow execution',
        config: {
          executionMode: 'sequential',
          enableRetries: true,
          maxRetries: 3,
          retryDelay: 1000,
          executionTimeout: 300000
        },
        example: {
          triggerType: 'manual',
          variables: { environment: 'production' },
          tags: ['basic', 'sequential']
        }
      },
      parallel: {
        name: 'Parallel Execution',
        description: 'Execute multiple nodes in parallel',
        config: {
          executionMode: 'parallel',
          maxParallelNodes: 5,
          enableRetries: true,
          maxRetries: 2,
          executionTimeout: 600000
        },
        example: {
          triggerType: 'api',
          variables: { batchSize: 10 },
          tags: ['parallel', 'performance']
        }
      },
      debug: {
        name: 'Debug Mode Execution',
        description: 'Execute workflow with debugging enabled',
        config: {
          isDebugMode: true,
          enableBreakpoints: true,
          executionMode: 'sequential',
          enableRetries: false
        },
        example: {
          triggerType: 'manual',
          breakpoints: ['node1', 'node3'],
          variables: { debug: true },
          tags: ['debug', 'development']
        }
      }
    };
    
    res.json(templates);
  } catch (error) {
    logger.error('Failed to get execution templates:', error);
    res.status(500).json({ error: 'Failed to get execution templates' });
  }
});

export { router as workflowEngineRoutes };