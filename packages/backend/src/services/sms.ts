import { logger } from '../config/logger.js';

export type SMSProvider = 'twilio' | 'rackspace';

export interface TwilioConfig {
  accountSid: string;
  authToken: string;
  fromNumber: string;
}

export interface RackspaceConfig {
  username: string;
  password: string;
  fromNumber: string;
  apiEndpoint?: string;
}

export interface SMSConfig {
  provider: SMSProvider;
  twilio?: TwilioConfig;
  rackspace?: RackspaceConfig;
}

export interface SMSMessage {
  to: string;
  message: string;
  from?: string;
}

export class SMSService {
  private config: SMSConfig;
  private twilioClient: any = null;
  private rackspaceClient: any = null;

  constructor(config: SMSConfig) {
    this.config = config;
    this.initialize();
  }

  private async initialize() {
    try {
      if (this.config.provider === 'twilio' && this.config.twilio) {
        // Dynamic import to avoid requiring Twilio if not needed
        const twilio = await import('twilio');
        this.twilioClient = twilio.default(this.config.twilio.accountSid, this.config.twilio.authToken);
        logger.info('Twilio SMS service initialized successfully');
      } else if (this.config.provider === 'rackspace' && this.config.rackspace) {
        // Initialize Rackspace SMS client
        this.rackspaceClient = {
          username: this.config.rackspace.username,
          password: this.config.rackspace.password,
          apiEndpoint: this.config.rackspace.apiEndpoint || 'https://api.rackspace.com/v1.0/sms',
          fromNumber: this.config.rackspace.fromNumber
        };
        logger.info('Rackspace SMS service initialized successfully');
      }
    } catch (error) {
      logger.error('Failed to initialize SMS service:', error);
    }
  }

  async sendSMS(message: SMSMessage): Promise<boolean> {
    if (this.config.provider === 'twilio') {
      return this.sendTwilioSMS(message);
    } else if (this.config.provider === 'rackspace') {
      return this.sendRackspaceSMS(message);
    } else {
      logger.error('No SMS provider configured');
      return false;
    }
  }

  private async sendTwilioSMS(message: SMSMessage): Promise<boolean> {
    if (!this.twilioClient) {
      logger.error('Twilio SMS service not initialized');
      return false;
    }

    try {
      const result = await this.twilioClient.messages.create({
        body: message.message,
        from: message.from || this.config.twilio?.fromNumber,
        to: message.to,
      });

      logger.info('Twilio SMS sent successfully:', { 
        messageId: result.sid, 
        to: message.to,
        status: result.status 
      });
      return true;
    } catch (error) {
      logger.error('Failed to send Twilio SMS:', error);
      return false;
    }
  }

  private async sendRackspaceSMS(message: SMSMessage): Promise<boolean> {
    if (!this.rackspaceClient) {
      logger.error('Rackspace SMS service not initialized');
      return false;
    }

    try {
      // Prepare Rackspace API request
      const requestBody = {
        from: message.from || this.rackspaceClient.fromNumber,
        to: message.to,
        text: message.message,
      };

      // Create authentication header
      const auth = Buffer.from(`${this.rackspaceClient.username}:${this.rackspaceClient.password}`).toString('base64');

      const response = await fetch(this.rackspaceClient.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${auth}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (response.ok) {
        const result = await response.json();
        logger.info('Rackspace SMS sent successfully:', { 
          messageId: result.message_id, 
          to: message.to 
        });
        return true;
      } else {
        const errorText = await response.text();
        logger.error('Rackspace SMS API error:', { 
          status: response.status, 
          error: errorText 
        });
        return false;
      }
    } catch (error) {
      logger.error('Failed to send Rackspace SMS:', error);
      return false;
    }
  }

  async sendBulkSMS(messages: SMSMessage[]): Promise<{ success: number; failed: number }> {
    const results = { success: 0, failed: 0 };

    for (const message of messages) {
      const sent = await this.sendSMS(message);
      if (sent) {
        results.success++;
      } else {
        results.failed++;
      }
    }

    return results;
  }

  // Template SMS messages
  async sendWelcomeSMS(phoneNumber: string, firstName?: string): Promise<boolean> {
    const message = firstName 
      ? `Welcome ${firstName}! Your workflow automation account is now active. Start building powerful automations today!`
      : 'Welcome! Your workflow automation account is now active. Start building powerful automations today!';

    return this.sendSMS({
      to: phoneNumber,
      message,
    });
  }

  async sendNotificationSMS(phoneNumber: string, title: string, message: string): Promise<boolean> {
    const fullMessage = `${title}: ${message}`;
    return this.sendSMS({
      to: phoneNumber,
      message: fullMessage,
    });
  }

  async sendOTPSMS(phoneNumber: string, otp: string): Promise<boolean> {
    const message = `Your verification code is: ${otp}. This code will expire in 10 minutes. Do not share this code with anyone.`;
    
    return this.sendSMS({
      to: phoneNumber,
      message,
    });
  }
}

// Mock SMS service for development/testing
export class MockSMSService {
  async sendSMS(message: SMSMessage): Promise<boolean> {
    logger.info('MOCK SMS - Would send SMS:', {
      to: message.to,
      message: message.message.substring(0, 50) + '...',
    });
    return true;
  }

