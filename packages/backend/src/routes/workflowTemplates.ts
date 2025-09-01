import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { workflowTemplateService } from '../services/workflowTemplateService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Get marketplace stats and overview
router.get('/marketplace/stats', async (req, res) => {
  try {
    const stats = await workflowTemplateService.getMarketplaceStats();
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get marketplace stats:', error);
    res.status(500).json({ error: 'Failed to get marketplace statistics' });
  }
});

// Search templates (public endpoint)
router.get('/search', async (req, res) => {
  try {
    const filters = {
      category: req.query.category as any,
      subcategories: req.query.subcategories ? (req.query.subcategories as string).split(',') : undefined,
      tags: req.query.tags ? (req.query.tags as string).split(',') : undefined,
      pricing: req.query.pricing as any,
      difficulty: req.query.difficulty as string,
      rating: req.query.rating ? parseFloat(req.query.rating as string) : undefined,
      isOfficial: req.query.isOfficial ? req.query.isOfficial === 'true' : undefined,
      isFeatured: req.query.isFeatured ? req.query.isFeatured === 'true' : undefined,
      search: req.query.search as string,
      authorId: req.query.authorId ? parseInt(req.query.authorId as string) : undefined,
      sortBy: req.query.sortBy as any,
      sortOrder: req.query.sortOrder as any,
      limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
      offset: req.query.offset ? parseInt(req.query.offset as string) : 0
    };

    const result = await workflowTemplateService.searchTemplates(filters);
    res.json(result);
  } catch (error) {
    logger.error('Failed to search templates:', error);
    res.status(500).json({ error: 'Failed to search templates' });
  }
});

// Get popular tags
router.get('/tags/popular', async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const tags = await workflowTemplateService.getPopularTags(limit);
    res.json(tags);
  } catch (error) {
    logger.error('Failed to get popular tags:', error);
    res.status(500).json({ error: 'Failed to get popular tags' });
  }
});

// Get specific template (public endpoint, but can show private if owned)
router.get('/:id', async (req, res) => {
  try {
    const templateId = parseInt(req.params.id);
    const userId = req.headers.authorization ? (req as any).user?.id : undefined;
    
    const template = await workflowTemplateService.getTemplate(templateId, userId);
    res.json(template);
  } catch (error) {
    logger.error('Failed to get template:', error);
    res.status(404).json({ error: error instanceof Error ? error.message : 'Template not found' });
  }
});

// Get template reviews
router.get('/:id/reviews', async (req, res) => {
  try {
    const templateId = parseInt(req.params.id);
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
    const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
    
    const result = await workflowTemplateService.getTemplateReviews(templateId, limit, offset);
    res.json(result);
  } catch (error) {
    logger.error('Failed to get template reviews:', error);
    res.status(500).json({ error: 'Failed to get template reviews' });
  }
});

// === AUTHENTICATED ENDPOINTS ===

// Get user's templates
router.get('/user/my-templates', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const templates = await workflowTemplateService.getUserTemplates(userId);
    res.json(templates);
  } catch (error) {
    logger.error('Failed to get user templates:', error);
    res.status(500).json({ error: 'Failed to get user templates' });
  }
});

// Get user's template installations
router.get('/user/installations', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const installations = await workflowTemplateService.getUserInstallations(userId);
    res.json(installations);
  } catch (error) {
    logger.error('Failed to get user installations:', error);
    res.status(500).json({ error: 'Failed to get user installations' });
  }
});

// Create new template
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const template = await workflowTemplateService.createTemplate(userId, req.body);
    
    res.status(201).json({
      id: template.id,
      name: template.name,
      status: template.status,
      message: 'Template created successfully'
    });
  } catch (error) {
    logger.error('Failed to create template:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create template' });
  }
});

// Update template
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const templateId = parseInt(req.params.id);
    const template = await workflowTemplateService.updateTemplate(templateId, userId, req.body);
    
    res.json({
      id: template.id,
      name: template.name,
      status: template.status,
      message: 'Template updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update template:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update template' });
  }
});

