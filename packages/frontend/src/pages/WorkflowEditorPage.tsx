import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { WorkflowEditor } from '../components/WorkflowEditor';
import { useWorkflowStore } from '../stores/workflow';

export const WorkflowEditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const templateId = searchParams.get('template');
  const { getWorkflow, isLoading, createWorkflowFromTemplate } = useWorkflowStore();
  const [templateLoading, setTemplateLoading] = useState(false);

  useEffect(() => {
    if (id && id !== 'new') {
      getWorkflow(id);
    } else if (templateId) {
      // Load workflow from template
      setTemplateLoading(true);
      createWorkflowFromTemplate(templateId)
        .then(() => {
          console.log('Template loaded successfully');
        })
        .catch((error) => {
          console.error('Failed to load template:', error);
        })
        .finally(() => {
          setTemplateLoading(false);
        });
    }
  }, [id, templateId, getWorkflow, createWorkflowFromTemplate]);

  if ((isLoading && id !== 'new') || templateLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
          <p className="text-gray-600">
            {templateLoading ? 'Loading template...' : 'Loading workflow...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full">
      <WorkflowEditor />
    </div>
  );
};