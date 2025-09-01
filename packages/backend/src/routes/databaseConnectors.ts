import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { databaseConnectorService } from '../services/databaseConnectorService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Get all database connectors for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const connectors = await databaseConnectorService.getUserDatabaseConnectors(userId);
    
    // Remove sensitive data from response
    const sanitizedConnectors = connectors.map(connector => ({
      id: connector.id,
      name: connector.name,
      description: connector.description,
      databaseType: connector.databaseType,
      host: connector.host,
      port: connector.port,
      database: connector.database,
      username: connector.username,
      useSSL: connector.useSSL,
      maxConnections: connector.maxConnections,
      connectionTimeout: connector.connectionTimeout,
      idleTimeout: connector.idleTimeout,
      enableConnectionPooling: connector.enableConnectionPooling,
      enableQueryLogging: connector.enableQueryLogging,
      enableSlowQueryLogging: connector.enableSlowQueryLogging,
      slowQueryThreshold: connector.slowQueryThreshold,
      enableRetries: connector.enableRetries,
      maxRetries: connector.maxRetries,
      retryDelay: connector.retryDelay,
      isActive: connector.isActive,
      totalQueries: connector.totalQueries,
      successfulQueries: connector.successfulQueries,
      failedQueries: connector.failedQueries,
      totalExecutionTime: connector.totalExecutionTime,
      averageExecutionTime: connector.averageExecutionTime,
      slowQueries: connector.slowQueries,
      connectionErrors: connector.connectionErrors,
      lastConnectionAt: connector.lastConnectionAt,
      lastQueryAt: connector.lastQueryAt,
      createdAt: connector.createdAt,
      updatedAt: connector.updatedAt
    }));

    res.json(sanitizedConnectors);
  } catch (error) {
    logger.error('Failed to get database connectors:', error);
    res.status(500).json({ error: 'Failed to get database connectors' });
  }
});

// Get specific database connector
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const connectorId = parseInt(req.params.id);
    const connector = await databaseConnectorService.getDatabaseConnector(connectorId, userId);
    
    // Remove sensitive data
    const sanitizedConnector = {
      id: connector.id,
      name: connector.name,
      description: connector.description,
      databaseType: connector.databaseType,
      host: connector.host,
      port: connector.port,
      database: connector.database,
      username: connector.username,
      useSSL: connector.useSSL,
      maxConnections: connector.maxConnections,
      connectionTimeout: connector.connectionTimeout,
      idleTimeout: connector.idleTimeout,
      enableConnectionPooling: connector.enableConnectionPooling,
      enableQueryLogging: connector.enableQueryLogging,
      enableSlowQueryLogging: connector.enableSlowQueryLogging,
      slowQueryThreshold: connector.slowQueryThreshold,
      enableRetries: connector.enableRetries,
      maxRetries: connector.maxRetries,
      retryDelay: connector.retryDelay,
      isActive: connector.isActive,
      totalQueries: connector.totalQueries,
      successfulQueries: connector.successfulQueries,
      failedQueries: connector.failedQueries,
      totalExecutionTime: connector.totalExecutionTime,
      averageExecutionTime: connector.averageExecutionTime,
      slowQueries: connector.slowQueries,
      connectionErrors: connector.connectionErrors,
      lastConnectionAt: connector.lastConnectionAt,
      lastQueryAt: connector.lastQueryAt,
      createdAt: connector.createdAt,
      updatedAt: connector.updatedAt
    };
    
    res.json(sanitizedConnector);
  } catch (error) {
    logger.error('Failed to get database connector:', error);
    res.status(404).json({ error: error instanceof Error ? error.message : 'Database connector not found' });
  }
});

// Create new database connector
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const connector = await databaseConnectorService.createDatabaseConnector(userId, req.body);
    
    res.status(201).json({
      id: connector.id,
      name: connector.name,
      databaseType: connector.databaseType,
      message: 'Database connector created successfully'
    });
  } catch (error) {
    logger.error('Failed to create database connector:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create database connector' });
  }
});

// Update database connector
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const connectorId = parseInt(req.params.id);
    const connector = await databaseConnectorService.updateDatabaseConnector(connectorId, userId, req.body);
    
    res.json({
      id: connector.id,
      name: connector.name,
      databaseType: connector.databaseType,
      message: 'Database connector updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update database connector:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update database connector' });
  }
});

// Delete database connector
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const connectorId = parseInt(req.params.id);
    await databaseConnectorService.deleteDatabaseConnector(connectorId, userId);
    
    res.json({ message: 'Database connector deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete database connector:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete database connector' });
  }
});

// Test database connection
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const connectorId = parseInt(req.params.id);
    const result = await databaseConnectorService.testConnection(connectorId, userId);
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to test database connection:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to test database connection' });
  }
});

// Execute query
router.post('/:id/execute', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const connectorId = parseInt(req.params.id);
    const { query, parameters, options } = req.body;
    
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required and must be a string' });
    }
    
    const result = await databaseConnectorService.executeQuery(connectorId, userId, query, {
      parameters,
      ...options
    });
    
    res.json(result);
  } catch (error) {
    logger.error('Failed to execute query:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to execute query' });
  }
});

