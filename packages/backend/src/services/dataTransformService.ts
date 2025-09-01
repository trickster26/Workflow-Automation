import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source.js';
import { DataTransform } from '../entities/DataTransform.js';
import { logger } from '../config/logger.js';
import * as vm from 'vm';
import * as jsonpath from 'jsonpath';
import * as jmespath from 'jmespath';
import NodeCache from 'node-cache';

export interface CreateDataTransformData {
  name: string;
  description?: string;
  transformType: 'json' | 'array' | 'string' | 'math' | 'date' | 'conditional' | 'mapping' | 'validation';
  configuration: Record<string, any>;
  inputSchema?: Record<string, any>;
  outputSchema?: Record<string, any>;
  sampleInput?: any;
  sampleOutput?: any;
  code?: string;
  codeLanguage?: string;
  testCases?: Array<{ input: any; expectedOutput: any; description?: string; }>;
  isTemplate?: boolean;
  category?: string;
  tags?: string[];
  enableCaching?: boolean;
  cacheTimeout?: number;
  executionTimeout?: number;
  enableValidation?: boolean;
  enableLogging?: boolean;
  metadata?: Record<string, any>;
}

export interface UpdateDataTransformData extends Partial<CreateDataTransformData> {
  status?: 'draft' | 'published' | 'deprecated';
  isActive?: boolean;
}

export interface TransformExecutionResult {
  success: boolean;
  result?: any;
  error?: string;
  executionTime: number;
  fromCache?: boolean;
  validationErrors?: string[];
}

export interface TransformTestResult {
  passed: boolean;
  results: Array<{
    testCase: any;
    passed: boolean;
    actualOutput?: any;
    error?: string;
  }>;
  summary: {
    total: number;
    passed: number;
    failed: number;
    passRate: number;
  };
}

class DataTransformService {
  private repository?: Repository<DataTransform>;
  private cache: NodeCache;

  constructor() {
    this.cache = new NodeCache({ stdTTL: 300, checkperiod: 60 });
  }

  private getRepository(): Repository<DataTransform> {
    if (!this.repository) {
      this.repository = AppDataSource.getRepository(DataTransform);
    }
    return this.repository;
  }

  async getUserDataTransforms(userId: number): Promise<DataTransform[]> {
    return this.getRepository().find({
      where: { userId },
      order: { createdAt: 'DESC' }
    });
  }

  async getDataTransform(id: number, userId: number): Promise<DataTransform> {
    const transform = await this.getRepository().findOne({
      where: { id, userId }
    });

    if (!transform) {
      throw new Error('Data transform not found');
    }

    return transform;
  }

  async createDataTransform(userId: number, data: CreateDataTransformData): Promise<DataTransform> {
    // Validate configuration based on transform type
    this.validateTransformConfiguration(data.transformType, data.configuration);

    const transform = this.getRepository().create({
      userId,
      ...data,
      status: 'draft',
      isActive: true,
      version: 1
    });

    const savedTransform = await this.getRepository().save(transform);
    logger.info(`Data transform created: ${savedTransform.name}`);
    return savedTransform;
  }

  async updateDataTransform(id: number, userId: number, data: UpdateDataTransformData): Promise<DataTransform> {
    const transform = await this.getDataTransform(id, userId);

    // Validate configuration if provided
    if (data.configuration && data.transformType) {
      this.validateTransformConfiguration(data.transformType, data.configuration);
    }

    // Increment version on significant changes
    if (data.configuration || data.code) {
      transform.version++;
    }

    Object.assign(transform, data);
    const updatedTransform = await this.getRepository().save(transform);

    logger.info(`Data transform updated: ${updatedTransform.name}`);
    return updatedTransform;
  }

  async deleteDataTransform(id: number, userId: number): Promise<void> {
    const transform = await this.getDataTransform(id, userId);
    await this.getRepository().remove(transform);
    
    // Clear cache entries for this transform
    const cacheKeys = this.cache.keys().filter(key => key.startsWith(`transform_${id}_`));
    this.cache.del(cacheKeys);
    
    logger.info(`Data transform deleted: ${transform.name}`);
  }

