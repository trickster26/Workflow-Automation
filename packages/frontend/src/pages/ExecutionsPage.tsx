import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Clock, Activity, Trash2, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { executionsApi } from '../services/api';
import { toast } from 'sonner';

export const ExecutionsPage: React.FC = () => {
  const [executions, setExecutions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadExecutions();
  }, []);

  const loadExecutions = async () => {
    try {
      setIsLoading(true);
      const response = await executionsApi.getAll();
      setExecutions(response.executions || []);
    } catch (error) {
      console.error('Failed to load executions:', error);
      toast.error('Failed to load executions');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteExecution = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this execution?')) {
      try {
        await executionsApi.delete(id);
        setExecutions(prev => prev.filter(exec => exec.id !== id));
        toast.success('Execution deleted successfully');
      } catch (error) {
        console.error('Failed to delete execution:', error);
        toast.error('Failed to delete execution');
      }
    }
  };

  const handleRetryExecution = async (id: string) => {
    try {
      await executionsApi.retry(id);
      toast.success('Execution retry started');
      await loadExecutions(); // Reload to show updated status
    } catch (error) {
      console.error('Failed to retry execution:', error);
      toast.error('Failed to retry execution');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'running':
        return <Activity className="h-5 w-5 text-yellow-500 animate-pulse" />;
      default:
        return <Clock className="h-5 w-5 text-gray-400" />;
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Executions</h1>
        <p className="text-gray-600">Monitor workflow execution history and status.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Executions</CardTitle>
          <CardDescription>
            Latest workflow execution activity
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {executions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No executions found
              </div>
            ) : (
              executions.map((execution) => (
                <div key={execution.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:shadow-sm transition-shadow">
                  <div className="flex items-center space-x-4">
                    {getStatusIcon(execution.status)}
                    <div>
                      <p className="font-medium">{execution.workflowName}</p>
                      <p className="text-sm text-gray-500">{execution.startTime}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className="text-sm text-gray-500">{execution.duration || '-'}</span>
                    <span className={`px-3 py-1 text-sm rounded-full capitalize ${
                      execution.status === 'success' ? 'bg-green-100 text-green-800' :
                      execution.status === 'error' ? 'bg-red-100 text-red-800' :
                      execution.status === 'running' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {execution.status}
                    </span>
                    <div className="flex space-x-2">
                      {execution.status === 'error' && (
                        <Button variant="ghost" size="sm" onClick={() => handleRetryExecution(execution.id)}>
                          <RotateCcw className="h-4 w-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteExecution(execution.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};