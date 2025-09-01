import React from 'react';
import { Save, Play, Menu, Settings, Share, MoreHorizontal } from 'lucide-react';
import { Button } from '../ui/button';
import { useWorkflowStore } from '../../stores/workflow';

interface WorkflowToolbarProps {
  onToggleSidebar: () => void;
  onSave: () => void;
  isSaving: boolean;
  workflow?: any;
}

export const WorkflowToolbar: React.FC<WorkflowToolbarProps> = ({
  onToggleSidebar,
  onSave,
  isSaving,
  workflow,
}) => {
  const { executeWorkflow } = useWorkflowStore();

  const handleExecute = async () => {
    if (workflow?.id) {
      try {
        await executeWorkflow(workflow.id);
      } catch (error) {
        console.error('Failed to execute workflow:', error);
      }
    }
  };
  return (
    <div className="flex items-center justify-between px-4 py-2 bg-white border-b border-gray-200">
      {/* Left Section */}
      <div className="flex items-center space-x-4">
        <Button variant="ghost" size="sm" onClick={onToggleSidebar}>
          <Menu className="h-4 w-4" />
        </Button>
        
        <div className="flex flex-col">
          <h1 className="font-medium text-gray-900">
            {workflow?.name || 'Untitled Workflow'}
          </h1>
          <div className="flex items-center space-x-2 text-xs text-gray-500">
            <span className={`inline-block w-2 h-2 rounded-full ${
              workflow?.active ? 'bg-green-400' : 'bg-gray-300'
            }`} />
            <span>{workflow?.active ? 'Active' : 'Inactive'}</span>
          </div>
        </div>
      </div>

      {/* Center Section */}
      <div className="flex items-center space-x-2">
        <Button
          onClick={onSave}
          disabled={isSaving}
          size="sm"
        >
          <Save className="h-4 w-4 mr-2" />
          {isSaving ? 'Saving...' : 'Save'}
        </Button>

        <Button variant="outline" size="sm" onClick={handleExecute} disabled={!workflow?.id}>
          <Play className="h-4 w-4 mr-2" />
          Test Workflow
        </Button>
      </div>

      {/* Right Section */}
      <div className="flex items-center space-x-2">
        <Button variant="ghost" size="sm">
          <Share className="h-4 w-4" />
        </Button>

        <Button variant="ghost" size="sm">
          <Settings className="h-4 w-4" />
        </Button>

        <Button variant="ghost" size="sm">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};