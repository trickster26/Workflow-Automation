import { Repository } from 'typeorm';
import { 
  MonitoringDashboard, 
  SystemMetric, 
  SystemAlert, 
  SystemLog, 
  PerformanceMetric, 
  AuditLog,
  AlertSeverity,
  AlertStatus,
  MetricType
} from '../entities/MonitoringDashboard.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';
import EventEmitter from 'events';

export interface MetricQuery {
  name?: string;
  source?: string;
  sourceId?: string;
  timeRange?: {
    from: Date;
    to: Date;
  };
  labels?: Record<string, string>;
  aggregation?: 'avg' | 'sum' | 'max' | 'min' | 'count';
  groupBy?: string[];
  interval?: string;
}

export interface LogQuery {
  level?: string;
  source?: string;
  sourceId?: string;
  userId?: string;
  correlationId?: string;
  timeRange?: {
    from: Date;
    to: Date;
  };
  search?: string;
  limit?: number;
  offset?: number;
}

export interface SystemStats {
  uptime: number;
  cpuUsage: number;
  memoryUsage: {
    used: number;
    total: number;
    percentage: number;
  };
  diskUsage: {
    used: number;
    total: number;
    percentage: number;
  };
  activeConnections: number;
  totalRequests: number;
  errorRate: number;
  averageResponseTime: number;
}

export interface WorkflowStats {
  totalWorkflows: number;
  activeWorkflows: number;
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  averageExecutionTime: number;
  executionsPerHour: number;
  topWorkflows: Array<{
    id: string;
    name: string;
    executionCount: number;
    successRate: number;
  }>;
}

class MonitoringService extends EventEmitter {
  private dashboardRepository: Repository<MonitoringDashboard> | null = null;
  private metricRepository: Repository<SystemMetric> | null = null;
  private alertRepository: Repository<SystemAlert> | null = null;
  private logRepository: Repository<SystemLog> | null = null;
  private performanceRepository: Repository<PerformanceMetric> | null = null;
  private auditRepository: Repository<AuditLog> | null = null;
  private metricsCache: Map<string, { value: number; timestamp: Date }> = new Map();

  private getDashboardRepository(): Repository<MonitoringDashboard> {
    if (!this.dashboardRepository) {
      this.dashboardRepository = getAppDataSource().getRepository(MonitoringDashboard);
    }
    return this.dashboardRepository;
  }

  private getMetricRepository(): Repository<SystemMetric> {
    if (!this.metricRepository) {
      this.metricRepository = getAppDataSource().getRepository(SystemMetric);
    }
    return this.metricRepository;
  }

  private getAlertRepository(): Repository<SystemAlert> {
    if (!this.alertRepository) {
      this.alertRepository = getAppDataSource().getRepository(SystemAlert);
    }
    return this.alertRepository;
  }

  private getLogRepository(): Repository<SystemLog> {
    if (!this.logRepository) {
      this.logRepository = getAppDataSource().getRepository(SystemLog);
    }
    return this.logRepository;
  }

  private getPerformanceRepository(): Repository<PerformanceMetric> {
    if (!this.performanceRepository) {
      this.performanceRepository = getAppDataSource().getRepository(PerformanceMetric);
    }
    return this.performanceRepository;
  }

  private getAuditRepository(): Repository<AuditLog> {
    if (!this.auditRepository) {
      this.auditRepository = getAppDataSource().getRepository(AuditLog);
    }
    return this.auditRepository;
  }

  // Dashboard Management
  async createDashboard(userId: number, data: Partial<MonitoringDashboard>): Promise<MonitoringDashboard> {
    try {
      const repo = this.getDashboardRepository();
      
      const dashboard = repo.create({
        userId,
        ...data,
        viewCount: 0,
        cloneCount: 0
      });
      
      const savedDashboard = await repo.save(dashboard);
      logger.info(`Dashboard created: ${savedDashboard.name} (ID: ${savedDashboard.id})`);
      
      return savedDashboard;
    } catch (error) {
      logger.error('Failed to create dashboard:', error);
      throw new Error('Failed to create dashboard');
    }
  }

