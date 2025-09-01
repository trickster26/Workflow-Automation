import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { scheduleService } from '../services/scheduleService.js';
import { logger } from '../config/logger.js';

const router = Router();

// Get all schedule triggers for user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const triggers = await scheduleService.getUserScheduleTriggers(userId);
    
    res.json(triggers);
  } catch (error) {
    logger.error('Failed to get schedule triggers:', error);
    res.status(500).json({ error: 'Failed to get schedule triggers' });
  }
});

// Get specific schedule trigger
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const triggerId = parseInt(req.params.id);
    const trigger = await scheduleService.getScheduleTrigger(triggerId, userId);
    
    res.json(trigger);
  } catch (error) {
    logger.error('Failed to get schedule trigger:', error);
    res.status(404).json({ error: error instanceof Error ? error.message : 'Schedule trigger not found' });
  }
});

// Create new schedule trigger
router.post('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const trigger = await scheduleService.createScheduleTrigger(userId, req.body);
    
    res.status(201).json({
      ...trigger,
      message: 'Schedule trigger created successfully'
    });
  } catch (error) {
    logger.error('Failed to create schedule trigger:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to create schedule trigger' });
  }
});

// Update schedule trigger
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const triggerId = parseInt(req.params.id);
    const trigger = await scheduleService.updateScheduleTrigger(triggerId, userId, req.body);
    
    res.json({
      ...trigger,
      message: 'Schedule trigger updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update schedule trigger:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to update schedule trigger' });
  }
});

// Delete schedule trigger
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const triggerId = parseInt(req.params.id);
    await scheduleService.deleteScheduleTrigger(triggerId, userId);
    
    res.json({ message: 'Schedule trigger deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete schedule trigger:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to delete schedule trigger' });
  }
});

// Toggle schedule trigger (enable/disable)
router.patch('/:id/toggle', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const triggerId = parseInt(req.params.id);
    const { isActive } = req.body;
    
    const trigger = await scheduleService.toggleScheduleTrigger(triggerId, userId, isActive);
    
    res.json({
      ...trigger,
      message: `Schedule trigger ${isActive ? 'enabled' : 'disabled'} successfully`
    });
  } catch (error) {
    logger.error('Failed to toggle schedule trigger:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to toggle schedule trigger' });
  }
});

// Test schedule trigger (manual execution)
router.post('/:id/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const triggerId = parseInt(req.params.id);
    const result = await scheduleService.testScheduleTrigger(triggerId, userId);
    
    res.json(result);
  } catch (error) {
    logger.error('Schedule trigger test failed:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Schedule trigger test failed' });
  }
});

// Get next run times for schedule trigger
router.get('/:id/next-runs', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const triggerId = parseInt(req.params.id);
    const count = parseInt(req.query.count as string) || 10;
    
    const nextRuns = await scheduleService.getNextRuns(triggerId, userId, count);
    
    res.json({ nextRuns });
  } catch (error) {
    logger.error('Failed to get next runs:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to get next runs' });
  }
});

// Get schedule statistics
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await scheduleService.getScheduleStats(userId);
    res.json(stats);
  } catch (error) {
    logger.error('Failed to get schedule stats:', error);
    res.status(500).json({ error: 'Failed to get schedule statistics' });
  }
});

// Validate cron expression
router.post('/validate-cron', authMiddleware, async (req, res) => {
  try {
    const { cronExpression, timezone = 'UTC' } = req.body;
    
    if (!cronExpression) {
      return res.status(400).json({ error: 'Cron expression is required' });
    }

    // Validate by creating a temporary trigger object
    const tempTrigger = {
      cronExpression,
      timezone
    };
    
    const cronParser = await import('cron-parser');
    const interval = (cronParser as any).parseExpression(cronExpression, {
      currentDate: new Date(),
      tz: timezone
    });

    const nextRuns: Date[] = [];
    for (let i = 0; i < 5; i++) {
      nextRuns.push(interval.next().toDate());
    }
    
    res.json({
      valid: true,
      cronExpression,
      timezone,
      nextRuns,
      message: 'Cron expression is valid'
    });
  } catch (error) {
    res.status(400).json({
      valid: false,
      error: error instanceof Error ? error.message : 'Invalid cron expression'
    });
  }
});

export { router as scheduleTriggerRoutes };