import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import { requireRole } from '../middleware/auth.js';

export const userRoutes = Router();

// GET /api/users (admin only)
userRoutes.get('/', requireRole(['admin']), asyncHandler(async (req: Request, res: Response) => {
  res.json({
    users: [],
    total: 0,
    page: 1,
    limit: 10,
  });
}));

// GET /api/users/profile
userRoutes.get('/profile', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    user: req.user,
  });
}));

// PUT /api/users/profile
userRoutes.put('/profile', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'Profile updated',
    user: {
      ...req.user,
      ...req.body,
    },
  });
}));

// GET /api/users/:id (admin only)
userRoutes.get('/:id', requireRole(['admin']), asyncHandler(async (req: Request, res: Response) => {
  res.json({
    user: {
      id: req.params.id,
      email: 'user@example.com',
      role: 'user',
    },
  });
}));