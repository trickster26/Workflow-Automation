import { create } from 'zustand';
import { workflowsApi } from '../services/api';
import { toast } from 'sonner';

interface WorkflowState {
  workflow: any | null;
  workflows: any[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  createWorkflow: (data: any) => Promise<void>;
  getWorkflow: (id: string) => Promise<void>;
  updateWorkflow: (id: string, data: any) => Promise<void>;
  deleteWorkflow: (id: string) => Promise<void>;
  saveWorkflow: (data: any) => Promise<void>;
  getWorkflows: (params?: any) => Promise<void>;
  executeWorkflow: (id: string, data?: any) => Promise<void>;
  createWorkflowFromTemplate: (templateId: string) => Promise<void>;
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  workflow: null,
  workflows: [],
  isLoading: false,
  error: null,

  createWorkflow: async (data: any) => {
    set({ isLoading: true, error: null });
    try {
      const response = await workflowsApi.create(data);
      set({ workflow: response.workflow, isLoading: false });
      toast.success('Workflow created successfully');
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to create workflow';
      set({ error: errorMessage, isLoading: false });
      toast.error(errorMessage);
      throw error;
    }
  },

  getWorkflow: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await workflowsApi.getById(id);
      set({ workflow: response.workflow, isLoading: false });
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to fetch workflow';
      set({ error: errorMessage, isLoading: false });
      toast.error(errorMessage);
      throw error;
    }
  },

  updateWorkflow: async (id: string, data: any) => {
    set({ isLoading: true, error: null });
    try {
      const response = await workflowsApi.update(id, data);
      set({ workflow: response.workflow, isLoading: false });
      toast.success('Workflow updated successfully');
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to update workflow';
      set({ error: errorMessage, isLoading: false });
      toast.error(errorMessage);
      throw error;
    }
  },

  deleteWorkflow: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await workflowsApi.delete(id);
      set((state) => ({
        workflows: state.workflows.filter((w) => w.id !== id),
        isLoading: false,
      }));
      toast.success('Workflow deleted successfully');
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to delete workflow';
      set({ error: errorMessage, isLoading: false });
      toast.error(errorMessage);
      throw error;
    }
  },

  saveWorkflow: async (data: any) => {
    const { workflow } = get();
    
    if (workflow?.id) {
      await get().updateWorkflow(workflow.id, data);
    } else {
      await get().createWorkflow(data);
    }
  },

  getWorkflows: async (params?: any) => {
    set({ isLoading: true, error: null });
    try {
      const response = await workflowsApi.getAll(params);
      set({ workflows: response.workflows, isLoading: false });
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to fetch workflows';
      set({ error: errorMessage, isLoading: false });
      toast.error(errorMessage);
      throw error;
    }
  },

  executeWorkflow: async (id: string, data?: any) => {
    set({ isLoading: true, error: null });
    try {
      const response = await workflowsApi.execute(id, data);
      set({ isLoading: false });
      toast.success('Workflow execution started');
      return response;
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to execute workflow';
      set({ error: errorMessage, isLoading: false });
      toast.error(errorMessage);
      throw error;
    }
  },

  createWorkflowFromTemplate: async (templateId: string) => {
    set({ isLoading: true, error: null });
    try {
      // Mock template data - in a real app this would fetch from API
      const templateWorkflow = {
        id: null, // New workflow
        name: `Template ${templateId} Workflow`,
        description: `Workflow created from template ${templateId}`,
        nodes: [
          {
            id: '1',
            type: 'httpRequest',
            position: { x: 100, y: 100 },
            data: { 
              label: 'HTTP Request',
              url: 'https://api.example.com',
              method: 'GET'
            }
          },
          {
            id: '2',
            type: 'email',
            position: { x: 300, y: 100 },
            data: { 
              label: 'Send Email',
              to: 'user@example.com',
              subject: 'Workflow Result'
            }
          }
        ],
        edges: [
          {
            id: 'e1-2',
            source: '1',
            target: '2'
          }
        ],
        status: 'draft'
      };

      set({ workflow: templateWorkflow, isLoading: false });
      toast.success(`Template "${templateId}" loaded successfully`);
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to load template';
      set({ error: errorMessage, isLoading: false });
      toast.error(errorMessage);
      throw error;
    }
  },
}));