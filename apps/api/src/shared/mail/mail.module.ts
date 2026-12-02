import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.schema.js';
import { LogMailer } from './log-mailer.js';
import { Mailer } from './mailer.js';
import { SmtpMailer } from './smtp-mailer.js';

/** Proveedor de correo (se inyecta `Mailer`, no la implementación). */
@Module({
  providers: [
    {
      provide: Mailer,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): Mailer => {
        const host = config.get('SMTP_HOST', { infer: true });
        const from = config.get('MAIL_FROM', { infer: true });
        if (!host || !from) return new LogMailer();
        return new SmtpMailer({
          host,
          from,
          port: config.get('SMTP_PORT', { infer: true }),
          user: config.get('SMTP_USER', { infer: true }),
          password: config.get('SMTP_PASSWORD', { infer: true }),
        });
      },
    },
  ],
  exports: [Mailer],
})
export class MailModule {}
