import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface EmailConfig {
  id: number;
  name: string;
  provider: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  fromEmail: string;
  fromName?: string;
  isActive: boolean;
  priority: number;
  dailyLimit: number;
  dailyUsed: number;
  createdAt: string;
  updatedAt: string;
}

interface SmsConfig {
  id: number;
  name: string;
  provider: string;
  accountSid: string;
  fromNumber: string;
  apiEndpoint?: string;
  isActive: boolean;
  priority: number;
  dailyLimit: number;
  dailyUsed: number;
  createdAt: string;
  updatedAt: string;
}

interface DatabaseConfig {
  id: number;
  name: string;
  provider: string;
  host: string;
  port: number;
  database: string;
  username: string;
  ssl: boolean;
  isActive: boolean;
  priority: number;
  maxConnections: number;
  connectionTimeout: number;
  createdAt: string;
  updatedAt: string;
}

interface HttpRequestConfig {
  id: number;
  name: string;
  baseUrl: string;
  method: string;
  headers?: Record<string, string>;
  authentication?: string;
  authHeader?: string;
  authUsername?: string;
  queryParams?: Record<string, string>;
  contentType: string;
  followRedirects: boolean;
  timeout: number;
  verifySSL: boolean;
  isActive: boolean;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  lastUsedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface FileStorageConfig {
  id: number;
  name: string;
  provider: string;
  bucket?: string;
  region?: string;
  defaultPath: string;
  maxFileSize: number;
  allowedExtensions?: string;
  isActive: boolean;
  priority: number;
  dailyLimit: number;
  dailyUsed: number;
  totalUploads: number;
  successfulUploads: number;
  failedUploads: number;
  totalBytesUploaded: number;
  lastUsedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const Integration: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'email' | 'sms' | 'database' | 'http-requests' | 'file-storage' | 'ai' | 'social-media' | 'productivity' | 'e-commerce' | 'monitoring'>('email');
  
  // Email states
  const [emailConfigs, setEmailConfigs] = useState<EmailConfig[]>([]);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [editingEmail, setEditingEmail] = useState<EmailConfig | null>(null);
  const [emailForm, setEmailForm] = useState({
    name: '',
    provider: 'gmail',
    host: '',
    port: 587,
    secure: true,
    username: '',
    password: '',
    fromEmail: '',
    fromName: '',
    dailyLimit: 0,
    priority: 0,
  });

  // SMS states
  const [smsConfigs, setSmsConfigs] = useState<SmsConfig[]>([]);
  const [showSmsForm, setShowSmsForm] = useState(false);
  const [editingSms, setEditingSms] = useState<SmsConfig | null>(null);
  const [smsForm, setSmsForm] = useState({
    name: '',
    provider: 'twilio',
    accountSid: '',
    authToken: '',
    fromNumber: '',
    apiEndpoint: '',
    dailyLimit: 0,
    priority: 0,
  });

  // Database states
  const [databaseConfigs, setDatabaseConfigs] = useState<DatabaseConfig[]>([]);
  const [showDatabaseForm, setShowDatabaseForm] = useState(false);
  const [editingDatabase, setEditingDatabase] = useState<DatabaseConfig | null>(null);
  const [databaseForm, setDatabaseForm] = useState({
    name: '',
    provider: 'mysql',
    host: '',
    port: 3306,
    database: '',
    username: '',
    password: '',
    ssl: false,
    connectionString: '',
    maxConnections: 10,
    connectionTimeout: 30000,
    priority: 0,
    additionalOptions: {},
  });

  // HTTP Request states
  const [httpRequestConfigs, setHttpRequestConfigs] = useState<HttpRequestConfig[]>([]);
  const [showHttpRequestForm, setShowHttpRequestForm] = useState(false);
  const [editingHttpRequest, setEditingHttpRequest] = useState<HttpRequestConfig | null>(null);
  const [httpRequestForm, setHttpRequestForm] = useState({
    name: '',
    baseUrl: '',
    method: 'GET',
    headers: {},
    authentication: 'none',
    authValue: '',
    authHeader: 'X-API-Key',
    authUsername: '',
    authPassword: '',
    queryParams: {},
    contentType: 'application/json',
    followRedirects: true,
    timeout: 30000,
    verifySSL: true,
  });

  // File Storage states
  const [fileStorageConfigs, setFileStorageConfigs] = useState<FileStorageConfig[]>([]);
  const [showFileStorageForm, setShowFileStorageForm] = useState(false);
  const [editingFileStorage, setEditingFileStorage] = useState<FileStorageConfig | null>(null);
  const [fileStorageForm, setFileStorageForm] = useState({
    name: '',
    provider: 's3',
    accessKeyId: '',
    secretAccessKey: '',
    region: 'us-east-1',
    bucket: '',
    endpoint: '',
    serviceAccountKey: '',
    driveId: '',
    accessToken: '',
    refreshToken: '',
    appKey: '',
    appSecret: '',
    basePath: './uploads',
    defaultPath: '/',
    maxFileSize: 104857600, // 100MB
    allowedExtensions: '',
    dailyLimit: 1000,
    priority: 0,
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadEmailConfigs();
    loadSmsConfigs();
    loadDatabaseConfigs();
    loadHttpRequestConfigs();
    loadFileStorageConfigs();
  }, []);

  const loadEmailConfigs = async () => {
    try {
      const response = await fetch('/api/configurations/email', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (response.ok) {
        const configs = await response.json();
        setEmailConfigs(configs);
      }
    } catch (error) {
      console.error('Failed to load email configs:', error);
    }
  };

  const loadSmsConfigs = async () => {
    try {
      const response = await fetch('/api/configurations/sms', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (response.ok) {
        const configs = await response.json();
        setSmsConfigs(configs);
      }
    } catch (error) {
      console.error('Failed to load SMS configs:', error);
    }
  };

  const loadDatabaseConfigs = async () => {
    try {
      const response = await fetch('/api/configurations/database', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (response.ok) {
        const configs = await response.json();
        setDatabaseConfigs(configs);
      }
    } catch (error) {
      console.error('Failed to load database configs:', error);
    }
  };

  const loadHttpRequestConfigs = async () => {
    try {
      const response = await fetch('/api/http-requests', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (response.ok) {
        const configs = await response.json();
        setHttpRequestConfigs(configs);
      }
    } catch (error) {
      console.error('Failed to load HTTP request configs:', error);
    }
  };

  const loadFileStorageConfigs = async () => {
    try {
      const response = await fetch('/api/file-storage', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (response.ok) {
        const configs = await response.json();
        setFileStorageConfigs(configs);
      }
    } catch (error) {
      console.error('Failed to load file storage configs:', error);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const url = editingEmail 
        ? `/api/configurations/email/${editingEmail.id}`
        : '/api/configurations/email';
      const method = editingEmail ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(emailForm),
      });

      if (response.ok) {
        setMessage({ type: 'success', text: `Email configuration ${editingEmail ? 'updated' : 'created'} successfully` });
        setShowEmailForm(false);
        setEditingEmail(null);
        resetEmailForm();
        loadEmailConfigs();
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || 'Failed to save email configuration' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save email configuration' });
    } finally {
      setLoading(false);
    }
  };

  const handleSmsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const url = editingSms 
        ? `/api/configurations/sms/${editingSms.id}`
        : '/api/configurations/sms';
      const method = editingSms ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(smsForm),
      });

      if (response.ok) {
        setMessage({ type: 'success', text: `SMS configuration ${editingSms ? 'updated' : 'created'} successfully` });
        setShowSmsForm(false);
        setEditingSms(null);
        resetSmsForm();
        loadSmsConfigs();
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || 'Failed to save SMS configuration' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save SMS configuration' });
    } finally {
      setLoading(false);
    }
  };

  const handleDatabaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const url = editingDatabase 
        ? `/api/configurations/database/${editingDatabase.id}`
        : '/api/configurations/database';
      const method = editingDatabase ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(databaseForm),
      });

