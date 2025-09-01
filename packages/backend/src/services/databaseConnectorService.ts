import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source.js';
import { DatabaseConnector } from '../entities/DatabaseConnector.js';
import { logger } from '../config/logger.js';
import { Client as PostgreSQLClient } from 'pg';
import { MongoClient, Db } from 'mongodb';
import * as crypto from 'crypto';

export interface CreateDatabaseConnectorData {
  name: string;
  description?: string;
  databaseType: 'postgresql' | 'mongodb' | 'mysql' | 'redis' | 'sqlite';
  host: string;
  port?: number;
  database?: string;
  username: string;
  password: string;
  useSSL?: boolean;
  sslConfig?: Record<string, any>;
  connectionString?: string;
  maxConnections?: number;
  connectionTimeout?: number;
  idleTimeout?: number;
  enableConnectionPooling?: boolean;
  additionalOptions?: Record<string, any>;
  enableQueryLogging?: boolean;
  enableSlowQueryLogging?: boolean;
  slowQueryThreshold?: number;
  enableRetries?: boolean;
  maxRetries?: number;
  retryDelay?: number;
  metadata?: Record<string, any>;
}

export interface UpdateDatabaseConnectorData extends Partial<CreateDatabaseConnectorData> {
  isActive?: boolean;
}

export interface QueryResult {
  success: boolean;
  data?: any;
  rowCount?: number;
  error?: string;
  executionTime: number;
  queryType: string;
}

export interface QueryOptions {
  timeout?: number;
  maxRows?: number;
  parameters?: any[];
  transaction?: boolean;
}

class DatabaseConnectorService {
  private repository?: Repository<DatabaseConnector>;
  private encryptionKey = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
  private connectionPool = new Map<number, any>();

  private getRepository(): Repository<DatabaseConnector> {
    if (!this.repository) {
      this.repository = AppDataSource.getRepository(DatabaseConnector);
    }
    return this.repository;
  }

  async getUserDatabaseConnectors(userId: number): Promise<DatabaseConnector[]> {
    return this.getRepository().find({
      where: { userId },
      order: { createdAt: 'DESC' }
    });
  }

  async getDatabaseConnector(id: number, userId: number): Promise<DatabaseConnector> {
    const connector = await this.getRepository().findOne({
      where: { id, userId }
    });

    if (!connector) {
      throw new Error('Database connector not found');
    }

    return connector;
  }

  async createDatabaseConnector(userId: number, data: CreateDatabaseConnectorData): Promise<DatabaseConnector> {
    // Set defaults based on database type
    const defaults = this.getDatabaseDefaults(data.databaseType);
    
    // Encrypt sensitive data
    const encryptedData = { ...data };
    encryptedData.password = this.encrypt(data.password);
    if (data.connectionString) {
      encryptedData.connectionString = this.encrypt(data.connectionString);
    }

    const connector = this.getRepository().create({
      userId,
      ...defaults,
      ...encryptedData,
      isActive: true
    });

    const savedConnector = await this.getRepository().save(connector);
    
    // Test connection
    try {
      await this.testConnection(savedConnector.id, userId);
    } catch (error) {
      logger.warn(`Database connection test failed for connector ${savedConnector.id}:`, error);
    }

    logger.info(`Database connector created: ${savedConnector.name}`);
    return savedConnector;
  }

  async updateDatabaseConnector(id: number, userId: number, data: UpdateDatabaseConnectorData): Promise<DatabaseConnector> {
    const connector = await this.getDatabaseConnector(id, userId);

    // Encrypt sensitive data if provided
    const updateData = { ...data };
    if (data.password) {
      updateData.password = this.encrypt(data.password);
    }
    if (data.connectionString) {
      updateData.connectionString = this.encrypt(data.connectionString);
    }

    // Clear connection pool if connection details changed
    if (data.host || data.port || data.database || data.username || data.password || data.connectionString) {
      this.clearConnectionPool(id);
    }

    Object.assign(connector, updateData);
    const updatedConnector = await this.getRepository().save(connector);

    logger.info(`Database connector updated: ${updatedConnector.name}`);
    return updatedConnector;
  }

