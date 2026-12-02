import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { inArray } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { LAUNCH_REGION, TRADES } from '@jobs/contracts';
import { AppModule } from './../src/app.module.js';
import { hashToken } from './../src/modules/identity/auth/session-token.js';
import { passwordResetTokens, users } from './../src/modules/identity/identity.schema.js';
import { Mailer, type MailMessage } from './../src/shared/mail/mailer.js';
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
  const mails: MailMessage[] = [];
  const createdPhones: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue({ send: (mail: MailMessage) => Promise.resolve(void mails.push(mail)) })
      .compile();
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

  // ---------- Helpers ----------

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

    it('recupera la contraseña por correo: un solo uso, cierra sesiones y máximo 3 correos por hora', async () => {
      const agent = await newUser();
      const { phone } = (await agent.get('/auth/me').expect(200)).body.user as { phone: string };
      const email = `reset-${phone.slice(3)}@example.com`;
      const server = app.getHttpServer();
      const post = (path: string, body: object) => request(server).post(path).set('X-Forwarded-For', nextIp()).send(body);
      const mine = () => mails.filter((m) => m.to === email);
      const tokenOf = (mail: MailMessage) => /#token=([\w-]+)/.exec(mail.text)![1];
      const waitMails = (n: number) => vi.waitFor(() => expect(mine()).toHaveLength(n), 3000);

      // Sin correo y cuenta inexistente: misma respuesta, sin envío.
      const before = mails.length;
      await post('/auth/forgot-password', { identifier: phone }).expect(204);
      await post('/auth/forgot-password', { identifier: 'nadie@example.com' }).expect(204);

      const putEmail = (value: string, currentPassword: string) => agent.put('/auth/email').send({ email: value, currentPassword });
      await request(server).put('/auth/email').send({ email, currentPassword: 'clave-segura' }).expect(401);
      const wrong = await putEmail(email, 'otra-clave').expect(400);
      expect(wrong.body.message).toMatch(/^currentPassword: /);
      await putEmail(email, 'clave-segura').expect(200);
      expect(mails).toHaveLength(before);

      const other = await newUser();
      await other.put('/auth/email').send({ email, currentPassword: 'clave-segura' }).expect(409);

      await post('/auth/forgot-password', { identifier: phone }).expect(204);
      await waitMails(1);
      const old = tokenOf(mine()[0]);
      // Guardar el correo de nuevo anula los enlaces anteriores.
      await putEmail(email, 'clave-segura').expect(200);
      await post('/auth/reset-password', { token: old, password: 'clave-nueva-1' }).expect(400);

      await post('/auth/forgot-password', { identifier: email }).expect(204);
      await waitMails(2);
      await post('/auth/forgot-password', { identifier: email }).expect(204);
      await waitMails(3);
      await post('/auth/forgot-password', { identifier: email }).expect(204);

      const [second, third] = mine().slice(1).map(tokenOf);
      await post('/auth/reset-password', { token: second, password: 'corta' }).expect(400);
      // El mismo enlace dos veces a la vez: solo uno gana.
      const both = await Promise.all([1, 2].map((n) => post('/auth/reset-password', { token: second, password: `clave-nueva-${n}` })));
      expect(both.map((r) => r.status)).toEqual(expect.arrayContaining([204, 400]));
      const winner = `clave-nueva-${both[0].status === 204 ? 1 : 2}`;
      await post('/auth/reset-password', { token: third, password: 'clave-nueva-3' }).expect(400);

      await agent.get('/auth/me').expect(401);
      await post('/auth/login', { identifier: phone, password: 'clave-segura' }).expect(401);
      await post('/auth/login', { identifier: phone, password: winner }).expect(200);
      expect(mine()).toHaveLength(3);
    });

    it('un enlace vencido no sirve', async () => {
      const agent = await newUser();
      const { id } = (await agent.get('/auth/me').expect(200)).body.user as { id: number };
      const token = `vencido-${id}`;
      await app
        .get<Database>(DB)
        .insert(passwordResetTokens)
        .values({ userId: id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() - 1000) });
      await request(app.getHttpServer())
        .post('/auth/reset-password')
        .set('X-Forwarded-For', nextIp())
        .send({ token, password: 'clave-nueva-1' })
        .expect(400);
      await agent.get('/auth/me').expect(200);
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

  describe('avisos', () => {
    const district = LAUNCH_REGION.districts[0].code;
    const hiring = (extra: Record<string, unknown> = {}) => ({
      type: 'HIRING',
      title: 'Se necesita albañil para casa',
      description: 'Obra de 2 pisos en Camaná. Pago semanal, se trabaja de lunes a sábado.',
      tradeSlugs: ['albanil', 'ayudante'],
      districtUbigeo: district,
      workersNeeded: 2,
      payAmount: 90,
      payPeriod: 'DAY',
      ...extra,
    });

    it('sin sesión se puede mirar pero no publicar', async () => {
      const server = app.getHttpServer();
      await request(server).get('/posts').expect(200);
      await request(server).post('/me/posts').send(hiring()).expect(401);
      await request(server).get('/me/posts').expect(401);
    });

    it('publica, aparece en el listado filtrado, se edita, pausa, cubre, renueva y borra', async () => {
      const agent = await newUser();
      const server = app.getHttpServer();
      const photo = await upload(agent, png(10)).expect(201);

      const created = await agent.post('/me/posts').send(hiring({ imageIds: [photo.body.id] })).expect(201);
      const post = created.body;
      expect(post).toMatchObject({
        type: 'HIRING',
        status: 'ACTIVE',
        isExpired: false,
        districtName: LAUNCH_REGION.districts[0].name,
        provinceName: LAUNCH_REGION.province.name,
        payAmount: 90,
        trades: expect.arrayContaining([expect.objectContaining({ slug: 'albanil' }), expect.objectContaining({ slug: 'ayudante' })]),
        cover: { id: photo.body.id },
        imagesCount: 1,
        author: { firstName: 'Pedro' },
      });
      expect(post.whatsappPhone).toMatch(/^\+519\d{8}$/);
      // Vence en ~30 días.
      const days = (new Date(post.expiresAt).getTime() - Date.now()) / 86_400_000;
      expect(days).toBeGreaterThan(29);
      expect(days).toBeLessThanOrEqual(30);

      const ids = async (query: string) =>
        (await request(server).get(`/posts?${query}`).expect(200)).body.items.map((p: { id: number }) => p.id);
      expect(await ids(`trade=albanil&district=${district}&type=HIRING&pageSize=50`)).toContain(post.id);
      expect(await ids(`province=${LAUNCH_REGION.province.code}&pageSize=50`)).toContain(post.id);
      expect(await ids('trade=electricista&pageSize=50')).not.toContain(post.id);
      expect(await ids('type=AVAILABLE&pageSize=50')).not.toContain(post.id);
      // Filtros inválidos se ignoran (no rompen el listado).
      await request(server).get('/posts?type=OTRO&district=xx&page=abc').expect(200);

      // "A tratar" no guarda monto.
      const edited = await agent
        .put(`/me/posts/${post.id}`)
        .send(hiring({ title: 'Se necesitan 3 albañiles', payPeriod: 'NEGOTIABLE', payAmount: 120, workersNeeded: 3 }))
        .expect(200);
      expect(edited.body).toMatchObject({ title: 'Se necesitan 3 albañiles', payAmount: null, payPeriod: 'NEGOTIABLE', images: [] });

      // Pausado: fuera del listado y el detalle solo lo ve su autor.
      await agent.patch(`/me/posts/${post.id}/status`).send({ status: 'PAUSED' }).expect(200);
      expect(await ids('pageSize=50')).not.toContain(post.id);
      await request(server).get(`/posts/${post.id}`).expect(404);
      const own = await agent.get(`/posts/${post.id}`).expect(200);
      expect(own.body).toMatchObject({ status: 'PAUSED', whatsappPhone: null });

      await agent.patch(`/me/posts/${post.id}/status`).send({ status: 'CLOSED' }).expect(200);
      const renewed = await agent.post(`/me/posts/${post.id}/renew`).expect(200);
      expect(renewed.body.status).toBe('ACTIVE');
      expect(await ids('pageSize=50')).toContain(post.id);

      const mine = await agent.get('/me/posts').expect(200);
      expect(mine.body.map((p: { id: number }) => p.id)).toEqual([post.id]);

      await agent.delete(`/me/posts/${post.id}`).expect(204);
      await request(server).get(`/posts/${post.id}`).expect(404);
    });

    it('modalidad de pago: contrato con estimado o a cotizar; jornal y sueldo con monto', async () => {
      const agent = await newUser();
      const quote = await agent.post('/me/posts').send(hiring({ payPeriod: 'CONTRACT', payAmount: null })).expect(201);
      expect(quote.body).toMatchObject({ payPeriod: 'CONTRACT', payAmount: null });
      const estimate = await agent.post('/me/posts').send(hiring({ payPeriod: 'CONTRACT', payAmount: 15000 })).expect(201);
      expect(estimate.body).toMatchObject({ payPeriod: 'CONTRACT', payAmount: 15000 });
      await agent.post('/me/posts').send(hiring({ payPeriod: 'MONTH', payAmount: 2400 })).expect(201);

      for (const payPeriod of ['DAY', 'WEEK', 'MONTH']) {
        const res = await agent.post('/me/posts').send(hiring({ payPeriod, payAmount: null })).expect(400);
        expect(res.body.message).toEqual(expect.arrayContaining([expect.stringMatching(/^payAmount: /)]));
      }
      await agent.post('/me/posts').send(hiring({ payPeriod: 'JOB' })).expect(400); // nombre viejo
    });

    it('valida el aviso y no deja tocar avisos ajenos', async () => {
      const owner = await newUser();
      const other = await newUser();

      const bad = await owner.post('/me/posts').send(hiring({ tradeSlugs: [], payAmount: null, title: 'x' })).expect(400);
      const fields = (bad.body.message as string[]).map((m) => m.split(':')[0]);
      expect(fields).toEqual(expect.arrayContaining(['tradeSlugs', 'title']));
      await owner.post('/me/posts').send(hiring({ districtUbigeo: '150101' })).expect(400); // Lima: no habilitada

      const otherPhoto = await upload(other, png(11)).expect(201);
      await owner.post('/me/posts').send(hiring({ imageIds: [otherPhoto.body.id] })).expect(400);

      const { body: post } = await owner.post('/me/posts').send(hiring()).expect(201);
      await other.put(`/me/posts/${post.id}`).send(hiring()).expect(404);
      await other.patch(`/me/posts/${post.id}/status`).send({ status: 'PAUSED' }).expect(404);
      await other.delete(`/me/posts/${post.id}`).expect(404);
    });

    it('moderación: solo administradores; un aviso dado de baja desaparece y el autor no lo puede reactivar', async () => {
      const author = await newUser();
      const admin = await newUser();
      const { body: adminMe } = await admin.get('/auth/me').expect(200);
      await app.get<Database>(DB).update(users).set({ role: 'ADMIN' }).where(inArray(users.id, [adminMe.user.id]));

      const { body: post } = await author.post('/me/posts').send(hiring({ type: 'AVAILABLE', workersNeeded: 5 })).expect(201);
      expect(post.workersNeeded).toBeNull(); // solo aplica a "Se necesita"

      await author.get('/admin/posts').expect(404); // no revela que existe
      const listed = await admin.get(`/admin/posts?q=${encodeURIComponent('albañil')}&pageSize=100`).expect(200);
      expect(listed.body.items.map((p: { id: number }) => p.id)).toContain(post.id);

      await admin.patch(`/admin/posts/${post.id}/status`).send({ status: 'HIDDEN' }).expect(200);
      await request(app.getHttpServer()).get(`/posts/${post.id}`).expect(404);
      await author.patch(`/me/posts/${post.id}/status`).send({ status: 'ACTIVE' }).expect(403);
      await author.post(`/me/posts/${post.id}/renew`).expect(403);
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
