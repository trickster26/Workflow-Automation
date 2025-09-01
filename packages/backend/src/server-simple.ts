import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// CORS configuration for frontend
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware to see what requests are coming in
app.use('*', (req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`, req.headers.origin);
  next();
});

// Basic health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'n8n-clone-backend' 
  });
});

// Basic API endpoints
app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'Backend is running!',
    environment: process.env.NODE_ENV 
  });
});

// Auth endpoints (mock responses)
app.post('/api/auth/login', (req, res) => {
  console.log('Login attempt:', req.body);
  res.json({
    success: true,
    user: { id: '1', email: req.body.email || 'test@example.com', firstName: 'Test', lastName: 'User', role: 'admin' },
    token: 'mock-jwt-token',
    refreshToken: 'mock-refresh-token'
  });
});

app.post('/api/auth/register', (req, res) => {
  console.log('Register attempt:', req.body);
  res.json({
    success: true,
    message: 'User registered successfully',
    user: { id: '2', email: req.body.email, firstName: req.body.firstName, lastName: req.body.lastName, role: 'user' }
  });
});

app.post('/api/auth/logout', (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

app.post('/api/auth/refresh', (req, res) => {
  res.json({
    success: true,
    token: 'new-mock-jwt-token',
    refreshToken: 'new-mock-refresh-token'
  });
});

app.get('/api/auth/me', (req, res) => {
  res.json({
    success: true,
    user: { id: '1', email: 'test@example.com', firstName: 'Test', lastName: 'User', role: 'admin' }
  });
});

app.post('/api/auth/change-password', (req, res) => {
  const { currentPassword, newPassword } = req.body;
  res.json({
    success: true,
    message: 'Password changed successfully'
  });
});

app.post('/api/auth/request-password-reset', (req, res) => {
  const { email } = req.body;
  res.json({
    success: true,
    message: 'Password reset email sent'
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { token, password } = req.body;
  res.json({
    success: true,
    message: 'Password reset successfully'
  });
});

// Workflows endpoints (mock responses)
app.get('/api/workflows', (req, res) => {
  res.json({
    success: true,
    workflows: [
      { id: '1', name: 'Sample Workflow', status: 'active', nodes: 5, lastModified: '2024-01-20' }
    ]
  });
});

app.get('/api/workflows/:id', (req, res) => {
  const { id } = req.params;
  res.json({
    success: true,
    workflow: {
      id,
      name: 'Sample Workflow',
      description: 'A sample workflow for testing',
      status: 'draft',
      nodes: [
        {
          id: 'start',
          name: 'Start',
          type: 'trigger',
          position: { x: 250, y: 100 },
          parameters: {}
        }
      ],
      edges: [],
      connections: {},
      active: false,
      lastModified: '2024-01-20T10:00:00Z'
    }
  });
});

app.post('/api/workflows', (req, res) => {
  const workflowData = req.body;
  const newWorkflow = {
    id: Date.now().toString(),
    ...workflowData,
    active: false,
    lastModified: new Date().toISOString()
  };
  
  res.json({
    success: true,
    workflow: newWorkflow
  });
});

app.put('/api/workflows/:id', (req, res) => {
  const { id } = req.params;
  const workflowData = req.body;
  
  const updatedWorkflow = {
    id,
    ...workflowData,
    lastModified: new Date().toISOString()
  };
  
  res.json({
    success: true,
    workflow: updatedWorkflow
  });
});

app.delete('/api/workflows/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Workflow deleted successfully'
  });
});

app.post('/api/workflows/:id/execute', (req, res) => {
  const { id } = req.params;
  res.json({
    success: true,
    executionId: Date.now().toString(),
    message: 'Workflow execution started'
  });
});

app.get('/api/executions', (req, res) => {
  res.json({
    success: true,
    executions: [
      { id: '1', workflowName: 'Sample Workflow', status: 'success', startTime: '2024-01-20T10:00:00Z' }
    ]
  });
});

app.get('/api/executions/:id', (req, res) => {
  const { id } = req.params;
  res.json({
    success: true,
    execution: {
      id,
      workflowName: 'Sample Workflow',
      status: 'success',
      startTime: '2024-01-20T10:00:00Z',
      duration: '2.3s',
      data: {}
    }
  });
});

app.delete('/api/executions/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Execution deleted successfully'
  });
});

app.post('/api/executions/:id/retry', (req, res) => {
  const { id } = req.params;
  res.json({
    success: true,
    executionId: Date.now().toString(),
    message: 'Execution retry started'
  });
});

// Templates endpoints (mock responses)
app.get('/api/templates', (req, res) => {
  res.json([
    { id: '1', name: 'Sample Template', category: 'Automation', rating: 4.5, downloads: 100 }
  ]);
});

// Integrations endpoints (mock responses)
app.get('/api/integrations', (req, res) => {
  res.json([
    { id: '1', name: 'Email', type: 'email', status: 'configured' }
  ]);
});

// Nodes endpoints (mock responses)
app.get('/api/nodes', (req, res) => {
  res.json({
    success: true,
    nodes: [
      { id: '1', name: 'HTTP Request', type: 'httpRequest', category: 'Core' },
      { id: '2', name: 'Email', type: 'email', category: 'Communication' }
    ]
  });
});

app.get('/api/nodes/:type', (req, res) => {
  const { type } = req.params;
  res.json({
    success: true,
    node: {
      id: '1',
      name: 'HTTP Request',
      type,
      category: 'Core',
      parameters: [
        { name: 'url', type: 'string', required: true },
        { name: 'method', type: 'select', options: ['GET', 'POST', 'PUT', 'DELETE'] }
      ]
    }
  });
});

// Users endpoints (mock responses)
app.get('/api/users/profile', (req, res) => {
  res.json({
    success: true,
    user: { id: '1', email: 'test@example.com', firstName: 'Test', lastName: 'User', role: 'admin' }
  });
});

app.get('/api/users', (req, res) => {
  res.json([
    { id: '1', email: 'test@example.com', firstName: 'Test', lastName: 'User', role: 'admin' }
  ]);
});

app.put('/api/users/profile', (req, res) => {
  const profileData = req.body;
  res.json({
    success: true,
    user: {
      id: '1',
      ...profileData,
      role: 'admin'
    }
  });
});

// White Label endpoints (mock responses)
app.get('/api/white-label/settings', (req, res) => {
  res.json({
    success: true,
    settings: { brandName: 'Workflow Platform', primaryColor: '#3B82F6' }
  });
});

app.put('/api/white-label/settings', (req, res) => {
  const settings = req.body;
  res.json({
    success: true,
    settings: {
      ...settings,
      updatedAt: new Date().toISOString()
    }
  });
});

app.post('/api/white-label/logo', (req, res) => {
  res.json({
    success: true,
    logoUrl: '/uploads/logo-' + Date.now() + '.png'
  });
});

// Handle preflight OPTIONS requests
app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Content-Length, X-Requested-With');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.sendStatus(200);
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔧 Test endpoint: http://localhost:${PORT}/api/test`);
  console.log(`🔗 API Base: http://localhost:${PORT}/api/`);
});

export default app;