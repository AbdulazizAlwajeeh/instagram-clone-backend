import { Inject, Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import * as config from '@nestjs/config';
import mailConfig from '../config/mail.config';

@Injectable()
export class MailService {
    constructor(
        private readonly mailerService: MailerService,
        @Inject(mailConfig.KEY)
        private readonly config: config.ConfigType<typeof mailConfig>,
    ) { }

    async sendEmailVerificationLink(to: string, token: string) {
        const verificationUrl = `${this.config.backendUrl}/auth/verify-email?token=${encodeURIComponent(token)}`;

        await this.mailerService.sendMail({
            to,
            subject: 'Verify your email address',
            text: `Click the link to verify your email: ${verificationUrl}`,
            html: `
        <p>Please verify your email address by clicking the button below:</p>
        <p>
          <a href="${verificationUrl}" style="padding: 10px 20px; background-color: #2563eb; color: #ffffff; text-decoration: none; border-radius: 5px;">
            Verify Email
          </a>
        </p>
      `,
        });
    }
}