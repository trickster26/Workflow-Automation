import { z } from 'zod';

export const NodeSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  typeVersion: z.number(),
  position: z.tuple([z.number(), z.number()]),
  parameters: z.record(z.any()),
  credentials: z.record(z.string()).optional(),
  disabled: z.boolean().optional(),
  notes: z.string().optional(),
  webhookId: z.string().optional()
});

export const ConnectionSchema = z.object({
  node: z.string(),
  type: z.string(),
  index: z.number()
});

export const ConnectionsSchema = z.record(
  z.record(z.array(z.array(ConnectionSchema)))
);

export const WorkflowSettingsSchema = z.object({
  executionOrder: z.enum(['v0', 'v1']).optional(),
  saveManualExecutions: z.boolean().optional(),
  callerPolicy: z.enum(['workflowsFromSameOwner', 'workflowsFromAList', 'any']).optional(),
  callerIds: z.string().optional(),
  executionTimeout: z.number().optional(),
  maxExecutionTimeout: z.number().optional()
});

export const TagSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export const WorkflowSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  active: z.boolean(),
  nodes: z.array(NodeSchema),
  connections: ConnectionsSchema,
  settings: WorkflowSettingsSchema.optional(),
  staticData: z.any().optional(),
  tags: z.array(TagSchema).optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
  userId: z.string()
});

export const CreateWorkflowSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  active: z.boolean().default(false),
  nodes: z.array(NodeSchema).default([]),
  connections: ConnectionsSchema.default({}),
  settings: WorkflowSettingsSchema.optional(),
  tags: z.array(z.string()).optional()
});

export const UpdateWorkflowSchema = CreateWorkflowSchema.partial();