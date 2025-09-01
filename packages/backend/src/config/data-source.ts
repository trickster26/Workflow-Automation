import { DataSource, DataSourceOptions } from 'typeorm';
import { getDatabaseConfig } from './database.js';
import { logger } from './logger.js';

let AppDataSource: DataSource;

// Initialize the data source
export async function initializeDatabase() {
  if (!AppDataSource) {
    const databaseConfig = getDatabaseConfig();
    logger.info('Database config', {
      host: (databaseConfig as any).host,
      port: (databaseConfig as any).port,
      username: (databaseConfig as any).username,
      database: (databaseConfig as any).database,
      password: (databaseConfig as any).password ? '[HIDDEN]' : 'NOT_SET'
    });
    
    AppDataSource = new DataSource(databaseConfig);
  }
  
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  return AppDataSource;
}

export function getAppDataSource(): DataSource {
  if (!AppDataSource) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return AppDataSource;
}

export { AppDataSource };