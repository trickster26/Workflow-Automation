import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source.js';
import { ConditionalLogic } from '../entities/ConditionalLogic.js';
import { logger } from '../config/logger.js';

export interface CreateConditionalLogicData {
  name: string;
  description?: string;
  logicType: 'if-then-else' | 'switch' | 'loop' | 'filter' | 'router' | 'merger' | 'splitter';
  configuration: Record<string, any>;
  conditions: Array<{
    id: string;
    type: 'if' | 'elseif' | 'else' | 'case' | 'default';
    condition?: {
      field: string;
      operator: string;
      value: any;
      dataType?: string;
    };
    actions: Array<{
      type: string;
      target?: string;
      parameters?: any;
    }>;
    priority?: number;
  }>;
  inputSchema?: Record<string, any>;
  outputSchema?: Record<string, any>;
  testCases?: Array<{
    input: any;
    expectedOutputs: Record<string, any>;
    description?: string;
  }>;
  isTemplate?: boolean;
  category?: string;
  tags?: string[];
  enableLogging?: boolean;
  enableMetrics?: boolean;
  executionTimeout?: number;
  maxIterations?: number;
  allowParallelExecution?: boolean;
  maxParallelBranches?: number;
  metadata?: Record<string, any>;
}

export interface UpdateConditionalLogicData extends Partial<CreateConditionalLogicData> {
  status?: 'draft' | 'published' | 'deprecated';
  isActive?: boolean;
}

export interface ConditionalExecutionResult {
  success: boolean;
  results: Record<string, any>;
  executedBranch?: string;
  executedBranches?: string[];
  executionPath: string[];
  executionTime: number;
  iterationsCompleted?: number;
  error?: string;
  logs?: string[];
  metrics?: Record<string, any>;
}

export interface ConditionalTestResult {
  passed: boolean;
  results: Array<{
    testCase: any;
    passed: boolean;
    actualOutputs?: Record<string, any>;
    expectedOutputs?: Record<string, any>;
    error?: string;
  }>;
  summary: {
    total: number;
    passed: number;
    failed: number;
    passRate: number;
  };
}

class ConditionalLogicService {
  private repository?: Repository<ConditionalLogic>;

  private getRepository(): Repository<ConditionalLogic> {
    if (!this.repository) {
      this.repository = AppDataSource.getRepository(ConditionalLogic);
    }
    return this.repository;
  }

  async getUserConditionalLogics(userId: number): Promise<ConditionalLogic[]> {
    return this.getRepository().find({
      where: { userId },
      order: { createdAt: 'DESC' }
    });
  }

  async getConditionalLogic(id: number, userId: number): Promise<ConditionalLogic> {
    const logic = await this.getRepository().findOne({
      where: { id, userId }
    });

    if (!logic) {
      throw new Error('Conditional logic not found');
    }

    return logic;
  }

  async createConditionalLogic(userId: number, data: CreateConditionalLogicData): Promise<ConditionalLogic> {
    // Validate configuration based on logic type
    this.validateLogicConfiguration(data.logicType, data.configuration, data.conditions);

    const logic = this.getRepository().create({
      userId,
      ...data,
      status: 'draft',
      isActive: true,
      version: 1,
      branchStatistics: {}
    });

    const savedLogic = await this.getRepository().save(logic);
    logger.info(`Conditional logic created: ${savedLogic.name}`);
    return savedLogic;
  }

  async updateConditionalLogic(id: number, userId: number, data: UpdateConditionalLogicData): Promise<ConditionalLogic> {
    const logic = await this.getConditionalLogic(id, userId);

    // Validate configuration if provided
    if (data.configuration && data.conditions && data.logicType) {
      this.validateLogicConfiguration(data.logicType, data.configuration, data.conditions);
    }

    // Increment version on significant changes
    if (data.configuration || data.conditions) {
      logic.version++;
    }

    Object.assign(logic, data);
    const updatedLogic = await this.getRepository().save(logic);

    logger.info(`Conditional logic updated: ${updatedLogic.name}`);
    return updatedLogic;
  }

  async deleteConditionalLogic(id: number, userId: number): Promise<void> {
    const logic = await this.getConditionalLogic(id, userId);
    await this.getRepository().remove(logic);
    logger.info(`Conditional logic deleted: ${logic.name}`);
  }