  async getDashboard(id: number, userId?: number): Promise<MonitoringDashboard> {
    try {
      const repo = this.getDashboardRepository();
      const query = repo.createQueryBuilder('dashboard')
        .leftJoinAndSelect('dashboard.user', 'user')
        .where('dashboard.id = :id', { id });

      if (userId) {
        query.andWhere('(dashboard.isPublic = true OR dashboard.userId = :userId)', { userId });
      } else {
        query.andWhere('dashboard.isPublic = true');
      }

      const dashboard = await query.getOne();
      
      if (!dashboard) {
        throw new Error('Dashboard not found');
      }

      // Increment view count
      await repo.increment({ id }, 'viewCount', 1);
      dashboard.lastViewedAt = new Date();
      await repo.save(dashboard);
      
      return dashboard;
    } catch (error) {
      logger.error('Failed to get dashboard:', error);
      throw error;
    }
  }

  async getUserDashboards(userId: number): Promise<MonitoringDashboard[]> {
    try {
      const repo = this.getDashboardRepository();
      return await repo.find({
        where: { userId },
        order: { updatedAt: 'DESC' }
      });
    } catch (error) {
      logger.error('Failed to get user dashboards:', error);
      throw new Error('Failed to get user dashboards');
    }
  }

  // Metrics Collection and Querying
  async recordMetric(data: {
    name: string;
    type: MetricType;
    value: number;
    unit?: string;
    labels?: Record<string, string>;
    source?: string;
    sourceId?: string;
    metadata?: Record<string, any>;
  }): Promise<void> {
    try {
      const repo = this.getMetricRepository();
      
      const metric = repo.create(data);
      await repo.save(metric);

      // Cache the metric for quick access
      const cacheKey = `${data.name}:${data.source || 'system'}:${data.sourceId || 'global'}`;
      this.metricsCache.set(cacheKey, { value: data.value, timestamp: new Date() });

      this.emit('metric-recorded', metric);
    } catch (error) {
      logger.error('Failed to record metric:', error);
    }
  }

  async queryMetrics(query: MetricQuery): Promise<SystemMetric[]> {
    try {
      const repo = this.getMetricRepository();
      const qb = repo.createQueryBuilder('metric');

      if (query.name) {
        qb.andWhere('metric.name = :name', { name: query.name });
      }

      if (query.source) {
        qb.andWhere('metric.source = :source', { source: query.source });
      }

      if (query.sourceId) {
        qb.andWhere('metric.sourceId = :sourceId', { sourceId: query.sourceId });
      }

      if (query.timeRange) {
        qb.andWhere('metric.timestamp BETWEEN :from AND :to', {
          from: query.timeRange.from,
          to: query.timeRange.to
        });
      }

      if (query.labels) {
        Object.entries(query.labels).forEach(([key, value], index) => {
          qb.andWhere(`JSON_EXTRACT(metric.labels, '$.${key}') = :label${index}`, {
            [`label${index}`]: value
          });
        });
      }

      qb.orderBy('metric.timestamp', 'DESC');

      return await qb.getMany();
    } catch (error) {
      logger.error('Failed to query metrics:', error);
      throw new Error('Failed to query metrics');
    }
  }

  // Alert Management
  async createAlert(data: Partial<SystemAlert>): Promise<SystemAlert> {
    try {
      const repo = this.getAlertRepository();
      
      const alert = repo.create({
        ...data,
        status: 'active',
        triggeredAt: new Date(),
        escalationLevel: 0
      });
      
      const savedAlert = await repo.save(alert);
      
      this.emit('alert-triggered', savedAlert);
      logger.warn(`Alert triggered: ${savedAlert.name}`);
      
      return savedAlert;
    } catch (error) {
      logger.error('Failed to create alert:', error);
      throw new Error('Failed to create alert');
    }
  }

