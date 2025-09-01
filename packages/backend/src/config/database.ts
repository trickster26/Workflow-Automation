import { DataSourceOptions } from 'typeorm';
import { User } from '../entities/User.js';
import { Workflow } from '../entities/Workflow.js';
import { WorkflowExecution } from '../entities/WorkflowExecution.js';
import { Tag } from '../entities/Tag.js';
import { WhiteLabelSettings } from '../entities/WhiteLabelSettings.js';
import { ApiKey } from '../entities/ApiKey.js';
import { EmailConfig } from '../entities/EmailConfig.js';
import { SmsConfig } from '../entities/SmsConfig.js';
import { DatabaseConfig } from '../entities/DatabaseConfig.js';
import { WebhookConfig } from '../entities/WebhookConfig.js';
import { HttpRequestConfig } from '../entities/HttpRequestConfig.js';
import { FileStorageConfig } from '../entities/FileStorageConfig.js';
import { ApiServiceConfig } from '../entities/ApiServiceConfig.js';
import { ScheduleTrigger } from '../entities/ScheduleTrigger.js';
import { DataTransform } from '../entities/DataTransform.js';
import { ConditionalLogic } from '../entities/ConditionalLogic.js';
import { GoogleSheetsConfig } from '../entities/GoogleSheetsConfig.js';
import { NotificationConfig } from '../entities/NotificationConfig.js';
import { DatabaseConnector } from '../entities/DatabaseConnector.js';
import { EmailAutomation } from '../entities/EmailAutomation.js';
import { WorkflowEngine } from '../entities/WorkflowEngine.js';
import { ErrorHandler, ErrorLog } from '../entities/ErrorHandler.js';
import { WorkflowTemplate, TemplateReview, TemplateInstallation } from '../entities/WorkflowTemplate.js';
import { MonitoringDashboard, SystemMetric, SystemAlert, SystemLog, PerformanceMetric, AuditLog } from '../entities/MonitoringDashboard.js';

export function getDatabaseConfig(): DataSourceOptions {
  return {
    type: 'mysql',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    username: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'workflow_platform',
    entities: [
      User,
      Workflow,
      WorkflowExecution,
      Tag,
      WhiteLabelSettings,
      ApiKey,
      EmailConfig,
      SmsConfig,
      DatabaseConfig,
      WebhookConfig,
      HttpRequestConfig,
      FileStorageConfig,
      ApiServiceConfig,
      ScheduleTrigger,
      DataTransform,
      ConditionalLogic,
      GoogleSheetsConfig,
      NotificationConfig,
      DatabaseConnector,
      EmailAutomation,
      WorkflowEngine,
      ErrorHandler,
      ErrorLog,
      WorkflowTemplate,
      TemplateReview,
      TemplateInstallation,
      MonitoringDashboard,
      SystemMetric,
      SystemAlert,
      SystemLog,
      PerformanceMetric,
      AuditLog
    ],
    synchronize: process.env.NODE_ENV !== 'production',
    logging: process.env.NODE_ENV === 'development',
    charset: 'utf8mb4',
    timezone: 'Z',
    extra: {
      connectionLimit: 10,
    },
    migrations: ['src/migrations/*.ts'],
    subscribers: ['src/subscribers/*.ts'],
  };
}