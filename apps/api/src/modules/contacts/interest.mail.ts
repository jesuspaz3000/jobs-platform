import { escapeHtml } from '../../shared/mail/escape-html.js';
import type { MailMessage } from '../../shared/mail/mailer.js';

/** Sin datos del interesado: se ven solo dentro de la cuenta. */
export function interestMail(to: string, firstName: string, title: string, link: string): MailMessage {
  const intro = `Alguien está interesado en tu aviso “${title}”.`;
  const action = 'Mira su perfil y escríbele si te convence.';
  return {
    to,
    subject: 'Tienes un interesado en tu aviso de ChambaPro',
    text: `Hola, ${firstName}:\n\n${intro} ${action}\n\n${link}\n`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#1A2128;font-size:16px;line-height:1.5">
  <p>Hola, ${escapeHtml(firstName)}:</p>
  <p>${escapeHtml(intro)} ${action}</p>
  <p><a href="${escapeHtml(link)}" style="display:inline-block;background:#F5B301;color:#14191E;padding:12px 24px;border-radius:6px;font-weight:bold;text-decoration:none">Ver interesados</a></p>
</div>`,
  };
}

/** A un interesado que no fue contactado, cuando el autor marca el aviso como cubierto. */
export function filledMail(to: string, firstName: string, title: string, link: string): MailMessage {
  const intro = `El aviso “${title}”, en el que marcaste “Me interesa”, ya se cubrió.`;
  const action = 'Gracias por postular: hay más trabajos esperándote.';
  return {
    to,
    subject: 'Un trabajo al que postulaste ya se cubrió',
    text: `Hola, ${firstName}:\n\n${intro} ${action}\n\n${link}\n`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#1A2128;font-size:16px;line-height:1.5">
  <p>Hola, ${escapeHtml(firstName)}:</p>
  <p>${escapeHtml(intro)} ${action}</p>
  <p><a href="${escapeHtml(link)}" style="display:inline-block;background:#F5B301;color:#14191E;padding:12px 24px;border-radius:6px;font-weight:bold;text-decoration:none">Ver otros trabajos</a></p>
</div>`,
  };
}
