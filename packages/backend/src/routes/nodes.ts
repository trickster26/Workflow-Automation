import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/error-handler.js';

export const nodeRoutes = Router();

// GET /api/nodes
nodeRoutes.get('/', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    nodes: [
      {
        name: 'HTTP Request',
        type: 'n8n-nodes-base.httpRequest',
        icon: 'fa:at',
        group: ['transform'],
        version: 1,
        description: 'Makes an HTTP request and returns the response data',
      },
      {
        name: 'Set',
        type: 'n8n-nodes-base.set',
        icon: 'fa:pen',
        group: ['transform'],
        version: 1,
        description: 'Sets values to data fields',
      },
      {
        name: 'Code',
        type: 'n8n-nodes-base.code',
        icon: 'fa:code',
        group: ['transform'],
        version: 1,
        description: 'Runs JavaScript code',
      },
    ],
  });
}));

// GET /api/nodes/:type
nodeRoutes.get('/:type', asyncHandler(async (req: Request, res: Response) => {
  res.json({
    node: {
      name: 'HTTP Request',
      type: req.params.type,
      properties: [
        {
          displayName: 'Method',
          name: 'method',
          type: 'options',
          options: [
            { name: 'GET', value: 'GET' },
            { name: 'POST', value: 'POST' },
            { name: 'PUT', value: 'PUT' },
            { name: 'DELETE', value: 'DELETE' },
          ],
          default: 'GET',
        },
        {
          displayName: 'URL',
          name: 'url',
          type: 'string',
          default: '',
          required: true,
        },
      ],
    },
  });
}));