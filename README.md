# ChambaPro

Bolsa de trabajo de construcción del Perú. Quien tiene una obra publica que necesita maestros,
operarios, ayudantes, ingenieros o arquitectos. Los trabajadores publican que están disponibles.
El contacto es por el chat de la página o por WhatsApp.

El lanzamiento es en **Camaná (Arequipa)**. Las ubicaciones usan los códigos UBIGEO del INEI
(departamento → provincia → distrito). Para abrir una provincia nueva, se siembra en una
migración con `is_active = true`.

## Stack

| Parte | Tecnología |
| --- | --- |
| `apps/api` | NestJS 12, Drizzle ORM, PostgreSQL, Zod |
| `apps/web` | Next.js 16 (App Router), MUI 9, axios, zustand |
| `packages/contracts` | Esquemas Zod, constantes y tipos compartidos API ↔ Web |

Es un monorepo con npm workspaces. La web llama a la API por `/api/*` (rewrite de Next), así las
cookies de sesión viajan en el mismo origen y no hace falta CORS.

## Desarrollo local

Requisitos: Node 26 (`.nvmrc`), npm 11 y Docker.

```bash
cp .env.example .env      # ajustar si hace falta
npm install
npm run db:up             # PostgreSQL en localhost:5434
npm run db:migrate        # crea las tablas y siembra los oficios
npm run dev:api           # API en http://localhost:8080 (Swagger en /docs)
npm run dev:web           # Web en http://localhost:3000
```

## Rutas de la web

- `/`: landing pública
- `/avisos`: listado de avisos (`?tipo=&oficio=&distrito=`)
- `/ingresar` y `/registro`: ingreso y registro
- `/avisos/publicar` y `/mi-cuenta`: requieren sesión
- `/admin`: panel administrativo (rol ADMIN)

## Cuentas

- Registro abierto en `/registro`. El **celular es obligatorio** (con él se ingresa y lo contactan
  por WhatsApp); el correo es opcional. Se ingresa con celular o correo.
- Sesión con cookie httpOnly (`chambapro_sid`); en la BD solo se guarda el SHA-256 del token.
- Crear el primer administrador (pide la contraseña por consola, oculta):

  ```bash
  npm run admin:create -- --phone 987654321 --first Nombre --last Apellido
  ```

## Scripts útiles

- `npm run db:generate`: genera una migración a partir de los cambios en los `*.schema.ts`
- `npm run db:studio`: abre Drizzle Studio
- `npm run lint`, `npm test` y `npm run test:e2e` (los e2e necesitan la BD levantada)
