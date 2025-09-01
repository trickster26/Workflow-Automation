import { Repository } from 'typeorm';
import { ErrorHandler, ErrorLog, ErrorSeverity, ErrorStatus, RetryStrategy } from '../entities/ErrorHandler.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';
import EventEmitter from 'events';

export interface ErrorContext {
  workflowId?: string;
  nodeId?: string;
  executionId?: string;
  userId: number;
  errorType?: string;
  severity?: ErrorSeverity;
  metadata?: Record<string, any>;
  requestData?: Record<string, any>;
  responseData?: Record<string, any>;
}

export interface RetryResult {
  success: boolean;
  attempt: number;
  delay: number;
  error?: Error;
  shouldRetry: boolean;
  nextRetryAt?: Date;
}

export interface CircuitBreakerState {
  state: 'closed' | 'open' | 'half-open';
  failureCount: number;
  nextAttempt?: Date;
  lastFailure?: Date;
}

class ErrorHandlerService extends EventEmitter {
  private errorHandlerRepository: Repository<ErrorHandler> | null = null;
  private errorLogRepository: Repository<ErrorLog> | null = null;
  private circuitBreakers: Map<number, CircuitBreakerState> = new Map();
  private retryQueues: Map<string, NodeJS.Timeout> = new Map();

  private getErrorHandlerRepository(): Repository<ErrorHandler> {
    if (!this.errorHandlerRepository) {
      this.errorHandlerRepository = getAppDataSource().getRepository(ErrorHandler);
    }
    return this.errorHandlerRepository;
  }

  private getErrorLogRepository(): Repository<ErrorLog> {
    if (!this.errorLogRepository) {
      this.errorLogRepository = getAppDataSource().getRepository(ErrorLog);
    }
    return this.errorLogRepository;
  }

  private matchesErrorPattern(error: Error, patterns: any[]): boolean {
    if (!patterns || patterns.length === 0) return true;

    return patterns.some(pattern => {
      let valueToCheck: string;
      
      switch (pattern.field) {
        case 'message':
          valueToCheck = error.message;
          break;
        case 'code':
          valueToCheck = (error as any).code || '';
          break;
        case 'stack':
          valueToCheck = error.stack || '';
          break;
        case 'type':
          valueToCheck = error.constructor.name;
          break;
        default:
          return false;
      }

      switch (pattern.type) {
        case 'regex':
          return new RegExp(pattern.pattern).test(valueToCheck);
        case 'contains':
          return valueToCheck.includes(pattern.pattern);
        case 'equals':
          return valueToCheck === pattern.pattern;
        case 'starts_with':
          return valueToCheck.startsWith(pattern.pattern);
        case 'ends_with':
          return valueToCheck.endsWith(pattern.pattern);
        default:
          return false;
      }
    });
  }

  private shouldRetry(error: Error, handler: ErrorHandler, retryCount: number): boolean {
    if (!handler.enableRetries || retryCount >= handler.maxRetries) {
      return false;
    }

    if (handler.retryConditions && handler.retryConditions.length > 0) {
      return handler.retryConditions.some(condition => {
        let valueToCheck: any;
        
        switch (condition.field) {
          case 'statusCode':
            valueToCheck = (error as any).status || (error as any).statusCode;
            break;
          case 'errorType':
            valueToCheck = error.constructor.name;
            break;
          case 'message':
            valueToCheck = error.message;
            break;
          default:
            return false;
        }

        switch (condition.operator) {
          case 'equals':
            return valueToCheck === condition.value;
          case 'not_equals':
            return valueToCheck !== condition.value;
          case 'in':
            return Array.isArray(condition.value) && condition.value.includes(valueToCheck);
          case 'not_in':
            return Array.isArray(condition.value) && !condition.value.includes(valueToCheck);
          case 'contains':
            return String(valueToCheck).includes(String(condition.value));
          default:
            return false;
        }
      });
    }

    return true;
  }

  private calculateDelay(handler: ErrorHandler, retryCount: number): number {
    switch (handler.retryStrategy) {
      case 'immediate':
        return 0;
      
      case 'fixed':
        return handler.initialDelay;
      
      case 'linear':
        return handler.initialDelay * (retryCount + 1);
      
      case 'exponential':
        const exponentialDelay = handler.initialDelay * Math.pow(handler.backoffMultiplier, retryCount);
        return Math.min(exponentialDelay, handler.maxDelay);
      
      case 'custom':
        if (handler.customDelaySequence && handler.customDelaySequence[retryCount]) {
          return handler.customDelaySequence[retryCount];
        }
        return handler.initialDelay;
      
      default:
        return handler.initialDelay;
    }
  }