  async executeTransform(id: number, userId: number, inputData: any): Promise<TransformExecutionResult> {
    const startTime = Date.now();
    const transform = await this.getDataTransform(id, userId);

    try {
      // Check cache if enabled
      if (transform.enableCaching) {
        const cacheKey = `transform_${id}_${this.hashInput(inputData)}`;
        const cached = this.cache.get(cacheKey);
        if (cached) {
          return {
            success: true,
            result: cached,
            executionTime: Date.now() - startTime,
            fromCache: true
          };
        }
      }

      // Validate input if enabled
      let validationErrors: string[] = [];
      if (transform.enableValidation && transform.inputSchema) {
        validationErrors = this.validateInput(inputData, transform.inputSchema);
        if (validationErrors.length > 0) {
          return {
            success: false,
            error: 'Input validation failed',
            executionTime: Date.now() - startTime,
            validationErrors
          };
        }
      }

      // Execute transformation with timeout
      const result = await Promise.race([
        this.performTransformation(transform, inputData),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Transformation timeout')), transform.executionTimeout)
        )
      ]);

      const executionTime = Date.now() - startTime;

      // Cache result if enabled
      if (transform.enableCaching && result !== undefined) {
        const cacheKey = `transform_${id}_${this.hashInput(inputData)}`;
        this.cache.set(cacheKey, result, Math.floor(transform.cacheTimeout / 1000));
      }

      // Update statistics
      await this.updateTransformStats(transform, true, executionTime);

      return {
        success: true,
        result,
        executionTime
      };

    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      await this.updateTransformStats(transform, false, executionTime, errorMessage);

      return {
        success: false,
        error: errorMessage,
        executionTime
      };
    }
  }

  async testDataTransform(id: number, userId: number): Promise<TransformTestResult> {
    const transform = await this.getDataTransform(id, userId);

    if (!transform.testCases || transform.testCases.length === 0) {
      throw new Error('No test cases defined for this transform');
    }

    const results = [];
    let passed = 0;

    for (const testCase of transform.testCases) {
      try {
        const result = await this.performTransformation(transform, testCase.input);
        const testPassed = this.deepEquals(result, testCase.expectedOutput);
        
        results.push({
          testCase,
          passed: testPassed,
          actualOutput: result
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

    const total = transform.testCases.length;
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

  async duplicateDataTransform(id: number, userId: number, newName?: string): Promise<DataTransform> {
    const original = await this.getDataTransform(id, userId);
    
    const duplicateData: CreateDataTransformData = {
      name: newName || `${original.name} (Copy)`,
      description: original.description,
      transformType: original.transformType as any,
      configuration: JSON.parse(JSON.stringify(original.configuration)),
      inputSchema: original.inputSchema ? JSON.parse(JSON.stringify(original.inputSchema)) : undefined,
      outputSchema: original.outputSchema ? JSON.parse(JSON.stringify(original.outputSchema)) : undefined,
      sampleInput: original.sampleInput,
      sampleOutput: original.sampleOutput,
      code: original.code,
      codeLanguage: original.codeLanguage,
      testCases: original.testCases ? JSON.parse(JSON.stringify(original.testCases)) : undefined,
      category: original.category,
      tags: original.tags ? [...original.tags] : undefined,
      enableCaching: original.enableCaching,
      cacheTimeout: original.cacheTimeout,
      executionTimeout: original.executionTimeout,
      enableValidation: original.enableValidation,
      enableLogging: original.enableLogging,
      metadata: original.metadata ? JSON.parse(JSON.stringify(original.metadata)) : undefined
    };

    return this.createDataTransform(userId, duplicateData);
  }

  async getTransformTemplates(): Promise<DataTransform[]> {
    return this.getRepository().find({
      where: { isTemplate: true, status: 'published' },
      order: { usageCount: 'DESC' }
    });
  }

  async getTransformStats(userId: number): Promise<any> {
    const transforms = await this.getRepository().find({ where: { userId } });

    const totalTransforms = transforms.length;
    const activeTransforms = transforms.filter(t => t.isActive).length;
    const totalExecutions = transforms.reduce((sum, t) => sum + t.usageCount, 0);
    const successfulExecutions = transforms.reduce((sum, t) => sum + t.successCount, 0);
    const failedExecutions = transforms.reduce((sum, t) => sum + t.errorCount, 0);

    const byType = transforms.reduce((acc, t) => {
      acc[t.transformType] = (acc[t.transformType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const averageExecutionTime = totalExecutions > 0 ? 
      transforms.reduce((sum, t) => sum + Number(t.totalExecutionTime), 0) / totalExecutions : 0;

    return {
      totalTransforms,
      activeTransforms,
      totalExecutions,
      successfulExecutions,
      failedExecutions,
      successRate: totalExecutions > 0 ? (successfulExecutions / totalExecutions) * 100 : 0,
      averageExecutionTime: Math.round(averageExecutionTime),
      byType,
      mostUsed: transforms
        .filter(t => t.usageCount > 0)
        .sort((a, b) => b.usageCount - a.usageCount)
        .slice(0, 5)
        .map(t => ({ name: t.name, usageCount: t.usageCount, successRate: t.usageCount > 0 ? (t.successCount / t.usageCount) * 100 : 0 }))
    };
  }

  private async performTransformation(transform: DataTransform, inputData: any): Promise<any> {
    switch (transform.transformType) {
      case 'json':
        return this.performJsonTransformation(transform.configuration, inputData);
      case 'array':
        return this.performArrayTransformation(transform.configuration, inputData);
      case 'string':
        return this.performStringTransformation(transform.configuration, inputData);
      case 'math':
        return this.performMathTransformation(transform.configuration, inputData);
      case 'date':
        return this.performDateTransformation(transform.configuration, inputData);
      case 'conditional':
        return this.performConditionalTransformation(transform.configuration, inputData);
      case 'mapping':
        return this.performMappingTransformation(transform.configuration, inputData);
      case 'validation':
        return this.performValidationTransformation(transform.configuration, inputData);
      default:
        if (transform.code) {
          return this.executeCustomCode(transform, inputData);
        }
        throw new Error(`Unsupported transform type: ${transform.transformType}`);
    }
  }

  private performJsonTransformation(config: any, data: any): any {
    const { operation, path, value, query } = config;

    switch (operation) {
      case 'extract':
        return jsonpath.query(data, path || query);
      case 'set':
        const result = JSON.parse(JSON.stringify(data));
        jsonpath.value(result, path, value);
        return result;
      case 'delete':
        const deleteResult = JSON.parse(JSON.stringify(data));
        jsonpath.value(deleteResult, path, undefined);
        return deleteResult;
      case 'flatten':
        return this.flattenObject(data, config.separator || '.');
      case 'unflatten':
        return this.unflattenObject(data, config.separator || '.');
      case 'merge':
        return { ...data, ...value };
      case 'filter':
        if (Array.isArray(data)) {
          return data.filter(item => this.evaluateCondition(item, config.condition));
        }
        return data;
      default:
        throw new Error(`Unsupported JSON operation: ${operation}`);
    }
  }

  private performArrayTransformation(config: any, data: any): any {
    if (!Array.isArray(data)) {
      throw new Error('Input data must be an array for array transformations');
    }

    const { operation, field, value, condition } = config;

    switch (operation) {
      case 'map':
        return data.map(item => this.applyMapping(item, config.mapping));
      case 'filter':
        return data.filter(item => this.evaluateCondition(item, condition));
      case 'reduce':
        return data.reduce((acc, item) => this.applyReduction(acc, item, config.reducer), config.initialValue || 0);
      case 'sort':
        return [...data].sort((a, b) => this.compareItems(a, b, field, config.order || 'asc'));
      case 'group':
        return this.groupArray(data, field);
      case 'unique':
        return field ? this.uniqueByField(data, field) : [...new Set(data)];
      case 'chunk':
        return this.chunkArray(data, config.size || 10);
      case 'flatten':
        return data.flat(config.depth || 1);
      case 'reverse':
        return [...data].reverse();
      case 'slice':
        return data.slice(config.start || 0, config.end);
      default:
        throw new Error(`Unsupported array operation: ${operation}`);
    }
  }

  private performStringTransformation(config: any, data: any): any {
    const inputString = typeof data === 'string' ? data : String(data);
    const { operation, pattern, replacement, separator } = config;

    switch (operation) {
      case 'uppercase':
        return inputString.toUpperCase();
      case 'lowercase':
        return inputString.toLowerCase();
      case 'trim':
        return inputString.trim();
      case 'replace':
        return inputString.replace(new RegExp(pattern, config.flags || 'g'), replacement || '');
      case 'split':
        return inputString.split(separator || ',');
      case 'substring':
        return inputString.substring(config.start || 0, config.end);
      case 'padStart':
        return inputString.padStart(config.length, config.padString || ' ');
      case 'padEnd':
        return inputString.padEnd(config.length, config.padString || ' ');
      case 'reverse':
        return inputString.split('').reverse().join('');
      case 'slugify':
        return inputString.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      case 'capitalize':
        return inputString.charAt(0).toUpperCase() + inputString.slice(1).toLowerCase();
      case 'camelCase':
        return inputString.replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => 
          index === 0 ? word.toLowerCase() : word.toUpperCase()).replace(/\s+/g, '');
      case 'snakeCase':
        return inputString.replace(/\W+/g, ' ').split(/ |\B(?=[A-Z])/)
          .map(word => word.toLowerCase()).join('_');
      default:
        throw new Error(`Unsupported string operation: ${operation}`);
    }
  }

  private performMathTransformation(config: any, data: any): any {
    const { operation, values, precision } = config;
    const numbers = Array.isArray(data) ? data : [data];

    const result = (() => {
      switch (operation) {
        case 'sum':
          return numbers.reduce((sum, num) => sum + Number(num), 0);
        case 'average':
          return numbers.reduce((sum, num) => sum + Number(num), 0) / numbers.length;
        case 'min':
          return Math.min(...numbers.map(Number));
        case 'max':
          return Math.max(...numbers.map(Number));
        case 'median':
          const sorted = numbers.map(Number).sort((a, b) => a - b);
          const mid = Math.floor(sorted.length / 2);
          return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
        case 'round':
          return Math.round(Number(data));
        case 'floor':
          return Math.floor(Number(data));
        case 'ceil':
          return Math.ceil(Number(data));
        case 'abs':
          return Math.abs(Number(data));
        case 'sqrt':
          return Math.sqrt(Number(data));
        case 'power':
          return Math.pow(Number(data), config.exponent || 2);
        case 'percentage':
          return (Number(data) / Number(config.total)) * 100;
        default:
          throw new Error(`Unsupported math operation: ${operation}`);
      }
    })();

    return precision !== undefined ? Number(result.toFixed(precision)) : result;
  }

  private performDateTransformation(config: any, data: any): any {
    const { operation, format, timezone, locale } = config;
    const date = new Date(data);

    if (isNaN(date.getTime())) {
      throw new Error('Invalid date input');
    }

    switch (operation) {
      case 'format':
        return this.formatDate(date, format || 'YYYY-MM-DD', { timezone, locale });
      case 'add':
        return new Date(date.getTime() + this.parseDuration(config.duration));
      case 'subtract':
        return new Date(date.getTime() - this.parseDuration(config.duration));
      case 'startOf':
        return this.startOfPeriod(date, config.period || 'day');
      case 'endOf':
        return this.endOfPeriod(date, config.period || 'day');
      case 'diff':
        const compareDate = new Date(config.compareDate);
        return Math.abs(date.getTime() - compareDate.getTime());
      case 'timestamp':
        return date.getTime();
      case 'iso':
        return date.toISOString();
      default:
        throw new Error(`Unsupported date operation: ${operation}`);
    }
  }

  private performConditionalTransformation(config: any, data: any): any {
    const { conditions, defaultValue } = config;

    for (const condition of conditions) {
      if (this.evaluateCondition(data, condition.if)) {
        return condition.then;
      }
    }

    return defaultValue;
  }

  private performMappingTransformation(config: any, data: any): any {
    const { mappings, mode } = config;

    if (mode === 'object' && typeof data === 'object') {
      const result: any = {};
      for (const [targetKey, sourceKey] of Object.entries(mappings)) {
        result[targetKey] = this.getNestedValue(data, sourceKey as string);
      }
      return result;
    }

    if (mode === 'array' && Array.isArray(data)) {
      return data.map(item => {
        const result: any = {};
        for (const [targetKey, sourceKey] of Object.entries(mappings)) {
          result[targetKey] = this.getNestedValue(item, sourceKey as string);
        }
        return result;
      });
    }

    throw new Error('Invalid mapping configuration or data type');
  }

  private performValidationTransformation(config: any, data: any): any {
    const { rules, mode } = config;
    const errors: string[] = [];

    for (const rule of rules) {
      if (!this.validateRule(data, rule)) {
        errors.push(rule.message || `Validation failed: ${rule.type}`);
      }
    }

    if (mode === 'strict' && errors.length > 0) {
      throw new Error(`Validation failed: ${errors.join(', ')}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      data
    };
  }

  private executeCustomCode(transform: DataTransform, inputData: any): any {
    if (!transform.code) {
      throw new Error('No custom code defined');
    }

    const context = {
      input: inputData,
      console: { log: () => {}, error: () => {}, warn: () => {} },
      JSON: JSON,
      Math: Math,
      Date: Date,
      RegExp: RegExp,
      String: String,
      Number: Number,
      Boolean: Boolean,
      Array: Array,
      Object: Object
    };

    try {
      const script = new vm.Script(`
        const transform = function(input) {
          ${transform.code}
        };
        transform(input);
      `);
      
      const vmContext = vm.createContext(context);
      return script.runInContext(vmContext, { timeout: transform.executionTimeout });
    } catch (error) {
      throw new Error(`Code execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Helper methods
  private validateTransformConfiguration(type: string, config: any): void {
    // Add validation logic for each transform type
    const requiredFields: Record<string, string[]> = {
      json: ['operation'],
      array: ['operation'],
      string: ['operation'],
      math: ['operation'],
      date: ['operation'],
      conditional: ['conditions'],
      mapping: ['mappings'],
      validation: ['rules']
    };

    const required = requiredFields[type];
    if (required) {
      for (const field of required) {
        if (!(field in config)) {
          throw new Error(`Missing required field '${field}' for ${type} transformation`);
        }
      }
    }
  }

  private validateInput(input: any, schema: any): string[] {
    const errors: string[] = [];
    // Implement JSON schema validation
    // This is a simplified version - you might want to use a library like ajv
    return errors;
  }

  private hashInput(input: any): string {
    return Buffer.from(JSON.stringify(input)).toString('base64');
  }

  private async updateTransformStats(
    transform: DataTransform,
    success: boolean,
    executionTime: number,
    error?: string
  ): Promise<void> {
    transform.usageCount++;
    transform.totalExecutionTime = Number(transform.totalExecutionTime) + executionTime;
    transform.averageExecutionTime = Number(transform.totalExecutionTime) / transform.usageCount;
    transform.lastUsedAt = new Date();

    if (success) {
      transform.successCount++;
      transform.lastError = null;
    } else {
      transform.errorCount++;
      transform.lastError = error || null;
    }

    await this.getRepository().save(transform);
  }

  private deepEquals(a: any, b: any): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
  }

  private flattenObject(obj: any, separator: string = '.', prefix: string = ''): any {
    const flattened: any = {};
    
    for (const [key, value] of Object.entries(obj)) {
      const newKey = prefix ? `${prefix}${separator}${key}` : key;
      
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        Object.assign(flattened, this.flattenObject(value, separator, newKey));
      } else {
        flattened[newKey] = value;
      }
    }
    
    return flattened;
  }

  private unflattenObject(obj: any, separator: string = '.'): any {
    const unflattened: any = {};
    
    for (const [key, value] of Object.entries(obj)) {
      const keys = key.split(separator);
      let current = unflattened;
      
      for (let i = 0; i < keys.length - 1; i++) {
        const k = keys[i];
        if (!current[k]) current[k] = {};
        current = current[k];
      }
      
      current[keys[keys.length - 1]] = value;
    }
    
    return unflattened;
  }

  private evaluateCondition(data: any, condition: any): boolean {
    const { field, operator, value } = condition;
    const fieldValue = this.getNestedValue(data, field);

    switch (operator) {
      case 'equals': return fieldValue === value;
      case 'notEquals': return fieldValue !== value;
      case 'contains': return String(fieldValue).includes(value);
      case 'startsWith': return String(fieldValue).startsWith(value);
      case 'endsWith': return String(fieldValue).endsWith(value);
      case 'greaterThan': return Number(fieldValue) > Number(value);
      case 'lessThan': return Number(fieldValue) < Number(value);
      case 'greaterThanOrEqual': return Number(fieldValue) >= Number(value);
      case 'lessThanOrEqual': return Number(fieldValue) <= Number(value);
      case 'in': return Array.isArray(value) && value.includes(fieldValue);
      case 'notIn': return Array.isArray(value) && !value.includes(fieldValue);
      case 'exists': return fieldValue !== undefined && fieldValue !== null;
      case 'notExists': return fieldValue === undefined || fieldValue === null;
      default: return false;
    }
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private applyMapping(item: any, mapping: any): any {
    const result: any = {};
    for (const [targetKey, sourceKey] of Object.entries(mapping)) {
      result[targetKey] = this.getNestedValue(item, sourceKey as string);
    }
    return result;
  }

  private applyReduction(acc: any, item: any, reducer: any): any {
    // Implement custom reducer logic
    return acc + (Number(this.getNestedValue(item, reducer.field || 'value')) || 0);
  }

  private compareItems(a: any, b: any, field: string, order: 'asc' | 'desc'): number {
    const valueA = this.getNestedValue(a, field);
    const valueB = this.getNestedValue(b, field);
    
    if (valueA < valueB) return order === 'asc' ? -1 : 1;
    if (valueA > valueB) return order === 'asc' ? 1 : -1;
    return 0;
  }

  private groupArray(data: any[], field: string): Record<string, any[]> {
    return data.reduce((groups, item) => {
      const key = this.getNestedValue(item, field);
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
      return groups;
    }, {});
  }

  private uniqueByField(data: any[], field: string): any[] {
    const seen = new Set();
    return data.filter(item => {
      const value = this.getNestedValue(item, field);
      if (seen.has(value)) return false;
      seen.add(value);
      return true;
    });
  }

  private chunkArray(data: any[], size: number): any[][] {
    const chunks = [];
    for (let i = 0; i < data.length; i += size) {
      chunks.push(data.slice(i, i + size));
    }
    return chunks;
  }

  private formatDate(date: Date, format: string, options: any = {}): string {
    // Simple date formatting - you might want to use a library like date-fns
    return date.toISOString().split('T')[0]; // Simplified implementation
  }

  private parseDuration(duration: string): number {
    // Parse duration strings like "1d", "2h", "30m", "45s"
    const match = duration.match(/^(\d+)([dhms])$/);
    if (!match) throw new Error('Invalid duration format');
    
    const [, amount, unit] = match;
    const multipliers = { d: 86400000, h: 3600000, m: 60000, s: 1000 };
    return parseInt(amount) * multipliers[unit as keyof typeof multipliers];
  }

  private startOfPeriod(date: Date, period: string): Date {
    const result = new Date(date);
    switch (period) {
      case 'day':
        result.setHours(0, 0, 0, 0);
        break;
      case 'week':
        const day = result.getDay();
        result.setDate(result.getDate() - day);
        result.setHours(0, 0, 0, 0);
        break;
      case 'month':
        result.setDate(1);
        result.setHours(0, 0, 0, 0);
        break;
      case 'year':
        result.setMonth(0, 1);
        result.setHours(0, 0, 0, 0);
        break;
    }
    return result;
  }

  private endOfPeriod(date: Date, period: string): Date {
    const result = this.startOfPeriod(date, period);
    switch (period) {
      case 'day':
        result.setHours(23, 59, 59, 999);
        break;
      case 'week':
        result.setDate(result.getDate() + 6);
        result.setHours(23, 59, 59, 999);
        break;
      case 'month':
        result.setMonth(result.getMonth() + 1, 0);
        result.setHours(23, 59, 59, 999);
        break;
      case 'year':
        result.setMonth(11, 31);
        result.setHours(23, 59, 59, 999);
        break;
    }
    return result;
  }

  private validateRule(data: any, rule: any): boolean {
    const { type, field, value } = rule;
    const fieldValue = field ? this.getNestedValue(data, field) : data;

    switch (type) {
      case 'required':
        return fieldValue !== undefined && fieldValue !== null && fieldValue !== '';
      case 'minLength':
        return String(fieldValue).length >= value;
      case 'maxLength':
        return String(fieldValue).length <= value;
      case 'pattern':
        return new RegExp(value).test(String(fieldValue));
      case 'min':
        return Number(fieldValue) >= value;
      case 'max':
        return Number(fieldValue) <= value;
      case 'email':
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(fieldValue));
      case 'url':
        try { new URL(String(fieldValue)); return true; } catch { return false; }
      default:
        return true;
    }
  }
}

export const dataTransformService = new DataTransformService();