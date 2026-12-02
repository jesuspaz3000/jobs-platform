import { createTransport, type Transporter } from 'nodemailer';
import { Mailer, type MailMessage } from './mailer.js';

export type SmtpOptions = { host: string; port: number; user?: string; password?: string; from: string };

export class SmtpMailer extends Mailer {
  private readonly transport: Transporter;

  constructor(private readonly options: SmtpOptions) {
    super();
    const { host, port, user, password } = options;
    this.transport = createTransport({
      host,
      port,
      // 465 = TLS desde el inicio; los demás puertos deben pasar a TLS (STARTTLS) antes de enviar la clave.
      secure: port === 465,
      requireTLS: port !== 465 && !!user,
      auth: user ? { user, pass: password ?? '' } : undefined,
      connectionTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }

  async send(message: MailMessage): Promise<void> {
    await this.transport.sendMail({ from: this.options.from, ...message });
  }
}