  private updateCircuitBreaker(handlerId: number, success: boolean): CircuitBreakerState {
    let state = this.circuitBreakers.get(handlerId) || {
      state: 'closed',
      failureCount: 0
    };

    if (success) {
      if (state.state === 'half-open') {
        state = { state: 'closed', failureCount: 0 };
      } else if (state.state === 'closed') {
        state.failureCount = Math.max(0, state.failureCount - 1);
      }
    } else {
      state.failureCount++;
      state.lastFailure = new Date();

      const handler = this.circuitBreakers.get(handlerId);
      if (state.state === 'closed' && state.failureCount >= (handler as any)?.circuitBreakerThreshold) {
        state.state = 'open';
        state.nextAttempt = new Date(Date.now() + (handler as any)?.circuitBreakerTimeout || 60000);
      } else if (state.state === 'half-open') {
        state.state = 'open';
        state.nextAttempt = new Date(Date.now() + (handler as any)?.circuitBreakerTimeout || 60000);
      }
    }

    this.circuitBreakers.set(handlerId, state);
    return state;
  }

  private canExecute(handlerId: number): boolean {
    const state = this.circuitBreakers.get(handlerId);
    if (!state || state.state === 'closed') return true;
    
    if (state.state === 'open' && state.nextAttempt && new Date() > state.nextAttempt) {
      this.circuitBreakers.set(handlerId, { ...state, state: 'half-open' });
      return true;
    }
    
    return state.state !== 'open';
  }

  async createErrorHandler(userId: number, data: Partial<ErrorHandler>): Promise<ErrorHandler> {
    try {
      const repo = this.getErrorHandlerRepository();
      
      const handler = repo.create({
        userId,
        ...data
      });
      
      const savedHandler = await repo.save(handler);
      logger.info(`Error handler created: ${savedHandler.name} (ID: ${savedHandler.id})`);
      
      return savedHandler;
    } catch (error) {
      logger.error('Failed to create error handler:', error);
      throw new Error('Failed to create error handler');
    }
  }

  async getErrorHandler(id: number, userId: number): Promise<ErrorHandler> {
    try {
      const repo = this.getErrorHandlerRepository();
      const handler = await repo.findOne({
        where: { id, userId }
      });
      
      if (!handler) {
        throw new Error('Error handler not found');
      }
      
      return handler;
    } catch (error) {
      logger.error('Failed to get error handler:', error);
      throw error;
    }
  }

  async getUserErrorHandlers(userId: number): Promise<ErrorHandler[]> {
    try {
      const repo = this.getErrorHandlerRepository();
      return await repo.find({
        where: { userId },
        order: { updatedAt: 'DESC' }
      });
    } catch (error) {
      logger.error('Failed to get user error handlers:', error);
      throw new Error('Failed to get user error handlers');
    }
  }

  async updateErrorHandler(id: number, userId: number, data: Partial<ErrorHandler>): Promise<ErrorHandler> {
    try {
      const repo = this.getErrorHandlerRepository();
      const handler = await this.getErrorHandler(id, userId);
      
      Object.assign(handler, data);
      const updatedHandler = await repo.save(handler);
      
      logger.info(`Error handler updated: ${updatedHandler.name} (ID: ${updatedHandler.id})`);
      return updatedHandler;
    } catch (error) {
      logger.error('Failed to update error handler:', error);
      throw error;
    }
  }

  async deleteErrorHandler(id: number, userId: number): Promise<void> {
    try {
      const repo = this.getErrorHandlerRepository();
      const handler = await this.getErrorHandler(id, userId);
      
      await repo.remove(handler);
      this.circuitBreakers.delete(id);
      
      logger.info(`Error handler deleted: ${handler.name} (ID: ${handler.id})`);
    } catch (error) {
      logger.error('Failed to delete error handler:', error);
      throw error;
    }
  }

