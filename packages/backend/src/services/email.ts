import nodemailer from 'nodemailer';
import { logger } from '../config/logger.js';

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

export interface EmailMessage {
  from: string;
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  text?: string;
  html?: string;
  attachments?: Array<{
    filename: string;
    content: string | Buffer;
    contentType?: string;
  }>;
}

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private config: EmailConfig;

  constructor(config: EmailConfig) {
    this.config = config;
    this.initialize();
  }

  private async initialize() {
    try {
      this.transporter = nodemailer.createTransport({
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
        auth: this.config.auth,
      });

      // Verify connection
      await this.transporter.verify();
      logger.info('Email service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize email service:', error);
      this.transporter = null;
    }
  }

  async sendEmail(message: EmailMessage): Promise<boolean> {
    if (!this.transporter) {
      logger.error('Email transporter not initialized');
      return false;
    }

    try {
      const result = await this.transporter.sendMail(message);
      logger.info('Email sent successfully:', { messageId: result.messageId, to: message.to });
      return true;
    } catch (error) {
      logger.error('Failed to send email:', error);
      return false;
    }
  }

  async sendTemplateEmail(
    template: string,
    data: Record<string, any>,
    message: Omit<EmailMessage, 'html' | 'text'>
  ): Promise<boolean> {
    // Simple template rendering - replace {{variable}} with values
    let html = template;
    let text = template.replace(/<[^>]*>/g, ''); // Strip HTML tags for text version

    Object.entries(data).forEach(([key, value]) => {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      html = html.replace(regex, String(value));
      text = text.replace(regex, String(value));
    });

    return this.sendEmail({
      ...message,
      html,
      text,
    });
  }

  // Common email templates
  static getWelcomeTemplate(): string {
    return `
      <html>
        <body>
          <h2>Welcome to {{platformName}}!</h2>
          <p>Hello {{firstName}},</p>
          <p>Welcome to our workflow automation platform. You can now start creating powerful automations!</p>
          <p>Get started by:</p>
          <ul>
            <li>Creating your first workflow</li>
            <li>Exploring our node library</li>
            <li>Setting up integrations</li>
          </ul>
          <p>If you have any questions, feel free to reach out to our support team.</p>
          <br>
          <p>Best regards,<br>The {{platformName}} Team</p>
        </body>
      </html>
    `;
  }

  static getNotificationTemplate(): string {
    return `
      <html>
        <body>
          <h2>{{title}}</h2>
          <p>{{message}}</p>
          {{#if actionUrl}}
          <p><a href="{{actionUrl}}" style="background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">{{actionText}}</a></p>
          {{/if}}
          <br>
          <p>Best regards,<br>{{platformName}}</p>
        </body>
      </html>
    `;
  }
}

// Default email service instance
let emailService: EmailService | null = null;

export function initializeEmailService(config?: EmailConfig): EmailService {
  const defaultConfig: EmailConfig = {
    host: process.env.SMTP_HOST || 'localhost',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASSWORD || '',
    },
  };

  emailService = new EmailService(config || defaultConfig);
  return emailService;
}

export function getEmailService(): EmailService | null {
  return emailService;
}