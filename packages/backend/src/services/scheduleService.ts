import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source.js';
import { ScheduleTrigger } from '../entities/ScheduleTrigger.js';
import { logger } from '../config/logger.js';
import * as cron from 'node-cron';
import * as cronParser from 'cron-parser';
import * as moment from 'moment-timezone';
import axios from 'axios';

export interface CreateScheduleTriggerData {
  name: string;
  description?: string;
  cronExpression: string;
  timezone: string;
  workflowId?: number;
  payload?: Record<string, any>;
  webhookUrl?: string;
  triggerType: 'workflow' | 'webhook' | 'email';
  config?: Record<string, any>;
  timeoutMs?: number;
  maxRetries?: number;
  retryDelay?: number;
  runOnStartup?: boolean;
  runOnce?: boolean;
  startDate?: Date;
  endDate?: Date;
}

export interface UpdateScheduleTriggerData {
  name?: string;
  description?: string;
  cronExpression?: string;
  timezone?: string;
  workflowId?: number;
  payload?: Record<string, any>;
  webhookUrl?: string;
  triggerType?: 'workflow' | 'webhook' | 'email';
  config?: Record<string, any>;
  timeoutMs?: number;
  maxRetries?: number;
  retryDelay?: number;
  runOnStartup?: boolean;
  runOnce?: boolean;
  startDate?: Date;
  endDate?: Date;
  isActive?: boolean;
}

export interface ScheduleExecutionResult {
  success: boolean;
  executionTime: number;
  result?: any;
  error?: string;
  retries?: number;
}

class ScheduleService {
  private repository?: Repository<ScheduleTrigger>;
  private activeTasks: Map<number, any> = new Map();

  private getRepository(): Repository<ScheduleTrigger> {
    if (!this.repository) {
      this.repository = AppDataSource.getRepository(ScheduleTrigger);
    }
    return this.repository;
  }

  async getUserScheduleTriggers(userId: number): Promise<ScheduleTrigger[]> {
    return this.getRepository().find({
      where: { userId },
      order: { createdAt: 'DESC' }
    });
  }

  async getScheduleTrigger(id: number, userId: number): Promise<ScheduleTrigger> {
    const trigger = await this.getRepository().findOne({
      where: { id, userId }
    });

    if (!trigger) {
      throw new Error('Schedule trigger not found');
    }

    return trigger;
  }

  async createScheduleTrigger(userId: number, data: CreateScheduleTriggerData): Promise<ScheduleTrigger> {
    // Validate cron expression
    this.validateCronExpression(data.cronExpression);

    // Calculate next run time
    const nextRunAt = this.calculateNextRun(data.cronExpression, data.timezone);

    const trigger = this.getRepository().create({
      userId,
      ...data,
      nextRunAt,
      isActive: true
    });

    const savedTrigger = await this.getRepository().save(trigger);

    // Schedule the task if active
    if (savedTrigger.isActive) {
      await this.scheduleTask(savedTrigger);
    }

    logger.info(`Schedule trigger created: ${savedTrigger.name}`);
    return savedTrigger;
  }

  async updateScheduleTrigger(id: number, userId: number, data: UpdateScheduleTriggerData): Promise<ScheduleTrigger> {
    const trigger = await this.getScheduleTrigger(id, userId);

    // Validate cron expression if provided
    if (data.cronExpression) {
      this.validateCronExpression(data.cronExpression);
    }

    // Update fields
    Object.assign(trigger, data);

    // Recalculate next run time if cron or timezone changed
    if (data.cronExpression || data.timezone) {
      trigger.nextRunAt = this.calculateNextRun(
        data.cronExpression || trigger.cronExpression,
        data.timezone || trigger.timezone
      );
    }

    const updatedTrigger = await this.getRepository().save(trigger);

    // Reschedule the task
    this.unscheduleTask(id);
    if (updatedTrigger.isActive) {
      await this.scheduleTask(updatedTrigger);
    }

    logger.info(`Schedule trigger updated: ${updatedTrigger.name}`);
    return updatedTrigger;
  }

  async deleteScheduleTrigger(id: number, userId: number): Promise<void> {
    const trigger = await this.getScheduleTrigger(id, userId);

    // Unschedule the task
    this.unscheduleTask(id);

    await this.getRepository().remove(trigger);
    logger.info(`Schedule trigger deleted: ${trigger.name}`);
  }

