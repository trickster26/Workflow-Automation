import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getAppDataSource } from '../config/data-source.js';
import { User } from '../entities/User.js';
import { ApiKey } from '../entities/ApiKey.js';
import { redisService } from '../services/redis.js';
import { logger } from '../config/logger.js';

interface JwtPayload {
  userId: string;
  email: string;
  role: string;
  sessionId: string;
}

declare global {
  namespace Express {
    interface Request {
      user: User;
      sessionId?: string;
    }
  }
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const token = extractToken(req);
    
    if (!token) {
      return res.status(401).json({ error: 'Access token is required' });
    }

    // Check if it's an API key
    if (token.startsWith('wap_')) {
      return await authenticateWithApiKey(token, req, res, next);
    }

    // JWT authentication
    return await authenticateWithJWT(token, req, res, next);
  } catch (error) {
    logger.error('Authentication error:', error);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function extractToken(req: Request): string | null {
  // Bearer token
  const bearerHeader = req.headers.authorization;
  if (bearerHeader && bearerHeader.startsWith('Bearer ')) {
    return bearerHeader.substring(7);
  }

  // API key header
  const apiKeyHeader = req.headers['x-api-key'] as string;
  if (apiKeyHeader) {
    return apiKeyHeader;
  }

  return null;
}

async function authenticateWithJWT(token: string, req: Request, res: Response, next: NextFunction) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    logger.error('JWT_SECRET is not configured');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    
    // Check session in Redis (fallback to JWT validation if Redis unavailable)
    const sessionData = await redisService.getSession(decoded.sessionId);
    if (sessionData && sessionData.userId !== decoded.userId) {
      return res.status(401).json({ error: 'Invalid session' });
    }
    // If Redis is not available (sessionData is null), continue with JWT validation

    const userRepository = getAppDataSource().getRepository(User);
    const user = await userRepository.findOne({
      where: { id: decoded.userId },
      select: ['id', 'email', 'firstName', 'lastName', 'role', 'isEmailVerified', 'settings'],
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    if (!user.isEmailVerified) {
      return res.status(401).json({ error: 'Email not verified' });
    }

    req.user = user;
    req.sessionId = decoded.sessionId;

    // Extend session (if Redis is available)
    try {
      await redisService.extendSession(decoded.sessionId);
    } catch (error) {
      // Redis not available, continue without extending session
      logger.warn('Could not extend session in Redis:', error);
    }

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: 'Token expired' });
    } else if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    throw error;
  }
}

async function authenticateWithApiKey(apiKey: string, req: Request, res: Response, next: NextFunction) {
  const apiKeyRepository = getAppDataSource().getRepository(ApiKey);
  const keyRecord = await apiKeyRepository.findOne({
    where: { key: apiKey, isActive: true },
    relations: ['user'],
  });

  if (!keyRecord) {
    return res.status(401).json({ error: 'Invalid API key' });
  }

  if (keyRecord.expiresAt && keyRecord.expiresAt < new Date()) {
    return res.status(401).json({ error: 'API key expired' });
  }

  if (!keyRecord.user.isEmailVerified) {
    return res.status(401).json({ error: 'User email not verified' });
  }

  // Update last used timestamp
  keyRecord.lastUsedAt = new Date();
  await apiKeyRepository.save(keyRecord);

  req.user = keyRecord.user;
  next();
}

export function requireRole(roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
}

export function requireOwnership() {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const resourceUserId = req.params.userId || req.body.userId || req.query.userId;
    
    if (req.user.role !== 'admin' && req.user.id !== resourceUserId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    next();
  };
}