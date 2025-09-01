import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  TrendingDown,
  Server,
  Database,
  Cpu,
  HardDrive,
  Zap,
  Eye,
  RefreshCw,
  Download,
  Filter,
  Calendar,
  BarChart3,
  PieChart,
  LineChart,
  Users,
  Globe,
  Mail,
  MessageSquare
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';

interface SystemMetric {
  name: string;
  value: number;
  unit: string;
  status: 'good' | 'warning' | 'critical';
  trend: 'up' | 'down' | 'stable';
  history: number[];
}

interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  workflow?: string;
  execution?: string;
  details?: any;
}

interface WorkflowMetrics {
  workflowId: string;
  workflowName: string;
  totalExecutions: number;
  successRate: number;
  avgExecutionTime: number;
  lastExecuted: string;
  status: 'active' | 'inactive' | 'error';
  errorCount: number;
}

const systemMetrics: SystemMetric[] = [
  {
    name: 'CPU Usage',
    value: 45,
    unit: '%',
    status: 'good',
    trend: 'stable',
    history: [40, 42, 45, 43, 47, 45, 44, 45]
  },
  {
    name: 'Memory Usage',
    value: 68,
    unit: '%',
    status: 'warning',
    trend: 'up',
    history: [55, 58, 62, 65, 67, 68, 67, 68]
  },
  {
    name: 'Disk Usage',
    value: 32,
    unit: '%',
    status: 'good',
    trend: 'stable',
    history: [30, 31, 32, 31, 33, 32, 32, 32]
  },
  {
    name: 'Active Connections',
    value: 127,
    unit: '',
    status: 'good',
    trend: 'up',
    history: [100, 105, 110, 115, 120, 125, 127, 127]
  },
  {
    name: 'Queue Size',
    value: 23,
    unit: 'jobs',
    status: 'warning',
    trend: 'up',
    history: [10, 12, 15, 18, 20, 22, 23, 23]
  }
];

const sampleLogs: LogEntry[] = [
  {
    id: '1',
    timestamp: '2024-01-20 14:30:15',
    level: 'info',
    message: 'Workflow "User Onboarding" executed successfully',
    workflow: 'user-onboarding',
    execution: 'exec-123'
  },
  {
    id: '2',
    timestamp: '2024-01-20 14:28:32',
    level: 'error',
    message: 'HTTP request timeout for Shopify API',
    workflow: 'order-processing',
    execution: 'exec-124',
    details: { endpoint: '/admin/api/orders', timeout: 30000 }
  },
  {
    id: '3',
    timestamp: '2024-01-20 14:25:47',
    level: 'warn',
    message: 'Email rate limit approaching for provider Gmail',
    workflow: 'email-campaign',
    details: { used: 980, limit: 1000 }
  },
  {
    id: '4',
    timestamp: '2024-01-20 14:22:11',
    level: 'info',
    message: 'Database connection pool refreshed',
    details: { activeConnections: 8, maxConnections: 10 }
  },
  {
    id: '5',
    timestamp: '2024-01-20 14:20:05',
    level: 'error',
    message: 'Failed to parse JSON response from external API',
    workflow: 'data-sync',
    execution: 'exec-125',
    details: { url: 'https://api.example.com/data', error: 'Unexpected token' }
  }
];

const workflowMetrics: WorkflowMetrics[] = [
  {
    workflowId: '1',
    workflowName: 'User Onboarding',
    totalExecutions: 1234,
    successRate: 98.2,
    avgExecutionTime: 45.3,
    lastExecuted: '2024-01-20 14:30:15',
    status: 'active',
    errorCount: 2
  },
  {
    workflowId: '2',
    workflowName: 'Order Processing',
    totalExecutions: 856,
    successRate: 94.7,
    avgExecutionTime: 67.8,
    lastExecuted: '2024-01-20 14:28:32',
    status: 'error',
    errorCount: 15
  },
  {
    workflowId: '3',
    workflowName: 'Email Campaign',
    totalExecutions: 543,
    successRate: 99.1,
    avgExecutionTime: 23.1,
    lastExecuted: '2024-01-20 14:25:47',
    status: 'active',
    errorCount: 1
  },
  {
    workflowId: '4',
    workflowName: 'Data Sync',
    totalExecutions: 234,
    successRate: 89.3,
    avgExecutionTime: 156.7,
    lastExecuted: '2024-01-20 14:20:05',
    status: 'error',
    errorCount: 8
  }
];

