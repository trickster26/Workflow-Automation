import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Play, Settings, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { useWorkflowStore } from '../stores/workflow';

export const WorkflowsPage: React.FC = () => {
  const { workflows, getWorkflows, deleteWorkflow, executeWorkflow, isLoading } = useWorkflowStore();

  useEffect(() => {
    getWorkflows();
  }, [getWorkflows]);

  const handleExecuteWorkflow = async (id: string) => {
    try {
      await executeWorkflow(id);
    } catch (error) {
      console.error('Failed to execute workflow:', error);
    }
  };

  const handleDeleteWorkflow = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this workflow?')) {
      try {
        await deleteWorkflow(id);
      } catch (error) {
        console.error('Failed to delete workflow:', error);
      }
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Workflows</h1>
          <p className="text-gray-600">Manage and monitor your automation workflows.</p>
        </div>
        <Button asChild>
          <Link to="/workflow/new">
            <Plus className="h-4 w-4 mr-2" />
            New Workflow
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {workflows.map((workflow: any) => (
          <Card key={workflow.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{workflow.name}</CardTitle>
                <div className={`w-3 h-3 rounded-full ${
                  workflow.status === 'active' ? 'bg-green-400' : 'bg-gray-300'
                }`} />
              </div>
              <CardDescription>
                {workflow.nodes || 0} nodes · Last modified: {workflow.lastModified}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Status: {workflow.status}</span>
                <div className="flex space-x-2">
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/workflow/${workflow.id}`}>
                      <Settings className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => handleExecuteWorkflow(workflow.id)}
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => handleDeleteWorkflow(workflow.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};