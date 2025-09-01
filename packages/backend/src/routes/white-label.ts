import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';
import { requireRole } from '../middleware/auth.js';

export const whiteLabelRoutes = Router();

// GET /api/white-label/settings
whiteLabelRoutes.get('/settings', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    settings: {
      brandName: 'Workflow Platform',
      logoUrl: null,
      faviconUrl: null,
      primaryColor: '#007acc',
      secondaryColor: '#005a9e',
      hideN8nBranding: false,
      customDomain: null,
    },
  });
}));

// PUT /api/white-label/settings (admin only)
whiteLabelRoutes.put('/settings', requireRole(['admin']), asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'White label settings updated',
    settings: {
      ...req.body,
      updatedAt: new Date().toISOString(),
    },
  });
}));

// POST /api/white-label/upload-logo (admin only)
whiteLabelRoutes.post('/upload-logo', requireRole(['admin']), asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'Logo uploaded successfully',
    logoUrl: '/uploads/logo.png',
  });
}));

// POST /api/white-label/upload-favicon (admin only)
whiteLabelRoutes.post('/upload-favicon', requireRole(['admin']), asyncHandler(async (req: Request, res: Response) => {
  res.json({
    message: 'Favicon uploaded successfully',
    faviconUrl: '/uploads/favicon.ico',
  });
}));