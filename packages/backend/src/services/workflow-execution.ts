import { getAppDataSource } from '../config/data-source.js';
import { Workflow } from '../entities/Workflow.js';
import { WorkflowExecution, ExecutionMode, ExecutionStatus } from '../entities/WorkflowExecution.js';
import { User } from '../entities/User.js';
import { redisService } from './redis.js';
import { logger } from '../config/logger.js';
import { NotFoundError, OperationalError } from '../middleware/error-handler.js';

export interface ExecutionContext {
  executionId: string;
  workflowId: string;
  userId: string;
  mode: ExecutionMode;
  inputData?: any;
}

export interface NodeExecutionResult {
  nodeId: string;
  data: any[];
  error?: any;
  executionTime: number;
}

export class WorkflowExecutionService {
  private get workflowRepository() {
    return getAppDataSource().getRepository(Workflow);
  }
  
  private get executionRepository() {
    return getAppDataSource().getRepository(WorkflowExecution);
  }
  
  private get userRepository() {
    return getAppDataSource().getRepository(User);
  }

  async executeWorkflow(
    workflowId: string,
    userId: string,
    mode: ExecutionMode = ExecutionMode.MANUAL,
    inputData?: any
  ): Promise<WorkflowExecution> {
    logger.info(`Starting workflow execution: ${workflowId}`);

    // Get workflow
    const workflow = await this.workflowRepository.findOne({
      where: { id: workflowId, userId },
    });

    if (!workflow) {
      throw new NotFoundError('Workflow not found');
    }

    if (!workflow.active && mode !== ExecutionMode.MANUAL) {
      throw new OperationalError('Cannot execute inactive workflow', 400);
    }

    // Create execution record
    const execution = this.executionRepository.create({
      workflowId,
      userId,
      mode,
      status: ExecutionStatus.RUNNING,
      startedAt: new Date(),
    });

    const savedExecution = await this.executionRepository.save(execution);

    // Store execution status in Redis
    await redisService.setWorkflowStatus(workflowId, savedExecution.id, ExecutionStatus.RUNNING);

    // Add to execution queue
    const executionContext: ExecutionContext = {
      executionId: savedExecution.id,
      workflowId,
      userId,
      mode,
      inputData,
    };

    await redisService.addExecutionJob(savedExecution.id, executionContext);

    // Start execution in background
    this.processExecution(executionContext).catch((error) => {
      logger.error('Execution failed:', error);
      this.handleExecutionFailure(savedExecution.id, error);
    });

    return savedExecution;
  }

  private async processExecution(context: ExecutionContext): Promise<void> {
    const { executionId, workflowId } = context;

    try {
      logger.info(`Processing execution: ${executionId}`);

      // Get workflow data
      const workflow = await this.workflowRepository.findOne({
        where: { id: workflowId },
      });

      if (!workflow) {
        throw new Error('Workflow not found during execution');
      }

      // Execute nodes in order
      const executionResults = await this.executeNodes(workflow, context);

      // Update execution with results
      await this.updateExecution(executionId, {
        status: ExecutionStatus.SUCCESS,
        stoppedAt: new Date(),
        executionData: {
          results: executionResults,
          nodeExecutionOrder: this.getNodeExecutionOrder(workflow.nodes),
        },
      });

      logger.info(`Execution completed successfully: ${executionId}`);
    } catch (error) {
      logger.error(`Execution failed: ${executionId}`, error);
      await this.handleExecutionFailure(executionId, error);
    }
  }

  private async executeNodes(workflow: any, context: ExecutionContext): Promise<NodeExecutionResult[]> {
    const { nodes, connections } = workflow;
    const executionResults: NodeExecutionResult[] = [];
    const nodeData = new Map<string, any[]>();

    // Find start node (trigger)
    const startNode = nodes.find((node: any) => node.type === 'trigger' || node.name === 'Start');
    if (!startNode) {
      throw new Error('No start node found in workflow');
    }

    // Initialize with input data
    nodeData.set(startNode.id, context.inputData ? [context.inputData] : [{}]);

    // Execute nodes in dependency order
    const visitedNodes = new Set<string>();
    const nodeQueue = [startNode];

    while (nodeQueue.length > 0) {
      const currentNode = nodeQueue.shift()!;
      
      if (visitedNodes.has(currentNode.id)) {
        continue;
      }

      visitedNodes.add(currentNode.id);

      try {
        const nodeResult = await this.executeNode(currentNode, nodeData.get(currentNode.id) || []);
        executionResults.push(nodeResult);

        // Distribute output data to connected nodes
        const nodeConnections = connections[currentNode.id];
        if (nodeConnections && nodeConnections.main) {
          for (const connectionGroup of nodeConnections.main) {
            for (const connection of connectionGroup) {
              const targetNodeId = connection.node;
              nodeData.set(targetNodeId, nodeResult.data);
              
              // Find and queue target node
              const targetNode = nodes.find((n: any) => n.id === targetNodeId);
              if (targetNode && !visitedNodes.has(targetNodeId)) {
                nodeQueue.push(targetNode);
              }
            }
          }
        }
      } catch (error: any) {
        logger.error(`Node execution failed: ${currentNode.id}`, error);
        throw new Error(`Node "${currentNode.name}" execution failed: ${error?.message || 'Unknown error'}`);
      }
    }

    return executionResults;
  }

