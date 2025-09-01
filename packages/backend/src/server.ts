import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { createClient } from 'redis';
import dotenv from 'dotenv';

import { logger } from './config/logger.js';
import { initializeDatabase } from './config/data-source.js';
import { redisConfig } from './config/redis.js';
import { initializeAuthService } from './services/auth.js';
import { initializeEmailService } from './services/email.js';
import { initializeSMSService } from './services/sms.js';
import { scheduleService } from './services/scheduleService.js';
import { monitoringService } from './services/monitoringService.js';
import { authRoutes } from './routes/auth.js';
import { workflowRoutes } from './routes/workflows.js';
import { userRoutes } from './routes/users.js';
import { executionRoutes } from './routes/executions.js';
import { nodeRoutes } from './routes/nodes.js';
import { whiteLabelRoutes } from './routes/white-label.js';
import communicationRoutes from './routes/communication.js';
import { configurationsRouter } from './routes/configurations.js';
import { webhooksRouter } from './routes/webhooks.js';
import { httpRequestsRouter } from './routes/httpRequests.js';
import { fileStorageRouter } from './routes/fileStorage.js';
import { apiServicesRouter } from './routes/apiServices.js';
import { scheduleTriggerRoutes } from './routes/scheduleTriggers.js';
import { dataTransformRoutes } from './routes/dataTransforms.js';
import { conditionalLogicRoutes } from './routes/conditionalLogic.js';
import { googleSheetsRoutes } from './routes/googleSheets.js';
import { notificationRoutes } from './routes/notifications.js';
import { databaseConnectorRoutes } from './routes/databaseConnectors.js';
import { emailAutomationRoutes } from './routes/emailAutomation.js';
import { workflowEngineRoutes } from './routes/workflowEngine.js';
import { errorHandlerRoutes } from './routes/errorHandler.js';
import { workflowTemplateRoutes } from './routes/workflowTemplates.js';
import { monitoringRoutes } from './routes/monitoring.js';
import { errorHandler } from './middleware/error-handler.js';
import { authMiddleware } from './middleware/auth.js';

dotenv.config();

// Debug environment loading
logger.info('Environment loaded', {
  NODE_ENV: process.env.NODE_ENV,
  DB_HOST: process.env.DB_HOST,
  DB_PASSWORD: process.env.DB_PASSWORD ? '[HIDDEN]' : 'NOT_SET',
  JWT_SECRET: process.env.JWT_SECRET ? '[HIDDEN]' : 'NOT_SET'
});

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
}));

// CORS configuration
const corsOptions = {
  origin: function (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      process.env.FRONTEND_URL || 'http://localhost:5173',
      'http://localhost:5173',
      'http://localhost:3000',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:3000'
    ];
    
    // In development, allow all localhost origins
    if (process.env.NODE_ENV === 'development') {
      const isLocalhost = origin.includes('localhost') || origin.includes('127.0.0.1');
      if (isLocalhost) {
        return callback(null, true);
      }
    }
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      logger.warn('CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With', 
    'Content-Type',
    'Accept',
    'Authorization',
    'X-API-Key'
  ],
  exposedHeaders: ['X-Total-Count'],
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Handle preflight requests
app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,PATCH,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin,X-Requested-With,Content-Type,Accept,Authorization,X-API-Key');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.status(200).send();
});

app.use(compression());

// Rate limiting (disabled in development)
if (process.env.NODE_ENV === 'production') {
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs in production
    message: 'Too many requests from this IP, please try again later.',
  });
  app.use('/api/', limiter);
}

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/workflows', authMiddleware, workflowRoutes);
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/executions', authMiddleware, executionRoutes);
app.use('/api/nodes', authMiddleware, nodeRoutes);
app.use('/api/white-label', authMiddleware, whiteLabelRoutes);
app.use('/api/communication', communicationRoutes);
app.use('/api/configurations', authMiddleware, configurationsRouter);
app.use('/api/webhooks', webhooksRouter);
app.use('/api/http-requests', httpRequestsRouter);
app.use('/api/file-storage', fileStorageRouter);
app.use('/api/api-services', apiServicesRouter);
app.use('/api/schedule-triggers', scheduleTriggerRoutes);
app.use('/api/data-transforms', dataTransformRoutes);
app.use('/api/conditional-logic', conditionalLogicRoutes);
app.use('/api/google-sheets', googleSheetsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/database-connectors', databaseConnectorRoutes);
app.use('/api/email-automation', emailAutomationRoutes);
app.use('/api/workflow-engine', workflowEngineRoutes);
app.use('/api/error-handlers', errorHandlerRoutes);
app.use('/api/templates', workflowTemplateRoutes);
app.use('/api/monitoring', monitoringRoutes);

// Error handling
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

async function startServer() {
  try {
    // Initialize auth service
    logger.info('Initializing auth service...');
    initializeAuthService();
    logger.info('Auth service initialized');

    // Initialize communication services
    logger.info('Initializing email service...');
    initializeEmailService();
    logger.info('Email service initialized');
    
    logger.info('Initializing SMS service...');
    initializeSMSService();
    logger.info('SMS service initialized');

    // Connect to database
    logger.info('Connecting to database...');
    await initializeDatabase();
    logger.info('Database connected successfully');

    // Connect to Redis (temporarily disabled for development)
    logger.info('Redis connection skipped for development');
    // const redisClient = createClient(redisConfig);
    // await redisClient.connect();
    // logger.info('Redis connected successfully');

    // Initialize scheduler
    logger.info('Initializing scheduler...');
    await scheduleService.initializeScheduler();
    logger.info('Scheduler initialized successfully');

    // Initialize monitoring service
    logger.info('Initializing monitoring service...');
    await monitoringService.initializeMonitoring();
    logger.info('Monitoring service initialized successfully');

    // Start server
    app.listen(PORT, () => {
      logger.info(`Server is running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

startServer();