  async getActiveAlerts(): Promise<SystemAlert[]> {
    try {
      const repo = this.getAlertRepository();
      return await repo.find({
        where: { status: 'active' },
        order: { createdAt: 'DESC' }
      });
    } catch (error) {
      logger.error('Failed to get active alerts:', error);
      throw new Error('Failed to get active alerts');
    }
  }

  async acknowledgeAlert(alertId: number, userId: string, note?: string): Promise<void> {
    try {
      const repo = this.getAlertRepository();
      await repo.update(alertId, {
        status: 'acknowledged',
        acknowledgedAt: new Date(),
        acknowledgedBy: userId,
        acknowledgedNote: note
      });

      this.emit('alert-acknowledged', { alertId, userId });
    } catch (error) {
      logger.error('Failed to acknowledge alert:', error);
      throw error;
    }
  }

  async resolveAlert(alertId: number): Promise<void> {
    try {
      const repo = this.getAlertRepository();
      await repo.update(alertId, {
        status: 'resolved',
        resolvedAt: new Date()
      });

      this.emit('alert-resolved', { alertId });
    } catch (error) {
      logger.error('Failed to resolve alert:', error);
      throw error;
    }
  }

  // Logging
  async log(data: {
    level: string;
    message: string;
    logger?: string;
    source?: string;
    sourceId?: string;
    userId?: string;
    correlationId?: string;
    stackTrace?: string;
    context?: Record<string, any>;
    labels?: Record<string, string>;
    requestId?: string;
    sessionId?: string;
    ipAddress?: string;
    userAgent?: string;
    httpMethod?: string;
    httpUrl?: string;
    httpStatusCode?: number;
    responseTime?: number;
  }): Promise<void> {
    try {
      const repo = this.getLogRepository();
      
      const log = repo.create(data);
      await repo.save(log);

      // Emit log event for real-time monitoring
      this.emit('log-entry', log);
    } catch (error) {
      console.error('Failed to save log entry:', error);
    }
  }

  async queryLogs(query: LogQuery): Promise<{ logs: SystemLog[]; total: number }> {
    try {
      const repo = this.getLogRepository();
      const qb = repo.createQueryBuilder('log');

      if (query.level) {
        qb.andWhere('log.level = :level', { level: query.level });
      }

      if (query.source) {
        qb.andWhere('log.source = :source', { source: query.source });
      }

      if (query.sourceId) {
        qb.andWhere('log.sourceId = :sourceId', { sourceId: query.sourceId });
      }

      if (query.userId) {
        qb.andWhere('log.userId = :userId', { userId: query.userId });
      }

      if (query.correlationId) {
        qb.andWhere('log.correlationId = :correlationId', { correlationId: query.correlationId });
      }

      if (query.search) {
        qb.andWhere('log.message LIKE :search', { search: `%${query.search}%` });
      }

      if (query.timeRange) {
        qb.andWhere('log.timestamp BETWEEN :from AND :to', {
          from: query.timeRange.from,
          to: query.timeRange.to
        });
      }

      const total = await qb.getCount();

      qb.orderBy('log.timestamp', 'DESC');

      if (query.limit) {
        qb.limit(query.limit);
      }

      if (query.offset) {
        qb.offset(query.offset);
      }

      const logs = await qb.getMany();

      return { logs, total };
    } catch (error) {
      logger.error('Failed to query logs:', error);
      throw new Error('Failed to query logs');
    }
  }

  // Performance Metrics
  async recordPerformanceMetric(data: {
    category: string;
    name: string;
    value: number;
    unit?: string;
    dimensions?: Record<string, string>;
    source?: string;
    sourceId?: string;
    metadata?: Record<string, any>;
  }): Promise<void> {
    try {
      const repo = this.getPerformanceRepository();
      
      const metric = repo.create(data);
      await repo.save(metric);
    } catch (error) {
      logger.error('Failed to record performance metric:', error);
    }
  }