  async executeConditionalLogic(id: number, userId: number, inputData: any): Promise<ConditionalExecutionResult> {
    const startTime = Date.now();
    const logic = await this.getConditionalLogic(id, userId);

    try {
      const result = await Promise.race([
        this.performLogicExecution(logic, inputData),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Execution timeout')), logic.executionTimeout)
        )
      ]);

      const executionTime = Date.now() - startTime;
      await this.updateLogicStats(logic, true, executionTime, result.executedBranches || [result.executedBranch].filter(Boolean));

      return {
        ...result,
        success: true,
        executionTime
      };

    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      await this.updateLogicStats(logic, false, executionTime, [], errorMessage);

      return {
        success: false,
        results: {},
        executionPath: [],
        executionTime,
        error: errorMessage
      };
    }
  }

  async testConditionalLogic(id: number, userId: number): Promise<ConditionalTestResult> {
    const logic = await this.getConditionalLogic(id, userId);

    if (!logic.testCases || logic.testCases.length === 0) {
      throw new Error('No test cases defined for this conditional logic');
    }

    const results = [];
    let passed = 0;

    for (const testCase of logic.testCases) {
      try {
        const result = await this.performLogicExecution(logic, testCase.input);
        const testPassed = this.validateTestOutput(result.results, testCase.expectedOutputs);
        
        results.push({
          testCase,
          passed: testPassed,
          actualOutputs: result.results,
          expectedOutputs: testCase.expectedOutputs
        });

        if (testPassed) passed++;
      } catch (error) {
        results.push({
          testCase,
          passed: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    const total = logic.testCases.length;
    return {
      passed: passed === total,
      results,
      summary: {
        total,
        passed,
        failed: total - passed,
        passRate: (passed / total) * 100
      }
    };
  }

  async duplicateConditionalLogic(id: number, userId: number, newName?: string): Promise<ConditionalLogic> {
    const original = await this.getConditionalLogic(id, userId);
    
    const duplicateData: CreateConditionalLogicData = {
      name: newName || `${original.name} (Copy)`,
      description: original.description,
      logicType: original.logicType as any,
      configuration: JSON.parse(JSON.stringify(original.configuration)),
      conditions: JSON.parse(JSON.stringify(original.conditions)),
      inputSchema: original.inputSchema ? JSON.parse(JSON.stringify(original.inputSchema)) : undefined,
      outputSchema: original.outputSchema ? JSON.parse(JSON.stringify(original.outputSchema)) : undefined,
      testCases: original.testCases ? JSON.parse(JSON.stringify(original.testCases)) : undefined,
      category: original.category,
      tags: original.tags ? [...original.tags] : undefined,
      enableLogging: original.enableLogging,
      enableMetrics: original.enableMetrics,
      executionTimeout: original.executionTimeout,
      maxIterations: original.maxIterations,
      allowParallelExecution: original.allowParallelExecution,
      maxParallelBranches: original.maxParallelBranches,
      metadata: original.metadata ? JSON.parse(JSON.stringify(original.metadata)) : undefined
    };

    return this.createConditionalLogic(userId, duplicateData);
  }

  async getLogicTemplates(): Promise<ConditionalLogic[]> {
    return this.getRepository().find({
      where: { isTemplate: true, status: 'published' },
      order: { executionCount: 'DESC' }
    });
  }

  async getLogicStats(userId: number): Promise<any> {
    const logics = await this.getRepository().find({ where: { userId } });

    const totalLogics = logics.length;
    const activeLogics = logics.filter(l => l.isActive).length;
    const totalExecutions = logics.reduce((sum, l) => sum + l.executionCount, 0);
    const successfulExecutions = logics.reduce((sum, l) => sum + l.successCount, 0);
    const failedExecutions = logics.reduce((sum, l) => sum + l.errorCount, 0);

    const byType = logics.reduce((acc, l) => {
      acc[l.logicType] = (acc[l.logicType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const averageExecutionTime = totalExecutions > 0 ? 
      logics.reduce((sum, l) => sum + Number(l.totalExecutionTime), 0) / totalExecutions : 0;

    return {
      totalLogics,
      activeLogics,
      totalExecutions,
      successfulExecutions,
      failedExecutions,
      successRate: totalExecutions > 0 ? (successfulExecutions / totalExecutions) * 100 : 0,
      averageExecutionTime: Math.round(averageExecutionTime),
      byType,
      mostUsed: logics
        .filter(l => l.executionCount > 0)
        .sort((a, b) => b.executionCount - a.executionCount)
        .slice(0, 5)
        .map(l => ({ 
          name: l.name, 
          executionCount: l.executionCount, 
          successRate: l.executionCount > 0 ? (l.successCount / l.executionCount) * 100 : 0,
          type: l.logicType
        }))
    };
  }

  private async performLogicExecution(logic: ConditionalLogic, inputData: any): Promise<Omit<ConditionalExecutionResult, 'success' | 'executionTime'>> {
    const logs: string[] = [];
    const metrics: Record<string, any> = {};
    const executionPath: string[] = [];

    if (logic.enableLogging) {
      logs.push(`Starting execution of ${logic.logicType} logic: ${logic.name}`);
    }

    switch (logic.logicType) {
      case 'if-then-else':
        return this.executeIfThenElse(logic, inputData, logs, executionPath);
      case 'switch':
        return this.executeSwitch(logic, inputData, logs, executionPath);
      case 'loop':
        return this.executeLoop(logic, inputData, logs, executionPath);
      case 'filter':
        return this.executeFilter(logic, inputData, logs, executionPath);
      case 'router':
        return this.executeRouter(logic, inputData, logs, executionPath);
      case 'merger':
        return this.executeMerger(logic, inputData, logs, executionPath);
      case 'splitter':
        return this.executeSplitter(logic, inputData, logs, executionPath);
      default:
        throw new Error(`Unsupported logic type: ${logic.logicType}`);
    }
  }

  private executeIfThenElse(
    logic: ConditionalLogic, 
    inputData: any, 
    logs: string[], 
    executionPath: string[]
  ): Omit<ConditionalExecutionResult, 'success' | 'executionTime'> {
    for (const condition of logic.conditions) {
      executionPath.push(condition.id);
      
      if (condition.type === 'if' || condition.type === 'elseif') {
        if (condition.condition && this.evaluateCondition(inputData, condition.condition)) {
          if (logic.enableLogging) {
            logs.push(`Condition ${condition.id} evaluated to true`);
          }
          
          const result = this.executeActions(condition.actions, inputData);
          return {
            results: result,
            executedBranch: condition.id,
            executionPath,
            logs: logic.enableLogging ? logs : undefined
          };
        }
      } else if (condition.type === 'else') {
        if (logic.enableLogging) {
          logs.push(`Executing else branch: ${condition.id}`);
        }
        
        const result = this.executeActions(condition.actions, inputData);
        return {
          results: result,
          executedBranch: condition.id,
          executionPath,
          logs: logic.enableLogging ? logs : undefined
        };
      }
    }

    return {
      results: inputData,
      executionPath,
      logs: logic.enableLogging ? logs : undefined
    };
  }

  private executeSwitch(
    logic: ConditionalLogic, 
    inputData: any, 
    logs: string[], 
    executionPath: string[]
  ): Omit<ConditionalExecutionResult, 'success' | 'executionTime'> {
    const switchField = logic.configuration.switchField;
    const switchValue = this.getNestedValue(inputData, switchField);

    for (const condition of logic.conditions) {
      executionPath.push(condition.id);
      
      if (condition.type === 'case') {
        if (condition.condition && this.matchesCaseValue(switchValue, condition.condition.value)) {
          if (logic.enableLogging) {
            logs.push(`Switch case ${condition.id} matched value: ${switchValue}`);
          }
          
          const result = this.executeActions(condition.actions, inputData);
          return {
            results: result,
            executedBranch: condition.id,
            executionPath,
            logs: logic.enableLogging ? logs : undefined
          };
        }
      } else if (condition.type === 'default') {
        if (logic.enableLogging) {
          logs.push(`Executing default case: ${condition.id}`);
        }
        
        const result = this.executeActions(condition.actions, inputData);
        return {
          results: result,
          executedBranch: condition.id,
          executionPath,
          logs: logic.enableLogging ? logs : undefined
        };
      }
    }

    return {
      results: inputData,
      executionPath,
      logs: logic.enableLogging ? logs : undefined
    };
  }

  private executeLoop(
    logic: ConditionalLogic, 
    inputData: any, 
    logs: string[], 
    executionPath: string[]
  ): Omit<ConditionalExecutionResult, 'success' | 'executionTime'> {
    const { loopType, arrayField, condition } = logic.configuration;
    let currentData = inputData;
    let iterations = 0;
    const maxIterations = logic.maxIterations;

    if (loopType === 'forEach' && arrayField) {
      const array = this.getNestedValue(inputData, arrayField);
      if (!Array.isArray(array)) {
        throw new Error(`Field ${arrayField} is not an array`);
      }

      const results = [];
      for (const item of array) {
        if (iterations >= maxIterations) break;
        
        executionPath.push(`iteration_${iterations}`);
        const itemResult = this.executeActions(logic.conditions[0]?.actions || [], { ...currentData, item, index: iterations });
        results.push(itemResult);
        iterations++;
      }

      return {
        results: { originalData: inputData, loopResults: results },
        executionPath,
        iterationsCompleted: iterations,
        logs: logic.enableLogging ? logs : undefined
      };
    } else if (loopType === 'while' && condition) {
      while (this.evaluateCondition(currentData, condition) && iterations < maxIterations) {
        executionPath.push(`iteration_${iterations}`);
        currentData = this.executeActions(logic.conditions[0]?.actions || [], currentData);
        iterations++;
        
        if (logic.enableLogging) {
          logs.push(`Completed iteration ${iterations}`);
        }
      }

      return {
        results: currentData,
        executionPath,
        iterationsCompleted: iterations,
        logs: logic.enableLogging ? logs : undefined
      };
    }

    throw new Error(`Unsupported loop type: ${loopType}`);
  }

  private executeFilter(
    logic: ConditionalLogic, 
    inputData: any, 
    logs: string[], 
    executionPath: string[]
  ): Omit<ConditionalExecutionResult, 'success' | 'executionTime'> {
    const { arrayField, condition } = logic.configuration;
    const array = this.getNestedValue(inputData, arrayField);
    
    if (!Array.isArray(array)) {
      throw new Error(`Field ${arrayField} is not an array`);
    }

    executionPath.push('filter_operation');
    const filtered = array.filter(item => this.evaluateCondition(item, condition));
    
    if (logic.enableLogging) {
      logs.push(`Filtered ${array.length} items down to ${filtered.length}`);
    }

    return {
      results: { ...inputData, [arrayField]: filtered, originalCount: array.length, filteredCount: filtered.length },
      executionPath,
      logs: logic.enableLogging ? logs : undefined
    };
  }

  private executeRouter(
    logic: ConditionalLogic, 
    inputData: any, 
    logs: string[], 
    executionPath: string[]
  ): Omit<ConditionalExecutionResult, 'success' | 'executionTime'> {
    const executedBranches: string[] = [];
    const results: Record<string, any> = {};

    for (const condition of logic.conditions) {
      executionPath.push(condition.id);
      
      if (condition.condition && this.evaluateCondition(inputData, condition.condition)) {
        executedBranches.push(condition.id);
        results[condition.id] = this.executeActions(condition.actions, inputData);
        
        if (logic.enableLogging) {
          logs.push(`Router executed branch: ${condition.id}`);
        }

        if (!logic.allowParallelExecution) {
          break; // Execute only first matching branch
        }
      }
    }

    return {
      results,
      executedBranches,
      executionPath,
      logs: logic.enableLogging ? logs : undefined
    };
  }

  private executeMerger(
    logic: ConditionalLogic, 
    inputData: any, 
    logs: string[], 
    executionPath: string[]
  ): Omit<ConditionalExecutionResult, 'success' | 'executionTime'> {
    const { mergeStrategy, inputFields } = logic.configuration;
    executionPath.push('merge_operation');

    let result: any;
    
    switch (mergeStrategy) {
      case 'deep':
        result = this.deepMerge(...inputFields.map((field: string) => this.getNestedValue(inputData, field)));
        break;
      case 'shallow':
        result = Object.assign({}, ...inputFields.map((field: string) => this.getNestedValue(inputData, field)));
        break;
      case 'concat':
        result = inputFields.reduce((acc: any[], field: string) => {
          const value = this.getNestedValue(inputData, field);
          return Array.isArray(value) ? acc.concat(value) : acc;
        }, []);
        break;
      default:
        result = inputFields.map((field: string) => this.getNestedValue(inputData, field));
    }

    if (logic.enableLogging) {
      logs.push(`Merged ${inputFields.length} inputs using ${mergeStrategy} strategy`);
    }

    return {
      results: { originalData: inputData, mergedResult: result },
      executionPath,
      logs: logic.enableLogging ? logs : undefined
    };
  }

  private executeSplitter(
    logic: ConditionalLogic, 
    inputData: any, 
    logs: string[], 
    executionPath: string[]
  ): Omit<ConditionalExecutionResult, 'success' | 'executionTime'> {
    const { splitField, splitStrategy, outputPaths } = logic.configuration;
    const valueToSplit = this.getNestedValue(inputData, splitField);
    executionPath.push('split_operation');

    let splits: any[];

    switch (splitStrategy) {
      case 'array':
        splits = Array.isArray(valueToSplit) ? valueToSplit : [valueToSplit];
        break;
      case 'string':
        splits = typeof valueToSplit === 'string' ? valueToSplit.split(logic.configuration.delimiter || ',') : [valueToSplit];
        break;
      case 'object':
        splits = typeof valueToSplit === 'object' ? Object.entries(valueToSplit).map(([key, value]) => ({ key, value })) : [valueToSplit];
        break;
      default:
        splits = [valueToSplit];
    }

    const results: Record<string, any> = {};
    outputPaths.forEach((path: string, index: number) => {
      if (splits[index] !== undefined) {
        results[path] = { ...inputData, splitValue: splits[index], splitIndex: index };
      }
    });

    if (logic.enableLogging) {
      logs.push(`Split ${splitField} into ${splits.length} parts using ${splitStrategy} strategy`);
    }

    return {
      results,
      executedBranches: Object.keys(results),
      executionPath,
      logs: logic.enableLogging ? logs : undefined
    };
  }

  private evaluateCondition(data: any, condition: any): boolean {
    const { field, operator, value, dataType } = condition;
    let fieldValue = field ? this.getNestedValue(data, field) : data;

    // Type conversion if specified
    if (dataType) {
      fieldValue = this.convertType(fieldValue, dataType);
    }

    switch (operator) {
      case 'equals':
        return fieldValue === value;
      case 'notEquals':
        return fieldValue !== value;
      case 'contains':
        return String(fieldValue).includes(value);
      case 'notContains':
        return !String(fieldValue).includes(value);
      case 'startsWith':
        return String(fieldValue).startsWith(value);
      case 'endsWith':
        return String(fieldValue).endsWith(value);
      case 'greaterThan':
        return Number(fieldValue) > Number(value);
      case 'lessThan':
        return Number(fieldValue) < Number(value);
      case 'greaterThanOrEqual':
        return Number(fieldValue) >= Number(value);
      case 'lessThanOrEqual':
        return Number(fieldValue) <= Number(value);
      case 'in':
        return Array.isArray(value) && value.includes(fieldValue);
      case 'notIn':
        return Array.isArray(value) && !value.includes(fieldValue);
      case 'exists':
        return fieldValue !== undefined && fieldValue !== null;
      case 'notExists':
        return fieldValue === undefined || fieldValue === null;
      case 'isEmpty':
        return !fieldValue || (Array.isArray(fieldValue) && fieldValue.length === 0) || (typeof fieldValue === 'object' && Object.keys(fieldValue).length === 0);
      case 'isNotEmpty':
        return Boolean(fieldValue) && !(Array.isArray(fieldValue) && fieldValue.length === 0) && !(typeof fieldValue === 'object' && Object.keys(fieldValue).length === 0);
      case 'regex':
        return new RegExp(value).test(String(fieldValue));
      case 'between':
        return Array.isArray(value) && Number(fieldValue) >= Number(value[0]) && Number(fieldValue) <= Number(value[1]);
      default:
        return false;
    }
  }

  private executeActions(actions: any[], data: any): any {
    let result = { ...data };
    
    for (const action of actions) {
      switch (action.type) {
        case 'set':
          this.setNestedValue(result, action.target, action.parameters.value);
          break;
        case 'delete':
          this.deleteNestedValue(result, action.target);
          break;
        case 'transform':
          const currentValue = this.getNestedValue(result, action.target);
          const transformed = this.applyTransformation(currentValue, action.parameters);
          this.setNestedValue(result, action.target, transformed);
          break;
        case 'return':
          return action.parameters.value || result;
        default:
          // Custom action handling can be added here
          break;
      }
    }
    
    return result;
  }

  private validateLogicConfiguration(type: string, config: any, conditions: any[]): void {
    const requiredFields: Record<string, string[]> = {
      'if-then-else': [],
      'switch': ['switchField'],
      'loop': ['loopType'],
      'filter': ['arrayField', 'condition'],
      'router': [],
      'merger': ['mergeStrategy', 'inputFields'],
      'splitter': ['splitField', 'splitStrategy', 'outputPaths']
    };

    const required = requiredFields[type];
    if (required) {
      for (const field of required) {
        if (!(field in config)) {
          throw new Error(`Missing required field '${field}' for ${type} logic`);
        }
      }
    }

    if (conditions.length === 0) {
      throw new Error('At least one condition must be defined');
    }
  }

  private async updateLogicStats(
    logic: ConditionalLogic,
    success: boolean,
    executionTime: number,
    executedBranches: string[],
    error?: string
  ): Promise<void> {
    logic.executionCount++;
    logic.totalExecutionTime = Number(logic.totalExecutionTime) + executionTime;
    logic.averageExecutionTime = Number(logic.totalExecutionTime) / logic.executionCount;
    logic.lastExecutedAt = new Date();

    if (success) {
      logic.successCount++;
      logic.lastError = null;
    } else {
      logic.errorCount++;
      logic.lastError = error || null;
    }

    // Update branch statistics
    if (!logic.branchStatistics) {
      logic.branchStatistics = {};
    }

    for (const branch of executedBranches) {
      if (!logic.branchStatistics[branch]) {
        logic.branchStatistics[branch] = {
          executionCount: 0,
          successCount: 0,
          errorCount: 0,
          averageExecutionTime: 0
        };
      }

      const branchStats = logic.branchStatistics[branch];
      branchStats.executionCount++;
      
      if (success) {
        branchStats.successCount++;
      } else {
        branchStats.errorCount++;
      }
      
      const totalBranchTime = branchStats.averageExecutionTime * (branchStats.executionCount - 1) + executionTime;
      branchStats.averageExecutionTime = Math.round(totalBranchTime / branchStats.executionCount);
    }

    await this.getRepository().save(logic);
  }

  // Helper methods
  private validateTestOutput(actual: any, expected: any): boolean {
    return JSON.stringify(actual) === JSON.stringify(expected);
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private setNestedValue(obj: any, path: string, value: any): void {
    const keys = path.split('.');
    const lastKey = keys.pop()!;
    const target = keys.reduce((current, key) => {
      if (!current[key]) current[key] = {};
      return current[key];
    }, obj);
    target[lastKey] = value;
  }

  private deleteNestedValue(obj: any, path: string): void {
    const keys = path.split('.');
    const lastKey = keys.pop()!;
    const target = keys.reduce((current, key) => current?.[key], obj);
    if (target) {
      delete target[lastKey];
    }
  }

  private matchesCaseValue(switchValue: any, caseValue: any): boolean {
    if (Array.isArray(caseValue)) {
      return caseValue.includes(switchValue);
    }
    return switchValue === caseValue;
  }

  private convertType(value: any, type: string): any {
    switch (type) {
      case 'string':
        return String(value);
      case 'number':
        return Number(value);
      case 'boolean':
        return Boolean(value);
      case 'date':
        return new Date(value);
      default:
        return value;
    }
  }

  private applyTransformation(value: any, transform: any): any {
    switch (transform.type) {
      case 'uppercase':
        return String(value).toUpperCase();
      case 'lowercase':
        return String(value).toLowerCase();
      case 'multiply':
        return Number(value) * Number(transform.factor);
      case 'add':
        return Number(value) + Number(transform.amount);
      default:
        return value;
    }
  }

  private deepMerge(...objects: any[]): any {
    const isObject = (obj: any) => obj && typeof obj === 'object' && !Array.isArray(obj);
    
    return objects.reduce((prev, obj) => {
      if (!isObject(obj)) return prev;
      
      Object.keys(obj).forEach(key => {
        if (isObject(obj[key]) && isObject(prev[key])) {
          prev[key] = this.deepMerge(prev[key], obj[key]);
        } else {
          prev[key] = obj[key];
        }
      });
      
      return prev;
    }, {});
  }
}

export const conditionalLogicService = new ConditionalLogicService();