// Delete template
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const templateId = parseInt(req.params.id);
    await workflowTemplateService.deleteTemplate(templateId, userId);
    
    res.json({ message: 'Template deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete template:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete template' });
  }
});

// Publish template
router.post('/:id/publish', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const templateId = parseInt(req.params.id);
    const template = await workflowTemplateService.publishTemplate(templateId, userId);
    
    res.json({
      id: template.id,
      name: template.name,
      status: template.status,
      publishedAt: template.publishedAt,
      message: 'Template published successfully'
    });
  } catch (error) {
    logger.error('Failed to publish template:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to publish template' });
  }
});

// Install template
router.post('/:id/install', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const templateId = parseInt(req.params.id);
    const options = req.body;
    
    const result = await workflowTemplateService.installTemplate(templateId, userId, options);
    
    res.json({
      workflowId: result.workflow.id,
      installationId: result.installation.id,
      message: 'Template installed successfully'
    });
  } catch (error) {
    logger.error('Failed to install template:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to install template' });
  }
});

// Like template
router.post('/:id/like', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const templateId = parseInt(req.params.id);
    
    await workflowTemplateService.likeTemplate(templateId, userId);
    
    res.json({ message: 'Template liked successfully' });
  } catch (error) {
    logger.error('Failed to like template:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to like template' });
  }
});

// Fork template
router.post('/:id/fork', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const templateId = parseInt(req.params.id);
    const { name } = req.body;
    
    const fork = await workflowTemplateService.forkTemplate(templateId, userId, name);
    
    res.status(201).json({
      id: fork.id,
      name: fork.name,
      message: 'Template forked successfully'
    });
  } catch (error) {
    logger.error('Failed to fork template:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to fork template' });
  }
});

// Create review
router.post('/:id/reviews', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const templateId = parseInt(req.params.id);
    
    const review = await workflowTemplateService.createReview(templateId, userId, req.body);
    
    res.status(201).json({
      id: review.id,
      rating: review.rating,
      message: 'Review created successfully'
    });
  } catch (error) {
    logger.error('Failed to create review:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create review' });
  }
});

// Get template examples and categories
router.get('/examples/categories', async (req, res) => {
  try {
    const categories = {
      automation: {
        name: 'Automation',
        description: 'Streamline repetitive tasks and processes',
        subcategories: ['Task Scheduling', 'Data Sync', 'File Processing', 'System Monitoring'],
        examples: [
          {
            name: 'Daily Report Generator',
            description: 'Automatically generate and email daily reports',
            tags: ['reporting', 'email', 'schedule'],
            difficulty: 'beginner'
          },
          {
            name: 'File Backup Automation',
            description: 'Backup files to cloud storage on schedule',
            tags: ['backup', 'cloud', 'files'],
            difficulty: 'intermediate'
          }
        ]
      },
      integration: {
        name: 'Integration',
        description: 'Connect different services and systems',
        subcategories: ['API Integration', 'Database Sync', 'Webhook Handling', 'Third-party Services'],
        examples: [
          {
            name: 'CRM to Email Marketing Sync',
            description: 'Sync contacts from CRM to email marketing platform',
            tags: ['crm', 'email-marketing', 'sync'],
            difficulty: 'intermediate'
          },
          {
            name: 'Multi-platform Social Media Posting',
            description: 'Post content across multiple social media platforms',
            tags: ['social-media', 'content', 'publishing'],
            difficulty: 'beginner'
          }
        ]
      },
      'data-processing': {
        name: 'Data Processing',
        description: 'Transform, analyze, and manipulate data',
        subcategories: ['Data Transformation', 'Data Validation', 'Data Analysis', 'ETL'],
        examples: [
          {
            name: 'CSV Data Cleaner',
            description: 'Clean and validate CSV data files',
            tags: ['csv', 'data-cleaning', 'validation'],
            difficulty: 'intermediate'
          },
          {
            name: 'API Data Aggregator',
            description: 'Collect and aggregate data from multiple APIs',
            tags: ['api', 'aggregation', 'data'],
            difficulty: 'advanced'
          }
        ]
      },
      notification: {
        name: 'Notification',
        description: 'Send alerts and notifications across platforms',
        subcategories: ['Email Alerts', 'Slack Notifications', 'SMS Alerts', 'Push Notifications'],
        examples: [
          {
            name: 'System Health Monitor',
            description: 'Monitor system health and send alerts',
            tags: ['monitoring', 'alerts', 'health-check'],
            difficulty: 'advanced'
          },
          {
            name: 'Customer Support Notifier',
            description: 'Notify support team of new tickets',
            tags: ['support', 'notifications', 'tickets'],
            difficulty: 'beginner'
          }
        ]
      },
      monitoring: {
        name: 'Monitoring',
        description: 'Track system performance and metrics',
        subcategories: ['Performance Monitoring', 'Error Tracking', 'Uptime Monitoring', 'Analytics'],
        examples: [
          {
            name: 'Website Uptime Checker',
            description: 'Check website uptime and notify on downtime',
            tags: ['uptime', 'monitoring', 'website'],
            difficulty: 'intermediate'
          },
          {
            name: 'Database Performance Monitor',
            description: 'Monitor database performance metrics',
            tags: ['database', 'performance', 'metrics'],
            difficulty: 'advanced'
          }
        ]
      }
    };
    
    res.json(categories);
  } catch (error) {
    logger.error('Failed to get template categories:', error);
    res.status(500).json({ error: 'Failed to get template categories' });
  }
});

