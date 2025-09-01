import { z } from 'zod';

export const UserRoleSchema = z.enum(['admin', 'user', 'viewer']);

export const UserSettingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  timezone: z.string().optional(),
  dateFormat: z.string().optional(),
  language: z.string().optional(),
  executionSuccessNotifications: z.boolean().optional(),
  executionErrorNotifications: z.boolean().optional(),
  workflowSharingEnabled: z.boolean().optional()
});

export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  role: UserRoleSchema,
  isEmailVerified: z.boolean(),
  apiKey: z.string().optional(),
  settings: UserSettingsSchema.optional(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export const CreateUserSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  role: UserRoleSchema.default('user')
});

export const UpdateUserSchema = z.object({
  email: z.string().email().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  role: UserRoleSchema.optional(),
  settings: UserSettingsSchema.optional()
});

export const EmailSettingsSchema = z.object({
  smtpHost: z.string(),
  smtpPort: z.number(),
  smtpUser: z.string(),
  smtpPassword: z.string(),
  smtpSecure: z.boolean(),
  fromEmail: z.string().email(),
  fromName: z.string()
});

export const WhiteLabelSettingsSchema = z.object({
  id: z.string(),
  brandName: z.string(),
  logoUrl: z.string().url().optional(),
  faviconUrl: z.string().url().optional(),
  primaryColor: z.string().regex(/^#[0-9A-F]{6}$/i).optional(),
  secondaryColor: z.string().regex(/^#[0-9A-F]{6}$/i).optional(),
  customCss: z.string().optional(),
  hideN8nBranding: z.boolean(),
  customDomain: z.string().optional(),
  emailSettings: EmailSettingsSchema.optional(),
  supportEmail: z.string().email().optional(),
  supportUrl: z.string().url().optional(),
  termsOfServiceUrl: z.string().url().optional(),
  privacyPolicyUrl: z.string().url().optional(),
  userId: z.string(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export const CreateWhiteLabelSettingsSchema = z.object({
  brandName: z.string().min(1, 'Brand name is required'),
  logoUrl: z.string().url().optional(),
  faviconUrl: z.string().url().optional(),
  primaryColor: z.string().regex(/^#[0-9A-F]{6}$/i).optional(),
  secondaryColor: z.string().regex(/^#[0-9A-F]{6}$/i).optional(),
  customCss: z.string().optional(),
  hideN8nBranding: z.boolean().default(false),
  customDomain: z.string().optional(),
  emailSettings: EmailSettingsSchema.optional(),
  supportEmail: z.string().email().optional(),
  supportUrl: z.string().url().optional(),
  termsOfServiceUrl: z.string().url().optional(),
  privacyPolicyUrl: z.string().url().optional()
});

export const UpdateWhiteLabelSettingsSchema = CreateWhiteLabelSettingsSchema.partial();