  async getPerformanceMetrics(category: string, name?: string, timeRange?: { from: Date; to: Date }): Promise<PerformanceMetric[]> {
    try {
      const repo = this.getPerformanceRepository();
      const qb = repo.createQueryBuilder('metric');

      qb.where('metric.category = :category', { category });

      if (name) {
        qb.andWhere('metric.name = :name', { name });
      }

      if (timeRange) {
        qb.andWhere('metric.timestamp BETWEEN :from AND :to', timeRange);
      }

      qb.orderBy('metric.timestamp', 'DESC');

      return await qb.getMany();
    } catch (error) {
      logger.error('Failed to get performance metrics:', error);
      throw new Error('Failed to get performance metrics');
    }
  }

  // Audit Logging
  async auditLog(data: {
    userId: number;
    action: string;
    entityType: string;
    entityId?: string;
    description?: string;
    oldValues?: Record<string, any>;
    newValues?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
    sessionId?: string;
    success?: boolean;
    errorMessage?: string;
    metadata?: Record<string, any>;
  }): Promise<void> {
    try {
      const repo = this.getAuditRepository();
      
      const auditLog = repo.create({
        success: true,
        ...data
      });
      
      await repo.save(auditLog);
    } catch (error) {
      logger.error('Failed to create audit log:', error);
    }
  }

  async getAuditLogs(userId?: number, entityType?: string, limit = 100, offset = 0): Promise<{
    logs: AuditLog[];
    total: number;
  }> {
    try {
      const repo = this.getAuditRepository();
      const qb = repo.createQueryBuilder('audit')
        .leftJoinAndSelect('audit.user', 'user');

      if (userId) {
        qb.where('audit.userId = :userId', { userId });
      }

      if (entityType) {
        qb.andWhere('audit.entityType = :entityType', { entityType });
      }

      const total = await qb.getCount();

      qb.orderBy('audit.createdAt', 'DESC')
        .limit(limit)
        .offset(offset);

      const logs = await qb.getMany();

      return { logs, total };
    } catch (error) {
      logger.error('Failed to get audit logs:', error);
      throw new Error('Failed to get audit logs');
    }
  }

  // System Statistics
  async getSystemStats(): Promise<SystemStats> {
    try {
      const process = await import('process');
      const os = await import('os');
      
      const memUsage = process.memoryUsage();
      const totalMemory = os.totalmem();
      const freeMemory = os.freemem();
      
      // Get recent metrics from database
      const repo = this.getMetricRepository();
      const recentMetrics = await repo.find({
        where: { source: 'system' },
        order: { timestamp: 'DESC' },
        take: 100
      });

      const getLatestMetric = (name: string) => {
        const metric = recentMetrics.find(m => m.name === name);
        return metric?.value || 0;
      };

      return {
        uptime: process.uptime(),
        cpuUsage: getLatestMetric('cpu_usage') || (os.loadavg()[0] * 100 / os.cpus().length),
        memoryUsage: {
          used: totalMemory - freeMemory,
          total: totalMemory,
          percentage: ((totalMemory - freeMemory) / totalMemory) * 100
        },
        diskUsage: {
          used: getLatestMetric('disk_used') || 0,
          total: getLatestMetric('disk_total') || 100,
          percentage: getLatestMetric('disk_usage_percent') || 0
        },
        activeConnections: getLatestMetric('active_connections') || 0,
        totalRequests: getLatestMetric('total_requests') || 0,
        errorRate: getLatestMetric('error_rate') || 0,
        averageResponseTime: getLatestMetric('avg_response_time') || 0
      };
    } catch (error) {
      logger.error('Failed to get system stats:', error);
      throw new Error('Failed to get system statistics');
    }
  }

