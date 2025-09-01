import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { monitoringService } from '../services/monitoringService.js';
import { logger } from '../config/logger.js';

const router = Router();

// === PUBLIC ENDPOINTS (Health checks) ===

// Health check endpoint
router.get('/health', async (req, res) => {
  try {
    const health = await monitoringService.getHealthStatus();
    const statusCode = health.status === 'healthy' ? 200 : health.status === 'degraded' ? 206 : 503;
    res.status(statusCode).json(health);
  } catch (error) {
    logger.error('Failed to get health status:', error);
    res.status(503).json({ 
      status: 'unhealthy', 
      error: 'Health check failed',
      services: {}
    });
  }
});

// System status (basic metrics)
router.get('/status', async (req, res) => {
  try {
    const stats = await monitoringService.getSystemStats();
    const workflowStats = await monitoringService.getWorkflowStats();
    
    res.json({
      system: stats,
      workflows: workflowStats,
      timestamp: new Date()
    });
  } catch (error) {
    logger.error('Failed to get system status:', error);
    res.status(500).json({ error: 'Failed to get system status' });
  }
});

// === AUTHENTICATED ENDPOINTS ===

// Get dashboards for user
router.get('/dashboards', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const dashboards = await monitoringService.getUserDashboards(userId);
    res.json(dashboards);
  } catch (error) {
    logger.error('Failed to get dashboards:', error);
    res.status(500).json({ error: 'Failed to get dashboards' });
  }
});

// Get specific dashboard
router.get('/dashboards/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const dashboardId = parseInt(req.params.id);
    const dashboard = await monitoringService.getDashboard(dashboardId, userId);
    res.json(dashboard);
  } catch (error) {
    logger.error('Failed to get dashboard:', error);
    res.status(404).json({ error: error instanceof Error ? error.message : 'Dashboard not found' });
  }
});

// Create dashboard
router.post('/dashboards', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const dashboard = await monitoringService.createDashboard(userId, req.body);
    
    res.status(201).json({
      id: dashboard.id,
      name: dashboard.name,
      type: dashboard.type,
      message: 'Dashboard created successfully'
    });
  } catch (error) {
    logger.error('Failed to create dashboard:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create dashboard' });
  }
});

// Query metrics
router.post('/metrics/query', authMiddleware, async (req, res) => {
  try {
    const query = req.body;
    const metrics = await monitoringService.queryMetrics(query);
    res.json(metrics);
  } catch (error) {
    logger.error('Failed to query metrics:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to query metrics' });
  }
});

// Get current metrics (real-time)
router.get('/metrics/current', authMiddleware, async (req, res) => {
  try {
    const metrics = monitoringService.getCurrentMetrics();
    res.json(metrics);
  } catch (error) {
    logger.error('Failed to get current metrics:', error);
    res.status(500).json({ error: 'Failed to get current metrics' });
  }
});

// Record metric (for external systems)
router.post('/metrics', authMiddleware, async (req, res) => {
  try {
    await monitoringService.recordMetric(req.body);
    res.json({ message: 'Metric recorded successfully' });
  } catch (error) {
    logger.error('Failed to record metric:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to record metric' });
  }
});

// Get active alerts
router.get('/alerts/active', authMiddleware, async (req, res) => {
  try {
    const alerts = await monitoringService.getActiveAlerts();
    res.json(alerts);
  } catch (error) {
    logger.error('Failed to get active alerts:', error);
    res.status(500).json({ error: 'Failed to get active alerts' });
  }
});

// Acknowledge alert
router.post('/alerts/:id/acknowledge', authMiddleware, async (req, res) => {
  try {
    const alertId = parseInt(req.params.id);
    const userId = req.user.id.toString();
    const { note } = req.body;
    
    await monitoringService.acknowledgeAlert(alertId, userId, note);
    res.json({ message: 'Alert acknowledged successfully' });
  } catch (error) {
    logger.error('Failed to acknowledge alert:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to acknowledge alert' });
  }
});

// Resolve alert
router.post('/alerts/:id/resolve', authMiddleware, async (req, res) => {
  try {
    const alertId = parseInt(req.params.id);
    
    await monitoringService.resolveAlert(alertId);
    res.json({ message: 'Alert resolved successfully' });
  } catch (error) {
    logger.error('Failed to resolve alert:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to resolve alert' });
  }
});

// Query logs
router.post('/logs/query', authMiddleware, async (req, res) => {
  try {
    const query = req.body;
    const result = await monitoringService.queryLogs(query);
    res.json(result);
  } catch (error) {
    logger.error('Failed to query logs:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to query logs' });
  }
});