// Execute bulk queries
router.post('/:id/execute-bulk', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const connectorId = parseInt(req.params.id);
    const { queries } = req.body;
    
    if (!queries || !Array.isArray(queries) || queries.length === 0) {
      return res.status(400).json({ error: 'Queries array is required' });
    }
    
    const results = await databaseConnectorService.executeBulkQuery(connectorId, userId, queries);
    res.json(results);
  } catch (error) {
    logger.error('Failed to execute bulk queries:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to execute bulk queries' });
  }
});

// Get database schema
router.get('/:id/schema', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const connectorId = parseInt(req.params.id);
    const schema = await databaseConnectorService.getSchema(connectorId, userId);
    
    res.json(schema);
  } catch (error) {
    logger.error('Failed to get database schema:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get database schema' });
  }
});

// Get table info
router.get('/:id/tables/:tableName', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const connectorId = parseInt(req.params.id);
    const tableName = req.params.tableName;
    const tableInfo = await databaseConnectorService.getTableInfo(connectorId, userId, tableName);
    
    res.json(tableInfo);
  } catch (error) {
    logger.error('Failed to get table info:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get table info' });
  }
});

// Get connector statistics
router.get('/:id/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const connectorId = parseInt(req.params.id);
    const stats = await databaseConnectorService.getConnectorStats(connectorId, userId);
    
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get connector stats:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get connector statistics' });
  }
});

// Get database type examples
router.get('/examples/:databaseType', authMiddleware, async (req, res) => {
  try {
    const { databaseType } = req.params;
    
    const examples = {
      postgresql: {
        description: 'PostgreSQL database connector',
        configuration: {
          name: 'Production PostgreSQL',
          databaseType: 'postgresql',
          host: 'localhost',
          port: 5432,
          database: 'myapp',
          username: 'postgres',
          password: '••••••••',
          useSSL: true,
          maxConnections: 10,
          connectionTimeout: 30000,
          enableConnectionPooling: true
        },
        sampleQueries: [
          'SELECT * FROM users LIMIT 10',
          'INSERT INTO users (name, email) VALUES ($1, $2)',
          'UPDATE users SET last_login = NOW() WHERE id = $1',
          'DELETE FROM sessions WHERE expires_at < NOW()'
        ]
      },
      mongodb: {
        description: 'MongoDB database connector',
        configuration: {
          name: 'Production MongoDB',
          databaseType: 'mongodb',
          host: 'localhost',
          port: 27017,
          database: 'myapp',
          username: 'mongodb',
          password: '••••••••',
          useSSL: true,
          connectionString: 'mongodb://username:password@host:port/database',
          maxConnections: 10
        },
        sampleQueries: [
          '{ "collection": "users", "operation": "find", "query": {} }',
          '{ "collection": "users", "operation": "insertOne", "document": {"name": "John", "email": "john@example.com"} }',
          '{ "collection": "users", "operation": "updateOne", "filter": {"_id": "ObjectId()"}, "update": {"$set": {"lastLogin": "new Date()"}} }',
          '{ "collection": "sessions", "operation": "deleteMany", "filter": {"expiresAt": {"$lt": "new Date()"}} }'
        ]
      },
      mysql: {
        description: 'MySQL database connector',
        configuration: {
          name: 'Production MySQL',
          databaseType: 'mysql',
          host: 'localhost',
          port: 3306,
          database: 'myapp',
          username: 'mysql',
          password: '••••••••',
          useSSL: true,
          maxConnections: 10,
          connectionTimeout: 30000
        },
        sampleQueries: [
          'SELECT * FROM users LIMIT 10',
          'INSERT INTO users (name, email) VALUES (?, ?)',
          'UPDATE users SET last_login = NOW() WHERE id = ?',
          'DELETE FROM sessions WHERE expires_at < NOW()'
        ]
      },
      redis: {
        description: 'Redis database connector',
        configuration: {
          name: 'Production Redis',
          databaseType: 'redis',
          host: 'localhost',
          port: 6379,
          password: '••••••••',
          maxConnections: 10,
          connectionTimeout: 30000
        },
        sampleQueries: [
          'GET user:123',
          'SET user:123 "{"name":"John","email":"john@example.com"}"',
          'HGETALL user:profile:123',
          'LPUSH notifications:user:123 "New message"',
          'EXPIRE session:abc123 3600'
        ]
      },
      sqlite: {
        description: 'SQLite database connector',
        configuration: {
          name: 'Local SQLite',
          databaseType: 'sqlite',
          database: '/path/to/database.db',
          connectionTimeout: 30000,
          enableQueryLogging: true
        },
        sampleQueries: [
          'SELECT * FROM users LIMIT 10',
          'INSERT INTO users (name, email) VALUES (?, ?)',
          'UPDATE users SET last_login = datetime(\'now\') WHERE id = ?',
          'DELETE FROM sessions WHERE expires_at < datetime(\'now\')'
        ]
      }
    };
    
    const databaseExamples = examples[databaseType as keyof typeof examples];
    if (!databaseExamples) {
      return res.status(404).json({ error: 'No examples available for this database type' });
    }
    
    res.json(databaseExamples);
  } catch (error) {
    logger.error('Failed to get database examples:', error);
    res.status(500).json({ error: 'Failed to get database examples' });
  }
});

export { router as databaseConnectorRoutes };