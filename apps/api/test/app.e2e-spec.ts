import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { TRADES } from '@jobs/contracts';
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

  it('GET /trades devuelve el catálogo sembrado', async () => {
    const res = await request(app.getHttpServer()).get('/trades').expect(200);
    const slugs = (res.body as { slug: string }[]).map((t) => t.slug);
    expect(slugs).toEqual(expect.arrayContaining(TRADES.map((t) => t.slug)));
  });
});
