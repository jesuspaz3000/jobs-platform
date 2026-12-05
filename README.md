# ChambaPro

Bolsa de trabajo de construcción del Perú. Quien tiene una obra publica que necesita maestros, operarios, ayudantes,
ingenieros o arquitectos; los trabajadores muestran su experiencia y fotos de sus trabajos, o publican que están
disponibles. El contacto es por WhatsApp, siempre con sesión iniciada.

El lanzamiento es en **Camaná (Arequipa)**. Las ubicaciones usan los códigos UBIGEO del INEI
(departamento → provincia → distrito); para abrir una provincia nueva se siembra en una migración con `is_active = true`.

## Funcionalidades

- **Trabajos** (`/jobs`): avisos "Se necesita" con lista y panel de detalle, filtros por oficio y distrito.
- **Trabajadores** (`/workers`): directorio de personas con filtros (categoría, oficio, distrito, experiencia,
  herramientas propias, con fotos, con aviso) y orden. Quien tiene un aviso "Disponible" sale con lo que ofrece ahí;
  quien no, con su perfil.
- **Perfil de trabajo** ("CV sin papeles"): oficios con años de experiencia, tareas, foto y trabajos con fotos.
  Perfil público para compartir, editable ahí mismo por su dueño.
- **Contacto con sesión**: el celular nunca viaja en la página. Máximo 30 personas distintas por día y por cuenta.
  "Se necesita" va siempre con "Me interesa": el cliente ve a los interesados y escribe a quien le convenza.
  "Disponible" elige entre WhatsApp y "Me interesa".
- **Notificaciones** (campana): interesados nuevos en tus avisos y, al cubrir un aviso, "ya se cubrió" a quienes no contactaste.
- **Avisos** con fotos, modalidad de pago (contrato, jornal, sueldo o a tratar), vencimiento a los 30 días y renovación.
- **Cuentas**: ingreso con celular o correo, recuperación de contraseña por correo, registro asistido por el equipo.
- **Panel** (`/admin`): inicio con resumen y pendientes, moderación de avisos, usuarios y roles, y oferta y demanda por oficio.
- Modo claro y oscuro.

## Stack

| Parte | Tecnología |
| --- | --- |
| `apps/api` | NestJS 12, Drizzle ORM, PostgreSQL 19, Zod |
| `apps/web` | Next.js 16 (App Router, Cache Components), MUI 9, axios, zustand |
| `packages/contracts` | Esquemas Zod, constantes y tipos compartidos API ↔ Web |

Monorepo con npm workspaces. La web llama a la API por `/api/*` (rewrite de Next): las cookies de sesión viajan en
el mismo origen y no hace falta CORS.

## Desarrollo local

Requisitos: Node 26 (`.nvmrc`), npm 11 y Docker.

```bash
cp .env.example .env      # ajustar si hace falta (nunca subir .env)
npm install
npm run db:up             # PostgreSQL en localhost:5434
npm run db:migrate        # crea las tablas y siembra ubicaciones y oficios
npm run dev:api           # API en http://localhost:8080 (Swagger en /docs)
npm run dev:web           # Web en http://localhost:3000
```

Crear el primer administrador (pide la contraseña por consola, oculta):

```bash
npm run admin:create -- --phone 987654321 --first Nombre --last Apellido
```

Sin `SMTP_HOST` los correos se muestran en la consola de la API; en producción es obligatorio.

## Base de datos

![Modelo de datos](docs/database.png)

