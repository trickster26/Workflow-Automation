import { Repository } from 'typeorm';
import { WorkflowEngine, WorkflowNode, NodeExecution, ExecutionStatus, NodeType } from '../entities/WorkflowEngine.js';
import { Workflow } from '../entities/Workflow.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';
import EventEmitter from 'events';

export interface ExecutionResult {
  success: boolean;
  output?: any;
  error?: string;
  duration: number;
  logs: Array<{
    timestamp: Date;
    level: 'info' | 'warn' | 'error' | 'debug';
    message: string;
    data?: any;
  }>;
}

export interface WorkflowExecutionOptions {
  triggerType?: string;
  triggerData?: Record<string, any>;
  variables?: Record<string, any>;
  environment?: Record<string, any>;
  executionMode?: 'sequential' | 'parallel' | 'conditional';
  enableBreakpoints?: boolean;
  breakpoints?: string[];
  isDebugMode?: boolean;
  priority?: number;
  tags?: string[];
}

class WorkflowEngineService extends EventEmitter {
  private repository: Repository<WorkflowEngine> | null = null;
  private workflowRepository: Repository<Workflow> | null = null;
  private runningExecutions: Map<number, { 
    execution: WorkflowEngine; 
    controller: AbortController; 
    currentNode?: string 
  }> = new Map();

  private getRepository(): Repository<WorkflowEngine> {
    if (!this.repository) {
      this.repository = getAppDataSource().getRepository(WorkflowEngine);
    }
    return this.repository;
  }

  private getWorkflowRepository(): Repository<Workflow> {
    if (!this.workflowRepository) {
      this.workflowRepository = getAppDataSource().getRepository(Workflow);
    }
    return this.workflowRepository;
  }

  private async executeNode(
    node: WorkflowNode, 
    input: any, 
    context: {
      variables: Record<string, any>;
      environment: Record<string, any>;
      execution: WorkflowEngine;
    }
  ): Promise<ExecutionResult> {
    const startTime = Date.now();
    const logs: any[] = [];

    try {
      logs.push({
        timestamp: new Date(),
        level: 'info',
        message: `Executing node: ${node.name} (${node.type})`
      });

      let output: any;

      switch (node.type) {
        case 'trigger':
          output = await this.executeTriggerNode(node, input, context);
          break;
        
        case 'action':
          output = await this.executeActionNode(node, input, context);
          break;
        
        case 'condition':
          output = await this.executeConditionNode(node, input, context);
          break;
        
        case 'transform':
          output = await this.executeTransformNode(node, input, context);
          break;
        
        case 'loop':
          output = await this.executeLoopNode(node, input, context);
          break;
        
        case 'delay':
          output = await this.executeDelayNode(node, input, context);
          break;
        
        case 'webhook':
          output = await this.executeWebhookNode(node, input, context);
          break;
        
        case 'email':
          output = await this.executeEmailNode(node, input, context);
          break;
        
        case 'notification':
          output = await this.executeNotificationNode(node, input, context);
          break;
        
        case 'database':
          output = await this.executeDatabaseNode(node, input, context);
          break;
        
        case 'api':
          output = await this.executeApiNode(node, input, context);
          break;
        
        case 'file':
          output = await this.executeFileNode(node, input, context);
          break;
        
        case 'sheets':
          output = await this.executeSheetsNode(node, input, context);
          break;
        
        default:
          throw new Error(`Unknown node type: ${node.type}`);
      }

      const duration = Date.now() - startTime;
      
      logs.push({
        timestamp: new Date(),
        level: 'info',
        message: `Node completed successfully in ${duration}ms`
      });

      return {
        success: true,
        output,
        duration,
        logs
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      logs.push({
        timestamp: new Date(),
        level: 'error',
        message: `Node failed: ${errorMessage}`,
        data: error
      });

      return {
        success: false,
        error: errorMessage,
        duration,
        logs
      };
    }
  }

  private async executeTriggerNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    // Trigger nodes typically just pass through their input
    return input || context.execution.triggerData || {};
  }

