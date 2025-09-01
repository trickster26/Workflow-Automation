import axios from 'axios';
import { useAuthStore } from '../stores/auth';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || '/api';

// Create axios instance
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const tokens = useAuthStore.getState().tokens;
    if (tokens?.accessToken && config.headers) {
      config.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        await useAuthStore.getState().refreshToken();
        
        // Retry the original request with new token
        const tokens = useAuthStore.getState().tokens;
        if (tokens?.accessToken) {
          originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`;
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, logout user
        useAuthStore.getState().logout();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: async (credentials: { email: string; password: string }) => {
    const response = await apiClient.post('/auth/login', credentials);
    return response.data;
  },

  register: async (data: { email: string; password: string; firstName?: string; lastName?: string }) => {
    const response = await apiClient.post('/auth/register', data);
    return response.data;
  },

  logout: async () => {
    const response = await apiClient.post('/auth/logout');
    return response.data;
  },

  refreshToken: async (refreshToken: string) => {
    const response = await apiClient.post('/auth/refresh', { refreshToken });
    return response.data;
  },

  me: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },

  changePassword: async (data: { currentPassword: string; newPassword: string }) => {
    const response = await apiClient.post('/auth/change-password', data);
    return response.data;
  },

  requestPasswordReset: async (email: string) => {
    const response = await apiClient.post('/auth/request-password-reset', { email });
    return response.data;
  },

  resetPassword: async (data: { token: string; password: string }) => {
    const response = await apiClient.post('/auth/reset-password', data);
    return response.data;
  },
};

// Workflows API
export const workflowsApi = {
  getAll: async (params?: { page?: number; limit?: number; search?: string }) => {
    const response = await apiClient.get('/workflows', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await apiClient.get(`/workflows/${id}`);
    return response.data;
  },

  create: async (data: any) => {
    const response = await apiClient.post('/workflows', data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await apiClient.put(`/workflows/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete(`/workflows/${id}`);
    return response.data;
  },

  execute: async (id: string, data?: any) => {
    const response = await apiClient.post(`/workflows/${id}/execute`, data);
    return response.data;
  },
};

// Executions API
export const executionsApi = {
  getAll: async (params?: { page?: number; limit?: number; workflowId?: string }) => {
    const response = await apiClient.get('/executions', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await apiClient.get(`/executions/${id}`);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete(`/executions/${id}`);
    return response.data;
  },

  retry: async (id: string) => {
    const response = await apiClient.post(`/executions/${id}/retry`);
    return response.data;
  },
};

// Nodes API
export const nodesApi = {
  getAll: async () => {
    const response = await apiClient.get('/nodes');
    return response.data;
  },

  getByType: async (type: string) => {
    const response = await apiClient.get(`/nodes/${type}`);
    return response.data;
  },
};

// Users API
export const usersApi = {
  getProfile: async () => {
    const response = await apiClient.get('/users/profile');
    return response.data;
  },

  updateProfile: async (data: any) => {
    const response = await apiClient.put('/users/profile', data);
    return response.data;
  },

  getAll: async (params?: { page?: number; limit?: number }) => {
    const response = await apiClient.get('/users', { params });
    return response.data;
  },
};

// White Label API
export const whiteLabelApi = {
  getSettings: async () => {
    const response = await apiClient.get('/white-label/settings');
    return response.data;
  },

  updateSettings: async (data: any) => {
    const response = await apiClient.put('/white-label/settings', data);
    return response.data;
  },

  uploadLogo: async (file: File) => {
    const formData = new FormData();
    formData.append('logo', file);
    const response = await apiClient.post('/white-label/upload-logo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  uploadFavicon: async (file: File) => {
    const formData = new FormData();
    formData.append('favicon', file);
    const response = await apiClient.post('/white-label/upload-favicon', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};