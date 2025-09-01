import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { errorHandlerService } from '../services/errorHandlerService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Get all error handlers for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const handlers = await errorHandlerService.getUserErrorHandlers(userId);
    
    res.json(handlers);
  } catch (error) {
    logger.error('Failed to get error handlers:', error);
    res.status(500).json({ error: 'Failed to get error handlers' });
  }
});

// Get specific error handler
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const handlerId = parseInt(req.params.id);
    const handler = await errorHandlerService.getErrorHandler(handlerId, userId);
    
    res.json(handler);
  } catch (error) {
    logger.error('Failed to get error handler:', error);
    res.status(404).json({ error: error instanceof Error ? error.message : 'Error handler not found' });
  }
});

// Create new error handler
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const handler = await errorHandlerService.createErrorHandler(userId, req.body);
    
    res.status(201).json({
      id: handler.id,
      name: handler.name,
      message: 'Error handler created successfully'
    });
  } catch (error) {
    logger.error('Failed to create error handler:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create error handler' });
  }
});

// Update error handler
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const handlerId = parseInt(req.params.id);
    const handler = await errorHandlerService.updateErrorHandler(handlerId, userId, req.body);
    
    res.json({
      id: handler.id,
      name: handler.name,
      message: 'Error handler updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update error handler:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update error handler' });
  }
});

// Delete error handler
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const handlerId = parseInt(req.params.id);
    await errorHandlerService.deleteErrorHandler(handlerId, userId);
    
    res.json({ message: 'Error handler deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete error handler:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete error handler' });
  }
});

// Get error logs
router.get('/logs/list', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const filters = {
      severity: req.query.severity as any,
      status: req.query.status as any,
      workflowId: req.query.workflowId as string,
      limit: req.query.limit ? parseInt(req.query.limit as string) : undefined
    };
    
    const logs = await errorHandlerService.getErrorLogs(userId, filters);
    res.json(logs);
  } catch (error) {
    logger.error('Failed to get error logs:', error);
    res.status(500).json({ error: 'Failed to get error logs' });
  }
});

// Get error statistics
router.get('/stats/overview', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await errorHandlerService.getErrorStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get error stats:', error);
    res.status(500).json({ error: 'Failed to get error statistics' });
  }
});

// Resolve error
router.post('/logs/:id/resolve', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const errorLogId = parseInt(req.params.id);
    const { resolutionNotes } = req.body;
    
    await errorHandlerService.resolveError(errorLogId, userId, resolutionNotes);
    
    res.json({ message: 'Error resolved successfully' });
  } catch (error) {
    logger.error('Failed to resolve error:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to resolve error' });
  }
});

// Get circuit breaker state
router.get('/:id/circuit-breaker', authMiddleware, async (req, res) => {
  try {
    const handlerId = parseInt(req.params.id);
    const state = errorHandlerService.getCircuitBreakerState(handlerId);
    
    res.json(state || { state: 'closed', failureCount: 0 });
  } catch (error) {
    logger.error('Failed to get circuit breaker state:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get circuit breaker state' });
  }
});

// Test error handler with simulated error
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const handlerId = parseInt(req.params.id);
    const { errorType = 'test', message = 'Test error', severity = 'medium' } = req.body;
    
    const testError = new Error(message);
    (testError as any).code = 'TEST_ERROR';
    
    const context = {
      userId,
      errorType,
      severity: severity as any,
      workflowId: 'test-workflow',
      nodeId: 'test-node',
      executionId: 'test-execution',
      metadata: { isTest: true }
    };
    
    const errorLog = await errorHandlerService.handleError(testError, context);
    
    res.json({
      message: 'Test error handled successfully',
      errorLogId: errorLog.id,
      errorLog
    });
  } catch (error) {
    logger.error('Failed to test error handler:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to test error handler' });
  }
});

