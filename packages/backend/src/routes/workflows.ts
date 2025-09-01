import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';

export const workflowRoutes = Router();

// GET /api/workflows
workflowRoutes.get('/', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    workflows: [],
    total: 0,
    page: 1,
    limit: 10,
  });
}));

// POST /api/workflows
workflowRoutes.post('/', asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json({
    message: 'Workflow created',
    workflow: {
      id: 'temp-id',
      name: req.body.name || 'New Workflow',
      active: false,
      nodes: [],
      connections: {},
    },
  });
}));

// GET /api/workflows/:id
workflowRoutes.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    workflow: {
      id: req.params.id,
      name: 'Sample Workflow',
      active: false,
      nodes: [],
      connections: {},
    },
  });
}));

// PUT /api/workflows/:id
workflowRoutes.put('/:id', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'Workflow updated',
    workflow: {
      id: req.params.id,
      ...req.body,
    },
  });
}));

// DELETE /api/workflows/:id
workflowRoutes.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'Workflow deleted',
  });
}));

// POST /api/workflows/:id/execute
workflowRoutes.post('/:id/execute', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'Workflow execution started',
    executionId: 'temp-execution-id',
  });
}));