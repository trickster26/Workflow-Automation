import { Repository } from 'typeorm';
import { DatabaseConfig } from '../entities/DatabaseConfig.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';
import crypto from 'crypto';
import mysql from 'mysql2/promise';
import pg from 'pg';
import { MongoClient } from 'mongodb';
import sqlite3 from 'sqlite3';
import { createClient as createRedisClient } from 'redis';

export interface DatabaseQuery {
  query: string;
  parameters?: any[];
}

export interface DatabaseQueryResult {
  rows: any[];
  fields?: any[];
  rowCount: number;
}

export class DatabaseConfigService {
  private databaseConfigRepo?: Repository<DatabaseConfig>;
  private connections: Map<number, any> = new Map();

  private getRepository(): Repository<DatabaseConfig> {
    if (!this.databaseConfigRepo) {
      this.databaseConfigRepo = getAppDataSource().getRepository(DatabaseConfig);
    }
    return this.databaseConfigRepo;
  }

  // Encrypt password before storing
  private encryptPassword(password: string): string {
    const algorithm = 'aes-256-cbc';
    const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipher(algorithm, key);
    let encrypted = cipher.update(password, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }

  // Decrypt password when retrieving
  private decryptPassword(encryptedPassword: string): string {
    try {
      const algorithm = 'aes-256-cbc';
      const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production';
      const parts = encryptedPassword.split(':');
      const iv = Buffer.from(parts[0], 'hex');
      const encrypted = parts[1];
      const decipher = crypto.createDecipher(algorithm, key);
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch (error) {
      logger.error('Failed to decrypt password:', error);
      return encryptedPassword; // Fallback to original
    }
  }

  // Create database configuration
  async createDatabaseConfig(userId: number, config: Partial<DatabaseConfig>): Promise<DatabaseConfig> {
    const databaseConfig = this.getRepository().create({
      ...config,
      userId,
      password: this.encryptPassword(config.password || ''),
    });

    const saved = await this.getRepository().save(databaseConfig);
    
    // Test the configuration
    await this.testDatabaseConfig(saved.id);
    
    logger.info('Database configuration created:', { configId: saved.id, name: saved.name });
    return saved;
  }

  // Get all database configurations for a user
  async getUserDatabaseConfigs(userId: number): Promise<DatabaseConfig[]> {
    return this.getRepository().find({
      where: { userId, isActive: true },
      order: { priority: 'ASC', id: 'ASC' },
    });
  }

  // Update database configuration
  async updateDatabaseConfig(configId: number, userId: number, updates: Partial<DatabaseConfig>): Promise<DatabaseConfig> {
    const config = await this.getRepository().findOne({
      where: { id: configId, userId },
    });

    if (!config) {
      throw new Error('Database configuration not found');
    }

    if (updates.password) {
      updates.password = this.encryptPassword(updates.password);
    }

    await this.getRepository().update(configId, updates);
    
    // Remove cached connection
    this.connections.delete(configId);
    
    const updated = await this.getRepository().findOneOrFail({
      where: { id: configId },
    });

    logger.info('Database configuration updated:', { configId, name: updated.name });
    return updated;
  }

  // Delete database configuration
  async deleteDatabaseConfig(configId: number, userId: number): Promise<void> {
    const result = await this.getRepository().delete({ id: configId, userId });
    
    if (result.affected === 0) {
      throw new Error('Database configuration not found');
    }

    // Remove cached connection
    const connection = this.connections.get(configId);
    if (connection) {
      try {
        if (connection.end) await connection.end();
        if (connection.close) await connection.close();
        if (connection.quit) await connection.quit();
        if (connection.disconnect) await connection.disconnect();
      } catch (error) {
        logger.warn('Error closing database connection:', error);
      }
    }
    this.connections.delete(configId);
    
    logger.info('Database configuration deleted:', { configId });
  }

  // Create connection for database config
  private async createDatabaseConnection(config: DatabaseConfig): Promise<any> {
    const decryptedPassword = this.decryptPassword(config.password);
    
    switch (config.provider.toLowerCase()) {
      case 'mysql':
        return mysql.createConnection({
          host: config.host,
          port: config.port,
          user: config.username,
          password: decryptedPassword,
          database: config.database,
          ssl: config.ssl,
          timeout: config.connectionTimeout,
          ...config.additionalOptions,
        });

      case 'postgresql':
        const { Pool } = pg;
        return new Pool({
          host: config.host,
          port: config.port,
          user: config.username,
          password: decryptedPassword,
          database: config.database,
          ssl: config.ssl,
          connectionTimeoutMillis: config.connectionTimeout,
          max: config.maxConnections,
          ...config.additionalOptions,
        });

      case 'mongodb':
        const uri = config.connectionString || 
          `mongodb://${config.username}:${decryptedPassword}@${config.host}:${config.port}/${config.database}`;
        return MongoClient.connect(uri, {
          serverSelectionTimeoutMS: config.connectionTimeout,
          ...config.additionalOptions,
        });

      case 'sqlite':
        return new Promise((resolve, reject) => {
          const db = new sqlite3.Database(config.database, (err) => {
            if (err) reject(err);
            else resolve(db);
          });
        });

      case 'redis':
        return createRedisClient({
          socket: {
            host: config.host,
            port: config.port,
          },
          password: decryptedPassword,
          database: parseInt(config.database),
          ...config.additionalOptions,
        });

      case 'mssql':
        const mssql = await import('mssql');
        return mssql.connect({
          server: config.host,
          port: config.port,
          user: config.username,
          password: decryptedPassword,
          database: config.database,
          options: {
            encrypt: config.ssl,
            trustServerCertificate: true,
          },
          connectionTimeout: config.connectionTimeout,
          pool: {
            max: config.maxConnections,
          },
          ...config.additionalOptions,
        });

      default:
        throw new Error(`Unsupported database provider: ${config.provider}`);
    }
  }

  // Test database configuration
  async testDatabaseConfig(configId: number): Promise<boolean> {
    const config = await this.getRepository().findOne({
      where: { id: configId },
    });

    if (!config) {
      throw new Error('Database configuration not found');
    }

    try {
      const connection = await this.createDatabaseConnection(config);
      
      // Test connection based on provider
      switch (config.provider.toLowerCase()) {
        case 'mysql':
          await connection.execute('SELECT 1');
          await connection.end();
          break;

        case 'postgresql':
          const client = await connection.connect();
          await client.query('SELECT 1');
          client.release();
          await connection.end();
          break;

        case 'mongodb':
          await connection.db().admin().ping();
          await connection.close();
          break;

        case 'sqlite':
          await new Promise((resolve, reject) => {
            connection.get('SELECT 1', (err: any) => {
              if (err) reject(err);
              else resolve(true);
            });
          });
          connection.close();
          break;

        case 'redis':
          await connection.connect();
          await connection.ping();
          await connection.disconnect();
          break;

        case 'mssql':
          await connection.request().query('SELECT 1');
          await connection.close();
          break;
      }
      
      logger.info('Database configuration test successful:', { configId, name: config.name });
      return true;
    } catch (error) {
      logger.error('Database configuration test failed:', { configId, error });
      throw new Error(`Database configuration test failed: ${error}`);
    }
  }

  // Execute query using specified config
  async executeQuery(configId: number, userId: number, query: DatabaseQuery): Promise<DatabaseQueryResult> {
    const config = await this.getRepository().findOne({
      where: { id: configId, userId, isActive: true },
    });

    if (!config) {
      throw new Error('Database configuration not found or inactive');
    }

    // Get or create connection
    let connection = this.connections.get(configId);
    if (!connection) {
      connection = await this.createDatabaseConnection(config);
      this.connections.set(configId, connection);
    }

    try {
      let result: DatabaseQueryResult;

      switch (config.provider.toLowerCase()) {
        case 'mysql':
          const [rows, fields] = await connection.execute(query.query, query.parameters);
          result = { rows: Array.isArray(rows) ? rows : [rows], fields, rowCount: Array.isArray(rows) ? rows.length : 1 };
          break;

        case 'postgresql':
          const client = await connection.connect();
          const pgResult = await client.query(query.query, query.parameters);
          client.release();
          result = { rows: pgResult.rows, fields: pgResult.fields, rowCount: pgResult.rowCount };
          break;

        case 'mongodb':
          const db = connection.db(config.database);
          // For MongoDB, parse JSON query
          const mongoQuery = JSON.parse(query.query);
          const collection = db.collection(mongoQuery.collection);
          const mongoResult = await collection.find(mongoQuery.filter || {}).toArray();
          result = { rows: mongoResult, rowCount: mongoResult.length };
          break;

        case 'sqlite':
          result = await new Promise((resolve, reject) => {
            connection.all(query.query, query.parameters, (err: any, rows: any[]) => {
              if (err) reject(err);
              else resolve({ rows: rows || [], rowCount: rows?.length || 0 });
            });
          });
          break;

        case 'redis':
          // For Redis, execute command
          const redisResult = await connection.sendCommand(query.query.split(' '));
          result = { rows: [{ result: redisResult }], rowCount: 1 };
          break;

        case 'mssql':
          const mssqlResult = await connection.request().query(query.query);
          result = { rows: mssqlResult.recordset, rowCount: mssqlResult.rowsAffected[0] };
          break;

        default:
          throw new Error(`Unsupported database provider: ${config.provider}`);
      }

      logger.info('Database query executed successfully:', {
        configId: config.id,
        configName: config.name,
        provider: config.provider,
        rowCount: result.rowCount,
      });

      return result;
    } catch (error) {
      logger.error('Failed to execute database query:', error);
      throw error;
    }
  }

  // Get database configurations statistics
  async getDatabaseStats(userId: number): Promise<any> {
    const configs = await this.getUserDatabaseConfigs(userId);
    
    return configs.map(config => ({
      id: config.id,
      name: config.name,
      provider: config.provider,
      host: config.host,
      database: config.database,
      isActive: config.isActive,
      maxConnections: config.maxConnections,
      connectionTimeout: config.connectionTimeout,
    }));
  }
}

// Export singleton instance
export const databaseConfigService = new DatabaseConfigService();