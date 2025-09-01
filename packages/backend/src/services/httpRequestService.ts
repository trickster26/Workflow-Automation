import { Repository } from 'typeorm';
import { HttpRequestConfig } from '../entities/HttpRequestConfig.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';
import crypto from 'crypto';
import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { HttpsProxyAgent } from 'https-proxy-agent';
import HttpProxyAgent from 'http-proxy-agent';

export interface HttpRequestOptions {
  url?: string; // Override base URL
  method?: string; // Override method
  headers?: Record<string, string>; // Additional headers
  queryParams?: Record<string, string>; // Additional query params
  body?: any; // Request body
  timeout?: number; // Override timeout
  followRedirects?: boolean; // Override redirect behavior
  verifySSL?: boolean; // Override SSL verification
}

export interface HttpRequestResponse {
  success: boolean;
  statusCode: number;
  statusText: string;
  data: any;
  headers: Record<string, string>;
  responseTime: number;
  error?: string;
  timestamp: string;
}

export class HttpRequestService {
  private httpRequestConfigRepo?: Repository<HttpRequestConfig>;

  private getRepository(): Repository<HttpRequestConfig> {
    if (!this.httpRequestConfigRepo) {
      this.httpRequestConfigRepo = getAppDataSource().getRepository(HttpRequestConfig);
    }
    return this.httpRequestConfigRepo;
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

  // Create HTTP request configuration
  async createHttpRequestConfig(userId: number, config: Partial<HttpRequestConfig>): Promise<HttpRequestConfig> {
    const httpRequestConfig = this.getRepository().create({
      ...config,
      userId,
      authValue: config.authValue ? this.encryptValue(config.authValue) : undefined,
      authPassword: config.authPassword ? this.encryptValue(config.authPassword) : undefined,
    });

    const saved = await this.getRepository().save(httpRequestConfig);
    logger.info('HTTP request configuration created:', { configId: saved.id, name: saved.name });
    return saved;
  }

  // Get all HTTP request configurations for a user
  async getUserHttpRequestConfigs(userId: number): Promise<HttpRequestConfig[]> {
    return this.getRepository().find({
      where: { userId, isActive: true },
      order: { id: 'DESC' },
    });
  }

  // Update HTTP request configuration
  async updateHttpRequestConfig(configId: number, userId: number, updates: Partial<HttpRequestConfig>): Promise<HttpRequestConfig> {
    const config = await this.getRepository().findOne({
      where: { id: configId, userId },
    });

    if (!config) {
      throw new Error('HTTP request configuration not found');
    }

    if (updates.authValue) {
      updates.authValue = this.encryptValue(updates.authValue);
    }

    if (updates.authPassword) {
      updates.authPassword = this.encryptValue(updates.authPassword);
    }

    await this.getRepository().update(configId, updates);
    
    const updated = await this.getRepository().findOneOrFail({
      where: { id: configId },
    });

    logger.info('HTTP request configuration updated:', { configId, name: updated.name });
    return updated;
  }

  // Delete HTTP request configuration
  async deleteHttpRequestConfig(configId: number, userId: number): Promise<void> {
    const result = await this.getRepository().delete({ id: configId, userId });
    
    if (result.affected === 0) {
      throw new Error('HTTP request configuration not found');
    }

    logger.info('HTTP request configuration deleted:', { configId });
  }

  // Execute HTTP request
  async executeHttpRequest(configId: number, options: HttpRequestOptions = {}): Promise<HttpRequestResponse> {
    const config = await this.getRepository().findOne({
      where: { id: configId, isActive: true },
    });

    if (!config) {
      throw new Error('HTTP request configuration not found or inactive');
    }

    const startTime = Date.now();

    try {
      // Build the request URL
      const url = options.url || config.baseUrl;
      
      // Prepare headers
      const headers: Record<string, string> = {
        'User-Agent': 'WorkflowPlatform-HttpClient/1.0',
        'Content-Type': config.contentType,
        ...config.headers,
        ...options.headers,
      };

      // Add authentication
      if (config.authentication && config.authValue) {
        const authValue = this.decryptValue(config.authValue);
        
        switch (config.authentication) {
          case 'bearer':
            headers['Authorization'] = `Bearer ${authValue}`;
            break;
          case 'basic':
            if (config.authUsername && config.authPassword) {
              const username = config.authUsername;
              const password = this.decryptValue(config.authPassword);
              const basicAuth = Buffer.from(`${username}:${password}`).toString('base64');
              headers['Authorization'] = `Basic ${basicAuth}`;
            }
            break;
          case 'api-key':
            headers[config.authHeader || 'X-API-Key'] = authValue;
            break;
          case 'digest':
            // Digest auth requires special handling with axios-digest-auth or similar
            logger.warn('Digest authentication not fully implemented');
            break;
        }
      }

      // Prepare query parameters
      const params = {
        ...config.queryParams,
        ...options.queryParams,
      };

      // Setup proxy if configured
      let httpsAgent, httpAgent;
      if (config.proxy) {
        const proxyUrl = `http://${config.proxy.host}:${config.proxy.port}`;
        const proxyConfig: any = { proxy: false };
        
        if (config.proxy.auth) {
          const auth = `${config.proxy.auth.username}:${config.proxy.auth.password}@`;
          httpsAgent = new HttpsProxyAgent(`http://${auth}${config.proxy.host}:${config.proxy.port}`);
          httpAgent = new HttpProxyAgent(`http://${auth}${config.proxy.host}:${config.proxy.port}`);
        } else {
          httpsAgent = new HttpsProxyAgent(proxyUrl);
          httpAgent = new HttpProxyAgent(proxyUrl);
        }
      }

      // Configure axios request
      const axiosConfig: AxiosRequestConfig = {
        method: (options.method || config.method).toLowerCase() as any,
        url,
        headers,
        params,
        data: options.body,
        timeout: options.timeout || config.timeout,
        maxRedirects: options.followRedirects !== undefined ? (options.followRedirects ? 5 : 0) : (config.followRedirects ? 5 : 0),
        validateStatus: () => true, // Don't throw on HTTP errors
        httpsAgent,
        httpAgent,
      };

      // SSL verification
      if ((options.verifySSL !== undefined ? options.verifySSL : config.verifySSL) === false) {
        process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
      }

      // Execute the request
      const response: AxiosResponse = await axios(axiosConfig);
      
      // Reset SSL verification
      if ((options.verifySSL !== undefined ? options.verifySSL : config.verifySSL) === false) {
        process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1';
      }

      const responseTime = Date.now() - startTime;
      const success = response.status >= 200 && response.status < 300;

      // Update statistics
      await this.updateHttpRequestStats(configId, success);

      const result: HttpRequestResponse = {
        success,
        statusCode: response.status,
        statusText: response.statusText,
        data: response.data,
        headers: response.headers as Record<string, string>,
        responseTime,
        timestamp: new Date().toISOString(),
      };

      logger.info('HTTP request executed:', {
        configId,
        method: axiosConfig.method,
        url,
        success,
        statusCode: response.status,
        responseTime,
      });

      return result;

    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      
      // Update statistics
      await this.updateHttpRequestStats(configId, false);

      // Reset SSL verification in case of error
      process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1';

      const result: HttpRequestResponse = {
        success: false,
        statusCode: error.response?.status || 0,
        statusText: error.response?.statusText || 'Request Failed',
        data: error.response?.data || null,
        headers: error.response?.headers || {},
        responseTime,
        error: error.message,
        timestamp: new Date().toISOString(),
      };

      logger.error('HTTP request failed:', {
        configId,
        error: error.message,
        responseTime,
      });

      return result;
    }
  }

  // Update HTTP request statistics
  private async updateHttpRequestStats(configId: number, success: boolean): Promise<void> {
    const config = await this.getRepository().findOne({ where: { id: configId } });
    if (!config) return;

    config.totalRequests += 1;
    if (success) {
      config.successfulRequests += 1;
    } else {
      config.failedRequests += 1;
    }
    config.lastUsedAt = new Date();

    await this.getRepository().save(config);
  }

  // Test HTTP request configuration
  async testHttpRequestConfig(configId: number, userId: number): Promise<HttpRequestResponse> {
    const config = await this.getRepository().findOne({
      where: { id: configId, userId },
    });

    if (!config) {
      throw new Error('HTTP request configuration not found');
    }

    // Execute test request with minimal options
    const testOptions: HttpRequestOptions = {
      method: 'GET', // Safe test method
      body: undefined, // No body for test
    };

    return this.executeHttpRequest(configId, testOptions);
  }

  // Get HTTP request statistics
  async getHttpRequestStats(userId: number): Promise<any> {
    const configs = await this.getUserHttpRequestConfigs(userId);
    
    return configs.map(config => ({
      id: config.id,
      name: config.name,
      baseUrl: config.baseUrl,
      method: config.method,
      isActive: config.isActive,
      totalRequests: config.totalRequests,
      successfulRequests: config.successfulRequests,
      failedRequests: config.failedRequests,
      successRate: config.totalRequests > 0 
        ? Math.round((config.successfulRequests / config.totalRequests) * 100) 
        : 0,
      lastUsedAt: config.lastUsedAt,
      createdAt: config.createdAt,
    }));
  }

  // Build URL with parameters (utility method)
  buildUrlWithParams(baseUrl: string, params: Record<string, string>): string {
    if (!params || Object.keys(params).length === 0) {
      return baseUrl;
    }

    const url = new URL(baseUrl);
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });

    return url.toString();
  }

  // Parse response based on content type (utility method)
  parseResponseData(data: any, contentType: string): any {
    if (!data) return data;

    try {
      if (contentType.includes('application/json')) {
        return typeof data === 'string' ? JSON.parse(data) : data;
      } else if (contentType.includes('application/xml') || contentType.includes('text/xml')) {
        // Could add XML parsing here if needed
        return data;
      } else if (contentType.includes('text/')) {
        return data.toString();
      }
    } catch (error) {
      logger.warn('Failed to parse response data:', error);
    }

    return data;
  }
}

// Export singleton instance
export const httpRequestService = new HttpRequestService();