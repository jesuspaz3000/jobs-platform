// Crea (o promueve) un ADMINISTRADOR de ChambaPro: accede al panel /admin para moderar.
//
//   npm run admin:create                                   -> pregunta los datos por consola
//   npm run admin:create -- --phone 987654321 [--email tu@correo.com] [--first Nombre] [--last Apellido]
//
// Si ya existe una cuenta con ese celular, solo se le da el rol ADMIN (conserva su contraseña).
// La contraseña se pide por consola con entrada oculta y NUNCA se guarda en archivos (.env, historial).
// Para automatizar (CI), se puede pasar en la variable ADMIN_PASSWORD solo para ese comando.
import { optionalEmailSchema, phoneSchema, registerSchema } from '@jobs/contracts';
import { NestFactory } from '@nestjs/core';
import { eq } from 'drizzle-orm';
import { parseArgs } from 'node:util';
import { AppModule } from '../app.module.js';
import { PasswordService } from '../modules/identity/index.js';
import { users } from '../modules/identity/identity.schema.js';
import { DB, type Database } from '../shared/database/database.module.js';
import { argOrAsk, cleanArg, readNewPassword } from './cli-prompt.js';

async function main() {
  const { values } = parseArgs({
    options: {
      phone: { type: 'string' },
      email: { type: 'string' },
      first: { type: 'string', default: 'Admin' },
      last: { type: 'string', default: 'ChambaPro' },
    },
  });

  const phone = await argOrAsk(values.phone, 'Celular del administrador (9 dígitos): ', phoneSchema, '--phone');
  const email = optionalEmailSchema.parse(cleanArg(values.email));
  const firstName = registerSchema.shape.firstName.parse(cleanArg(values.first));
  const lastName = registerSchema.shape.lastName.parse(cleanArg(values.last));

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const db = app.get<Database>(DB);
    const [existing] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);

    if (existing) {
      if (existing.role === 'ADMIN') {
        console.log(`${phone} ya es administrador. Sin cambios.`);
        return;
      }
      await db.update(users).set({ role: 'ADMIN' }).where(eq(users.id, existing.id));
      console.log(`✔ ${phone} ahora es administrador (conserva su contraseña actual).`);
      return;
    }

    console.log(`Creando administrador ${phone}`);
    const passwordHash = await app.get(PasswordService).hash(await readNewPassword('ADMIN_PASSWORD'));
    await db.insert(users).values({ phone, email: email ?? null, passwordHash, firstName, lastName, role: 'ADMIN' });
    console.log(`✔ Administrador creado. Ingresa en http://localhost:3000/ingresar con tu celular ${phone.slice(3)}`);
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
