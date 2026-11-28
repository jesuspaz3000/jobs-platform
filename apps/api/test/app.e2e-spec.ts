import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { LAUNCH_REGION, TRADES } from '@jobs/contracts';
import { AppModule } from './../src/app.module.js';

// Requiere PostgreSQL en marcha (npm run db:up) con las migraciones aplicadas (npm run db:migrate).

describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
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
