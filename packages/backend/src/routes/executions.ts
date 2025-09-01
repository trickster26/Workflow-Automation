import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';

export const executionRoutes = Router();

// GET /api/executions
executionRoutes.get('/', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    executions: [],
    total: 0,
    page: 1,
    limit: 10,
  });
}));

// GET /api/executions/:id
executionRoutes.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    execution: {
      id: req.params.id,
      status: 'success',
      mode: 'manual',
      startedAt: new Date().toISOString(),
    },
  });
}));

// DELETE /api/executions/:id
executionRoutes.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'Execution deleted',
  });
}));

// POST /api/executions/:id/retry
executionRoutes.post('/:id/retry', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'Execution retried',
    executionId: 'new-execution-id',
  });
}));