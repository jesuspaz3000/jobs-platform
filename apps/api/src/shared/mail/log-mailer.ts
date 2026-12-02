import { Injectable, Logger } from '@nestjs/common';
import { Mailer, type MailMessage } from './mailer.js';

/** Solo desarrollo: muestra el correo en la consola en vez de enviarlo (en producción se exige SMTP). */
@Injectable()
export class LogMailer extends Mailer {
  private readonly logger = new Logger('Correo (no enviado)');

  send(message: MailMessage): Promise<void> {
    this.logger.log(`Para: ${message.to}\nAsunto: ${message.subject}\n\n${message.text}`);
    return Promise.resolve();
  }
}