  async deleteDatabaseConnector(id: number, userId: number): Promise<void> {
    const connector = await this.getDatabaseConnector(id, userId);
    
    // Clear connection pool
    this.clearConnectionPool(id);
    
    await this.getRepository().remove(connector);
    logger.info(`Database connector deleted: ${connector.name}`);
  }

  async testConnection(id: number, userId: number): Promise<QueryResult> {
    const startTime = Date.now();
    const connector = await this.getDatabaseConnector(id, userId);

    try {
      const connection = await this.getConnection(connector);
      let testResult: any;

      switch (connector.databaseType) {
        case 'postgresql':
        case 'mysql':
          testResult = await this.executeSQL(connection, 'SELECT 1 as test', []);
          break;
        case 'mongodb':
          testResult = await (connection as Db).admin().ping();
          break;
        default:
          throw new Error(`Test connection not implemented for ${connector.databaseType}`);
      }

      const executionTime = Date.now() - startTime;
      await this.updateConnectorStats(connector, true, executionTime, 'test');

      return {
        success: true,
        data: testResult,
        executionTime,
        queryType: 'test-connection'
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Connection test failed';
      
      await this.updateConnectorStats(connector, false, executionTime, 'test', errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        executionTime,
        queryType: 'test-connection'
      };
    }
  }

  async executeQuery(
    id: number, 
    userId: number, 
    query: string, 
    options: QueryOptions = {}
  ): Promise<QueryResult> {
    const startTime = Date.now();
    const connector = await this.getDatabaseConnector(id, userId);

    try {
      const connection = await this.getConnection(connector);
      let result: any;
      let queryType = this.determineQueryType(query);

      switch (connector.databaseType) {
        case 'postgresql':
        case 'mysql':
          result = await this.executeSQL(connection, query, options.parameters || []);
          break;
        case 'mongodb':
          result = await this.executeMongoDB(connection as Db, query, options);
          break;
        default:
          throw new Error(`Query execution not implemented for ${connector.databaseType}`);
      }

      const executionTime = Date.now() - startTime;
      await this.updateConnectorStats(connector, true, executionTime, queryType);

      return {
        success: true,
        data: result.rows || result,
        rowCount: result.rowCount || (Array.isArray(result) ? result.length : 1),
        executionTime,
        queryType
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Query execution failed';
      
      await this.updateConnectorStats(connector, false, executionTime, 'query', errorMessage);
      
      return {
        success: false,
        error: errorMessage,
        executionTime,
        queryType: 'query'
      };
    }
  }

  async executeBulkQuery(
    id: number, 
    userId: number, 
    queries: Array<{ query: string; parameters?: any[] }>
  ): Promise<{ results: QueryResult[]; summary: any }> {
    const results: QueryResult[] = [];
    
    for (const queryItem of queries) {
      const result = await this.executeQuery(id, userId, queryItem.query, {
        parameters: queryItem.parameters
      });
      results.push(result);
    }

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    return {
      results,
      summary: {
        total: queries.length,
        successful,
        failed,
        successRate: (successful / queries.length) * 100,
        totalExecutionTime: results.reduce((sum, r) => sum + r.executionTime, 0)
      }
    };
  }

  async getTableSchema(id: number, userId: number, tableName?: string): Promise<QueryResult> {
    const connector = await this.getDatabaseConnector(id, userId);
    
    let query: string;
    switch (connector.databaseType) {
      case 'postgresql':
        query = tableName 
          ? `SELECT column_name, data_type, is_nullable, column_default 
             FROM information_schema.columns 
             WHERE table_schema = 'public' AND table_name = '${tableName}'`
          : `SELECT table_name FROM information_schema.tables 
             WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`;
        break;
      case 'mysql':
        query = tableName
          ? `SELECT column_name, data_type, is_nullable, column_default 
             FROM information_schema.columns 
             WHERE table_schema = DATABASE() AND table_name = '${tableName}'`
          : `SELECT table_name FROM information_schema.tables 
             WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE'`;
        break;
      case 'mongodb':
        // For MongoDB, we'll list collections or get collection stats
        return this.executeQuery(id, userId, tableName ? `db.${tableName}.findOne()` : 'show collections');
      default:
        throw new Error(`Schema introspection not implemented for ${connector.databaseType}`);
    }

    return this.executeQuery(id, userId, query);
  }

  async getDatabaseStats(userId: number): Promise<any> {
    const connectors = await this.getRepository().find({ where: { userId } });

    const totalConnectors = connectors.length;
    const activeConnectors = connectors.filter(c => c.isActive).length;
    const totalQueries = connectors.reduce((sum, c) => sum + c.totalQueries, 0);
    const successfulQueries = connectors.reduce((sum, c) => sum + c.successfulQueries, 0);
    const failedQueries = connectors.reduce((sum, c) => sum + c.failedQueries, 0);
    const slowQueries = connectors.reduce((sum, c) => sum + c.slowQueries, 0);

    const byType = connectors.reduce((acc, c) => {
      acc[c.databaseType] = (acc[c.databaseType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const averageExecutionTime = totalQueries > 0 ? 
      connectors.reduce((sum, c) => sum + Number(c.totalExecutionTime), 0) / totalQueries : 0;

    return {
      totalConnectors,
      activeConnectors,
      totalQueries,
      successfulQueries,
      failedQueries,
      slowQueries,
      successRate: totalQueries > 0 ? (successfulQueries / totalQueries) * 100 : 0,
      averageExecutionTime: Math.round(averageExecutionTime),
      byType,
      mostUsed: connectors
        .filter(c => c.totalQueries > 0)
        .sort((a, b) => b.totalQueries - a.totalQueries)
        .slice(0, 5)
        .map(c => ({ 
          name: c.name, 
          type: c.databaseType,
          queries: c.totalQueries, 
          successRate: c.totalQueries > 0 ? (c.successfulQueries / c.totalQueries) * 100 : 0
        }))
    };
  }

  private async getConnection(connector: DatabaseConnector): Promise<any> {
    // Check connection pool
    if (connector.enableConnectionPooling && this.connectionPool.has(connector.id)) {
      const pooledConnection = this.connectionPool.get(connector.id);
      if (pooledConnection && !pooledConnection.ended) {
        return pooledConnection;
      }
    }

    let connection: any;

    switch (connector.databaseType) {
      case 'postgresql':
        connection = await this.createPostgreSQLConnection(connector);
        break;
      case 'mongodb':
        connection = await this.createMongoDBConnection(connector);
        break;
      case 'mysql':
        connection = await this.createMySQLConnection(connector);
        break;
      default:
        throw new Error(`Database type ${connector.databaseType} not supported`);
    }

    // Store in connection pool
    if (connector.enableConnectionPooling) {
      this.connectionPool.set(connector.id, connection);
    }

    return connection;
  }

  private async createPostgreSQLConnection(connector: DatabaseConnector): Promise<PostgreSQLClient> {
    const config: any = {
      host: connector.host,
      port: connector.port,
      database: connector.database,
      user: connector.username,
      password: this.decrypt(connector.password),
      connectionTimeoutMillis: connector.connectionTimeout,
      idleTimeoutMillis: connector.idleTimeout,
      max: connector.maxConnections
    };

    if (connector.useSSL) {
      config.ssl = connector.sslConfig || { rejectUnauthorized: false };
    }

    const client = new PostgreSQLClient(config);
    await client.connect();
    return client;
  }

  private async createMongoDBConnection(connector: DatabaseConnector): Promise<Db> {
    let uri: string;
    
    if (connector.connectionString) {
      uri = this.decrypt(connector.connectionString);
    } else {
      const password = encodeURIComponent(this.decrypt(connector.password));
      uri = `mongodb://${connector.username}:${password}@${connector.host}:${connector.port}/${connector.database}`;
      
      if (connector.useSSL) {
        uri += '?ssl=true';
      }
    }

    const client = new MongoClient(uri, {
      connectTimeoutMS: connector.connectionTimeout,
      maxPoolSize: connector.maxConnections,
      ...connector.additionalOptions
    });

    await client.connect();
    return client.db(connector.database);
  }

  private async createMySQLConnection(connector: DatabaseConnector): Promise<any> {
    // MySQL implementation would go here
    // For now, we'll use the same PostgreSQL client as an example
    throw new Error('MySQL connector not yet implemented');
  }

  private async executeSQL(connection: any, query: string, parameters: any[]): Promise<any> {
    if (connection.query) {
      // PostgreSQL/MySQL style
      return await connection.query(query, parameters);
    }
    throw new Error('Invalid SQL connection');
  }

  private async executeMongoDB(db: Db, query: string, options: QueryOptions): Promise<any> {
    // Parse MongoDB query (simplified - in production you'd want a proper parser)
    if (query.startsWith('show collections')) {
      const collections = await db.listCollections().toArray();
      return collections.map(c => c.name);
    }
    
    // Simple find operation parsing
    const findMatch = query.match(/db\.(\w+)\.find\((.*)\)/);
    if (findMatch) {
      const collection = findMatch[1];
      const queryObj = findMatch[2] ? JSON.parse(findMatch[2]) : {};
      const limit = options.maxRows || 100;
      
      return await db.collection(collection).find(queryObj).limit(limit).toArray();
    }

    throw new Error('MongoDB query parsing not implemented for this query type');
  }

  private getDatabaseDefaults(databaseType: string): Partial<DatabaseConnector> {
    const defaults: Record<string, Partial<DatabaseConnector>> = {
      postgresql: { port: 5432 },
      mongodb: { port: 27017 },
      mysql: { port: 3306 },
      redis: { port: 6379 },
      sqlite: { port: 0 }
    };

    return defaults[databaseType] || {};
  }

  private determineQueryType(query: string): string {
    const trimmedQuery = query.trim().toLowerCase();
    
    if (trimmedQuery.startsWith('select')) return 'select';
    if (trimmedQuery.startsWith('insert')) return 'insert';
    if (trimmedQuery.startsWith('update')) return 'update';
    if (trimmedQuery.startsWith('delete')) return 'delete';
    if (trimmedQuery.startsWith('create')) return 'create';
    if (trimmedQuery.startsWith('drop')) return 'drop';
    if (trimmedQuery.startsWith('alter')) return 'alter';
    if (trimmedQuery.includes('find')) return 'find';
    if (trimmedQuery.includes('aggregate')) return 'aggregate';
    
    return 'other';
  }

  private clearConnectionPool(connectorId: number): void {
    const connection = this.connectionPool.get(connectorId);
    if (connection) {
      if (connection.end) connection.end();
      if (connection.close) connection.close();
      this.connectionPool.delete(connectorId);
    }
  }

  private async updateConnectorStats(
    connector: DatabaseConnector,
    success: boolean,
    executionTime: number,
    queryType: string,
    error?: string
  ): Promise<void> {
    connector.totalQueries++;
    connector.totalExecutionTime = Number(connector.totalExecutionTime) + executionTime;
    connector.averageExecutionTime = Number(connector.totalExecutionTime) / connector.totalQueries;
    connector.lastQueryAt = new Date();

    if (success) {
      connector.successfulQueries++;
      connector.lastError = null;
      
      if (queryType === 'test') {
        connector.lastConnectionAt = new Date();
      }
    } else {
      connector.failedQueries++;
      connector.lastError = error || null;
      
      if (error?.toLowerCase().includes('connection')) {
        connector.connectionErrors++;
      }
    }

    if (executionTime > connector.slowQueryThreshold) {
      connector.slowQueries++;
    }

    await this.getRepository().save(connector);
  }

  private encrypt(text: string): string {
    const cipher = crypto.createCipher('aes-256-cbc', this.encryptionKey);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  }

  private decrypt(text: string): string {
    const decipher = crypto.createDecipher('aes-256-cbc', this.encryptionKey);
    let decrypted = decipher.update(text, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }
}

export const databaseConnectorService = new DatabaseConnectorService();