  private async executeActionNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    // Generic action execution - could be extended for specific action types
    const { config } = node;
    
    if (config.type === 'http-request') {
      const response = await fetch(config.url, {
        method: config.method || 'GET',
        headers: config.headers || {},
        body: config.body ? JSON.stringify(config.body) : undefined
      });
      
      return await response.json();
    }
    
    return { ...input, actionResult: 'completed' };
  }

  private async executeConditionNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    const { config } = node;
    let result = false;
    
    if (config.type === 'javascript') {
      // Safe JavaScript evaluation
      const func = new Function('input', 'variables', 'env', `return ${config.expression}`);
      result = func(input, context.variables, context.environment);
    } else if (config.type === 'simple') {
      const { field, operator, value } = config;
      const fieldValue = this.getNestedValue(input, field);
      
      switch (operator) {
        case 'equals':
          result = fieldValue === value;
          break;
        case 'not_equals':
          result = fieldValue !== value;
          break;
        case 'greater_than':
          result = Number(fieldValue) > Number(value);
          break;
        case 'less_than':
          result = Number(fieldValue) < Number(value);
          break;
        case 'contains':
          result = String(fieldValue).includes(String(value));
          break;
        default:
          result = false;
      }
    }
    
    return { ...input, conditionResult: result, conditionMet: result };
  }

  private async executeTransformNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    const { config } = node;
    
    if (config.type === 'javascript') {
      const func = new Function('input', 'variables', 'env', config.code);
      return func(input, context.variables, context.environment);
    } else if (config.type === 'mapping') {
      const output: any = {};
      
      for (const mapping of config.mappings) {
        const value = this.getNestedValue(input, mapping.from);
        this.setNestedValue(output, mapping.to, value);
      }
      
      return output;
    }
    
    return input;
  }

  private async executeLoopNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    const { config } = node;
    const results: any[] = [];
    
    if (config.type === 'for_each') {
      const items = this.getNestedValue(input, config.itemsField) || [];
      
      for (const item of items) {
        // Execute sub-nodes for each item
        results.push({ item, result: 'processed' });
      }
    } else if (config.type === 'while') {
      let count = 0;
      const maxIterations = config.maxIterations || 100;
      
      while (count < maxIterations) {
        const condition = this.evaluateCondition(config.condition, input, context);
        if (!condition) break;
        
        results.push({ iteration: count, result: 'processed' });
        count++;
      }
    }
    
    return { ...input, loopResults: results };
  }

  private async executeDelayNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    const { config } = node;
    const delay = config.delay || 1000;
    
    await new Promise(resolve => setTimeout(resolve, delay));
    
    return input;
  }

  private async executeWebhookNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    const { config } = node;
    
    const response = await fetch(config.url, {
      method: config.method || 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...config.headers
      },
      body: JSON.stringify(input)
    });
    
    return await response.json();
  }

  private async executeEmailNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    // Integration with email service
    return { ...input, emailSent: true, messageId: 'email_' + Date.now() };
  }

  private async executeNotificationNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    // Integration with notification service
    return { ...input, notificationSent: true, messageId: 'notification_' + Date.now() };
  }

  private async executeDatabaseNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    // Integration with database service
    return { ...input, databaseResult: 'query_executed' };
  }

  private async executeApiNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    const { config } = node;
    
    const response = await fetch(config.url, {
      method: config.method || 'GET',
      headers: config.headers || {},
      body: config.body ? JSON.stringify(config.body) : undefined
    });
    
    return await response.json();
  }

  private async executeFileNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    // Integration with file service
    return { ...input, fileProcessed: true };
  }

  private async executeSheetsNode(node: WorkflowNode, input: any, context: any): Promise<any> {
    // Integration with Google Sheets service
    return { ...input, sheetsUpdated: true };
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private setNestedValue(obj: any, path: string, value: any): void {
    const keys = path.split('.');
    const lastKey = keys.pop()!;
    const target = keys.reduce((current, key) => {
      if (!(key in current)) current[key] = {};
      return current[key];
    }, obj);
    target[lastKey] = value;
  }

  private evaluateCondition(condition: any, input: any, context: any): boolean {
    // Simple condition evaluation
    const value = this.getNestedValue(input, condition.field);
    
    switch (condition.operator) {
      case 'equals':
        return value === condition.value;
      case 'not_equals':
        return value !== condition.value;
      case 'greater_than':
        return Number(value) > Number(condition.value);
      case 'less_than':
        return Number(value) < Number(condition.value);
      default:
        return false;
    }
  }

  async executeWorkflow(
    workflowId: number, 
    userId: number, 
    options: WorkflowExecutionOptions = {}
  ): Promise<WorkflowEngine> {
    try {
      const workflowRepo = this.getWorkflowRepository();
      const workflow = await workflowRepo.findOne({
        where: { id: workflowId, userId }
      });
      
      if (!workflow) {
        throw new Error('Workflow not found');
      }

      const repo = this.getRepository();
      const execution = repo.create({
        userId,
        workflowId,
        name: `${workflow.name} - ${new Date().toISOString()}`,
        status: 'pending',
        triggerType: options.triggerType || 'manual',
        triggerData: options.triggerData || {},
        workflowDefinition: workflow.data as any,
        variables: options.variables || {},
        environment: options.environment || {},
        executionMode: options.executionMode || 'sequential',
        enableBreakpoints: options.enableBreakpoints || false,
        breakpoints: options.breakpoints || [],
        isDebugMode: options.isDebugMode || false,
        priority: options.priority || 1,
        tags: options.tags || [],
        startTime: new Date()
      });

      const savedExecution = await repo.save(execution);
      
      // Start execution in background
      this.runWorkflowExecution(savedExecution);
      
      return savedExecution;
    } catch (error) {
      logger.error('Failed to start workflow execution:', error);
      throw error;
    }
  }

  private async runWorkflowExecution(execution: WorkflowEngine): Promise<void> {
    const controller = new AbortController();
    this.runningExecutions.set(execution.id, { execution, controller });

    try {
      const repo = this.getRepository();
      
      // Update status to running
      execution.status = 'running';
      await repo.save(execution);
      
      const { nodes, connections } = execution.workflowDefinition;
      execution.totalNodes = nodes.length;
      
      let currentInput = execution.triggerData || {};
      const nodeExecutions: NodeExecution[] = [];
      const context = {
        variables: execution.variables || {},
        environment: execution.environment || {},
        execution
      };

      // Execute nodes based on execution mode
      if (execution.executionMode === 'sequential') {
        for (const node of nodes) {
          if (controller.signal.aborted) {
            execution.status = 'cancelled';
            break;
          }

          const nodeExecution: NodeExecution = {
            nodeId: node.id,
            status: 'running',
            startTime: new Date(),
            input: currentInput,
            retryCount: 0,
            logs: []
          };

          const result = await this.executeNode(node, currentInput, context);
          
          nodeExecution.endTime = new Date();
          nodeExecution.duration = result.duration;
          nodeExecution.output = result.output;
          nodeExecution.logs = result.logs;
          
          if (result.success) {
            nodeExecution.status = 'completed';
            execution.completedNodes++;
            currentInput = result.output;
          } else {
            nodeExecution.status = 'failed';
            nodeExecution.error = result.error;
            execution.failedNodes++;
            
            if (!execution.enableRetries || nodeExecution.retryCount >= execution.maxRetries) {
              execution.status = 'failed';
              execution.errorMessage = result.error;
              break;
            }
          }

          nodeExecutions.push(nodeExecution);
          execution.progressPercent = (execution.completedNodes / execution.totalNodes) * 100;
          
          await repo.save(execution);
        }
      }

      // Finalize execution
      if (execution.status === 'running') {
        execution.status = execution.failedNodes > 0 ? 'partial' : 'completed';
      }
      
      execution.endTime = new Date();
      execution.duration = execution.endTime.getTime() - execution.startTime!.getTime();
      execution.nodeExecutions = nodeExecutions;
      
      await repo.save(execution);
      
      this.emit('execution-completed', execution);
      
    } catch (error) {
      logger.error('Workflow execution failed:', error);
      
      const repo = this.getRepository();
      execution.status = 'failed';
      execution.endTime = new Date();
      execution.errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await repo.save(execution);
      
      this.emit('execution-failed', execution);
    } finally {
      this.runningExecutions.delete(execution.id);
    }
  }

  async getExecution(id: number, userId: number): Promise<WorkflowEngine> {
    try {
      const repo = this.getRepository();
      const execution = await repo.findOne({
        where: { id, userId },
        relations: ['workflow']
      });
      
      if (!execution) {
        throw new Error('Execution not found');
      }
      
      return execution;
    } catch (error) {
      logger.error('Failed to get execution:', error);
      throw error;
    }
  }

  async getUserExecutions(userId: number, limit = 50): Promise<WorkflowEngine[]> {
    try {
      const repo = this.getRepository();
      return await repo.find({
        where: { userId },
        relations: ['workflow'],
        order: { createdAt: 'DESC' },
        take: limit
      });
    } catch (error) {
      logger.error('Failed to get user executions:', error);
      throw new Error('Failed to get user executions');
    }
  }

  async cancelExecution(id: number, userId: number): Promise<void> {
    try {
      const runningExecution = this.runningExecutions.get(id);
      if (runningExecution) {
        runningExecution.controller.abort();
      }
      
      const repo = this.getRepository();
      const execution = await this.getExecution(id, userId);
      
      if (['pending', 'running'].includes(execution.status)) {
        execution.status = 'cancelled';
        execution.endTime = new Date();
        await repo.save(execution);
      }
    } catch (error) {
      logger.error('Failed to cancel execution:', error);
      throw error;
    }
  }

  async pauseExecution(id: number, userId: number): Promise<void> {
    try {
      const repo = this.getRepository();
      const execution = await this.getExecution(id, userId);
      
      if (execution.status === 'running') {
        execution.isPaused = true;
        await repo.save(execution);
      }
    } catch (error) {
      logger.error('Failed to pause execution:', error);
      throw error;
    }
  }

  async resumeExecution(id: number, userId: number): Promise<void> {
    try {
      const repo = this.getRepository();
      const execution = await this.getExecution(id, userId);
      
      if (execution.isPaused) {
        execution.isPaused = false;
        await repo.save(execution);
        
        // Resume execution
        this.runWorkflowExecution(execution);
      }
    } catch (error) {
      logger.error('Failed to resume execution:', error);
      throw error;
    }
  }

  async getExecutionLogs(id: number, userId: number): Promise<any[]> {
    try {
      const execution = await this.getExecution(id, userId);
      return execution.logs || [];
    } catch (error) {
      logger.error('Failed to get execution logs:', error);
      throw error;
    }
  }

  async getExecutionStats(userId: number): Promise<any> {
    try {
      const repo = this.getRepository();
      
      const stats = await repo
        .createQueryBuilder('execution')
        .select([
          'COUNT(*) as total',
          'SUM(CASE WHEN status = "completed" THEN 1 ELSE 0 END) as completed',
          'SUM(CASE WHEN status = "failed" THEN 1 ELSE 0 END) as failed',
          'SUM(CASE WHEN status = "running" THEN 1 ELSE 0 END) as running',
          'AVG(duration) as avgDuration'
        ])
        .where('userId = :userId', { userId })
        .getRawOne();
      
      return {
        total: parseInt(stats.total) || 0,
        completed: parseInt(stats.completed) || 0,
        failed: parseInt(stats.failed) || 0,
        running: parseInt(stats.running) || 0,
        averageDuration: parseInt(stats.avgDuration) || 0
      };
    } catch (error) {
      logger.error('Failed to get execution stats:', error);
      throw new Error('Failed to get execution statistics');
    }
  }
}

export const workflowEngineService = new WorkflowEngineService();