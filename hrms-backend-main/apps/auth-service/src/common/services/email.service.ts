import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { I18nService } from 'nestjs-i18n';
import axios from 'axios';

interface EmailConfig {
  resendApiKey?: string;
  from?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resendApiKey?: string;
  private readonly from?: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly i18n: I18nService,
  ) {
    const emailConfig = this.configService.get<EmailConfig>('email');
    this.resendApiKey = emailConfig?.resendApiKey;
    this.from = emailConfig?.from;

    if (!this.resendApiKey) {
      this.logger.warn('Resend API key (RESEND_API_KEY) is not configured. Emails will not be sent.');
    }
  }

  async sendVerificationEmail(to: string, code: string, lang = 'en'): Promise<void> {
    if (!this.resendApiKey || !this.from) {
      this.logger.error('Email configuration missing. Cannot send verification email.');
      throw new InternalServerErrorException('Email service not configured');
    }

    this.logger.debug(`Sending verification email to ${to} with lang=${lang}`);

    const subject = await this.i18n.translate('emails.VERIFICATION_SUBJECT', { lang });
    const greeting = await this.i18n.translate('emails.VERIFICATION_BODY_GREETING', { lang });
    const instruction = await this.i18n.translate('emails.VERIFICATION_BODY_INSTRUCTION', { lang });
    const footer = await this.i18n.translate('emails.VERIFICATION_BODY_FOOTER', { lang });

    const html = `
      <p>${greeting}</p>
      <p>${instruction}</p>
      <p><strong style="font-size: 20px; letter-spacing: 4px;">${code}</strong></p>
      <p>${footer}</p>
    `;

    try {
      await axios.post(
        'https://api.resend.com/emails',
        {
          from: this.from,
          to: [to],
          subject,
          html,
        },
        {
          headers: {
            Authorization: `Bearer ${this.resendApiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );
    } catch (error) {
      const err = error as any;
      const status = err?.response?.status;
      const data = err?.response?.data;
      const message = err?.message;

      this.logger.error(
        `Failed to send verification email via Resend` +
          (status ? ` (status=${status})` : '') +
          (message ? `: ${message}` : ''),
      );
      if (data) {
        this.logger.error(`Resend response: ${JSON.stringify(data)}`);
      }

      if (status === 401) {
        throw new InternalServerErrorException('Resend API key is invalid (401)');
      }
      if (status === 403) {
        throw new InternalServerErrorException('Resend rejected the sender (403). Verify your domain/from address.');
      }
      if (status === 422) {
        throw new InternalServerErrorException('Resend rejected the email payload (422). Check FROM/TO values.');
      }

      throw new InternalServerErrorException('Failed to send verification email');
    }
  }
}