El modelo completo está en [`docs/database.dbml`](docs/database.dbml) (se puede abrir en [dbdiagram.io](https://dbdiagram.io)).
La fuente de verdad son los `*.schema.ts` de cada módulo de la API; las migraciones están en `apps/api/drizzle`.

## Rutas de la web

URLs, anclas y parámetros en inglés; los textos de la interfaz, en español.

| Ruta | Qué es |
| --- | --- |
| `/` | Landing |
| `/jobs` | Avisos "Se necesita" (`?trade=&district=&province=&post=&page=`); sin provincia usa la zona elegida |
| `/jobs/{id}` | Detalle del aviso; `/jobs/{id}/edit`: editar (solo el autor) |
| `/jobs/new` | Publicar (con sesión) |
| `/workers` | Trabajadores (`?q=&group=&trade=&district=&province=&years=&tools=1&photos=1&ad=1&sort=&page=`) |
| `/profile/{id}` | Perfil público; el dueño lo edita ahí mismo |
| `/login`, `/register` | Ingreso y registro |
| `/forgot-password`, `/reset-password` | Recuperar la contraseña |
| `/account` | Mi cuenta; `/account/profile`: perfil guiado; `/account/jobs`: mis avisos e interesados (`?interests={id}`) |
| `/account/notifications` | Notificaciones (al abrirla se marcan como leídas) |
| `/admin` | Inicio del panel (moderadores y administradores): cifras, dónde faltan trabajadores, pendientes y lo último |
| `/admin/jobs` | Moderación de avisos (dar de baja o restaurar) |
| `/admin/users` | Usuarios: suspender, roles, registro asistido y enlace de contraseña |
| `/admin/trades` | Oferta y demanda por oficio (pedidos, disponibles, perfiles y contactos de 30 días) |

## Reglas

**Cuentas y roles**

- El **celular es obligatorio** (con él se ingresa y lo contactan); el correo es opcional.
- Sesión con cookie httpOnly (`chambapro_sid`); en la BD solo se guarda el SHA-256 del token.
- `/forgot-password` envía un enlace al correo (30 minutos, un solo uso); cambiar la contraseña cierra todas las sesiones.
- `MODERATOR`: modera avisos (no los suyos), ve usuarios y suspende cuentas normales. `ADMIN`: además roles y
  registro asistido. Un usuario normal recibe 404 en el panel.
- Registro asistido: el perfil público no se ve hasta que la persona ingresa por primera vez.

**Avisos**

- Dos tipos: **Se necesita** (busca personal) y **Disponible** (ofrece su trabajo).
- Pago: por contrato (estimado o "a cotizar"), jornal, sueldo semanal o mensual, o a tratar. Se sugiere según el oficio.
- Se miran sin cuenta; para contactar hay que ingresar (`POST /posts/{id}/contact`, `POST /profiles/{id}/contact`).
- **Se necesita**: solo "Me interesa" (el número del cliente no se entrega). Al cliente le llega una notificación por aviso
  que va sumando y un solo correo hasta que revise la lista. A los interesados no se les avisa nada mientras está
  abierto; al marcarlo como cubierto, a quienes el cliente no les escribió les llega "ya se cubrió" (una vez).
- Vencen a los 30 días (`POST_TTL_DAYS`) y se renuevan con un toque. Máximo 10 abiertos por cuenta.
- Estados: activo, pausado, cubierto y dado de baja (moderación: el autor ya no lo puede cambiar).

**Oficios**

- Son fijos: se agregan en `TRADES` de `@jobs/contracts` (con su ícono, tareas y pago sugeridos) y en una migración.

**Fotos**

- La web las comprime en el navegador (lado mayor 1600 px, JPEG, ~300 KB) y descarta el EXIF (ubicación GPS).
- La API verifica el tipo real por los bytes (JPG, PNG o WebP, hasta 10 MB) y las guarda con `MediaStorage`: en
  desarrollo en disco (`storage/media`, ignorado por git); en producción se cambia por S3/R2 sin tocar el resto.
- Se sirven en `/media/{uuid}` (públicas, cache inmutable).

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run db:generate` | Genera una migración a partir de los cambios en los `*.schema.ts` |
| `npm run db:migrate` | Aplica las migraciones pendientes |
| `npm run db:studio` | Abre Drizzle Studio |
| `npm run lint` | Linters de todos los paquetes |
| `npm test` | Pruebas unitarias (API y web) |
| `npm run test:e2e` | Pruebas de la API contra la BD (levantarla antes con `npm run db:up`) |
| `npm run build` | Compila contracts, API y web |

## Autor

Hecho en el Perú por **Jesus Paz Llave**.
