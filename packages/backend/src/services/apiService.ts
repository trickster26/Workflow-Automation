import { Repository } from 'typeorm';
import { ApiServiceConfig } from '../entities/ApiServiceConfig.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';
import crypto from 'crypto';
import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { GraphQLSchema, buildSchema, validate, parse } from 'graphql';
import yaml from 'js-yaml';
import NodeCache from 'node-cache';

export interface ApiRequest {
  endpoint?: string;
  method?: string;
  headers?: Record<string, string>;
  params?: Record<string, any>;
  body?: any;
  variables?: Record<string, any>; // For GraphQL
  query?: string; // GraphQL query
  operation?: string; // GraphQL operation name
}

export interface ApiResponse {
  success: boolean;
  statusCode: number;
  statusText: string;
  data: any;
  headers: Record<string, string>;
  responseTime: number;
  cached: boolean;
  error?: string;
  timestamp: string;
}

export interface SchemaInfo {
  type: string;
  version?: string;
  endpoints?: any[];
  operations?: any[];
  models?: any[];
  lastUpdated: Date;
}

export class ApiService {
  private apiServiceConfigRepo?: Repository<ApiServiceConfig>;
  private cache: NodeCache;
  private rateLimiters: Map<number, { requests: number; resetTime: number }>;

  constructor() {
    this.cache = new NodeCache({ stdTTL: 300 }); // 5 minute default TTL
    this.rateLimiters = new Map();
  }

  private getRepository(): Repository<ApiServiceConfig> {
    if (!this.apiServiceConfigRepo) {
      this.apiServiceConfigRepo = getAppDataSource().getRepository(ApiServiceConfig);
    }
    return this.apiServiceConfigRepo;
  }

