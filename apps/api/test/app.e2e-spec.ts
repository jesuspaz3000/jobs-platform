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
