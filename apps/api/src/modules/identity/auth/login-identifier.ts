import { emailSchema, phoneSchema } from '@jobs/contracts';

export type LoginIdentifier = { kind: 'email'; value: string } | { kind: 'phone'; value: string };

/**
 * El usuario ingresa con su celular o su correo en el mismo campo.
 * Con "@" se toma como correo; si no, como celular (se normaliza a +519XXXXXXXX).
 * null = no es ni un correo ni un celular válido (se responde como credenciales incorrectas).
 */
export function parseLoginIdentifier(raw: string): LoginIdentifier | null {
  if (raw.includes('@')) {
    const email = emailSchema.safeParse(raw);
    return email.success ? { kind: 'email', value: email.data } : null;
  }
  const phone = phoneSchema.safeParse(raw);
  return phone.success ? { kind: 'phone', value: phone.data } : null;
}
