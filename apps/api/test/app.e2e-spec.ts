import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { inArray } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { LAUNCH_REGION, TRADES } from '@jobs/contracts';
import { AppModule } from './../src/app.module.js';
import { users } from './../src/modules/identity/identity.schema.js';
import { DB, type Database } from './../src/shared/database/database.module.js';

// Requiere PostgreSQL en marcha (npm run db:up) con las migraciones aplicadas (npm run db:migrate).

// Cada registro simula una IP distinta (como detrás de un proxy): el límite de registro por IP
// (5/hora) no debe frenar a la suite.
let ipCounter = 0;
const nextIp = () => `198.51.100.${(++ipCounter % 250) + 1}`;

/** Celular de prueba único por ejecución: 9 + 8 dígitos. */
const testPhone = () => `9${String(Date.now() + ipCounter).slice(-8)}`;

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  const createdPhones: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    (app as unknown as NestExpressApplication).set('trust proxy', true);
    app.use(cookieParser());
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    // Limpia los usuarios creados por los tests (sus sesiones caen en cascada).
    if (createdPhones.length) {
      await app.get<Database>(DB).delete(users).where(inArray(users.phone, createdPhones));
    }
    await app.close();
  });

  describe('auth', () => {
    const register = (agent: ReturnType<typeof request.agent>, body: Record<string, string>) =>
      agent.post('/auth/register').set('X-Forwarded-For', nextIp()).send(body);

    it('rutas privadas sin sesión responden 401', () => {
      return request(app.getHttpServer()).get('/auth/me').expect(401);
    });

    it('registro -> me -> logout -> me (401)', async () => {
      const agent = request.agent(app.getHttpServer());
      const phone = testPhone();
      createdPhones.push(`+51${phone}`);

      const res = await register(agent, {
        firstName: 'Juan',
        lastName: 'Quispe',
        phone: `${phone.slice(0, 3)} ${phone.slice(3, 6)} ${phone.slice(6)}`, // con espacios: se normaliza
        email: '',
        password: 'clave-segura',
      }).expect(201);
      expect(res.body.user).toMatchObject({ phone: `+51${phone}`, email: null, role: 'USER' });
      expect(res.headers['set-cookie']?.[0]).toMatch(/chambapro_sid=.+HttpOnly/i);

      await agent.get('/auth/me').expect(200);
      await agent.post('/auth/logout').expect(204);
      await agent.get('/auth/me').expect(401);
    });

    it('no permite dos cuentas con el mismo celular (409 al campo phone)', async () => {
      const phone = testPhone();
      createdPhones.push(`+51${phone}`);
      const body = { firstName: 'Ana', lastName: 'Mamani', phone, password: 'clave-segura' };
      await register(request.agent(app.getHttpServer()), body).expect(201);
      const dup = await register(request.agent(app.getHttpServer()), body).expect(409);
      expect(dup.body.message).toMatch(/^phone: /);
    });

    it('ingresa con celular o correo; contraseña incorrecta responde 401', async () => {
      const phone = testPhone();
      const email = `e2e-${phone}@example.com`;
      createdPhones.push(`+51${phone}`);
      await register(request.agent(app.getHttpServer()), {
        firstName: 'Rosa',
        lastName: 'Huamán',
        phone,
        email: email.toUpperCase(),
        password: 'clave-segura',
      }).expect(201);

      const server = app.getHttpServer();
      const byPhone = await request(server).post('/auth/login').set('X-Forwarded-For', nextIp())
        .send({ identifier: `+51 ${phone}`, password: 'clave-segura' }).expect(200);
      expect(byPhone.body.user.email).toBe(email);
      await request(server).post('/auth/login').set('X-Forwarded-For', nextIp())
        .send({ identifier: email, password: 'clave-segura' }).expect(200);
      await request(server).post('/auth/login').set('X-Forwarded-For', nextIp())
        .send({ identifier: phone, password: 'otra-clave' }).expect(401);
    });

    it('registro con datos inválidos responde 400 con errores por campo', async () => {
      const res = await register(request.agent(app.getHttpServer()), {
        firstName: 'J',
        lastName: 'Q',
        phone: '12345',
        password: 'corta',
      }).expect(400);
      const fields = (res.body.message as string[]).map((m) => m.split(':')[0]);
      expect(fields).toEqual(expect.arrayContaining(['firstName', 'phone', 'password']));
    });
  });

  describe('perfil de trabajo y fotos', () => {
    /** PNG mínimo válido (cabecera + IHDR); `seed` cambia los bytes para que no sea "la misma foto". */
    const png = (seed: number) => {
      const buf = Buffer.alloc(40);
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
      buf.writeUInt32BE(13, 8);
      buf.write('IHDR', 12, 'latin1');
      buf.writeUInt32BE(800, 16);
      buf.writeUInt32BE(600, 20);
      buf.writeUInt32BE(seed, 33);
      return buf;
    };

    const newUser = async () => {
      const agent = request.agent(app.getHttpServer());
      const phone = testPhone();
      createdPhones.push(`+51${phone}`);
      await agent
        .post('/auth/register')
        .set('X-Forwarded-For', nextIp())
        .send({ firstName: 'Pedro', lastName: 'Condori', phone, password: 'clave-segura' })
        .expect(201);
      return agent;
    };

    const upload = (agent: ReturnType<typeof request.agent>, file: Buffer, name = 'foto.png') =>
      agent.post('/media').set('X-Forwarded-For', nextIp()).attach('file', file, name);

    it('sin sesión no se puede ver el perfil ni subir fotos', async () => {
      const server = app.getHttpServer();
      await request(server).get('/me/profile').expect(401);
      await request(server).post('/media').attach('file', png(1), 'foto.png').expect(401);
    });

    it('arma el perfil: oficios, tareas, foto, distrito y un trabajo con fotos', async () => {
      const agent = await newUser();
      const empty = await agent.get('/me/profile').expect(200);
      expect(empty.body).toMatchObject({ trades: [], skills: [], avatar: null, portfolio: [], isAvailable: true });

      const avatar = await upload(agent, png(1)).expect(201);
      expect(avatar.body).toMatchObject({ width: 800, height: 600, url: `/media/${avatar.body.id}` });
      // La misma foto otra vez: se reutiliza.
      const again = await upload(agent, png(1)).expect(201);
      expect(again.body.id).toBe(avatar.body.id);
      // Se ve sin sesión.
      await request(app.getHttpServer()).get(`/media/${avatar.body.id}`).expect(200).expect('Content-Type', 'image/png');

      await agent
        .put('/me/profile/trades')
        .send({ trades: [{ slug: 'albanil', yearsExperience: 11 }, { slug: 'fierrero', yearsExperience: null }] })
        .expect(200);
      const district = LAUNCH_REGION.districts[0].code;
      const updated = await agent
        .patch('/me/profile')
        .send({
          headline: 'Albañil con 12 años',
          skills: ['Tarrajeo', 'tarrajeo', 'Contrapiso'],
          districtUbigeo: district,
          avatarId: avatar.body.id,
          hasOwnTools: true,
        })
        .expect(200);
      expect(updated.body).toMatchObject({
        headline: 'Albañil con 12 años',
        skills: ['Tarrajeo', 'Contrapiso'], // sin repetidos
        districtUbigeo: district,
        districtName: LAUNCH_REGION.districts[0].name,
        hasOwnTools: true,
        avatar: { id: avatar.body.id },
        trades: [
          { slug: 'albanil', yearsExperience: 11 },
          { slug: 'fierrero', yearsExperience: null },
        ],
      });

      // La sesión ya trae la foto.
      const me = await agent.get('/auth/me').expect(200);
      expect(me.body.user.avatarUrl).toBe(`/media/${avatar.body.id}`);

      const photo2 = await upload(agent, png(2)).expect(201);
      const withWork = await agent
        .post('/me/portfolio')
        .send({ title: 'Casa de 2 pisos', tradeSlug: 'albanil', year: 2023, imageIds: [photo2.body.id, avatar.body.id] })
        .expect(201);
      const work = withWork.body.portfolio[0];
      expect(work).toMatchObject({ title: 'Casa de 2 pisos', tradeSlug: 'albanil', year: 2023 });
      expect(work.images.map((i: { id: string }) => i.id)).toEqual([photo2.body.id, avatar.body.id]);

      const edited = await agent
        .put(`/me/portfolio/${work.id}`)
        .send({ title: 'Casa de 3 pisos', imageIds: [avatar.body.id] })
        .expect(200);
      expect(edited.body.portfolio[0]).toMatchObject({ title: 'Casa de 3 pisos', tradeSlug: null, images: [{ id: avatar.body.id }] });

      const removed = await agent.delete(`/me/portfolio/${work.id}`).expect(200);
      expect(removed.body.portfolio).toEqual([]);
    });

    it('no acepta archivos que no son imágenes ni fotos de otro usuario', async () => {
      const owner = await newUser();
      const other = await newUser();

      const fake = await upload(owner, Buffer.from('<html><script>alert(1)</script></html>'), 'foto.jpg').expect(415);
      expect(fake.body.message).toMatch(/Formato no admitido/);

      const photo = await upload(owner, png(3)).expect(201);
      await other.patch('/me/profile').send({ avatarId: photo.body.id }).expect(400);
      await other.post('/me/portfolio').send({ title: 'Robado', imageIds: [photo.body.id] }).expect(400);
      // Tampoco puede tocar trabajos ajenos.
      const created = await owner.post('/me/portfolio').send({ title: 'Mi obra', imageIds: [photo.body.id] }).expect(201);
      await other.delete(`/me/portfolio/${created.body.portfolio[0].id}`).expect(404);
    });

    it('perfil público: sin sesión, sin datos de la cuenta y WhatsApp solo si lo permite', async () => {
      const agent = await newUser();
      const { body: me } = await agent.get('/auth/me').expect(200);
      await agent.put('/me/profile/trades').send({ trades: [{ slug: 'gasfitero', yearsExperience: 3 }] }).expect(200);

      const server = app.getHttpServer();
      const pub = await request(server).get(`/profiles/${me.user.id}`).expect(200);
      expect(pub.body).toMatchObject({ id: me.user.id, firstName: 'Pedro', whatsappPhone: me.user.phone, trades: [{ slug: 'gasfitero' }] });
      expect(pub.body).not.toHaveProperty('phone');
      expect(pub.body).not.toHaveProperty('email');

      await agent.patch('/me/profile').send({ showWhatsapp: false }).expect(200);
      const hidden = await request(server).get(`/profiles/${me.user.id}`).expect(200);
      expect(hidden.body.whatsappPhone).toBeNull();

      await request(server).get('/profiles/999999999').expect(404);
    });

    it('valida oficios y distritos', async () => {
      const agent = await newUser();
      await agent.put('/me/profile/trades').send({ trades: [{ slug: 'astronauta', yearsExperience: 1 }] }).expect(400);
      const res = await agent.patch('/me/profile').send({ districtUbigeo: '150101' }).expect(400); // Lima: no habilitada
      expect(res.body.message).toMatch(/^districtUbigeo: /);
    });
  });

  it('GET /health responde sin sesión', () => {
    return request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' });
  });

  it('GET /ready confirma la base de datos', () => {
    return request(app.getHttpServer()).get('/ready').expect(200).expect({ status: 'ok', database: 'up' });
  });

  it('GET /locations: región de lanzamiento habilitada (departamento -> provincia -> distritos)', async () => {
    const { department, province, districts } = LAUNCH_REGION;
    const server = app.getHttpServer();

    const deps = await request(server).get('/locations/departments').expect(200);
    expect(deps.body).toContainEqual({ code: department.code, name: department.name });

    const provs = await request(server).get(`/locations/departments/${department.code}/provinces`).expect(200);
    expect(provs.body).toContainEqual({ code: province.code, departmentCode: department.code, name: province.name });

    const dists = await request(server).get(`/locations/provinces/${province.code}/districts`).expect(200);
    expect((dists.body as { code: string }[]).map((d) => d.code)).toEqual(districts.map((d) => d.code));
  });

  it('GET /locations/nearest sugiere la provincia habilitada más cercana', async () => {
    const server = app.getHttpServer();
    // Desde La Pampa (Samuel Pastor): dentro de la cobertura de Camaná.
    const near = await request(server).get('/locations/nearest?lat=-16.61&lng=-72.69').expect(200);
    expect(near.body).toMatchObject({ region: { provinceCode: LAUNCH_REGION.province.code }, withinCoverage: true });

    // Desde Lima: la más cercana sigue siendo Camaná, pero fuera de cobertura.
    const far = await request(server).get('/locations/nearest?lat=-12.05&lng=-77.04').expect(200);
    expect(far.body).toMatchObject({ withinCoverage: false });

    await request(server).get('/locations/nearest?lat=999&lng=0').expect(400);
  });

  it('GET /locations con código inválido responde 400', () => {
    return request(app.getHttpServer()).get('/locations/provinces/abc/districts').expect(400);
  });

  it('GET /trades devuelve el catálogo sembrado', async () => {
    const res = await request(app.getHttpServer()).get('/trades').expect(200);
    const slugs = (res.body as { slug: string }[]).map((t) => t.slug);
    expect(slugs).toEqual(expect.arrayContaining(TRADES.map((t) => t.slug)));
  });
});