// Create log entry (for external systems)
router.post('/logs', authMiddleware, async (req, res) => {
  try {
    await monitoringService.log(req.body);
    res.json({ message: 'Log entry created successfully' });
  } catch (error) {
    logger.error('Failed to create log entry:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create log entry' });
  }
});

// Get performance metrics
router.get('/performance/:category', authMiddleware, async (req, res) => {
  try {
    const category = req.params.category;
    const name = req.query.name as string;
    const from = req.query.from ? new Date(req.query.from as string) : undefined;
    const to = req.query.to ? new Date(req.query.to as string) : undefined;
    
    const timeRange = from && to ? { from, to } : undefined;
    const metrics = await monitoringService.getPerformanceMetrics(category, name, timeRange);
    
    res.json(metrics);
  } catch (error) {
    logger.error('Failed to get performance metrics:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get performance metrics' });
  }
});

// Record performance metric
router.post('/performance', authMiddleware, async (req, res) => {
  try {
    await monitoringService.recordPerformanceMetric(req.body);
    res.json({ message: 'Performance metric recorded successfully' });
  } catch (error) {
    logger.error('Failed to record performance metric:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to record performance metric' });
  }
});

// Get audit logs
router.get('/audit', authMiddleware, async (req, res) => {
  try {
    const userId = req.query.userId ? parseInt(req.query.userId as string) : undefined;
    const entityType = req.query.entityType as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
    const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
    
    const result = await monitoringService.getAuditLogs(userId, entityType, limit, offset);
    res.json(result);
  } catch (error) {
    logger.error('Failed to get audit logs:', error);
    res.status(500).json({ error: 'Failed to get audit logs' });
  }
});

// Create audit log entry
router.post('/audit', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    await monitoringService.auditLog({
      userId,
      ...req.body
    });
    res.json({ message: 'Audit log entry created successfully' });
  } catch (error) {
    logger.error('Failed to create audit log:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create audit log' });
  }
});

// Get dashboard templates and examples
router.get('/dashboards/templates/examples', authMiddleware, async (req, res) => {
  try {
    const templates = {
      system: {
        name: 'System Overview',
        description: 'Monitor system performance and health',
        type: 'system',
        layout: {
          panels: [
            {
              id: 'cpu-usage',
              title: 'CPU Usage',
              type: 'gauge',
              position: { x: 0, y: 0, w: 6, h: 4 },
              config: {
                type: 'gauge',
                title: 'CPU Usage',
                query: 'system_cpu_usage',
                timeRange: '1h',
                refreshInterval: 30000,
                thresholds: [
                  { value: 70, color: 'yellow', label: 'Warning' },
                  { value: 90, color: 'red', label: 'Critical' }
                ]
              }
            },
            {
              id: 'memory-usage',
              title: 'Memory Usage',
              type: 'gauge',
              position: { x: 6, y: 0, w: 6, h: 4 },
              config: {
                type: 'gauge',
                title: 'Memory Usage',
                query: 'system_memory_usage',
                timeRange: '1h',
                refreshInterval: 30000,
                thresholds: [
                  { value: 80, color: 'yellow', label: 'Warning' },
                  { value: 95, color: 'red', label: 'Critical' }
                ]
              }
            },
            {
              id: 'active-connections',
              title: 'Active Connections',
              type: 'line',
              position: { x: 0, y: 4, w: 12, h: 6 },
              config: {
                type: 'line',
                title: 'Active Connections Over Time',
                query: 'system_active_connections',
                timeRange: '24h',
                refreshInterval: 60000,
                displayOptions: {
                  showLegend: true,
                  showGrid: true,
                  yAxisLabel: 'Connections'
                }
              }
            }
          ],
          settings: {
            theme: 'light',
            autoRefresh: true,
            refreshInterval: 30000,
            timeZone: 'UTC'
          }
        }
      },
      workflow: {
        name: 'Workflow Performance',
        description: 'Monitor workflow executions and performance',
        type: 'workflow',
        layout: {
          panels: [
            {
              id: 'execution-rate',
              title: 'Executions per Hour',
              type: 'stat',
              position: { x: 0, y: 0, w: 6, h: 3 },
              config: {
                type: 'stat',
                title: 'Executions/Hour',
                query: 'workflow_executions_per_hour',
                timeRange: '1h',
                refreshInterval: 60000,
                displayOptions: {
                  unit: '/hour',
                  decimals: 0
                }
              }
            },
            {
              id: 'success-rate',
              title: 'Success Rate',
              type: 'stat',
              position: { x: 6, y: 0, w: 6, h: 3 },
              config: {
                type: 'stat',
                title: 'Success Rate',
                query: 'workflow_success_rate',
                timeRange: '24h',
                refreshInterval: 300000,
                displayOptions: {
                  unit: '%',
                  decimals: 1
                },
                thresholds: [
                  { value: 95, color: 'green' },
                  { value: 90, color: 'yellow' },
                  { value: 0, color: 'red' }
                ]
              }
            },
            {
              id: 'execution-times',
              title: 'Execution Times',
              type: 'histogram',
              position: { x: 0, y: 3, w: 12, h: 6 },
              config: {
                type: 'histogram',
                title: 'Workflow Execution Times',
                query: 'workflow_execution_times',
                timeRange: '24h',
                refreshInterval: 300000,
                displayOptions: {
                  showLegend: true,
                  yAxisLabel: 'Frequency',
                  xAxisLabel: 'Execution Time (ms)'
                }
              }
            }
          ],
          settings: {
            theme: 'light',
            autoRefresh: true,
            refreshInterval: 60000,
            timeZone: 'UTC'
          }
        }
      },
      integration: {
        name: 'Integration Health',
        description: 'Monitor integration performance and errors',
        type: 'integration',
        layout: {
          panels: [
            {
              id: 'integration-status',
              title: 'Integration Status',
              type: 'table',
              position: { x: 0, y: 0, w: 12, h: 6 },
              config: {
                type: 'table',
                title: 'Integration Health Status',
                query: 'integration_health_status',
                timeRange: '1h',
                refreshInterval: 60000,
                displayOptions: {
                  showHeaders: true
                }
              }
            },
            {
              id: 'error-rate',
              title: 'Error Rate',
              type: 'line',
              position: { x: 0, y: 6, w: 12, h: 6 },
              config: {
                type: 'line',
                title: 'Integration Error Rate',
                query: 'integration_error_rate',
                timeRange: '24h',
                refreshInterval: 300000,
                displayOptions: {
                  showLegend: true,
                  yAxisLabel: 'Errors/minute'
                }
              }
            }
          ],
          settings: {
            theme: 'light',
            autoRefresh: true,
            refreshInterval: 60000,
            timeZone: 'UTC'
          }
        }
      }
    };
    
    res.json(templates);
  } catch (error) {
    logger.error('Failed to get dashboard templates:', error);
    res.status(500).json({ error: 'Failed to get dashboard templates' });
  }
});