  async toggleScheduleTrigger(id: number, userId: number, isActive: boolean): Promise<ScheduleTrigger> {
    const trigger = await this.getScheduleTrigger(id, userId);
    trigger.isActive = isActive;

    if (isActive) {
      trigger.nextRunAt = this.calculateNextRun(trigger.cronExpression, trigger.timezone);
      await this.scheduleTask(trigger);
    } else {
      this.unscheduleTask(id);
      trigger.nextRunAt = null;
    }

    const updatedTrigger = await this.getRepository().save(trigger);
    logger.info(`Schedule trigger ${isActive ? 'enabled' : 'disabled'}: ${trigger.name}`);
    return updatedTrigger;
  }

  async executeScheduleTrigger(trigger: ScheduleTrigger, isManual = false): Promise<ScheduleExecutionResult> {
    const startTime = Date.now();
    let retries = 0;
    let lastError: string | undefined;

    while (retries <= trigger.maxRetries) {
      try {
        let result: any;

        switch (trigger.triggerType) {
          case 'webhook':
            result = await this.executeWebhookTrigger(trigger);
            break;
          case 'workflow':
            result = await this.executeWorkflowTrigger(trigger);
            break;
          case 'email':
            result = await this.executeEmailTrigger(trigger);
            break;
          default:
            throw new Error(`Unknown trigger type: ${trigger.triggerType}`);
        }

        // Success
        const executionTime = Date.now() - startTime;
        
        if (!isManual) {
          await this.updateTriggerStats(trigger, true, executionTime);
        }

        return {
          success: true,
          executionTime,
          result,
          retries
        };

      } catch (error) {
        lastError = error instanceof Error ? error.message : 'Unknown error';
        logger.error(`Schedule trigger execution failed (attempt ${retries + 1}):`, error);

        if (retries < trigger.maxRetries) {
          retries++;
          await new Promise(resolve => setTimeout(resolve, trigger.retryDelay));
        } else {
          break;
        }
      }
    }

    // Failed after all retries
    const executionTime = Date.now() - startTime;
    
    if (!isManual) {
      await this.updateTriggerStats(trigger, false, executionTime, lastError);
    }

    return {
      success: false,
      executionTime,
      error: lastError,
      retries
    };
  }

  async testScheduleTrigger(id: number, userId: number): Promise<ScheduleExecutionResult> {
    const trigger = await this.getScheduleTrigger(id, userId);
    return this.executeScheduleTrigger(trigger, true);
  }

  async getNextRuns(id: number, userId: number, count = 10): Promise<Date[]> {
    const trigger = await this.getScheduleTrigger(id, userId);
    
    try {
      const interval = (cronParser as any).parseExpression(trigger.cronExpression, {
        currentDate: new Date(),
        tz: trigger.timezone
      });

      const dates: Date[] = [];
      for (let i = 0; i < count; i++) {
        dates.push(interval.next().toDate());
      }

      return dates;
    } catch (error) {
      throw new Error(`Invalid cron expression: ${trigger.cronExpression}`);
    }
  }

  async getScheduleStats(userId: number): Promise<any> {
    const triggers = await this.getRepository().find({ where: { userId } });

    const totalTriggers = triggers.length;
    const activeTriggers = triggers.filter(t => t.isActive).length;
    const totalRuns = triggers.reduce((sum, t) => sum + t.totalRuns, 0);
    const successfulRuns = triggers.reduce((sum, t) => sum + t.successfulRuns, 0);
    const failedRuns = triggers.reduce((sum, t) => sum + t.failedRuns, 0);
    const averageExecutionTime = totalRuns > 0 ? 
      triggers.reduce((sum, t) => sum + t.totalExecutionTime, 0) / totalRuns : 0;

    return {
      totalTriggers,
      activeTriggers,
      totalRuns,
      successfulRuns,
      failedRuns,
      successRate: totalRuns > 0 ? (successfulRuns / totalRuns) * 100 : 0,
      averageExecutionTime: Math.round(averageExecutionTime)
    };
  }

  async initializeScheduler(): Promise<void> {
    logger.info('Initializing scheduler...');

    // Load all active triggers and schedule them
    const activeTriggers = await this.getRepository().find({
      where: { isActive: true }
    });

    for (const trigger of activeTriggers) {
      await this.scheduleTask(trigger);
    }

    // Schedule triggers marked for startup execution
    const startupTriggers = activeTriggers.filter(t => t.runOnStartup);
    for (const trigger of startupTriggers) {
      setTimeout(() => {
        this.executeScheduleTrigger(trigger);
      }, 1000);
    }

    logger.info(`Scheduler initialized with ${activeTriggers.length} active triggers`);
  }