export const MonitoringDashboard: React.FC = () => {
  const [selectedTimeRange, setSelectedTimeRange] = useState('24h');
  const [logFilter, setLogFilter] = useState<'all' | 'error' | 'warn' | 'info'>('all');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        setLastRefresh(new Date());
        // Here you would normally fetch fresh data
      }, 30000); // Refresh every 30 seconds

      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const getMetricStatusColor = (status: string) => {
    switch (status) {
      case 'good':
        return 'text-green-600 bg-green-100';
      case 'warning':
        return 'text-yellow-600 bg-yellow-100';
      case 'critical':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-3 w-3 text-red-500" />;
      case 'down':
        return <TrendingDown className="h-3 w-3 text-green-500" />;
      default:
        return null;
    }
  };

  const getLogLevelColor = (level: string) => {
    switch (level) {
      case 'error':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'warn':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'info':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'debug':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getWorkflowStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'inactive':
        return <Clock className="h-4 w-4 text-gray-400" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const filteredLogs = sampleLogs.filter(log => 
    logFilter === 'all' || log.level === logFilter
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Monitoring Dashboard</h1>
            <p className="text-gray-600 mt-1">
              System health, performance metrics, and workflow monitoring
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Time Range Selector */}
            <select
              value={selectedTimeRange}
              onChange={(e) => setSelectedTimeRange(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
            >
              <option value="1h">Last Hour</option>
              <option value="6h">Last 6 Hours</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>

            {/* Auto Refresh Toggle */}
            <Button
              variant={autoRefresh ? "default" : "outline"}
              size="sm"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${autoRefresh ? 'animate-spin' : ''}`} />
              Auto Refresh
            </Button>

            {/* Export Button */}
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        </motion.div>

        {/* System Metrics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4"
        >
          {systemMetrics.map((metric, index) => (
            <Card key={metric.name} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center justify-between">
                  <span>{metric.name}</span>
                  <span className={`px-2 py-1 text-xs rounded-full ${getMetricStatusColor(metric.status)}`}>
                    {metric.status}
                  </span>
                </CardDescription>
                <CardTitle className="text-2xl flex items-center gap-2">
                  {metric.value}{metric.unit}
                  {getTrendIcon(metric.trend)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Simple trend visualization */}
                <div className="flex items-end justify-between h-8">
                  {metric.history.map((value, i) => (
                    <div
                      key={i}
                      className="bg-blue-200 w-2 rounded-t"
                      style={{
                        height: `${(value / Math.max(...metric.history)) * 100}%`,
                        minHeight: '4px'
                      }}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* System Overview */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Server className="h-5 w-5" />
                  System Overview
                </CardTitle>
                <CardDescription>
                  Current system status and health indicators
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Service Status */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Database className="h-4 w-4" />
                      <span className="text-sm font-medium">Database</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-400 rounded-full" />
                      <span className="text-sm text-gray-600">Healthy</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4" />
                      <span className="text-sm font-medium">API Server</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-400 rounded-full" />
                      <span className="text-sm text-gray-600">Operational</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      <span className="text-sm font-medium">Workflow Engine</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-400 rounded-full" />
                      <span className="text-sm text-gray-600">Active</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      <span className="text-sm font-medium">Email Service</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-yellow-400 rounded-full" />
                      <span className="text-sm text-gray-600">Throttled</span>
                    </div>
                  </div>
                </div>

                {/* Quick Stats */}
                <div className="pt-4 border-t border-gray-200">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Uptime</span>
                      <div className="font-medium">99.9%</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Response Time</span>
                      <div className="font-medium">145ms</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Active Workflows */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Workflow Performance
                </CardTitle>
                <CardDescription>
                  Performance metrics for active workflows
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {workflowMetrics.map((workflow) => (
                    <div
                      key={workflow.workflowId}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        {getWorkflowStatusIcon(workflow.status)}
                        <div>
                          <div className="font-medium text-sm">{workflow.workflowName}</div>
                          <div className="text-xs text-gray-500">
                            {workflow.totalExecutions} executions · {workflow.successRate}% success
                          </div>
                        </div>
                      </div>
                      <div className="text-right text-sm">
                        <div className="font-medium">{workflow.avgExecutionTime}s</div>
                        <div className="text-xs text-gray-500">avg time</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Logs Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    System Logs
                  </CardTitle>
                  <CardDescription>
                    Real-time log monitoring and error tracking
                  </CardDescription>
                </div>
                
                <div className="flex items-center gap-2">
                  {/* Log Level Filter */}
                  <select
                    value={logFilter}
                    onChange={(e) => setLogFilter(e.target.value as any)}
                    className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">All Logs</option>
                    <option value="error">Errors Only</option>
                    <option value="warn">Warnings Only</option>
                    <option value="info">Info Only</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                <AnimatePresence>
                  {filteredLogs.map((log, index) => (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex items-start gap-3 p-3 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow"
                    >
                      <span className={`px-2 py-1 text-xs rounded-full font-medium border uppercase ${getLogLevelColor(log.level)}`}>
                        {log.level}
                      </span>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs text-gray-500 font-mono">
                            {log.timestamp}
                          </span>
                          {log.workflow && (
                            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                              {log.workflow}
                            </span>
                          )}
                        </div>
                        
                        <p className="text-sm text-gray-900">{log.message}</p>
                        
                        {log.details && (
                          <details className="mt-2">
                            <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-700">
                              View details
                            </summary>
                            <pre className="mt-2 text-xs bg-gray-50 p-2 rounded overflow-x-auto">
                              {JSON.stringify(log.details, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
              
              {filteredLogs.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Eye className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No logs found for the selected filter</p>
                </div>
              )}
              
              {/* Last Update Info */}
              <div className="mt-4 pt-4 border-t border-gray-200 text-xs text-gray-500 text-center">
                Last updated: {lastRefresh.toLocaleTimeString()}
                {autoRefresh && <span className="ml-2">• Auto-refreshing</span>}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};