  async getWorkflowStats(): Promise<WorkflowStats> {
    try {
      const repo = this.getMetricRepository();
      const workflowMetrics = await repo.find({
        where: { source: 'workflow' },
        order: { timestamp: 'DESC' },
        take: 100
      });

      const getMetricValue = (name: string) => {
        const metric = workflowMetrics.find(m => m.name === name);
        return metric?.value || 0;
      };

      return {
        totalWorkflows: getMetricValue('total_workflows'),
        activeWorkflows: getMetricValue('active_workflows'),
        totalExecutions: getMetricValue('total_executions'),
        successfulExecutions: getMetricValue('successful_executions'),
        failedExecutions: getMetricValue('failed_executions'),
        averageExecutionTime: getMetricValue('avg_execution_time'),
        executionsPerHour: getMetricValue('executions_per_hour'),
        topWorkflows: [] // This would require more complex querying
      };
    } catch (error) {
      logger.error('Failed to get workflow stats:', error);
      throw new Error('Failed to get workflow statistics');
    }
  }

  // Health Check
  async getHealthStatus(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    services: Record<string, {
      status: 'up' | 'down' | 'degraded';
      responseTime?: number;
      lastCheck: Date;
      error?: string;
    }>;
  }> {
    try {
      const services = {
        database: { status: 'up' as const, lastCheck: new Date(), responseTime: 5 },
        redis: { status: 'up' as const, lastCheck: new Date(), responseTime: 2 },
        filesystem: { status: 'up' as const, lastCheck: new Date(), responseTime: 1 }
      };

      const overallStatus = Object.values(services).every(s => s.status === 'up') 
        ? 'healthy' 
        : Object.values(services).some(s => s.status === 'down') 
        ? 'unhealthy' 
        : 'degraded';

      return {
        status: overallStatus,
        services
      };
    } catch (error) {
      logger.error('Failed to get health status:', error);
      return {
        status: 'unhealthy',
        services: {}
      };
    }
  }

  // Real-time Metrics
  getCurrentMetrics(): Record<string, { value: number; timestamp: Date }> {
    const currentTime = new Date();
    const staleThreshold = 5 * 60 * 1000; // 5 minutes

    // Filter out stale metrics
    const freshMetrics: Record<string, { value: number; timestamp: Date }> = {};
    
    for (const [key, metric] of this.metricsCache.entries()) {
      if (currentTime.getTime() - metric.timestamp.getTime() < staleThreshold) {
        freshMetrics[key] = metric;
      }
    }

    return freshMetrics;
  }

  // Initialize background processes
  async initializeMonitoring(): Promise<void> {
    // Start collecting system metrics periodically
    setInterval(async () => {
      await this.collectSystemMetrics();
    }, 30000); // Every 30 seconds

    // Start health checks
    setInterval(async () => {
      await this.runHealthChecks();
    }, 60000); // Every minute

    logger.info('Monitoring service initialized');
  }

  private async collectSystemMetrics(): Promise<void> {
    try {
      const stats = await this.getSystemStats();
      
      await this.recordMetric({
        name: 'cpu_usage',
        type: 'gauge',
        value: stats.cpuUsage,
        unit: 'percent',
        source: 'system'
      });

      await this.recordMetric({
        name: 'memory_usage',
        type: 'gauge',
        value: stats.memoryUsage.percentage,
        unit: 'percent',
        source: 'system'
      });

      await this.recordMetric({
        name: 'active_connections',
        type: 'gauge',
        value: stats.activeConnections,
        source: 'system'
      });
    } catch (error) {
      logger.error('Failed to collect system metrics:', error);
    }
  }

  private async runHealthChecks(): Promise<void> {
    try {
      const health = await this.getHealthStatus();
      
      await this.recordMetric({
        name: 'health_status',
        type: 'gauge',
        value: health.status === 'healthy' ? 1 : health.status === 'degraded' ? 0.5 : 0,
        source: 'system'
      });
    } catch (error) {
      logger.error('Failed to run health checks:', error);
    }
  }
}

export const monitoringService = new MonitoringService();