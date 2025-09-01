import { z } from 'zod';

export const NodePropertyTypesSchema = z.enum([
  'boolean',
  'collection',
  'color',
  'dateTime',
  'fixedCollection',
  'hidden',
  'json',
  'multiOptions',
  'number',
  'options',
  'string',
  'notice',
  'resourceLocator',
  'curlImport',
  'resourceMapper'
]);

export const NodePropertyOptionsSchema = z.object({
  name: z.string(),
  value: z.union([z.string(), z.number(), z.boolean()]),
  description: z.string().optional()
});

export const DisplayOptionsSchema = z.object({
  show: z.record(z.array(z.any())).optional(),
  hide: z.record(z.array(z.any())).optional()
});

export const NodePropertySchema = z.object({
  displayName: z.string(),
  name: z.string(),
  type: NodePropertyTypesSchema,
  default: z.any(),
  description: z.string().optional(),
  options: z.array(NodePropertyOptionsSchema).optional(),
  placeholder: z.string().optional(),
  multipleValues: z.boolean().optional(),
  multipleValueButtonText: z.string().optional(),
  required: z.boolean().optional(),
  displayOptions: DisplayOptionsSchema.optional()
});

export const NodeInputConfigurationSchema = z.object({
  type: z.string(),
  displayName: z.string().optional(),
  required: z.boolean().optional()
});

export const NodeOutputConfigurationSchema = z.object({
  type: z.string(),
  displayName: z.string().optional()
});

export const CredentialTestRequestRuleSchema = z.object({
  type: z.enum(['responseSuccessBody', 'responseErrorBody', 'responseCode']),
  properties: z.object({
    key: z.string().optional(),
    value: z.string().optional(),
    message: z.string().optional()
  })
});

export const CredentialTestRequestSchema = z.object({
  request: z.object({
    baseURL: z.string(),
    url: z.string(),
    method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']).optional(),
    headers: z.record(z.string()).optional(),
    auth: z.object({
      username: z.string(),
      password: z.string()
    }).optional()
  }),
  rules: z.array(CredentialTestRequestRuleSchema).optional()
});

export const NodeCredentialDescriptionSchema = z.object({
  name: z.string(),
  required: z.boolean().optional(),
  displayOptions: DisplayOptionsSchema.optional(),
  testedBy: z.union([CredentialTestRequestSchema, z.string()]).optional()
});

export const NodeTypeDescriptionSchema = z.object({
  displayName: z.string(),
  name: z.string(),
  icon: z.string(),
  group: z.array(z.string()),
  version: z.union([z.number(), z.array(z.number())]),
  subtitle: z.string().optional(),
  description: z.string(),
  defaults: z.object({
    name: z.string(),
    color: z.string().optional()
  }),
  inputs: z.union([z.array(z.string()), z.array(NodeInputConfigurationSchema)]),
  outputs: z.union([z.array(z.string()), z.array(NodeOutputConfigurationSchema)]),
  credentials: z.array(NodeCredentialDescriptionSchema).optional(),
  properties: z.array(NodePropertySchema),
  requestDefaults: z.object({
    baseURL: z.string().optional(),
    url: z.string().optional(),
    headers: z.record(z.string()).optional()
  }).optional(),
  polling: z.boolean().optional(),
  webhook: z.object({
    path: z.string(),
    httpMethod: z.enum(['DELETE', 'GET', 'HEAD', 'PATCH', 'POST', 'PUT']).optional()
  }).optional()
});

export const BinaryDataSchema = z.object({
  data: z.string(),
  mimeType: z.string(),
  fileName: z.string().optional(),
  directory: z.string().optional(),
  fileExtension: z.string().optional(),
  fileSize: z.string().optional(),
  id: z.string().optional()
});

export const NodeExecutionDataSchema = z.object({
  data: z.record(z.any()),
  json: z.record(z.any()),
  binary: z.record(BinaryDataSchema).optional(),
  error: z.any().optional(),
  pairedItem: z.union([
    z.object({ item: z.number() }),
    z.array(z.object({ item: z.number() }))
  ]).optional()
});