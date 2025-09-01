import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Play, Clock, CheckCircle, XCircle, Activity } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';

export const DashboardPage: React.FC = () => {
  // Mock data - in a real app, this would come from the store/API
  const stats = {
    totalWorkflows: 12,
    activeWorkflows: 8,
    totalExecutions: 1234,
    successfulExecutions: 1180,
    failedExecutions: 54,
  };

  const recentExecutions = [
    { id: '1', workflowName: 'User Onboarding', status: 'success', startTime: '10 minutes ago' },
    { id: '2', workflowName: 'Data Sync', status: 'running', startTime: '5 minutes ago' },
    { id: '3', workflowName: 'Email Campaign', status: 'error', startTime: '1 hour ago' },
    { id: '4', workflowName: 'Report Generation', status: 'success', startTime: '2 hours ago' },
  ];

  const recentWorkflows = [
    { id: '1', name: 'User Onboarding', status: 'active', nodes: 5, lastModified: '2 days ago' },
    { id: '2', name: 'Data Processing', status: 'inactive', nodes: 8, lastModified: '1 week ago' },
    { id: '3', name: 'Email Automation', status: 'active', nodes: 3, lastModified: '3 days ago' },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'running':
        return <Activity className="h-4 w-4 text-yellow-500 animate-pulse" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm sm:text-base text-gray-600">Welcome back! Here's what's happening with your workflows.</p>
        </div>
        <Button asChild className="w-full sm:w-auto">
          <Link to="/workflow/new">
            <Plus className="h-4 w-4 mr-2" />
            New Workflow
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Workflows</CardDescription>
            <CardTitle className="text-2xl">{stats.totalWorkflows}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {stats.activeWorkflows} active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Executions</CardDescription>
            <CardTitle className="text-2xl">{stats.totalExecutions}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Success Rate</CardDescription>
            <CardTitle className="text-2xl">
              {Math.round((stats.successfulExecutions / stats.totalExecutions) * 100)}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {stats.successfulExecutions} successful
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Failed Executions</CardDescription>
            <CardTitle className="text-2xl text-red-600">{stats.failedExecutions}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Need attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Now</CardDescription>
            <CardTitle className="text-2xl text-green-600">3</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Currently running
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Recent Executions */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Executions</CardTitle>
            <CardDescription>
              Latest workflow execution activity
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentExecutions.map((execution) => (
                <div key={execution.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(execution.status)}
                    <div>
                      <p className="font-medium text-sm">{execution.workflowName}</p>
                      <p className="text-xs text-gray-500">{execution.startTime}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full capitalize ${
                    execution.status === 'success' ? 'bg-green-100 text-green-800' :
                    execution.status === 'error' ? 'bg-red-100 text-red-800' :
                    execution.status === 'running' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {execution.status}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Button variant="outline" className="w-full" asChild>
                <Link to="/executions">View All Executions</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Recent Workflows */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Workflows</CardTitle>
            <CardDescription>
              Your recently modified workflows
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentWorkflows.map((workflow) => (
                <div key={workflow.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${
                      workflow.status === 'active' ? 'bg-green-400' : 'bg-gray-300'
                    }`} />
                    <div>
                      <p className="font-medium text-sm">{workflow.name}</p>
                      <p className="text-xs text-gray-500">{workflow.nodes} nodes · {workflow.lastModified}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/workflow/${workflow.id}`}>
                      <Play className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <Button variant="outline" className="w-full" asChild>
                <Link to="/workflows">View All Workflows</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};