// Get monitoring guide
router.get('/guide/setup', authMiddleware, async (req, res) => {
  try {
    const guide = {
      overview: 'Complete guide to setting up monitoring and logging for your workflows',
      sections: [
        {
          title: 'Dashboard Creation',
          description: 'How to create and customize monitoring dashboards',
          steps: [
            'Choose dashboard type (System, Workflow, Integration, Custom)',
            'Add panels with appropriate chart types',
            'Configure data queries and time ranges',
            'Set up thresholds and alerts',
            'Customize layout and appearance'
          ]
        },
        {
          title: 'Metrics Configuration',
          description: 'Setting up metrics collection and monitoring',
          steps: [
            'Enable automatic metrics collection',
            'Configure custom metrics for your workflows',
            'Set up performance tracking',
            'Configure metric retention policies'
          ]
        },
        {
          title: 'Alert Setup',
          description: 'Creating and managing alerts',
          steps: [
            'Define alert conditions and thresholds',
            'Configure notification channels',
            'Set up escalation rules',
            'Test alert notifications'
          ]
        },
        {
          title: 'Log Management',
          description: 'Managing application and workflow logs',
          steps: [
            'Configure log levels and filters',
            'Set up log retention policies',
            'Create log search queries',
            'Set up log-based alerts'
          ]
        }
      ],
      bestPractices: [
        'Monitor key business metrics, not just technical metrics',
        'Set up alerts for both high and low thresholds',
        'Use appropriate time ranges for different types of monitoring',
        'Keep dashboards focused and avoid information overload',
        'Regularly review and update alert thresholds',
        'Use correlation IDs for tracing requests across systems',
        'Set up health checks for critical integrations',
        'Monitor resource usage trends to plan capacity'
      ],
      commonQueries: {
        system: [
          'system_cpu_usage{source="system"}',
          'system_memory_usage{source="system"}',
          'system_disk_usage{source="system"}',
          'system_active_connections{source="system"}'
        ],
        workflow: [
          'workflow_executions_total{source="workflow"}',
          'workflow_execution_duration{source="workflow"}',
          'workflow_success_rate{source="workflow"}',
          'workflow_error_count{source="workflow"}'
        ],
        integration: [
          'integration_response_time{source="integration"}',
          'integration_error_rate{source="integration"}',
          'integration_request_count{source="integration"}',
          'integration_availability{source="integration"}'
        ]
      }
    };
    
    res.json(guide);
  } catch (error) {
    logger.error('Failed to get monitoring guide:', error);
    res.status(500).json({ error: 'Failed to get monitoring guide' });
  }
});

export { router as monitoringRoutes };