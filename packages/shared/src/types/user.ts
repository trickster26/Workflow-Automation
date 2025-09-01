export interface IUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  password?: string;
  role: UserRole;
  isEmailVerified: boolean;
  apiKey?: string;
  settings?: IUserSettings;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserSettings {
  theme?: 'light' | 'dark' | 'system';
  timezone?: string;
  dateFormat?: string;
  language?: string;
  executionSuccessNotifications?: boolean;
  executionErrorNotifications?: boolean;
  workflowSharingEnabled?: boolean;
}

export enum UserRole {
  ADMIN = 'admin',
  USER = 'user',
  VIEWER = 'viewer'
}

export interface IWhiteLabelSettings {
  id: string;
  brandName: string;
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  customCss?: string;
  hideN8nBranding: boolean;
  customDomain?: string;
  emailSettings?: IEmailSettings;
  supportEmail?: string;
  supportUrl?: string;
  termsOfServiceUrl?: string;
  privacyPolicyUrl?: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IEmailSettings {
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassword: string;
  smtpSecure: boolean;
  fromEmail: string;
  fromName: string;
}