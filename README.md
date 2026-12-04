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
- `/jobs`: avisos "Se necesita" (`?trade=&district=&province=&page=`); sin provincia usa la zona elegida
- `/workers`: directorio de personas disponibles (`?q=&group=&trade=&district=&province=&years=&tools=1&photos=1&ad=1&sort=&page=`).
  Quien tiene un aviso "Disponible" vigente sale con lo que ofrece ahí; quien no (y busca trabajo), con su perfil
- `/jobs/{id}`: detalle con WhatsApp; `/jobs/{id}/edit`: editar (solo el autor)
- `/login` y `/register`: ingreso y registro
- `/forgot-password` y `/reset-password`: recuperar la contraseña
- `/jobs/new` y `/account`: requieren sesión
- `/account/jobs`: mis avisos (pausar, cubierto, renovar, editar, borrar)
- `/admin/users`: buscar usuarios, suspender o reactivar, cambiar roles, registrar a quien no puede hacerlo solo
  (crea su contraseña con un enlace) y generar un enlace de contraseña (para quien no tiene correo)
- `/admin/jobs`: moderación de avisos (dar de baja o restaurar)
- `/admin/trades`: oferta y demanda por oficio (avisos "Se necesita", disponibles, perfiles y contactos de 30 días).
  Los oficios se agregan con una migración y en `TRADES` de contracts (ícono, tareas y pago sugeridos)
- `/account/profile`: perfil de trabajo guiado ("CV sin papeles") con fotos de sus trabajos
- `/profile/{id}`: perfil público para compartir; el dueño lo edita ahí mismo, parte por parte
- URLs, anclas y parámetros en inglés; los textos de la interfaz, en español
- `/admin`: panel administrativo. `MODERATOR`: modera avisos, ve usuarios y suspende cuentas normales; `ADMIN`: todo

## Cuentas

- Registro abierto en `/register`. El **celular es obligatorio** (con él se ingresa y lo contactan
  por WhatsApp); el correo es opcional. Se ingresa con celular o correo.
- Sesión con cookie httpOnly (`chambapro_sid`); en la BD solo se guarda el SHA-256 del token.
- ¿Olvidó su contraseña? `/forgot-password` envía un enlace al correo de la cuenta (30 minutos, un solo uso) y
  `/reset-password` la cambia y cierra todas las sesiones. El correo se agrega en `/account`.
  Sin `SMTP_HOST`, el correo se muestra en la consola de la API; en producción es obligatorio.
- Crear el primer administrador (pide la contraseña por consola, oculta):

  ```bash
  npm run admin:create -- --phone 987654321 --first Nombre --last Apellido
  ```

## Avisos

- Dos tipos: **Se necesita** (busca personal) y **Disponible** (ofrece su trabajo).
- Modalidad de pago: por contrato (presupuesto estimado o "a cotizar"), jornal, sueldo fijo (semanal/mensual) o a tratar.
  Al publicar se sugiere según el oficio (maestros y contratistas: contrato; ayudantes: jornal; operarios: sueldo).
- Se miran sin cuenta; para contactar hay que ingresar. El celular no viaja con el aviso ni con el perfil: se pide con
  `POST /posts/{id}/contact` o `POST /profiles/{id}/contact` (máximo 30 personas por día y por cuenta).
- Quien publica elige: por WhatsApp, o "que me dejen sus datos" (su número no se muestra; los interesados comparten el
  suyo y los ve en "Mis avisos", con un correo de aviso si tiene).
- Vencen a los 30 días (`POST_TTL_DAYS`) y se renuevan con un toque. Máximo 10 abiertos por cuenta.
- Estados: activo, pausado, cubierto y dado de baja (moderación: el autor ya no lo puede cambiar).

## Fotos

- La web comprime las fotos en el navegador (lado mayor 1600 px, JPEG) antes de subirlas: pesan
  ~300 KB y se descarta el EXIF (que trae la ubicación GPS del celular).
- La API verifica el tipo real por los bytes (JPG, PNG o WebP, hasta 10 MB) y las guarda con
  `MediaStorage`: en desarrollo en disco (`storage/media`, ignorado por git); en producción se
  cambia por S3/R2 sin tocar el resto.
- Se sirven en `/media/{uuid}` (públicas, cache inmutable).

## Scripts útiles

- `npm run db:generate`: genera una migración a partir de los cambios en los `*.schema.ts`
- `npm run db:studio`: abre Drizzle Studio
- `npm run lint`, `npm test` y `npm run test:e2e` (los e2e necesitan la BD levantada)
