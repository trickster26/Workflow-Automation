import { Request, Response, NextFunction } from 'express';
import { ValidationError as ExpressValidationError } from 'express-validator';
import { QueryFailedError } from 'typeorm';
import { logger } from '../config/logger.js';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export class OperationalError extends Error implements AppError {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.name = this.constructor.name;
  }
}

export class ValidationError extends OperationalError {
  constructor(message: string) {
    super(message, 400);
  }
}

export class NotFoundError extends OperationalError {
  constructor(message: string = 'Resource not found') {
    super(message, 404);
  }
}

export class UnauthorizedError extends OperationalError {
  constructor(message: string = 'Unauthorized') {
    super(message, 401);
  }
}

export class ForbiddenError extends OperationalError {
  constructor(message: string = 'Forbidden') {
    super(message, 403);
  }
}

export class ConflictError extends OperationalError {
  constructor(message: string) {
    super(message, 409);
  }
}

export function errorHandler(
  error: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  let statusCode = 500;
  let message = 'Internal server error';
  let details: any = undefined;

  // Handle operational errors
  if ((error as AppError).isOperational) {
    statusCode = (error as AppError).statusCode || 500;
    message = error.message;
  }
  // Handle TypeORM query errors
  else if (error instanceof QueryFailedError) {
    statusCode = 400;
    const dbError = error as any;
    
    if (dbError.code === 'ER_DUP_ENTRY') {
      message = 'Duplicate entry error';
      if (dbError.sqlMessage?.includes('email')) {
        message = 'Email already exists';
      }
    } else if (dbError.code === 'ER_DATA_TOO_LONG') {
      message = 'Data too long for field';
    } else if (dbError.code === 'ER_NO_REFERENCED_ROW_2') {
      message = 'Referenced resource does not exist';
    } else {
      message = 'Database query failed';
    }
    
    logger.error('Database error:', {
      code: dbError.code,
      message: dbError.sqlMessage,
      sql: dbError.sql,
      parameters: dbError.parameters,
    });
  }
  // Handle JSON parsing errors
  else if (error instanceof SyntaxError && 'body' in error) {
    statusCode = 400;
    message = 'Invalid JSON payload';
  }
  // Handle validation errors
  else if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    details = error.message;
  }
  // Handle JWT errors
  else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }
  // Handle multer errors
  else if (error.name === 'MulterError') {
    statusCode = 400;
    message = `File upload error: ${error.message}`;
  }
  // Handle unknown errors
  else {
    logger.error('Unhandled error:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      url: req.url,
      method: req.method,
      body: req.body,
      params: req.params,
      query: req.query,
      userId: req.user?.id,
    });
  }

  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    message = 'Internal server error';
    details = undefined;
  }

  const response: any = {
    error: message,
    statusCode,
    timestamp: new Date().toISOString(),
    path: req.url,
  };

  if (details && process.env.NODE_ENV !== 'production') {
    response.details = details;
  }

  res.status(statusCode).json(response);
}

export function asyncHandler(fn: Function) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception thrown:', error);
  process.exit(1);
});