import type { MailMessage } from '../../../shared/mail/mailer.js';

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function passwordResetMail(to: string, firstName: string, link: string, minutes: number): MailMessage {
  const intro = 'Recibimos un pedido para cambiar la contraseña de tu cuenta de ChambaPro.';
  const expiry = `El enlace vence en ${minutes} minutos y sirve una sola vez.`;
  const ignore = 'Si no lo pediste, ignora este correo: tu contraseña sigue igual.';
  return {
    to,
    subject: 'Cambia tu contraseña de ChambaPro',
    text: `Hola, ${firstName}:\n\n${intro} Ábrelo aquí:\n\n${link}\n\n${expiry}\n\n${ignore}\n`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#1A2128;font-size:16px;line-height:1.5">
  <p>Hola, ${escapeHtml(firstName)}:</p>
  <p>${intro}</p>
  <p><a href="${escapeHtml(link)}" style="display:inline-block;background:#F5B301;color:#14191E;padding:12px 24px;border-radius:6px;font-weight:bold;text-decoration:none">Cambiar mi contraseña</a></p>
  <p>${expiry}</p>
  <p style="color:#55606A;font-size:14px">${ignore}</p>
</div>`,
  };
}