// Get template creation guide
router.get('/guides/creation', async (req, res) => {
  try {
    const guide = {
      steps: [
        {
          title: 'Plan Your Template',
          description: 'Define the problem your template solves',
          details: [
            'Identify the target audience and use case',
            'List required integrations and services',
            'Define input variables and expected outputs',
            'Consider error handling scenarios'
          ]
        },
        {
          title: 'Design the Workflow',
          description: 'Create the workflow structure',
          details: [
            'Start with trigger nodes (webhook, schedule, etc.)',
            'Add processing nodes for data transformation',
            'Include conditional logic for branching',
            'End with action nodes (notifications, database, etc.)'
          ]
        },
        {
          title: 'Configure Variables',
          description: 'Make your template customizable',
          details: [
            'Identify values that users might want to change',
            'Create template variables with clear names',
            'Set appropriate default values',
            'Add validation rules where needed'
          ]
        },
        {
          title: 'Add Documentation',
          description: 'Provide clear setup instructions',
          details: [
            'Write a clear description and use case',
            'List all required integrations',
            'Provide step-by-step setup instructions',
            'Include troubleshooting tips'
          ]
        },
        {
          title: 'Test and Validate',
          description: 'Ensure your template works correctly',
          details: [
            'Test with different variable configurations',
            'Verify error handling scenarios',
            'Check all integration connections',
            'Test edge cases and invalid inputs'
          ]
        },
        {
          title: 'Publish and Maintain',
          description: 'Share your template with the community',
          details: [
            'Choose appropriate category and tags',
            'Upload screenshots and preview images',
            'Respond to user feedback and reviews',
            'Update template for new features or bug fixes'
          ]
        }
      ],
      bestPractices: [
        'Use clear and descriptive node names',
        'Add comments to complex logic',
        'Handle errors gracefully with retry logic',
        'Keep templates focused on single use cases',
        'Use consistent naming conventions',
        'Provide meaningful error messages',
        'Test with realistic data volumes',
        'Consider rate limits for API calls'
      ],
      templateStructure: {
        nodes: [
          { type: 'trigger', description: 'Entry point for workflow execution' },
          { type: 'validation', description: 'Validate input data and parameters' },
          { type: 'processing', description: 'Transform and manipulate data' },
          { type: 'integration', description: 'Connect to external services' },
          { type: 'notification', description: 'Send results and status updates' },
          { type: 'error-handling', description: 'Handle failures gracefully' }
        ]
      }
    };
    
    res.json(guide);
  } catch (error) {
    logger.error('Failed to get creation guide:', error);
    res.status(500).json({ error: 'Failed to get creation guide' });
  }
});

export { router as workflowTemplateRoutes };