  private async executeNode(node: any, inputData: any[]): Promise<NodeExecutionResult> {
    const startTime = Date.now();
    logger.info(`Executing node: ${node.name} (${node.type})`);

    try {
      let outputData: any[] = [];

      switch (node.type) {
        case 'trigger':
        case 'start':
          outputData = inputData.length > 0 ? inputData : [{ timestamp: new Date().toISOString() }];
          break;

        case 'httpRequest':
          outputData = await this.executeHttpRequestNode(node, inputData);
          break;

        case 'set':
          outputData = await this.executeSetNode(node, inputData);
          break;

        case 'code':
          outputData = await this.executeCodeNode(node, inputData);
          break;

        case 'if':
          outputData = await this.executeIfNode(node, inputData);
          break;

        case 'webhook':
          outputData = inputData; // Webhook nodes pass data through
          break;

        default:
          logger.warn(`Unknown node type: ${node.type}, passing data through`);
          outputData = inputData;
      }

      const executionTime = Date.now() - startTime;

      return {
        nodeId: node.id,
        data: outputData,
        executionTime,
      };
    } catch (error: any) {
      const executionTime = Date.now() - startTime;
      return {
        nodeId: node.id,
        data: [],
        error: error?.message || 'Unknown error',
        executionTime,
      };
    }
  }

  private async executeHttpRequestNode(node: any, inputData: any[]): Promise<any[]> {
    const { method = 'GET', url, headers = {}, body } = node.parameters;
    
    if (!url) {
      throw new Error('URL is required for HTTP Request node');
    }

    const results = [];
    
    for (const item of inputData) {
      try {
        // Simple HTTP request implementation
        // In a real implementation, you'd use axios or similar
        const response = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...headers,
          },
          body: method !== 'GET' ? JSON.stringify(body || item) : undefined,
        });

        const responseData = await response.json();
        results.push({
          ...item,
          http: {
            statusCode: response.status,
            body: responseData,
            headers: Object.fromEntries(response.headers.entries()),
          },
        });
      } catch (error: any) {
        results.push({
          ...item,
          error: error?.message || 'Unknown error',
        });
      }
    }

    return results;
  }

  private async executeSetNode(node: any, inputData: any[]): Promise<any[]> {
    const { values = {} } = node.parameters;
    
    return inputData.map(item => ({
      ...item,
      ...values,
    }));
  }

  private async executeCodeNode(node: any, inputData: any[]): Promise<any[]> {
    const { code, language = 'javascript' } = node.parameters;
    
    if (!code) {
      throw new Error('Code is required for Code node');
    }

    if (language !== 'javascript') {
      throw new Error('Only JavaScript is supported in this implementation');
    }

    const results = [];
    
    for (const item of inputData) {
      try {
        // Simple JavaScript execution
        // In a real implementation, you'd use a secure sandbox
        const func = new Function('$json', '$item', code);
        const result = func(item, item);
        
        results.push({
          ...item,
          result: result,
        });
      } catch (error: any) {
        results.push({
          ...item,
          error: error?.message || 'Unknown error',
        });
      }
    }

    return results;
  }

  private async executeIfNode(node: any, inputData: any[]): Promise<any[]> {
    const { condition } = node.parameters;
    
    if (!condition) {
      throw new Error('Condition is required for IF node');
    }

    const results = [];
    
    for (const item of inputData) {
      try {
        // Simple condition evaluation
        // In a real implementation, you'd use a proper expression parser
        const func = new Function('$json', 'return ' + condition);
        const conditionResult = func(item);
        
        if (conditionResult) {
          results.push(item);
        }
      } catch (error: any) {
        // If condition evaluation fails, don't include the item
        logger.warn(`Condition evaluation failed for item: ${error?.message || 'Unknown error'}`);
      }
    }

    return results;
  }

  private getNodeExecutionOrder(nodes: any[]): string[] {
    return nodes.map(node => node.id);
  }

  private async updateExecution(executionId: string, updates: any): Promise<void> {
    await this.executionRepository.update(executionId, updates);
    
    // Update Redis status
    if (updates.status) {
      const execution = await this.executionRepository.findOne({ where: { id: executionId } });
      if (execution) {
        await redisService.setWorkflowStatus(execution.workflowId, executionId, updates.status);
      }
    }
  }

  private async handleExecutionFailure(executionId: string, error: any): Promise<void> {
    await this.updateExecution(executionId, {
      status: ExecutionStatus.ERROR,
      stoppedAt: new Date(),
      executionError: {
        message: error.message,
        stack: error.stack,
        timestamp: new Date(),
      },
    });
  }

  async getExecution(executionId: string, userId: string): Promise<WorkflowExecution | null> {
    return this.executionRepository.findOne({
      where: { id: executionId, userId },
      relations: ['workflow'],
    });
  }

  async getExecutions(userId: string, workflowId?: string): Promise<WorkflowExecution[]> {
    const where: any = { userId };
    if (workflowId) {
      where.workflowId = workflowId;
    }

    return this.executionRepository.find({
      where,
      relations: ['workflow'],
      order: { startedAt: 'DESC' },
      take: 100, // Limit to latest 100 executions
    });
  }

  async cancelExecution(executionId: string, userId: string): Promise<void> {
    const execution = await this.executionRepository.findOne({
      where: { id: executionId, userId },
    });

    if (!execution) {
      throw new NotFoundError('Execution not found');
    }

    if (execution.status !== ExecutionStatus.RUNNING) {
      throw new OperationalError('Can only cancel running executions', 400);
    }

    await this.updateExecution(executionId, {
      status: ExecutionStatus.CANCELED,
      stoppedAt: new Date(),
    });
  }
}

// Export will be created after database is initialized
export let workflowExecutionService: WorkflowExecutionService;

export function initializeWorkflowExecutionService() {
  workflowExecutionService = new WorkflowExecutionService();
  return workflowExecutionService;
}