      if (response.ok) {
        setMessage({ type: 'success', text: `Database configuration ${editingDatabase ? 'updated' : 'created'} successfully` });
        setShowDatabaseForm(false);
        setEditingDatabase(null);
        resetDatabaseForm();
        loadDatabaseConfigs();
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || 'Failed to save database configuration' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save database configuration' });
    } finally {
      setLoading(false);
    }
  };

  const resetEmailForm = () => {
    setEmailForm({
      name: '',
      provider: 'gmail',
      host: '',
      port: 587,
      secure: true,
      username: '',
      password: '',
      fromEmail: '',
      fromName: '',
      dailyLimit: 0,
      priority: 0,
    });
  };

  const resetSmsForm = () => {
    setSmsForm({
      name: '',
      provider: 'twilio',
      accountSid: '',
      authToken: '',
      fromNumber: '',
      apiEndpoint: '',
      dailyLimit: 0,
      priority: 0,
    });
  };

  const resetDatabaseForm = () => {
    setDatabaseForm({
      name: '',
      provider: 'mysql',
      host: '',
      port: 3306,
      database: '',
      username: '',
      password: '',
      ssl: false,
      connectionString: '',
      maxConnections: 10,
      connectionTimeout: 30000,
      priority: 0,
      additionalOptions: {},
    });
  };

  const editEmailConfig = (config: EmailConfig) => {
    setEditingEmail(config);
    setEmailForm({
      name: config.name,
      provider: config.provider,
      host: config.host,
      port: config.port,
      secure: config.secure,
      username: config.username,
      password: '', // Don't populate password for security
      fromEmail: config.fromEmail,
      fromName: config.fromName || '',
      dailyLimit: config.dailyLimit,
      priority: config.priority,
    });
    setShowEmailForm(true);
  };

  const editSmsConfig = (config: SmsConfig) => {
    setEditingSms(config);
    setSmsForm({
      name: config.name,
      provider: config.provider,
      accountSid: config.accountSid,
      authToken: '', // Don't populate token for security
      fromNumber: config.fromNumber,
      apiEndpoint: config.apiEndpoint || '',
      dailyLimit: config.dailyLimit,
      priority: config.priority,
    });
    setShowSmsForm(true);
  };

  const editDatabaseConfig = (config: DatabaseConfig) => {
    setEditingDatabase(config);
    setDatabaseForm({
      name: config.name,
      provider: config.provider,
      host: config.host,
      port: config.port,
      database: config.database,
      username: config.username,
      password: '', // Don't populate password for security
      ssl: config.ssl,
      connectionString: '',
      maxConnections: config.maxConnections,
      connectionTimeout: config.connectionTimeout,
      priority: config.priority,
      additionalOptions: {},
    });
    setShowDatabaseForm(true);
  };

  const deleteEmailConfig = async (id: number) => {
    if (!confirm('Are you sure you want to delete this email configuration?')) return;
    
    try {
      const response = await fetch(`/api/configurations/email/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });

      if (response.ok) {
        setMessage({ type: 'success', text: 'Email configuration deleted successfully' });
        loadEmailConfigs();
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || 'Failed to delete email configuration' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to delete email configuration' });
    }
  };

  const deleteSmsConfig = async (id: number) => {
    if (!confirm('Are you sure you want to delete this SMS configuration?')) return;
    
    try {
      const response = await fetch(`/api/configurations/sms/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });

      if (response.ok) {
        setMessage({ type: 'success', text: 'SMS configuration deleted successfully' });
        loadSmsConfigs();
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || 'Failed to delete SMS configuration' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to delete SMS configuration' });
    }
  };

  const deleteDatabaseConfig = async (id: number) => {
    if (!confirm('Are you sure you want to delete this database configuration?')) return;
    
    try {
      const response = await fetch(`/api/configurations/database/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });

      if (response.ok) {
        setMessage({ type: 'success', text: 'Database configuration deleted successfully' });
        loadDatabaseConfigs();
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || 'Failed to delete database configuration' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to delete database configuration' });
    }
  };

  const testEmailConfig = async (id: number) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/configurations/email/${id}/test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });

      if (response.ok) {
        setMessage({ type: 'success', text: 'Email configuration test successful' });
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || 'Email configuration test failed' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Email configuration test failed' });
    } finally {
      setLoading(false);
    }
  };

  const testSmsConfig = async (id: number) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/configurations/sms/${id}/test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });

      if (response.ok) {
        setMessage({ type: 'success', text: 'SMS configuration test successful' });
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || 'SMS configuration test failed' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'SMS configuration test failed' });
    } finally {
      setLoading(false);
    }
  };

  const testDatabaseConfig = async (id: number) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/configurations/database/${id}/test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });

      if (response.ok) {
        setMessage({ type: 'success', text: 'Database configuration test successful' });
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || 'Database configuration test failed' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Database configuration test failed' });
    } finally {
      setLoading(false);
    }
  };

  // HTTP Request handlers
  const handleHttpRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const url = editingHttpRequest 
        ? `/api/http-requests/${editingHttpRequest.id}`
        : '/api/http-requests';
      const method = editingHttpRequest ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(httpRequestForm),
      });

      if (response.ok) {
        setMessage({ type: 'success', text: `HTTP request configuration ${editingHttpRequest ? 'updated' : 'created'} successfully` });
        setShowHttpRequestForm(false);
        setEditingHttpRequest(null);
        setHttpRequestForm({
          name: '',
          baseUrl: '',
          method: 'GET',
          headers: {},
          authentication: 'none',
          authValue: '',
          authHeader: 'X-API-Key',
          authUsername: '',
          authPassword: '',
          queryParams: {},
          contentType: 'application/json',
          followRedirects: true,
          timeout: 30000,
          verifySSL: true,
        });
        loadHttpRequestConfigs();
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || `Failed to ${editingHttpRequest ? 'update' : 'create'} HTTP request configuration` });
      }
    } catch (error) {
      setMessage({ type: 'error', text: `Failed to ${editingHttpRequest ? 'update' : 'create'} HTTP request configuration` });
    } finally {
      setLoading(false);
    }
  };

  const editHttpRequestConfig = (config: HttpRequestConfig) => {
    setEditingHttpRequest(config);
    setHttpRequestForm({
      name: config.name,
      baseUrl: config.baseUrl,
      method: config.method,
      headers: config.headers || {},
      authentication: config.authentication || 'none',
      authValue: '',
      authHeader: config.authHeader || 'X-API-Key',
      authUsername: config.authUsername || '',
      authPassword: '',
      queryParams: config.queryParams || {},
      contentType: config.contentType,
      followRedirects: config.followRedirects,
      timeout: config.timeout,
      verifySSL: config.verifySSL,
    });
    setShowHttpRequestForm(true);
  };

  const deleteHttpRequestConfig = async (id: number) => {
    if (!confirm('Are you sure you want to delete this HTTP request configuration?')) return;
    
    try {
      const response = await fetch(`/api/http-requests/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });

      if (response.ok) {
        setMessage({ type: 'success', text: 'HTTP request configuration deleted successfully' });
        loadHttpRequestConfigs();
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || 'Failed to delete HTTP request configuration' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to delete HTTP request configuration' });
    }
  };

  const testHttpRequestConfig = async (id: number) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/http-requests/${id}/test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });

      if (response.ok) {
        const result = await response.json();
        setMessage({ 
          type: 'success', 
          text: `HTTP request test successful (${result.statusCode}: ${result.statusText})` 
        });
      } else {
        const error = await response.json();
        setMessage({ type: 'error', text: error.error || 'HTTP request test failed' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'HTTP request test failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-lg overflow-hidden"
        >
          <div className="p-6 border-b border-gray-200">
            <h1 className="text-2xl font-bold text-gray-900">Integrations</h1>
            <p className="text-gray-600 mt-2">Manage your email and SMS provider configurations</p>
          </div>

          {/* Message Display */}
          {message && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`p-4 ${
                message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
              }`}
            >
              {message.text}
              <button
                onClick={() => setMessage(null)}
                className="ml-2 text-sm underline"
              >
                Dismiss
              </button>
            </motion.div>
          )}

          {/* Tabs */}
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('email')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'email'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Email Providers
            </button>
            <button
              onClick={() => setActiveTab('sms')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'sms'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              SMS Providers
            </button>
            <button
              onClick={() => setActiveTab('database')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'database'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Database Providers
            </button>
            <button
              onClick={() => setActiveTab('http-requests')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'http-requests'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              HTTP Requests
            </button>
            <button
              onClick={() => setActiveTab('file-storage')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'file-storage'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              File Storage
            </button>
            <button
              onClick={() => setActiveTab('ai')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'ai'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              AI Services
            </button>
            <button
              onClick={() => setActiveTab('social-media')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'social-media'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Social Media
            </button>
            <button
              onClick={() => setActiveTab('productivity')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'productivity'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Productivity
            </button>
            <button
              onClick={() => setActiveTab('e-commerce')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'e-commerce'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              E-commerce
            </button>
            <button
              onClick={() => setActiveTab('monitoring')}
              className={`px-6 py-3 font-medium transition-colors ${
                activeTab === 'monitoring'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Monitoring
            </button>
          </div>

          <div className="p-6">
            {/* Email Tab Content */}
            {activeTab === 'email' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">Email Configurations</h2>
                  <button
                    onClick={() => setShowEmailForm(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Add Email Provider
                  </button>
                </div>

                {/* Email Form */}
                {showEmailForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border border-gray-200 rounded-lg p-6 bg-gray-50"
                  >
                    <h3 className="text-md font-semibold mb-4">
                      {editingEmail ? 'Edit Email Configuration' : 'Add Email Configuration'}
                    </h3>
                    <form onSubmit={handleEmailSubmit} className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Configuration Name
                        </label>
                        <input
                          type="text"
                          value={emailForm.name}
                          onChange={(e) => setEmailForm({ ...emailForm, name: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Provider
                        </label>
                        <select
                          value={emailForm.provider}
                          onChange={(e) => setEmailForm({ ...emailForm, provider: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="gmail">Gmail</option>
                          <option value="outlook">Outlook</option>
                          <option value="sendgrid">SendGrid</option>
                          <option value="custom">Custom SMTP</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          SMTP Host
                        </label>
                        <input
                          type="text"
                          value={emailForm.host}
                          onChange={(e) => setEmailForm({ ...emailForm, host: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Port
                        </label>
                        <input
                          type="number"
                          value={emailForm.port}
                          onChange={(e) => setEmailForm({ ...emailForm, port: parseInt(e.target.value) })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Username
                        </label>
                        <input
                          type="text"
                          value={emailForm.username}
                          onChange={(e) => setEmailForm({ ...emailForm, username: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Password
                        </label>
                        <input
                          type="password"
                          value={emailForm.password}
                          onChange={(e) => setEmailForm({ ...emailForm, password: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required={!editingEmail}
                          placeholder={editingEmail ? 'Leave blank to keep current password' : ''}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          From Email
                        </label>
                        <input
                          type="email"
                          value={emailForm.fromEmail}
                          onChange={(e) => setEmailForm({ ...emailForm, fromEmail: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          From Name (Optional)
                        </label>
                        <input
                          type="text"
                          value={emailForm.fromName}
                          onChange={(e) => setEmailForm({ ...emailForm, fromName: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Daily Limit (0 = Unlimited)
                        </label>
                        <input
                          type="number"
                          value={emailForm.dailyLimit}
                          onChange={(e) => setEmailForm({ ...emailForm, dailyLimit: parseInt(e.target.value) })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="0"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Priority (Lower = Higher Priority)
                        </label>
                        <input
                          type="number"
                          value={emailForm.priority}
                          onChange={(e) => setEmailForm({ ...emailForm, priority: parseInt(e.target.value) })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="0"
                        />
                      </div>

                      <div className="col-span-2 flex items-center">
                        <input
                          type="checkbox"
                          checked={emailForm.secure}
                          onChange={(e) => setEmailForm({ ...emailForm, secure: e.target.checked })}
                          className="mr-2"
                        />
                        <label className="text-sm text-gray-700">Use SSL/TLS</label>
                      </div>

                      <div className="col-span-2 flex gap-2 pt-4">
                        <button
                          type="submit"
                          disabled={loading}
                          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                        >
                          {loading ? 'Saving...' : (editingEmail ? 'Update Configuration' : 'Create Configuration')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowEmailForm(false);
                            setEditingEmail(null);
                            resetEmailForm();
                          }}
                          className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </motion.div>
                )}

                {/* Email Configurations List */}
                <div className="space-y-4">
                  {emailConfigs.map((config) => (
                    <motion.div
                      key={config.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="font-semibold text-lg">{config.name}</h3>
                            <span
                              className={`px-2 py-1 rounded-full text-xs ${
                                config.isActive
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {config.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-4 mt-3 text-sm text-gray-600">
                            <div>Provider: {config.provider}</div>
                            <div>From: {config.fromEmail}</div>
                            <div>Host: {config.host}:{config.port}</div>
                            <div>
                              Daily Usage: {config.dailyUsed}
                              {config.dailyLimit > 0 ? ` / ${config.dailyLimit}` : ' (Unlimited)'}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => testEmailConfig(config.id)}
                            className="px-3 py-1 text-sm bg-yellow-100 text-yellow-800 rounded hover:bg-yellow-200"
                            disabled={loading}
                          >
                            Test
                          </button>
                          <button
                            onClick={() => editEmailConfig(config)}
                            className="px-3 py-1 text-sm bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteEmailConfig(config.id)}
                            className="px-3 py-1 text-sm bg-red-100 text-red-800 rounded hover:bg-red-200"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}

                  {emailConfigs.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      <p>No email configurations found.</p>
                      <p>Add your first email provider to get started.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SMS Tab Content */}
            {activeTab === 'sms' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">SMS Configurations</h2>
                  <button
                    onClick={() => setShowSmsForm(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Add SMS Provider
                  </button>
                </div>

                {/* SMS Form */}
                {showSmsForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border border-gray-200 rounded-lg p-6 bg-gray-50"
                  >
                    <h3 className="text-md font-semibold mb-4">
                      {editingSms ? 'Edit SMS Configuration' : 'Add SMS Configuration'}
                    </h3>
                    <form onSubmit={handleSmsSubmit} className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Configuration Name
                        </label>
                        <input
                          type="text"
                          value={smsForm.name}
                          onChange={(e) => setSmsForm({ ...smsForm, name: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Provider
                        </label>
                        <select
                          value={smsForm.provider}
                          onChange={(e) => setSmsForm({ ...smsForm, provider: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="twilio">Twilio</option>
                          <option value="rackspace">Rackspace</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {smsForm.provider === 'rackspace' ? 'Username' : 'Account SID'}
                        </label>
                        <input
                          type="text"
                          value={smsForm.accountSid}
                          onChange={(e) => setSmsForm({ ...smsForm, accountSid: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {smsForm.provider === 'rackspace' ? 'Password' : 'Auth Token'}
                        </label>
                        <input
                          type="password"
                          value={smsForm.authToken}
                          onChange={(e) => setSmsForm({ ...smsForm, authToken: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required={!editingSms}
                          placeholder={editingSms ? 'Leave blank to keep current credentials' : ''}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          From Number
                        </label>
                        <input
                          type="tel"
                          value={smsForm.fromNumber}
                          onChange={(e) => setSmsForm({ ...smsForm, fromNumber: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                          placeholder="+1234567890"
                        />
                      </div>

                      {smsForm.provider === 'rackspace' && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            API Endpoint (Optional)
                          </label>
                          <input
                            type="url"
                            value={smsForm.apiEndpoint}
                            onChange={(e) => setSmsForm({ ...smsForm, apiEndpoint: e.target.value })}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                            placeholder="https://api.rackspace.com/v1.0/sms"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Daily Limit (0 = Unlimited)
                        </label>
                        <input
                          type="number"
                          value={smsForm.dailyLimit}
                          onChange={(e) => setSmsForm({ ...smsForm, dailyLimit: parseInt(e.target.value) })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="0"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Priority (Lower = Higher Priority)
                        </label>
                        <input
                          type="number"
                          value={smsForm.priority}
                          onChange={(e) => setSmsForm({ ...smsForm, priority: parseInt(e.target.value) })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="0"
                        />
                      </div>

                      <div className="col-span-2 flex gap-2 pt-4">
                        <button
                          type="submit"
                          disabled={loading}
                          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                        >
                          {loading ? 'Saving...' : (editingSms ? 'Update Configuration' : 'Create Configuration')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowSmsForm(false);
                            setEditingSms(null);
                            resetSmsForm();
                          }}
                          className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </motion.div>
                )}

                {/* SMS Configurations List */}
                <div className="space-y-4">
                  {smsConfigs.map((config) => (
                    <motion.div
                      key={config.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="font-semibold text-lg">{config.name}</h3>
                            <span
                              className={`px-2 py-1 rounded-full text-xs ${
                                config.isActive
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {config.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-4 mt-3 text-sm text-gray-600">
                            <div>Provider: {config.provider}</div>
                            <div>From: {config.fromNumber}</div>
                            <div>Account: {config.accountSid}</div>
                            <div>
                              Daily Usage: {config.dailyUsed}
                              {config.dailyLimit > 0 ? ` / ${config.dailyLimit}` : ' (Unlimited)'}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => testSmsConfig(config.id)}
                            className="px-3 py-1 text-sm bg-yellow-100 text-yellow-800 rounded hover:bg-yellow-200"
                            disabled={loading}
                          >
                            Test
                          </button>
                          <button
                            onClick={() => editSmsConfig(config)}
                            className="px-3 py-1 text-sm bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteSmsConfig(config.id)}
                            className="px-3 py-1 text-sm bg-red-100 text-red-800 rounded hover:bg-red-200"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}

                  {smsConfigs.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      <p>No SMS configurations found.</p>
                      <p>Add your first SMS provider to get started.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Database Tab Content */}
            {activeTab === 'database' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">Database Configurations</h2>
                  <button
                    onClick={() => setShowDatabaseForm(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Add Database Provider
                  </button>
                </div>

                {/* Database Form */}
                {showDatabaseForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border border-gray-200 rounded-lg p-6 bg-gray-50"
                  >
                    <h3 className="text-md font-semibold mb-4">
                      {editingDatabase ? 'Edit Database Configuration' : 'Add Database Configuration'}
                    </h3>
                    <form onSubmit={handleDatabaseSubmit} className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Configuration Name
                        </label>
                        <input
                          type="text"
                          value={databaseForm.name}
                          onChange={(e) => setDatabaseForm({ ...databaseForm, name: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Provider
                        </label>
                        <select
                          value={databaseForm.provider}
                          onChange={(e) => setDatabaseForm({ ...databaseForm, provider: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="mysql">MySQL</option>
                          <option value="postgresql">PostgreSQL</option>
                          <option value="mongodb">MongoDB</option>
                          <option value="sqlite">SQLite</option>
                          <option value="redis">Redis</option>
                          <option value="mssql">Microsoft SQL Server</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Host
                        </label>
                        <input
                          type="text"
                          value={databaseForm.host}
                          onChange={(e) => setDatabaseForm({ ...databaseForm, host: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Port
                        </label>
                        <input
                          type="number"
                          value={databaseForm.port}
                          onChange={(e) => setDatabaseForm({ ...databaseForm, port: parseInt(e.target.value) })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Database Name
                        </label>
                        <input
                          type="text"
                          value={databaseForm.database}
                          onChange={(e) => setDatabaseForm({ ...databaseForm, database: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Username
                        </label>
                        <input
                          type="text"
                          value={databaseForm.username}
                          onChange={(e) => setDatabaseForm({ ...databaseForm, username: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Password
                        </label>
                        <input
                          type="password"
                          value={databaseForm.password}
                          onChange={(e) => setDatabaseForm({ ...databaseForm, password: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required={!editingDatabase}
                          placeholder={editingDatabase ? 'Leave blank to keep current password' : ''}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Max Connections
                        </label>
                        <input
                          type="number"
                          value={databaseForm.maxConnections}
                          onChange={(e) => setDatabaseForm({ ...databaseForm, maxConnections: parseInt(e.target.value) })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="1"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Connection Timeout (ms)
                        </label>
                        <input
                          type="number"
                          value={databaseForm.connectionTimeout}
                          onChange={(e) => setDatabaseForm({ ...databaseForm, connectionTimeout: parseInt(e.target.value) })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="1000"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Priority (Lower = Higher Priority)
                        </label>
                        <input
                          type="number"
                          value={databaseForm.priority}
                          onChange={(e) => setDatabaseForm({ ...databaseForm, priority: parseInt(e.target.value) })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="0"
                        />
                      </div>

                      {(databaseForm.provider === 'mongodb') && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Connection String (Optional)
                          </label>
                          <input
                            type="text"
                            value={databaseForm.connectionString}
                            onChange={(e) => setDatabaseForm({ ...databaseForm, connectionString: e.target.value })}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                            placeholder="mongodb://username:password@host:port/database"
                          />
                        </div>
                      )}

                      <div className="col-span-2 flex items-center">
                        <input
                          type="checkbox"
                          checked={databaseForm.ssl}
                          onChange={(e) => setDatabaseForm({ ...databaseForm, ssl: e.target.checked })}
                          className="mr-2"
                        />
                        <label className="text-sm text-gray-700">Use SSL/TLS</label>
                      </div>

                      <div className="col-span-2 flex gap-2 pt-4">
                        <button
                          type="submit"
                          disabled={loading}
                          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                        >
                          {loading ? 'Saving...' : (editingDatabase ? 'Update Configuration' : 'Create Configuration')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowDatabaseForm(false);
                            setEditingDatabase(null);
                            resetDatabaseForm();
                          }}
                          className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </motion.div>
                )}

                {/* Database Configurations List */}
                <div className="space-y-4">
                  {databaseConfigs.map((config) => (
                    <motion.div
                      key={config.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <h3 className="font-semibold text-lg">{config.name}</h3>
                            <span
                              className={`px-2 py-1 rounded-full text-xs ${
                                config.isActive
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {config.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-4 mt-3 text-sm text-gray-600">
                            <div>Provider: {config.provider}</div>
                            <div>Host: {config.host}:{config.port}</div>
                            <div>Database: {config.database}</div>
                            <div>
                              Max Connections: {config.maxConnections}
                            </div>
                            <div>Timeout: {config.connectionTimeout}ms</div>
                            <div>SSL: {config.ssl ? 'Enabled' : 'Disabled'}</div>
                          </div>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => testDatabaseConfig(config.id)}
                            className="px-3 py-1 text-sm bg-yellow-100 text-yellow-800 rounded hover:bg-yellow-200"
                            disabled={loading}
                          >
                            Test
                          </button>
                          <button
                            onClick={() => editDatabaseConfig(config)}
                            className="px-3 py-1 text-sm bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteDatabaseConfig(config.id)}
                            className="px-3 py-1 text-sm bg-red-100 text-red-800 rounded hover:bg-red-200"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}

                  {databaseConfigs.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      <p>No database configurations found.</p>
                      <p>Add your first database provider to get started.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* HTTP Requests Tab Content */}
            {activeTab === 'http-requests' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">HTTP Request Configurations</h2>
                  <button
                    onClick={() => setShowHttpRequestForm(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Add HTTP Request
                  </button>
                </div>

                {/* HTTP Request Form */}
                {showHttpRequestForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border border-gray-200 rounded-lg p-6 bg-gray-50"
                  >
                    <h3 className="text-md font-semibold mb-4">
                      {editingHttpRequest ? 'Edit HTTP Request Configuration' : 'Add HTTP Request Configuration'}
                    </h3>
                    <form onSubmit={handleHttpRequestSubmit} className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Configuration Name
                        </label>
                        <input
                          type="text"
                          value={httpRequestForm.name}
                          onChange={(e) => setHttpRequestForm({ ...httpRequestForm, name: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Base URL
                        </label>
                        <input
                          type="url"
                          value={httpRequestForm.baseUrl}
                          onChange={(e) => setHttpRequestForm({ ...httpRequestForm, baseUrl: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          placeholder="https://api.example.com"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          HTTP Method
                        </label>
                        <select
                          value={httpRequestForm.method}
                          onChange={(e) => setHttpRequestForm({ ...httpRequestForm, method: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="GET">GET</option>
                          <option value="POST">POST</option>
                          <option value="PUT">PUT</option>
                          <option value="DELETE">DELETE</option>
                          <option value="PATCH">PATCH</option>
                          <option value="HEAD">HEAD</option>
                          <option value="OPTIONS">OPTIONS</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Content Type
                        </label>
                        <select
                          value={httpRequestForm.contentType}
                          onChange={(e) => setHttpRequestForm({ ...httpRequestForm, contentType: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="application/json">application/json</option>
                          <option value="application/xml">application/xml</option>
                          <option value="text/plain">text/plain</option>
                          <option value="application/x-www-form-urlencoded">application/x-www-form-urlencoded</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Authentication
                        </label>
                        <select
                          value={httpRequestForm.authentication}
                          onChange={(e) => setHttpRequestForm({ ...httpRequestForm, authentication: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="none">None</option>
                          <option value="bearer">Bearer Token</option>
                          <option value="basic">Basic Auth</option>
                          <option value="api-key">API Key</option>
                        </select>
                      </div>

                      {httpRequestForm.authentication === 'bearer' && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Bearer Token
                          </label>
                          <input
                            type="password"
                            value={httpRequestForm.authValue}
                            onChange={(e) => setHttpRequestForm({ ...httpRequestForm, authValue: e.target.value })}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                            placeholder="Your bearer token"
                          />
                        </div>
                      )}

                      {httpRequestForm.authentication === 'api-key' && (
                        <>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              API Key Header
                            </label>
                            <input
                              type="text"
                              value={httpRequestForm.authHeader}
                              onChange={(e) => setHttpRequestForm({ ...httpRequestForm, authHeader: e.target.value })}
                              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                              placeholder="X-API-Key"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              API Key
                            </label>
                            <input
                              type="password"
                              value={httpRequestForm.authValue}
                              onChange={(e) => setHttpRequestForm({ ...httpRequestForm, authValue: e.target.value })}
                              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                              placeholder="Your API key"
                            />
                          </div>
                        </>
                      )}

                      {httpRequestForm.authentication === 'basic' && (
                        <>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Username
                            </label>
                            <input
                              type="text"
                              value={httpRequestForm.authUsername}
                              onChange={(e) => setHttpRequestForm({ ...httpRequestForm, authUsername: e.target.value })}
                              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Password
                            </label>
                            <input
                              type="password"
                              value={httpRequestForm.authPassword}
                              onChange={(e) => setHttpRequestForm({ ...httpRequestForm, authPassword: e.target.value })}
                              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </>
                      )}

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Timeout (ms)
                        </label>
                        <input
                          type="number"
                          value={httpRequestForm.timeout}
                          onChange={(e) => setHttpRequestForm({ ...httpRequestForm, timeout: parseInt(e.target.value) })}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="1000"
                          max="300000"
                        />
                      </div>

                      <div className="flex items-center space-x-4">
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={httpRequestForm.followRedirects}
                            onChange={(e) => setHttpRequestForm({ ...httpRequestForm, followRedirects: e.target.checked })}
                            className="mr-2"
                          />
                          Follow Redirects
                        </label>
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={httpRequestForm.verifySSL}
                            onChange={(e) => setHttpRequestForm({ ...httpRequestForm, verifySSL: e.target.checked })}
                            className="mr-2"
                          />
                          Verify SSL
                        </label>
                      </div>

                      <div className="col-span-2 flex justify-end space-x-3 pt-4">
                        <button
                          type="button"
                          onClick={() => {
                            setShowHttpRequestForm(false);
                            setEditingHttpRequest(null);
                            setHttpRequestForm({
                              name: '',
                              baseUrl: '',
                              method: 'GET',
                              headers: {},
                              authentication: 'none',
                              authValue: '',
                              authHeader: 'X-API-Key',
                              authUsername: '',
                              authPassword: '',
                              queryParams: {},
                              contentType: 'application/json',
                              followRedirects: true,
                              timeout: 30000,
                              verifySSL: true,
                            });
                          }}
                          className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={loading}
                          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                        >
                          {loading ? 'Saving...' : editingHttpRequest ? 'Update Configuration' : 'Add Configuration'}
                        </button>
                      </div>
                    </form>
                  </motion.div>
                )}

                {/* HTTP Request Configurations List */}
                <div className="space-y-4">
                  {httpRequestConfigs.map((config) => (
                    <motion.div
                      key={config.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-lg">{config.name}</h3>
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              config.isActive 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {config.isActive ? 'Active' : 'Inactive'}
                            </span>
                            <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                              {config.method}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-4 mt-3 text-sm text-gray-600">
                            <div>Base URL: {config.baseUrl}</div>
                            <div>Content Type: {config.contentType}</div>
                            <div>Authentication: {config.authentication || 'None'}</div>
                            <div>Timeout: {config.timeout}ms</div>
                            <div>Total Requests: {config.totalRequests}</div>
                            <div>Success Rate: {
                              config.totalRequests > 0 
                                ? Math.round((config.successfulRequests / config.totalRequests) * 100)
                                : 0
                            }%</div>
                          </div>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => testHttpRequestConfig(config.id)}
                            className="px-3 py-1 text-sm bg-yellow-100 text-yellow-800 rounded hover:bg-yellow-200"
                            disabled={loading}
                          >
                            Test
                          </button>
                          <button
                            onClick={() => editHttpRequestConfig(config)}
                            className="px-3 py-1 text-sm bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteHttpRequestConfig(config.id)}
                            className="px-3 py-1 text-sm bg-red-100 text-red-800 rounded hover:bg-red-200"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}

                  {httpRequestConfigs.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      <p>No HTTP request configurations found.</p>
                      <p>Add your first HTTP request configuration to get started.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* AI Services Tab Content */}
            {activeTab === 'ai' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">AI Services Integration</h2>
                  <div className="text-sm text-gray-600">
                    Configure your AI service API keys and settings
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* OpenAI */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <span className="text-green-600 font-bold">AI</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">OpenAI</h3>
                        <p className="text-sm text-gray-600">GPT-4, GPT-3.5, DALL-E</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="password"
                        placeholder="API Key"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <select className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500">
                        <option>gpt-4</option>
                        <option>gpt-3.5-turbo</option>
                        <option>dall-e-3</option>
                      </select>
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Configure
                      </button>
                    </div>
                  </motion.div>

                  {/* Anthropic */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                        <span className="text-orange-600 font-bold">C</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Anthropic Claude</h3>
                        <p className="text-sm text-gray-600">Claude-3, Claude-2</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="password"
                        placeholder="API Key"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <select className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500">
                        <option>claude-3-opus</option>
                        <option>claude-3-sonnet</option>
                        <option>claude-2.1</option>
                      </select>
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Configure
                      </button>
                    </div>
                  </motion.div>

                  {/* Hugging Face */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                        <span className="text-yellow-600 font-bold">🤗</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Hugging Face</h3>
                        <p className="text-sm text-gray-600">Open-source models</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="password"
                        placeholder="API Key"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="text"
                        placeholder="Model Name"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Configure
                      </button>
                    </div>
                  </motion.div>
                </div>
              </div>
            )}

            {/* Social Media Tab Content */}
            {activeTab === 'social-media' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">Social Media Integration</h2>
                  <div className="text-sm text-gray-600">
                    Connect your social media accounts
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Twitter */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <span className="text-blue-600 font-bold">𝕏</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Twitter/X</h3>
                        <p className="text-sm text-gray-600">Post tweets and manage content</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="API Key"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="password"
                        placeholder="API Secret"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="text"
                        placeholder="Access Token"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="password"
                        placeholder="Access Token Secret"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect Twitter
                      </button>
                    </div>
                  </motion.div>

                  {/* Facebook */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <span className="text-blue-600 font-bold">f</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Facebook</h3>
                        <p className="text-sm text-gray-600">Manage pages and posts</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="App ID"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="password"
                        placeholder="App Secret"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="text"
                        placeholder="Page Access Token"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect Facebook
                      </button>
                    </div>
                  </motion.div>

                  {/* Instagram */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-pink-100 rounded-lg flex items-center justify-center">
                        <span className="text-pink-600 font-bold">📷</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Instagram</h3>
                        <p className="text-sm text-gray-600">Post and manage content</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="App ID"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="password"
                        placeholder="App Secret"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="text"
                        placeholder="Access Token"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect Instagram
                      </button>
                    </div>
                  </motion.div>

                  {/* YouTube */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                        <span className="text-red-600 font-bold">▶</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">YouTube</h3>
                        <p className="text-sm text-gray-600">Upload and manage videos</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="Client ID"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="password"
                        placeholder="Client Secret"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="text"
                        placeholder="Refresh Token"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect YouTube
                      </button>
                    </div>
                  </motion.div>
                </div>
              </div>
            )}

            {/* Productivity Tab Content */}
            {activeTab === 'productivity' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">Productivity Tools Integration</h2>
                  <div className="text-sm text-gray-600">
                    Connect your productivity and collaboration tools
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Google Sheets */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <span className="text-green-600 font-bold">📊</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Google Sheets</h3>
                        <p className="text-sm text-gray-600">Read and write spreadsheet data</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <textarea
                        placeholder="Service Account JSON Key"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 h-24"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect Google Sheets
                      </button>
                    </div>
                  </motion.div>

                  {/* Airtable */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <span className="text-blue-600 font-bold">🗂</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Airtable</h3>
                        <p className="text-sm text-gray-600">Manage records in bases</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="password"
                        placeholder="API Key"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="text"
                        placeholder="Base ID"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect Airtable
                      </button>
                    </div>
                  </motion.div>

                  {/* Notion */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                        <span className="text-gray-600 font-bold">N</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Notion</h3>
                        <p className="text-sm text-gray-600">Create and update pages</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="password"
                        placeholder="Integration Token"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="text"
                        placeholder="Database ID"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect Notion
                      </button>
                    </div>
                  </motion.div>

                  {/* Trello */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <span className="text-blue-600 font-bold">📋</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Trello</h3>
                        <p className="text-sm text-gray-600">Manage boards and cards</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="API Key"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="password"
                        placeholder="Token"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect Trello
                      </button>
                    </div>
                  </motion.div>
                </div>
              </div>
            )}

            {/* E-commerce Tab Content */}
            {activeTab === 'e-commerce' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">E-commerce Integration</h2>
                  <div className="text-sm text-gray-600">
                    Connect your e-commerce platforms and payment providers
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Shopify */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <span className="text-green-600 font-bold">🛍</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Shopify</h3>
                        <p className="text-sm text-gray-600">Manage products and orders</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="Store URL (mystore.myshopify.com)"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="password"
                        placeholder="Access Token"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect Shopify
                      </button>
                    </div>
                  </motion.div>

                  {/* WooCommerce */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                        <span className="text-purple-600 font-bold">W</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">WooCommerce</h3>
                        <p className="text-sm text-gray-600">WordPress e-commerce integration</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="url"
                        placeholder="Store URL"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="text"
                        placeholder="Consumer Key"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="password"
                        placeholder="Consumer Secret"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect WooCommerce
                      </button>
                    </div>
                  </motion.div>

                  {/* Stripe */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <span className="text-blue-600 font-bold">💳</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Stripe</h3>
                        <p className="text-sm text-gray-600">Process payments</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="password"
                        placeholder="Secret Key"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="text"
                        placeholder="Publishable Key"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect Stripe
                      </button>
                    </div>
                  </motion.div>

                  {/* PayPal */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <span className="text-blue-600 font-bold">P</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">PayPal</h3>
                        <p className="text-sm text-gray-600">Handle PayPal transactions</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="Client ID"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="password"
                        placeholder="Client Secret"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <select className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500">
                        <option>Sandbox</option>
                        <option>Live</option>
                      </select>
                      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Connect PayPal
                      </button>
                    </div>
                  </motion.div>
                </div>
              </div>
            )}

            {/* Monitoring Tab Content */}
            {activeTab === 'monitoring' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">Monitoring & Analytics</h2>
                  <div className="text-sm text-gray-600">
                    Configure monitoring, logging, and analytics services
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* System Monitoring */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <span className="text-green-600 font-bold">📊</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">System Monitoring</h3>
                        <p className="text-sm text-gray-600">Monitor workflow performance</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700">Enable System Monitoring</span>
                        <input type="checkbox" className="toggle" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700">CPU Monitoring</span>
                        <input type="checkbox" className="toggle" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700">Memory Monitoring</span>
                        <input type="checkbox" className="toggle" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700">Disk Usage Monitoring</span>
                        <input type="checkbox" className="toggle" />
                      </div>
                    </div>
                  </motion.div>

                  {/* Error Tracking */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                        <span className="text-red-600 font-bold">⚠</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Error Tracking</h3>
                        <p className="text-sm text-gray-600">Track and log errors</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <select className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500">
                        <option>Built-in Logger</option>
                        <option>Sentry</option>
                        <option>LogRocket</option>
                        <option>Bugsnag</option>
                      </select>
                      <input
                        type="password"
                        placeholder="Service API Key (if external)"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700">Auto-retry on errors</span>
                        <input type="checkbox" className="toggle" defaultChecked />
                      </div>
                    </div>
                  </motion.div>

                  {/* Analytics */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                        <span className="text-purple-600 font-bold">📈</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Analytics</h3>
                        <p className="text-sm text-gray-600">Workflow usage analytics</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700">Collect Usage Data</span>
                        <input type="checkbox" className="toggle" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700">Performance Metrics</span>
                        <input type="checkbox" className="toggle" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700">User Activity Tracking</span>
                        <input type="checkbox" className="toggle" />
                      </div>
                      <input
                        type="number"
                        placeholder="Data Retention (days)"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        defaultValue="30"
                      />
                    </div>
                  </motion.div>

                  {/* Notifications */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                        <span className="text-yellow-600 font-bold">🔔</span>
                      </div>
                      <div>
                        <h3 className="font-semibold">Alert Notifications</h3>
                        <p className="text-sm text-gray-600">Get notified of issues</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700">Email Alerts</span>
                        <input type="checkbox" className="toggle" defaultChecked />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700">SMS Alerts</span>
                        <input type="checkbox" className="toggle" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700">Slack Notifications</span>
                        <input type="checkbox" className="toggle" />
                      </div>
                      <input
                        type="email"
                        placeholder="Alert Email Address"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </motion.div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};