  async sendBulkSMS(messages: SMSMessage[]): Promise<{ success: number; failed: number }> {
    logger.info('MOCK SMS - Would send bulk SMS:', { count: messages.length });
    return { success: messages.length, failed: 0 };
  }

  async sendWelcomeSMS(phoneNumber: string, firstName?: string): Promise<boolean> {
    logger.info('MOCK SMS - Would send welcome SMS to:', phoneNumber);
    return true;
  }

  async sendNotificationSMS(phoneNumber: string, title: string, message: string): Promise<boolean> {
    logger.info('MOCK SMS - Would send notification SMS:', { to: phoneNumber, title });
    return true;
  }

  async sendOTPSMS(phoneNumber: string, otp: string): Promise<boolean> {
    logger.info('MOCK SMS - Would send OTP SMS:', { to: phoneNumber, otp });
    return true;
  }
}

// Default SMS service instance
let smsService: SMSService | MockSMSService | null = null;

export function initializeSMSService(config?: SMSConfig): SMSService | MockSMSService {
  // Determine provider from environment or config
  const provider = (config?.provider || process.env.SMS_PROVIDER || 'twilio') as SMSProvider;
  
  const defaultConfig: SMSConfig = {
    provider,
    twilio: {
      accountSid: process.env.TWILIO_ACCOUNT_SID || '',
      authToken: process.env.TWILIO_AUTH_TOKEN || '',
      fromNumber: process.env.TWILIO_FROM_NUMBER || '',
    },
    rackspace: {
      username: process.env.RACKSPACE_SMS_USERNAME || '',
      password: process.env.RACKSPACE_SMS_PASSWORD || '',
      fromNumber: process.env.RACKSPACE_FROM_NUMBER || '',
      apiEndpoint: process.env.RACKSPACE_SMS_ENDPOINT,
    }
  };

  const smsConfig = config || defaultConfig;

  // Check if we have valid config for the selected provider
  const hasValidConfig = (
    (smsConfig.provider === 'twilio' && 
     smsConfig.twilio?.accountSid && 
     smsConfig.twilio?.authToken && 
     smsConfig.twilio?.fromNumber) ||
    (smsConfig.provider === 'rackspace' && 
     smsConfig.rackspace?.username && 
     smsConfig.rackspace?.password && 
     smsConfig.rackspace?.fromNumber)
  );

  if (!hasValidConfig) {
    logger.info(`Using Mock SMS service - no ${smsConfig.provider} config provided`);
    smsService = new MockSMSService();
  } else {
    logger.info(`Initializing SMS service with ${smsConfig.provider} provider`);
    smsService = new SMSService(smsConfig);
  }

  return smsService;
}

export function getSMSService(): SMSService | MockSMSService | null {
  return smsService;
}