  async handleError(error: Error, context: ErrorContext): Promise<ErrorLog> {
    try {
      const handlers = await this.getUserErrorHandlers(context.userId);
      const matchingHandler = handlers.find(handler => 
        handler.isActive && this.matchesErrorPattern(error, handler.errorPatterns || [])
      );

      const errorLogRepo = this.getErrorLogRepository();
      const errorLog = errorLogRepo.create({
        userId: context.userId,
        errorHandlerId: matchingHandler?.id,
        workflowId: context.workflowId,
        nodeId: context.nodeId,
        executionId: context.executionId,
        severity: context.severity || 'medium',
        errorType: context.errorType || error.constructor.name,
        errorCode: (error as any).code,
        errorMessage: error.message,
        stackTrace: error.stack,
        context: context.metadata,
        requestData: context.requestData,
        responseData: context.responseData,
        maxRetries: matchingHandler?.maxRetries || 0
      });

      const savedErrorLog = await errorLogRepo.save(errorLog);

      if (matchingHandler) {
        await this.updateErrorHandlerStats(matchingHandler.id, false);
        
        if (matchingHandler.enableRetries && this.shouldRetry(error, matchingHandler, 0)) {
          await this.scheduleRetry(savedErrorLog, matchingHandler);
        }

        if (matchingHandler.enableNotifications) {
          await this.sendErrorNotification(error, context, matchingHandler);
        }

        if (matchingHandler.enableCircuitBreaker) {
          this.updateCircuitBreaker(matchingHandler.id, false);
        }
      }

      this.emit('error-logged', savedErrorLog);
      return savedErrorLog;
    } catch (logError) {
      logger.error('Failed to handle error:', logError);
      throw logError;
    }
  }

  async retryOperation<T>(
    operation: () => Promise<T>,
    handlerId: number,
    userId: number,
    context: ErrorContext
  ): Promise<T> {
    const handler = await this.getErrorHandler(handlerId, userId);
    
    if (handler.enableCircuitBreaker && !this.canExecute(handlerId)) {
      throw new Error('Circuit breaker is open');
    }

    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt <= handler.maxRetries; attempt++) {
      try {
        const result = await operation();
        
        if (handler.enableCircuitBreaker) {
          this.updateCircuitBreaker(handlerId, true);
        }
        
        await this.updateErrorHandlerStats(handlerId, true);
        return result;
      } catch (error) {
        lastError = error as Error;
        
        if (handler.enableCircuitBreaker) {
          this.updateCircuitBreaker(handlerId, false);
        }

        if (attempt < handler.maxRetries && this.shouldRetry(lastError, handler, attempt)) {
          const delay = this.calculateDelay(handler, attempt);
          
          logger.info(`Retrying operation (attempt ${attempt + 1}/${handler.maxRetries}) after ${delay}ms`);
          
          if (delay > 0) {
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        } else {
          break;
        }
      }
    }

    await this.handleError(lastError!, context);
    throw lastError;
  }

  private async scheduleRetry(errorLog: ErrorLog, handler: ErrorHandler): Promise<void> {
    try {
      if (errorLog.retryCount >= handler.maxRetries) return;

      const delay = this.calculateDelay(handler, errorLog.retryCount);
      const nextRetryAt = new Date(Date.now() + delay);

      const errorLogRepo = this.getErrorLogRepository();
      errorLog.nextRetryAt = nextRetryAt;
      await errorLogRepo.save(errorLog);

      const retryKey = `${errorLog.id}`;
      
      // Clear existing retry if any
      const existingTimer = this.retryQueues.get(retryKey);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      // Schedule retry
      const timer = setTimeout(async () => {
        await this.executeRetry(errorLog, handler);
        this.retryQueues.delete(retryKey);
      }, delay);

      this.retryQueues.set(retryKey, timer);
      
      logger.info(`Retry scheduled for error log ${errorLog.id} in ${delay}ms`);
    } catch (error) {
      logger.error('Failed to schedule retry:', error);
    }
  }

  private async executeRetry(errorLog: ErrorLog, handler: ErrorHandler): Promise<void> {
    try {
      const errorLogRepo = this.getErrorLogRepository();
      
      errorLog.retryCount++;
      
      if (!errorLog.retryHistory) {
        errorLog.retryHistory = [];
      }

      const retryAttempt = {
        attempt: errorLog.retryCount,
        timestamp: new Date(),
        delay: this.calculateDelay(handler, errorLog.retryCount - 1),
        success: false
      };

      try {
        // Here you would implement the actual retry logic
        // This is a placeholder for the retry execution
        const success = Math.random() > 0.5; // Simulate success/failure
        
        retryAttempt.success = success;
        
        if (success) {
          errorLog.status = 'resolved';
          errorLog.resolvedAt = new Date();
          errorLog.isAutoResolved = true;
          
          await this.updateErrorHandlerStats(handler.id, true);
          this.emit('error-resolved', errorLog);
        } else {
          throw new Error('Retry failed');
        }
      } catch (retryError) {
        retryAttempt.success = false;
        (retryAttempt as any).error = (retryError as Error).message;
        
        if (errorLog.retryCount < handler.maxRetries) {
          await this.scheduleRetry(errorLog, handler);
        } else {
          errorLog.status = 'resolved'; // Mark as resolved after max retries
          this.emit('max-retries-reached', errorLog);
        }
      }

      errorLog.retryHistory.push(retryAttempt);
      await errorLogRepo.save(errorLog);
      
    } catch (error) {
      logger.error('Failed to execute retry:', error);
    }
  }