// Get error handler templates and examples
router.get('/templates/examples', authMiddleware, async (req, res) => {
  try {
    const examples = {
      basic: {
        name: 'Basic Error Handler',
        description: 'Simple error handler with retry mechanism',
        config: {
          name: 'Basic Handler',
          severity: 'medium',
          enableRetries: true,
          retryStrategy: 'exponential',
          maxRetries: 3,
          initialDelay: 1000,
          backoffMultiplier: 2.0,
          maxDelay: 30000,
          enableLogging: true
        }
      },
      network: {
        name: 'Network Error Handler',
        description: 'Handles network-related errors with circuit breaker',
        config: {
          name: 'Network Handler',
          errorType: 'network',
          severity: 'high',
          enableRetries: true,
          retryStrategy: 'exponential',
          maxRetries: 5,
          initialDelay: 2000,
          enableCircuitBreaker: true,
          circuitBreakerThreshold: 3,
          circuitBreakerTimeout: 60000,
          retryConditions: [
            { field: 'statusCode', operator: 'in', value: [408, 429, 500, 502, 503, 504] }
          ]
        }
      },
      validation: {
        name: 'Validation Error Handler',
        description: 'Handles validation errors without retries',
        config: {
          name: 'Validation Handler',
          errorType: 'validation',
          severity: 'low',
          enableRetries: false,
          enableLogging: true,
          enableNotifications: true,
          notificationChannels: [
            {
              type: 'email',
              config: { to: 'admin@example.com' },
              severity: ['medium', 'high', 'critical']
            }
          ]
        }
      },
      critical: {
        name: 'Critical Error Handler',
        description: 'Handles critical errors with immediate notifications',
        config: {
          name: 'Critical Handler',
          severity: 'critical',
          enableRetries: true,
          retryStrategy: 'immediate',
          maxRetries: 1,
          enableNotifications: true,
          enableRecoveryActions: true,
          notificationChannels: [
            {
              type: 'slack',
              config: { channel: '#alerts' },
              severity: ['critical']
            }
          ],
          recoveryActions: [
            {
              type: 'restart',
              config: { component: 'workflow' }
            }
          ]
        }
      }
    };
    
    res.json(examples);
  } catch (error) {
    logger.error('Failed to get error handler examples:', error);
    res.status(500).json({ error: 'Failed to get error handler examples' });
  }
});

// Get retry strategy examples
router.get('/retry-strategies/examples', authMiddleware, async (req, res) => {
  try {
    const strategies = {
      immediate: {
        name: 'Immediate Retry',
        description: 'Retry immediately without delay',
        config: {
          retryStrategy: 'immediate',
          maxRetries: 2
        },
        useCase: 'Quick operations that might fail due to temporary glitches'
      },
      fixed: {
        name: 'Fixed Delay',
        description: 'Retry with fixed delay between attempts',
        config: {
          retryStrategy: 'fixed',
          initialDelay: 5000,
          maxRetries: 3
        },
        useCase: 'Stable services with predictable recovery times'
      },
      linear: {
        name: 'Linear Backoff',
        description: 'Increase delay linearly with each retry',
        config: {
          retryStrategy: 'linear',
          initialDelay: 1000,
          maxRetries: 4
        },
        delaySequence: '1s, 2s, 3s, 4s',
        useCase: 'Services that need progressively more time to recover'
      },
      exponential: {
        name: 'Exponential Backoff',
        description: 'Exponentially increase delay between retries',
        config: {
          retryStrategy: 'exponential',
          initialDelay: 1000,
          backoffMultiplier: 2.0,
          maxDelay: 30000,
          maxRetries: 5
        },
        delaySequence: '1s, 2s, 4s, 8s, 16s',
        useCase: 'Rate-limited APIs or services under high load'
      },
      custom: {
        name: 'Custom Delay Sequence',
        description: 'Use predefined delay sequence',
        config: {
          retryStrategy: 'custom',
          customDelaySequence: [1000, 3000, 10000, 30000],
          maxRetries: 4
        },
        delaySequence: '1s, 3s, 10s, 30s',
        useCase: 'Complex scenarios requiring specific timing'
      }
    };
    
    res.json(strategies);
  } catch (error) {
    logger.error('Failed to get retry strategy examples:', error);
    res.status(500).json({ error: 'Failed to get retry strategy examples' });
  }
});

export { router as errorHandlerRoutes };