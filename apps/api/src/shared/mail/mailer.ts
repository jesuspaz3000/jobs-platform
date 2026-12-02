export type MailMessage = { to: string; subject: string; text: string; html: string };

/** Envío de correos. La app solo conoce esta interfaz: SMTP si está configurado; si no, la consola (desarrollo). */
export abstract class Mailer {
  abstract send(message: MailMessage): Promise<void>;
}