  // Encrypt sensitive data
  private encryptValue(value: string): string {
    const algorithm = 'aes-256-cbc';
    const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipher(algorithm, key);
    let encrypted = cipher.update(value, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }

  // Decrypt sensitive data
  private decryptValue(encryptedValue: string): string {
    try {
      const algorithm = 'aes-256-cbc';
      const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
      const parts = encryptedValue.split(':');
      const iv = Buffer.from(parts[0], 'hex');
      const encrypted = parts[1];
      const decipher = crypto.createDecipher(algorithm, key);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch (error) {
      logger.error('Failed to decrypt value:', error);
      return encryptedValue;
    }
  }

  // Create API service configuration
  async createApiServiceConfig(userId: number, config: Partial<ApiServiceConfig>): Promise<ApiServiceConfig> {
    const apiServiceConfig = this.getRepository().create({
      ...config,
      userId,
      // Encrypt sensitive fields
      authValue: config.authValue ? this.encryptValue(config.authValue) : undefined,
      authPassword: config.authPassword ? this.encryptValue(config.authPassword) : undefined,
      clientId: config.clientId ? this.encryptValue(config.clientId) : undefined,
      clientSecret: config.clientSecret ? this.encryptValue(config.clientSecret) : undefined,
      refreshToken: config.refreshToken ? this.encryptValue(config.refreshToken) : undefined,
    });

    const saved = await this.getRepository().save(apiServiceConfig);
    
    // Auto-discover schema if enabled
    if (saved.autoDiscovery && saved.schemaUrl) {
      await this.updateSchema(saved.id);
    }

    logger.info('API service configuration created:', { configId: saved.id, name: saved.name, type: saved.type });
    return saved;
  }

  // Get all API service configurations for a user
  async getUserApiServiceConfigs(userId: number): Promise<ApiServiceConfig[]> {
    return this.getRepository().find({
      where: { userId, isActive: true },
      order: { priority: 'ASC', id: 'DESC' },
    });
  }

  // Update API service configuration
  async updateApiServiceConfig(configId: number, userId: number, updates: Partial<ApiServiceConfig>): Promise<ApiServiceConfig> {
    const config = await this.getRepository().findOne({
      where: { id: configId, userId },
    });

    if (!config) {
      throw new Error('API service configuration not found');
    }

    // Encrypt sensitive fields if they are being updated
    if (updates.authValue) {
      updates.authValue = this.encryptValue(updates.authValue);
    }
    if (updates.authPassword) {
      updates.authPassword = this.encryptValue(updates.authPassword);
    }
    if (updates.clientId) {
      updates.clientId = this.encryptValue(updates.clientId);
    }
    if (updates.clientSecret) {
      updates.clientSecret = this.encryptValue(updates.clientSecret);
    }
    if (updates.refreshToken) {
      updates.refreshToken = this.encryptValue(updates.refreshToken);
    }

    await this.getRepository().update(configId, updates);
    
    const updated = await this.getRepository().findOneOrFail({
      where: { id: configId },
    });

    // Update schema if URL changed
    if (updates.schemaUrl && updated.autoDiscovery) {
      await this.updateSchema(configId);
    }

    logger.info('API service configuration updated:', { configId, name: updated.name });
    return updated;
  }

  // Delete API service configuration
  async deleteApiServiceConfig(configId: number, userId: number): Promise<void> {
    const result = await this.getRepository().delete({ id: configId, userId });
    
    if (result.affected === 0) {
      throw new Error('API service configuration not found');
    }

    // Clear cache for this config
    this.clearConfigCache(configId);

    logger.info('API service configuration deleted:', { configId });
  }

  // Execute API request
  async executeApiRequest(configId: number, request: ApiRequest): Promise<ApiResponse> {
    const config = await this.getRepository().findOne({
      where: { id: configId, isActive: true },
    });

    if (!config) {
      throw new Error('API service configuration not found or inactive');
    }

    // Check rate limiting
    if (config.rateLimitRequests > 0) {
      const allowed = await this.checkRateLimit(configId, config.rateLimitRequests, config.rateLimitWindow);
      if (!allowed) {
        throw new Error('Rate limit exceeded for this API configuration');
      }
    }

    const startTime = Date.now();

    try {
      let response: ApiResponse;

      switch (config.type) {
        case 'rest':
          response = await this.executeRestRequest(config, request);
          break;
        case 'graphql':
          response = await this.executeGraphQLRequest(config, request);
          break;
        case 'openapi':
          response = await this.executeOpenApiRequest(config, request);
          break;
        default:
          throw new Error(`Unsupported API type: ${config.type}`);
      }

      response.responseTime = Date.now() - startTime;

      // Update statistics
      await this.updateApiServiceStats(configId, true, response.responseTime, response.cached);

      return response;

    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      
      // Update statistics
      await this.updateApiServiceStats(configId, false, responseTime, false);

      return {
        success: false,
        statusCode: error.response?.status || 0,
        statusText: error.response?.statusText || 'Request Failed',
        data: error.response?.data || null,
        headers: error.response?.headers || {},
        responseTime,
        cached: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  // Execute REST API request
  private async executeRestRequest(config: ApiServiceConfig, request: ApiRequest): Promise<ApiResponse> {
    const url = request.endpoint 
      ? `${config.baseUrl}${request.endpoint}`
      : config.baseUrl;

    // Check cache first
    const cacheKey = this.getCacheKey(config.id, url, request);
    if (config.enableCaching) {
      const cached = this.cache.get<ApiResponse>(cacheKey);
      if (cached) {
        return { ...cached, cached: true };
      }
    }

    // Prepare headers with authentication
    const headers = {
      ...config.defaultHeaders,
      ...request.headers,
    };

    await this.addAuthentication(config, headers);

    // Prepare request config
    const axiosConfig: AxiosRequestConfig = {
      method: (request.method || 'GET').toLowerCase() as any,
      url,
      headers,
      params: { ...config.defaultParams, ...request.params },
      data: request.body,
      timeout: config.timeout,
      maxRedirects: config.followRedirects ? 5 : 0,
      validateStatus: () => true,
    };

    // SSL verification
    if (!config.verifySSL) {
      process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
    }

    let response: AxiosResponse;
    let attempt = 0;

    // Retry logic
    while (attempt <= config.maxRetries) {
      try {
        response = await axios(axiosConfig);
        break;
      } catch (error) {
        if (attempt === config.maxRetries) throw error;
        attempt++;
        await this.delay(config.retryDelay * attempt);
      }
    }

    // Reset SSL verification
    if (!config.verifySSL) {
      process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1';
    }

    const success = response.status >= 200 && response.status < 300;
    
    const apiResponse: ApiResponse = {
      success,
      statusCode: response.status,
      statusText: response.statusText,
      data: this.transformResponse(response.data, config.responseTransforms),
      headers: response.headers as Record<string, string>,
      responseTime: 0, // Will be set by caller
      cached: false,
      timestamp: new Date().toISOString(),
    };

    // Cache successful responses
    if (config.enableCaching && success) {
      this.cache.set(cacheKey, apiResponse, config.cacheTimeout / 1000);
    }

    return apiResponse;
  }

  // Execute GraphQL request
  private async executeGraphQLRequest(config: ApiServiceConfig, request: ApiRequest): Promise<ApiResponse> {
    if (!request.query) {
      throw new Error('GraphQL query is required');
    }

    // Validate query against schema if available
    if (config.schemaDefinition) {
      try {
        const schema = buildSchema(config.schemaDefinition);
        const document = parse(request.query);
        const errors = validate(schema, document);
        
        if (errors.length > 0) {
          throw new Error(`GraphQL validation errors: ${errors.map(e => e.message).join(', ')}`);
        }
      } catch (error) {
        logger.warn('GraphQL schema validation failed:', error);
      }
    }

    const url = config.baseUrl;
    const cacheKey = this.getCacheKey(config.id, url, request);

    // Check cache
    if (config.enableCaching) {
      const cached = this.cache.get<ApiResponse>(cacheKey);
      if (cached) {
        return { ...cached, cached: true };
      }
    }

    const headers = {
      'Content-Type': 'application/json',
      ...config.defaultHeaders,
      ...request.headers,
    };

    await this.addAuthentication(config, headers);

    const body = {
      query: request.query,
      variables: request.variables || {},
      operationName: request.operation,
    };

    const axiosConfig: AxiosRequestConfig = {
      method: 'POST',
      url,
      headers,
      data: body,
      timeout: config.timeout,
      validateStatus: () => true,
    };

    const response = await axios(axiosConfig);
    const success = response.status === 200 && !response.data.errors;

    const apiResponse: ApiResponse = {
      success,
      statusCode: response.status,
      statusText: response.statusText,
      data: this.transformResponse(response.data, config.responseTransforms),
      headers: response.headers as Record<string, string>,
      responseTime: 0,
      cached: false,
      timestamp: new Date().toISOString(),
      error: response.data.errors ? JSON.stringify(response.data.errors) : undefined,
    };

    // Cache successful responses
    if (config.enableCaching && success) {
      this.cache.set(cacheKey, apiResponse, config.cacheTimeout / 1000);
    }

    return apiResponse;
  }

  // Execute OpenAPI request (similar to REST but with schema validation)
  private async executeOpenApiRequest(config: ApiServiceConfig, request: ApiRequest): Promise<ApiResponse> {
    // This would include OpenAPI-specific validation and request building
    // For now, delegate to REST implementation
    return this.executeRestRequest(config, request);
  }

  // Update or fetch API schema
  async updateSchema(configId: number): Promise<SchemaInfo> {
    const config = await this.getRepository().findOne({ where: { id: configId } });
    if (!config || !config.schemaUrl) {
      throw new Error('Configuration or schema URL not found');
    }

    try {
      const response = await axios.get(config.schemaUrl, { timeout: 30000 });
      
      let schemaInfo: SchemaInfo;

      switch (config.type) {
        case 'graphql':
          // For GraphQL introspection query
          schemaInfo = await this.processGraphQLSchema(response.data);
          break;
        case 'openapi':
          // For OpenAPI/Swagger specs
          schemaInfo = await this.processOpenApiSchema(response.data);
          break;
        default:
          throw new Error(`Schema discovery not supported for type: ${config.type}`);
      }

      // Update config with new schema
      await this.getRepository().update(configId, {
        schemaDefinition: typeof response.data === 'string' ? response.data : JSON.stringify(response.data),
        schemaVersion: schemaInfo.version,
        lastSchemaUpdate: new Date(),
      });

      logger.info('Schema updated successfully', { configId, type: config.type });
      return schemaInfo;

    } catch (error: any) {
      logger.error('Failed to update schema:', { configId, error: error.message });
      throw new Error(`Failed to update schema: ${error.message}`);
    }
  }

  // Process GraphQL schema
  private async processGraphQLSchema(schemaData: any): Promise<SchemaInfo> {
    // This would process GraphQL introspection results
    return {
      type: 'graphql',
      operations: [], // Extracted from schema
      models: [], // Extracted from schema
      lastUpdated: new Date(),
    };
  }

  // Process OpenAPI schema
  private async processOpenApiSchema(schemaData: any): Promise<SchemaInfo> {
    const spec = typeof schemaData === 'string' ? JSON.parse(schemaData) : schemaData;
    
    return {
      type: 'openapi',
      version: spec.openapi || spec.swagger,
      endpoints: Object.keys(spec.paths || {}),
      operations: this.extractOperations(spec.paths || {}),
      models: Object.keys(spec.components?.schemas || spec.definitions || {}),
      lastUpdated: new Date(),
    };
  }

  // Extract operations from OpenAPI paths
  private extractOperations(paths: any): any[] {
    const operations: any[] = [];
    
    for (const [path, methods] of Object.entries(paths)) {
      for (const [method, operation] of Object.entries(methods as any)) {
        if (typeof operation === 'object' && operation.operationId) {
          operations.push({
            id: operation.operationId,
            method: method.toUpperCase(),
            path,
            summary: operation.summary,
            description: operation.description,
          });
        }
      }
    }
    
    return operations;
  }

  // Add authentication to headers
  private async addAuthentication(config: ApiServiceConfig, headers: Record<string, string>): Promise<void> {
    if (!config.authentication || config.authentication === 'none') return;

    switch (config.authentication) {
      case 'bearer':
        if (config.authValue) {
          headers['Authorization'] = `Bearer ${this.decryptValue(config.authValue)}`;
        }
        break;
      case 'basic':
        if (config.authUsername && config.authPassword) {
          const credentials = Buffer.from(
            `${config.authUsername}:${this.decryptValue(config.authPassword)}`
          ).toString('base64');
          headers['Authorization'] = `Basic ${credentials}`;
        }
        break;
      case 'api-key':
        if (config.authValue) {
          const headerName = config.authHeader || 'X-API-Key';
          headers[headerName] = this.decryptValue(config.authValue);
        }
        break;
      case 'oauth2':
        // OAuth2 token refresh logic would go here
        if (config.authValue) {
          headers['Authorization'] = `Bearer ${this.decryptValue(config.authValue)}`;
        }
        break;
    }
  }

  // Transform response data
  private transformResponse(data: any, transforms?: any[]): any {
    if (!transforms || transforms.length === 0) return data;

    let result = data;
    
    for (const transform of transforms) {
      try {
        switch (transform.type) {
          case 'jsonPath':
            // JSONPath transformation
            break;
          case 'mapping':
            // Field mapping transformation
            break;
          case 'filter':
            // Data filtering transformation
            break;
        }
      } catch (error) {
        logger.warn('Response transformation failed:', { transform, error });
      }
    }

    return result;
  }

  // Rate limiting check
  private async checkRateLimit(configId: number, limit: number, window: number): Promise<boolean> {
    const now = Date.now();
    const rateLimiter = this.rateLimiters.get(configId);

    if (!rateLimiter || now > rateLimiter.resetTime) {
      this.rateLimiters.set(configId, {
        requests: 1,
        resetTime: now + window,
      });
      return true;
    }

    if (rateLimiter.requests >= limit) {
      return false;
    }

    rateLimiter.requests++;
    return true;
  }

  // Generate cache key
  private getCacheKey(configId: number, url: string, request: ApiRequest): string {
    const key = `api_${configId}_${url}_${JSON.stringify(request.params || {})}_${JSON.stringify(request.body || {})}`;
    return crypto.createHash('md5').update(key).digest('hex');
  }

  // Clear cache for configuration
  private clearConfigCache(configId: number): void {
    const keys = this.cache.keys();
    const configKeys = keys.filter(key => key.startsWith(`api_${configId}_`));
    this.cache.del(configKeys);
  }

  // Delay utility
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Update API service statistics
  private async updateApiServiceStats(configId: number, success: boolean, responseTime: number, cached: boolean): Promise<void> {
    const config = await this.getRepository().findOne({ where: { id: configId } });
    if (!config) return;

    config.totalRequests += 1;
    config.totalResponseTime += responseTime;
    
    if (success) {
      config.successfulRequests += 1;
    } else {
      config.failedRequests += 1;
    }

    if (cached) {
      config.cacheHits += 1;
    } else {
      config.cacheMisses += 1;
    }
    
    config.lastUsedAt = new Date();

    await this.getRepository().save(config);
  }

  // Test API service configuration
  async testApiServiceConfig(configId: number, userId: number): Promise<ApiResponse> {
    const config = await this.getRepository().findOne({
      where: { id: configId, userId },
    });

    if (!config) {
      throw new Error('API service configuration not found');
    }

    let testRequest: ApiRequest;

    switch (config.type) {
      case 'rest':
        testRequest = {
          method: 'GET',
          endpoint: '/health',
        };
        break;
      case 'graphql':
        testRequest = {
          query: 'query { __typename }',
        };
        break;
      default:
        testRequest = { method: 'GET' };
    }

    return this.executeApiRequest(configId, testRequest);
  }

  // Get API service statistics
  async getApiServiceStats(userId: number): Promise<any> {
    const configs = await this.getUserApiServiceConfigs(userId);
    
    return configs.map(config => ({
      id: config.id,
      name: config.name,
      type: config.type,
      isActive: config.isActive,
      totalRequests: config.totalRequests,
      successfulRequests: config.successfulRequests,
      failedRequests: config.failedRequests,
      successRate: config.totalRequests > 0 
        ? Math.round((config.successfulRequests / config.totalRequests) * 100) 
        : 0,
      averageResponseTime: config.totalRequests > 0 
        ? Math.round(config.totalResponseTime / config.totalRequests) 
        : 0,
      cacheHitRate: (config.cacheHits + config.cacheMisses) > 0
        ? Math.round((config.cacheHits / (config.cacheHits + config.cacheMisses)) * 100)
        : 0,
      lastUsedAt: config.lastUsedAt,
      createdAt: config.createdAt,
    }));
  }
}

// Export singleton instance
export const apiService = new ApiService();