  private async updateErrorHandlerStats(handlerId: number, success: boolean): Promise<void> {
    try {
      const repo = this.getErrorHandlerRepository();
      const handler = await repo.findOne({ where: { id: handlerId } });
      
      if (handler) {
        handler.totalErrors++;
        
        if (success) {
          handler.resolvedErrors++;
        } else {
          handler.lastErrorAt = new Date();
        }
        
        await repo.save(handler);
      }
    } catch (error) {
      logger.error('Failed to update error handler stats:', error);
    }
  }

  private async sendErrorNotification(error: Error, context: ErrorContext, handler: ErrorHandler): Promise<void> {
    try {
      if (!handler.notificationChannels || handler.notificationChannels.length === 0) return;

      for (const channel of handler.notificationChannels) {
        if (channel.severity && !channel.severity.includes(context.severity || 'medium')) {
          continue;
        }

        const message = {
          title: `Error in ${context.workflowId || 'Unknown Workflow'}`,
          message: error.message,
          severity: context.severity || 'medium',
          context,
          timestamp: new Date()
        };

        // Here you would integrate with the notification service
        logger.info(`Sending ${channel.type} notification for error: ${error.message}`);
      }
    } catch (error) {
      logger.error('Failed to send error notification:', error);
    }
  }

  async getErrorLogs(userId: number, filters?: {
    severity?: ErrorSeverity;
    status?: ErrorStatus;
    workflowId?: string;
    limit?: number;
  }): Promise<ErrorLog[]> {
    try {
      const repo = this.getErrorLogRepository();
      const query = repo.createQueryBuilder('errorLog')
        .where('errorLog.userId = :userId', { userId })
        .orderBy('errorLog.createdAt', 'DESC');

      if (filters?.severity) {
        query.andWhere('errorLog.severity = :severity', { severity: filters.severity });
      }

      if (filters?.status) {
        query.andWhere('errorLog.status = :status', { status: filters.status });
      }

      if (filters?.workflowId) {
        query.andWhere('errorLog.workflowId = :workflowId', { workflowId: filters.workflowId });
      }

      if (filters?.limit) {
        query.limit(filters.limit);
      }

      return await query.getMany();
    } catch (error) {
      logger.error('Failed to get error logs:', error);
      throw new Error('Failed to get error logs');
    }
  }

  async getErrorStats(userId: number): Promise<any> {
    try {
      const repo = this.getErrorLogRepository();
      
      const stats = await repo
        .createQueryBuilder('errorLog')
        .select([
          'COUNT(*) as total',
          'SUM(CASE WHEN status = "resolved" THEN 1 ELSE 0 END) as resolved',
          'SUM(CASE WHEN status = "new" THEN 1 ELSE 0 END) as unresolved',
          'SUM(CASE WHEN severity = "critical" THEN 1 ELSE 0 END) as critical',
          'AVG(retryCount) as avgRetries'
        ])
        .where('userId = :userId', { userId })
        .getRawOne();
      
      return {
        total: parseInt(stats.total) || 0,
        resolved: parseInt(stats.resolved) || 0,
        unresolved: parseInt(stats.unresolved) || 0,
        critical: parseInt(stats.critical) || 0,
        averageRetries: parseFloat(stats.avgRetries) || 0
      };
    } catch (error) {
      logger.error('Failed to get error stats:', error);
      throw new Error('Failed to get error statistics');
    }
  }

  async resolveError(errorLogId: number, userId: number, resolutionNotes?: string): Promise<void> {
    try {
      const repo = this.getErrorLogRepository();
      const errorLog = await repo.findOne({
        where: { id: errorLogId, userId }
      });

      if (!errorLog) {
        throw new Error('Error log not found');
      }

      errorLog.status = 'resolved';
      errorLog.resolvedAt = new Date();
      errorLog.resolutionNotes = resolutionNotes;

      await repo.save(errorLog);
      this.emit('error-resolved', errorLog);
    } catch (error) {
      logger.error('Failed to resolve error:', error);
      throw error;
    }
  }

  getCircuitBreakerState(handlerId: number): CircuitBreakerState | null {
    return this.circuitBreakers.get(handlerId) || null;
  }
}

export const errorHandlerService = new ErrorHandlerService();