  private async scheduleTask(trigger: ScheduleTrigger): Promise<void> {
    try {
      const task = (cron as any).schedule(trigger.cronExpression, async () => {
        logger.info(`Executing scheduled trigger: ${trigger.name}`);
        
        // Check if trigger should still run
        const currentTrigger = await this.getRepository().findOne({ where: { id: trigger.id } });
        if (!currentTrigger || !currentTrigger.isActive) {
          return;
        }

        // Check date constraints
        const now = new Date();
        if (currentTrigger.startDate && now < currentTrigger.startDate) {
          return;
        }
        if (currentTrigger.endDate && now > currentTrigger.endDate) {
          await this.toggleScheduleTrigger(currentTrigger.id, currentTrigger.userId, false);
          return;
        }

        await this.executeScheduleTrigger(currentTrigger);

        // Handle run-once triggers
        if (currentTrigger.runOnce) {
          await this.toggleScheduleTrigger(currentTrigger.id, currentTrigger.userId, false);
        }
      }, {
        timezone: trigger.timezone
      });

      this.activeTasks.set(trigger.id, task);
      logger.info(`Scheduled trigger: ${trigger.name} with expression: ${trigger.cronExpression}`);
    } catch (error) {
      logger.error(`Failed to schedule trigger ${trigger.name}:`, error);
    }
  }

  private unscheduleTask(triggerId: number): void {
    const task = this.activeTasks.get(triggerId);
    if (task) {
      task.destroy();
      this.activeTasks.delete(triggerId);
    }
  }

  private validateCronExpression(cronExpression: string): void {
    try {
      (cronParser as any).parseExpression(cronExpression);
    } catch (error) {
      throw new Error(`Invalid cron expression: ${cronExpression}`);
    }
  }

  private calculateNextRun(cronExpression: string, timezone: string): Date {
    try {
      const interval = (cronParser as any).parseExpression(cronExpression, {
        currentDate: new Date(),
        tz: timezone
      });
      return interval.next().toDate();
    } catch (error) {
      throw new Error(`Invalid cron expression or timezone: ${cronExpression}`);
    }
  }

  private async executeWebhookTrigger(trigger: ScheduleTrigger): Promise<any> {
    if (!trigger.webhookUrl) {
      throw new Error('Webhook URL not configured');
    }

    const response = await axios.post(trigger.webhookUrl, trigger.payload || {}, {
      timeout: trigger.timeoutMs,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'N8N-Clone-Scheduler/1.0',
        ...(trigger.config?.headers || {})
      }
    });

    return {
      status: response.status,
      statusText: response.statusText,
      data: response.data
    };
  }

  private async executeWorkflowTrigger(trigger: ScheduleTrigger): Promise<any> {
    // This would integrate with the workflow execution engine
    // For now, return a placeholder
    logger.info(`Executing workflow ${trigger.workflowId} with payload:`, trigger.payload);
    
    return {
      workflowId: trigger.workflowId,
      payload: trigger.payload,
      executedAt: new Date(),
      message: 'Workflow execution not implemented yet'
    };
  }

  private async executeEmailTrigger(trigger: ScheduleTrigger): Promise<any> {
    // This would integrate with the email service
    // For now, return a placeholder
    logger.info(`Executing email trigger with config:`, trigger.config);
    
    return {
      type: 'email',
      config: trigger.config,
      executedAt: new Date(),
      message: 'Email trigger execution not implemented yet'
    };
  }

  private async updateTriggerStats(
    trigger: ScheduleTrigger, 
    success: boolean, 
    executionTime: number, 
    errorMessage?: string
  ): Promise<void> {
    trigger.totalRuns++;
    trigger.totalExecutionTime = Number(trigger.totalExecutionTime) + executionTime;
    trigger.averageExecutionTime = Number(trigger.totalExecutionTime) / trigger.totalRuns;
    trigger.lastRunAt = new Date();
    trigger.lastRunStatus = success ? 'success' : 'failed';
    trigger.lastErrorMessage = errorMessage || null;

    if (success) {
      trigger.successfulRuns++;
    } else {
      trigger.failedRuns++;
    }

    // Calculate next run time
    if (trigger.isActive && !trigger.runOnce) {
      trigger.nextRunAt = this.calculateNextRun(trigger.cronExpression, trigger.timezone);
    }

    await this.getRepository().save(trigger);
  }
}

export const scheduleService = new ScheduleService();