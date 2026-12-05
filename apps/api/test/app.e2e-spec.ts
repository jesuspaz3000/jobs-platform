import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { eq, inArray } from 'drizzle-orm';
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
      const byPhone = await request(server)
        .post('/auth/login')
        .set('X-Forwarded-For', nextIp())
        .send({ identifier: `+51 ${phone}`, password: 'clave-segura' })
        .expect(200);
      expect(byPhone.body.user.email).toBe(email);
      await request(server)
        .post('/auth/login')
        .set('X-Forwarded-For', nextIp())
        .send({ identifier: email, password: 'clave-segura' })
        .expect(200);
      await request(server)
        .post('/auth/login')
        .set('X-Forwarded-For', nextIp())
        .send({ identifier: phone, password: 'otra-clave' })
        .expect(401);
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
        .send({
          trades: [
            { slug: 'albanil', yearsExperience: 11 },
            { slug: 'fierrero', yearsExperience: null },
          ],
        })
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
      await other
        .post('/me/portfolio')
        .send({ title: 'Robado', imageIds: [photo.body.id] })
        .expect(400);
      // Tampoco puede tocar trabajos ajenos.
      const created = await owner
        .post('/me/portfolio')
        .send({ title: 'Mi obra', imageIds: [photo.body.id] })
        .expect(201);
      await other.delete(`/me/portfolio/${created.body.portfolio[0].id}`).expect(404);
    });

    it('perfil público: sin sesión, sin datos de la cuenta y WhatsApp solo si lo permite', async () => {
      const agent = await newUser();
      const { body: me } = await agent.get('/auth/me').expect(200);
      await agent
        .put('/me/profile/trades')
        .send({ trades: [{ slug: 'gasfitero', yearsExperience: 3 }] })
        .expect(200);

      const server = app.getHttpServer();
      const pub = await request(server).get(`/profiles/${me.user.id}`).expect(200);
      expect(pub.body).toMatchObject({ id: me.user.id, firstName: 'Pedro', hasWhatsapp: true, trades: [{ slug: 'gasfitero' }] });
      expect(pub.body).not.toHaveProperty('phone');
      expect(pub.body).not.toHaveProperty('email');
      expect(JSON.stringify(pub.body)).not.toContain(me.user.phone);

      // El número se pide aparte y con sesión.
      await request(server).post(`/profiles/${me.user.id}/contact`).set('X-Forwarded-For', nextIp()).expect(401);
      const other = await newUser();
      const contact = await other.post(`/profiles/${me.user.id}/contact`).set('X-Forwarded-For', nextIp()).expect(200);
      expect(contact.body).toEqual({ whatsappPhone: me.user.phone });

      await agent.patch('/me/profile').send({ showWhatsapp: false }).expect(200);
      await other.post(`/profiles/${me.user.id}/contact`).set('X-Forwarded-For', nextIp()).expect(403);
      const hidden = await request(server).get(`/profiles/${me.user.id}`).expect(200);
      expect(hidden.body.hasWhatsapp).toBe(false);

      await request(server).get('/profiles/999999999').expect(404);
    });

    it('valida oficios y distritos', async () => {
      const agent = await newUser();
      await agent
        .put('/me/profile/trades')
        .send({ trades: [{ slug: 'astronauta', yearsExperience: 1 }] })
        .expect(400);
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
      contactMode: 'WHATSAPP',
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

      const created = await agent
        .post('/me/posts')
        .send(hiring({ imageIds: [photo.body.id] }))
        .expect(201);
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
      // "Se necesita" va siempre con "Me interesa", aunque pidan WhatsApp.
      expect(post).toMatchObject({ contactMode: 'INTEREST', canContact: true, stats: { contacts: 0, interests: 0, newInterests: 0 } });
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
      expect(own.body).toMatchObject({ status: 'PAUSED', canContact: false });

      await agent.patch(`/me/posts/${post.id}/status`).send({ status: 'CLOSED' }).expect(200);
      const renewed = await agent.post(`/me/posts/${post.id}/renew`).expect(200);
      expect(renewed.body.status).toBe('ACTIVE');
      expect(await ids('pageSize=50')).toContain(post.id);

      const mine = await agent.get('/me/posts').expect(200);
      expect(mine.body.map((p: { id: number }) => p.id)).toEqual([post.id]);

      await agent.delete(`/me/posts/${post.id}`).expect(204);
      await request(server).get(`/posts/${post.id}`).expect(404);
    });

    it('trabajadores: una persona por tarjeta, con filtros y sin celular', async () => {
      const agent = await newUser();
      const { id } = (await agent.get('/me/profile').expect(200)).body;
      const server = app.getHttpServer();
      const list = async (query: string) => (await request(server).get(`/workers?pageSize=50&sort=recent&${query}`).expect(200)).body.items;
      const find = async (query: string) => (await list(query)).find((w: { id: number }) => w.id === id);

      // Sin oficios ni aviso (p. ej. un cliente) no aparece.
      expect(await find('')).toBeUndefined();

      await agent
        .put('/me/profile/trades')
        .send({
          trades: [
            { slug: 'gasfitero', yearsExperience: 6 },
            { slug: 'arquitecto', yearsExperience: 1 },
          ],
        })
        .expect(200);
      await agent
        .patch('/me/profile')
        .send({ districtUbigeo: district, skills: ['Detección de fugas'], hasOwnTools: true })
        .expect(200);
      const worker = await find(`district=${district}`);
      expect(worker).toMatchObject({ firstName: 'Pedro', hasOwnTools: true, ad: null, worksCount: 0, skillsCount: 1 });
      expect(worker.trades[0]).toEqual({ slug: 'gasfitero', name: 'Gasfitero', yearsExperience: 6 });
      expect(JSON.stringify(worker)).not.toContain('+51');

      for (const yes of [
        'trade=gasfitero',
        'group=PROFESIONAL',
        'trade=gasfitero&years=6',
        'tools=1',
        'q=deteccion',
        'q=GASFITERO',
        `province=${LAUNCH_REGION.province.code}`,
        'sort=experience',
        'sort=complete',
        'years=abc&group=X',
      ]) {
        expect(await find(yes), yes).toBeDefined();
      }
      // Los años cuentan en el oficio elegido.
      for (const no of [
        'trade=pintor',
        'group=OBRA',
        'trade=arquitecto&years=3',
        'photos=1',
        'ad=1',
        'q=zzzz',
        `district=${LAUNCH_REGION.districts[1].code}`,
      ]) {
        expect(await find(no), no).toBeUndefined();
      }

      // Su aviso "Disponible" se une a la misma tarjeta, también por oficio y distrito del aviso.
      const ad = await agent
        .post('/me/posts')
        .send(
          hiring({
            type: 'AVAILABLE',
            title: 'Pintor disponible',
            tradeSlugs: ['pintor'],
            districtUbigeo: LAUNCH_REGION.districts[1].code,
          }),
        )
        .expect(201);
      expect(await find('trade=pintor&ad=1')).toMatchObject({
        headline: 'Pintor disponible',
        trades: [{ slug: 'pintor', yearsExperience: null }],
        skills: [], // "Detección de fugas" es de gasfitero
        districtName: LAUNCH_REGION.districts[1].name,
        ad: { id: ad.body.id, payAmount: 90 },
      });
      // Con aviso, ya no sale por los oficios ni el distrito del perfil.
      for (const no of ['trade=gasfitero', 'group=PROFESIONAL', `district=${district}`, 'trade=pintor&years=1']) {
        expect(await find(no), no).toBeUndefined();
      }
      expect(await find(`district=${LAUNCH_REGION.districts[1].code}`)).toBeDefined();
      expect((await request(server).get(`/profiles/${id}`).expect(200)).body.ad).toMatchObject({ id: ad.body.id });

      // Ya no busca trabajo: sigue mientras su aviso esté vigente, y desaparece al cubrirlo.
      await agent.patch('/me/profile').send({ isAvailable: false }).expect(200);
      expect(await find('')).toBeDefined();
      await agent.patch(`/me/posts/${ad.body.id}/status`).send({ status: 'CLOSED' }).expect(200);
      expect(await find('')).toBeUndefined();

      // Oferta y demanda: solo el equipo; los disponibles salen con la misma regla del directorio.
      await agent.get('/admin/trades').expect(404);
      await request(server).get('/admin/trades').expect(401);
      const staff = await newUser();
      const { id: staffId } = (await staff.get('/me/profile').expect(200)).body;
      await app.get<Database>(DB).update(users).set({ role: 'MODERATOR' }).where(eq(users.id, staffId));
      const page = (await staff.get('/admin/trades?pageSize=100').expect(200)).body;
      expect(page).toMatchObject({ total: TRADES.length, page: 1, shortage: expect.any(Array) });
      const stats = page.items as { slug: string; available: number }[];
      const search = (await staff.get('/admin/trades?q=GASFITERIA&group=X&sort=nada').expect(200)).body;
      expect(search.items).toEqual([]);
      expect((await staff.get('/admin/trades?q=topógrafo').expect(200)).body.items.map((r: { slug: string }) => r.slug)).toEqual([
        'topografo',
      ]);
      const second = (await staff.get('/admin/trades?group=OBRA&pageSize=2&page=2&sort=name').expect(200)).body;
      expect(second).toMatchObject({ total: 5, totalPages: 3 });
      expect(second.items.map((r: { slug: string }) => r.slug)).toEqual(['maestro-de-obra', 'oficial']);
      for (const slug of ['pintor', 'albanil']) {
        const total = (await request(server).get(`/workers?trade=${slug}&pageSize=1`).expect(200)).body.total;
        expect(stats.find((s) => s.slug === slug)?.available).toBe(total);
      }

      // Inicio del panel: mismas reglas (directorio y faltantes) y lo último que pasó.
      await agent.get('/admin/overview').expect(404);
      const overview = (await staff.get('/admin/overview').expect(200)).body;
      expect(overview.workersAvailable).toBe((await request(server).get('/workers?pageSize=1').expect(200)).body.total);
      expect(overview.shortage).toEqual(page.shortage.slice(0, 5));
      expect(overview.users.total).toBeGreaterThanOrEqual(overview.users.newThisWeek);
      expect(overview.recentUsers[0]).toMatchObject({ id: staffId, role: 'MODERATOR', lastLoginAt: expect.any(String) });
      expect(overview.recentPosts.length).toBeGreaterThan(0);
    });

    it('modalidad de pago: contrato con estimado o a cotizar; jornal y sueldo con monto', async () => {
      const agent = await newUser();
      const quote = await agent
        .post('/me/posts')
        .send(hiring({ payPeriod: 'CONTRACT', payAmount: null }))
        .expect(201);
      expect(quote.body).toMatchObject({ payPeriod: 'CONTRACT', payAmount: null });
      const estimate = await agent
        .post('/me/posts')
        .send(hiring({ payPeriod: 'CONTRACT', payAmount: 15000 }))
        .expect(201);
      expect(estimate.body).toMatchObject({ payPeriod: 'CONTRACT', payAmount: 15000 });
      await agent
        .post('/me/posts')
        .send(hiring({ payPeriod: 'MONTH', payAmount: 2400 }))
        .expect(201);

      for (const payPeriod of ['DAY', 'WEEK', 'MONTH']) {
        const res = await agent
          .post('/me/posts')
          .send(hiring({ payPeriod, payAmount: null }))
          .expect(400);
        expect(res.body.message).toEqual(expect.arrayContaining([expect.stringMatching(/^payAmount: /)]));
      }
      await agent
        .post('/me/posts')
        .send(hiring({ payPeriod: 'JOB' }))
        .expect(400); // nombre viejo
    });

    it('valida el aviso y no deja tocar avisos ajenos', async () => {
      const owner = await newUser();
      const other = await newUser();

      const bad = await owner
        .post('/me/posts')
        .send(hiring({ tradeSlugs: [], payAmount: null, title: 'x' }))
        .expect(400);
      const fields = (bad.body.message as string[]).map((m) => m.split(':')[0]);
      expect(fields).toEqual(expect.arrayContaining(['tradeSlugs', 'title']));
      await owner
        .post('/me/posts')
        .send(hiring({ districtUbigeo: '150101' }))
        .expect(400); // Lima: no habilitada

      const otherPhoto = await upload(other, png(11)).expect(201);
      await owner
        .post('/me/posts')
        .send(hiring({ imageIds: [otherPhoto.body.id] }))
        .expect(400);

      const { body: post } = await owner.post('/me/posts').send(hiring()).expect(201);
      await other.put(`/me/posts/${post.id}`).send(hiring()).expect(404);
      await other.patch(`/me/posts/${post.id}/status`).send({ status: 'PAUSED' }).expect(404);
      await other.delete(`/me/posts/${post.id}`).expect(404);
    });

    it('usuarios: buscar, suspender (cierra sesión y oculta su perfil) y enlace de contraseña; solo administradores', async () => {
      const agent = await newUser();
      const { body: me } = await agent.get('/auth/me').expect(200);
      const admin = await newUser();
      const { body: adminMe } = await admin.get('/auth/me').expect(200);
      await app
        .get<Database>(DB)
        .update(users)
        .set({ role: 'ADMIN' })
        .where(inArray(users.id, [adminMe.user.id]));
      const { id, phone } = me.user as { id: number; phone: string };
      const server = app.getHttpServer();
      const post = (path: string, body: object) => request(server).post(path).set('X-Forwarded-For', nextIp()).send(body);

      await agent.get('/admin/users').expect(404);
      await agent.post(`/admin/users/${id}/password-link`).expect(404);
      await agent.patch(`/admin/users/${adminMe.user.id}/status`).send({ status: 'SUSPENDED' }).expect(404);

      // El celular se encuentra aunque se escriba con espacios.
      const q = `${phone.slice(3, 6)} ${phone.slice(6, 9)} ${phone.slice(9)}`;
      const found = await admin.get('/admin/users').query({ q }).expect(200);
      expect(found.body.items).toHaveLength(1);
      expect(found.body.items[0]).toMatchObject({ id, phone, status: 'ACTIVE', role: 'USER', postsCount: 0 });
      expect(JSON.stringify(found.body)).not.toContain('passwordHash');

      // El enlace nuevo anula el anterior.
      const tokenOf = (url: string) => /#token=([\w-]+)$/.exec(url)![1];
      const first = await admin.post(`/admin/users/${id}/password-link`).expect(201);
      const link = await admin.post(`/admin/users/${id}/password-link`).expect(201);
      expect(link.headers['cache-control']).toBe('no-store');
      await post('/auth/reset-password', { token: tokenOf(first.body.url), password: 'clave-nueva-1' }).expect(400);
      await post('/auth/reset-password', { token: tokenOf(link.body.url), password: 'clave-nueva-1' }).expect(204);
      const pending = await admin.post(`/admin/users/${id}/password-link`).expect(201);
      const login = () => agent.post('/auth/login').set('X-Forwarded-For', nextIp()).send({ identifier: phone, password: 'clave-nueva-1' });
      await login().expect(200);

      await admin.patch(`/admin/users/${id}/status`).send({ status: 'SUSPENDED' }).expect(204);
      await agent.get('/auth/me').expect(401);
      await login().expect(403);
      await request(server).get(`/profiles/${id}`).expect(404);
      await post('/auth/reset-password', { token: tokenOf(pending.body.url), password: 'clave-nueva-2' }).expect(400);
      await admin.post(`/admin/users/${id}/password-link`).expect(403);
      const suspended = await admin.get('/admin/users').query({ q, status: 'SUSPENDED' }).expect(200);
      expect(suspended.body.total).toBe(1);

      await admin.patch(`/admin/users/${id}/status`).send({ status: 'ACTIVE' }).expect(204);
      await login().expect(200);

      // Ni a sí mismo ni a otro administrador; el estado debe ser válido.
      await admin.patch(`/admin/users/${adminMe.user.id}/status`).send({ status: 'SUSPENDED' }).expect(403);
      await admin.post(`/admin/users/${adminMe.user.id}/password-link`).expect(403);
      await admin.patch(`/admin/users/${id}/status`).send({ status: 'OTRO' }).expect(400);
      await admin.post('/admin/users/abc/password-link').expect(400);
      await admin.patch('/admin/users/999999999/status').send({ status: 'ACTIVE' }).expect(404);
    });

    it('contacto: el número solo con sesión, con límite diario; "Se necesita" solo con "Me interesa"', async () => {
      const server = app.getHttpServer();
      const db = app.get<Database>(DB);
      const author = await newUser();
      const authorMe = (await author.get('/auth/me').expect(200)).body.user as { id: number; phone: string };
      const worker = await newUser();
      const workerMe = (await worker.get('/auth/me').expect(200)).body.user as { id: number; phone: string };
      const ip = () => ({ 'X-Forwarded-For': nextIp() });
      // "Disponible" puede mostrar su WhatsApp.
      const { body: post } = await author
        .post('/me/posts')
        .send(hiring({ type: 'AVAILABLE', contactMode: 'WHATSAPP' }))
        .expect(201);
      expect(post.contactMode).toBe('WHATSAPP');

      // Ni el detalle ni el listado traen el celular.
      for (const path of [`/posts/${post.id}`, '/posts?pageSize=50']) {
        expect(JSON.stringify((await request(server).get(path).expect(200)).body)).not.toContain(authorMe.phone);
        expect(JSON.stringify((await worker.get(path).expect(200)).body)).not.toContain(authorMe.phone);
      }
      await request(server).post(`/posts/${post.id}/contact`).set(ip()).expect(401);
      const contact = await worker.post(`/posts/${post.id}/contact`).set(ip()).expect(200);
      expect(contact.body).toEqual({ whatsappPhone: authorMe.phone });
      expect(contact.headers['cache-control']).toBe('no-store');
      await worker.post(`/posts/${post.id}/contact`).set(ip()).expect(200); // repetir no cuenta dos veces
      await author.post(`/posts/${post.id}/contact`).set(ip()).expect(200); // el propio autor no cuenta
      expect((await author.get(`/posts/${post.id}`).expect(200)).body.stats.contacts).toBe(1);
      expect((await worker.get(`/posts/${post.id}`).expect(200)).body.stats).toBeNull();
      await worker.post(`/posts/${post.id}/interest`).set(ip()).send({}).expect(403);

      // "Se necesita": solo "Me interesa"; el autor decide a quién escribir.
      const { body: quiet } = await author.post('/me/posts').send(hiring()).expect(201);
      expect(quiet.contactMode).toBe('INTEREST');
      await author
        .post('/me/posts')
        .send(hiring({ contactMode: 'OTRO' }))
        .expect(400);
      await author
        .put('/auth/email')
        .set(ip())
        .send({ email: `autor${authorMe.id}@ejemplo.pe`, currentPassword: 'clave-segura' })
        .expect(200);
      const sent = () => mails.filter((m) => m.to === `autor${authorMe.id}@ejemplo.pe`);
      await worker.post(`/posts/${quiet.id}/contact`).set(ip()).expect(403);
      await request(server).post(`/posts/${quiet.id}/interest`).set(ip()).send({}).expect(401);
      await author.post(`/posts/${quiet.id}/interest`).set(ip()).send({}).expect(403);
      await worker
        .post(`/posts/${quiet.id}/interest`)
        .set(ip())
        .send({ message: 'x'.repeat(301) })
        .expect(400);
      await worker.post(`/posts/${quiet.id}/interest`).set(ip()).send({ message: 'Puedo desde el lunes' }).expect(204);
      await vi.waitFor(() => expect(sent()).toHaveLength(1));
      expect(JSON.stringify(sent())).not.toContain(workerMe.phone);
      expect((await worker.get(`/posts/${quiet.id}`).expect(200)).body.myInterest).toBe(true);

      await worker.get(`/me/posts/${quiet.id}/interests`).expect(404); // solo el autor
      const list = await author.get(`/me/posts/${quiet.id}/interests`).expect(200);
      expect(list.body).toMatchObject([{ user: { id: workerMe.id }, phone: workerMe.phone, message: 'Puedo desde el lunes', isNew: true }]);
      const stats = async () => (await author.get(`/posts/${quiet.id}`).expect(200)).body.stats;
      expect(await stats()).toEqual({ contacts: 0, interests: 1, newInterests: 1 });
      await worker.post(`/me/posts/${quiet.id}/interests/seen`).expect(404);
      // Campana del autor: una sola notificación por aviso que va sumando; al interesado no le llega nada.
      const worker2 = await newUser();
      const worker2Me = (await worker2.get('/auth/me').expect(200)).body.user as { id: number };
      await worker2.post(`/posts/${quiet.id}/interest`).set(ip()).send({}).expect(204);
      const bell = (await author.get('/me/notifications').expect(200)).body;
      expect(bell).toMatchObject({ unread: 1, items: [{ type: 'NEW_INTERESTS', post: { id: quiet.id }, count: 2, read: false }] });
      expect((await worker.get('/me/notifications/unread').expect(200)).body).toEqual({ unread: 0 });
      expect(sent()).toHaveLength(1);
      await author.post(`/me/posts/${quiet.id}/interests/seen`).expect(204);
      expect(await stats()).toEqual({ contacts: 0, interests: 2, newInterests: 0 });
      expect((await author.get('/me/notifications/unread').expect(200)).body).toEqual({ unread: 0 });

      // Retirar y volver a marcar no repite el correo.
      await worker.delete(`/posts/${quiet.id}/interest`).expect(204);
      expect(await stats()).toMatchObject({ interests: 1 });
      await worker.post(`/posts/${quiet.id}/interest`).set(ip()).send({}).expect(204);
      expect(await stats()).toMatchObject({ interests: 2 });
      expect(sent()).toHaveLength(1);

      // El autor le escribe a uno; al cubrir el aviso, solo al otro le llega "ya se cubrió" (una sola vez).
      await author.post(`/me/posts/${quiet.id}/interests/${worker2Me.id}/contacted`).expect(204);
      await author.post(`/me/posts/${quiet.id}/interests/${authorMe.id}/contacted`).expect(404);
      await worker.post(`/me/posts/${quiet.id}/interests/${worker2Me.id}/contacted`).expect(404);
      const contacted = (await author.get(`/me/posts/${quiet.id}/interests`).expect(200)).body as {
        user: { id: number };
        contacted: boolean;
      }[];
      expect(contacted.find((r) => r.user.id === worker2Me.id)?.contacted).toBe(true);
      expect(contacted.find((r) => r.user.id === workerMe.id)?.contacted).toBe(false);
      for (const status of ['CLOSED', 'ACTIVE', 'CLOSED']) {
        await author.patch(`/me/posts/${quiet.id}/status`).send({ status }).expect(200);
      }
      const filled = (await worker.get('/me/notifications').expect(200)).body;
      expect(filled).toMatchObject({
        unread: 1,
        items: [{ type: 'POST_FILLED', post: { id: quiet.id, title: quiet.title }, read: false }],
      });
      expect(filled.items).toHaveLength(1);
      expect((await worker2.get('/me/notifications/unread').expect(200)).body).toEqual({ unread: 0 });
      await worker.post('/me/notifications/read').expect(204);
      // Leerla no cambia su fecha (la lista se ordena por la última novedad).
      expect((await worker.get('/me/notifications').expect(200)).body).toMatchObject({
        unread: 0,
        items: [{ read: true, updatedAt: filled.items[0].updatedAt }],
      });
      await request(server).get('/me/notifications').expect(401);

      // Máximo diario: el contacto número 31 se rechaza; a quien ya contactó, sí puede volver a escribirle.
      const fake = await db
        .insert(users)
        .values(
          Array.from({ length: 29 }, (_, i) => {
            const phone = `+5190${String(workerMe.id).padStart(5, '0').slice(-5)}${String(i).padStart(2, '0')}`;
            createdPhones.push(phone);
            return { phone, passwordHash: 'x', firstName: 'Ana', lastName: 'Quispe', lastLoginAt: new Date() };
          }),
        )
        .returning({ id: users.id });
      const reach = (id: number) => worker.post(`/profiles/${id}/contact`).set(ip());
      for (const { id } of fake) await reach(id).expect(200);
      const last = await newUser();
      await reach((await last.get('/auth/me').expect(200)).body.user.id).expect(429);
      await worker.post(`/posts/${post.id}/contact`).set(ip()).expect(200);

      await author.patch(`/me/posts/${post.id}/status`).send({ status: 'PAUSED' }).expect(200);
      await worker.post(`/posts/${post.id}/contact`).set(ip()).expect(404);
    });

    it('roles: asignar, permisos del moderador y registro asistido', async () => {
      const server = app.getHttpServer();
      const db = app.get<Database>(DB);
      const idOf = async (a: Awaited<ReturnType<typeof newUser>>) =>
        (await a.get('/auth/me').expect(200)).body.user as { id: number; phone: string };
      const [admin, mod, user] = [await newUser(), await newUser(), await newUser()];
      const [adminMe, modMe, userMe] = [await idOf(admin), await idOf(mod), await idOf(user)];
      await db
        .update(users)
        .set({ role: 'ADMIN' })
        .where(inArray(users.id, [adminMe.id]));
      const setRole = (as: typeof admin, id: number, role: string, currentPassword = 'clave-segura') =>
        as.patch(`/admin/users/${id}/role`).set('X-Forwarded-For', nextIp()).send({ role, currentPassword });
      const roleOf = async (id: number) =>
        (
          await db
            .select()
            .from(users)
            .where(inArray(users.id, [id]))
        )[0].role;

      await setRole(user, userMe.id, 'ADMIN').expect(404);
      const wrong = await setRole(admin, modMe.id, 'MODERATOR', 'otra-clave').expect(400);
      expect(JSON.stringify(wrong.body)).toContain('currentPassword');
      await setRole(admin, modMe.id, 'JEFE').expect(400);
      await setRole(admin, adminMe.id, 'USER').expect(403);
      await setRole(admin, modMe.id, 'MODERATOR').expect(204);
      await mod.get('/auth/me').expect(401); // se cierran sus sesiones
      await mod
        .post('/auth/login')
        .set('X-Forwarded-For', nextIp())
        .send({ identifier: modMe.phone, password: 'clave-segura' })
        .expect(200);

      // El moderador: ve usuarios y avisos, suspende usuarios normales; nada más.
      const team = await mod.get('/admin/users').query({ role: 'MODERATOR', q: modMe.phone }).expect(200);
      expect(team.body.items).toMatchObject([{ id: modMe.id, role: 'MODERATOR' }]);
      const { body: ownPost } = await mod.post('/me/posts').send(hiring()).expect(201);
      const { body: otherPost } = await user.post('/me/posts').send(hiring()).expect(201);
      await mod.patch(`/admin/posts/${otherPost.id}/status`).send({ status: 'HIDDEN' }).expect(200);
      await mod.patch(`/admin/posts/${otherPost.id}/status`).send({ status: 'ACTIVE' }).expect(200);
      await mod.patch(`/admin/posts/${ownPost.id}/status`).send({ status: 'ACTIVE' }).expect(403);
      await mod.post(`/admin/users/${userMe.id}/password-link`).expect(404);
      await setRole(mod, userMe.id, 'ADMIN').expect(404);
      await mod.post('/admin/users').send({ firstName: 'Ana', lastName: 'Quispe', phone: testPhone() }).expect(404);
      await mod.patch(`/admin/users/${adminMe.id}/status`).send({ status: 'SUSPENDED' }).expect(403);
      await mod.patch(`/admin/users/${modMe.id}/status`).send({ status: 'SUSPENDED' }).expect(403);
      await mod.patch(`/admin/users/${userMe.id}/status`).send({ status: 'SUSPENDED' }).expect(204);
      await setRole(admin, userMe.id, 'MODERATOR').expect(403); // suspendida
      await mod.patch(`/admin/users/${userMe.id}/status`).send({ status: 'ACTIVE' }).expect(204);

      // Dos administradores que se quitan el rol a la vez: siempre queda uno.
      await setRole(admin, modMe.id, 'ADMIN').expect(204);
      await mod
        .post('/auth/login')
        .set('X-Forwarded-For', nextIp())
        .send({ identifier: modMe.phone, password: 'clave-segura' })
        .expect(200);
      await Promise.all([setRole(admin, modMe.id, 'USER'), setRole(mod, adminMe.id, 'USER')]);
      expect([await roleOf(adminMe.id), await roleOf(modMe.id)].sort()).toEqual(['ADMIN', 'USER']);

      // Registro asistido: sin contraseña conocida; el perfil se publica cuando ingresa.
      const boss = await newUser();
      const bossMe = await idOf(boss);
      await db
        .update(users)
        .set({ role: 'ADMIN' })
        .where(inArray(users.id, [bossMe.id]));
      ipCounter++;
      const phone = testPhone();
      createdPhones.push(`+51${phone}`);
      const body = { firstName: 'Ana', lastName: 'Quispe', phone, role: 'ADMIN' };
      await boss
        .post('/admin/users')
        .send({ ...body, phone: '123' })
        .expect(400);
      const created = await boss.post('/admin/users').send(body).expect(201);
      expect(created.headers['cache-control']).toBe('no-store');
      expect(await roleOf(created.body.user.id)).toBe('USER');
      const dup = await boss.post('/admin/users').send(body).expect(409);
      expect(JSON.stringify(dup.body)).toContain('phone: ');
      await request(server).get(`/profiles/${created.body.user.id}`).expect(404);
      const token = /#token=([\w-]+)$/.exec(created.body.link.url as string)![1];
      await request(server)
        .post('/auth/reset-password')
        .set('X-Forwarded-For', nextIp())
        .send({ token, password: 'mi-clave-propia' })
        .expect(204);
      await request(server)
        .post('/auth/login')
        .set('X-Forwarded-For', nextIp())
        .send({ identifier: phone, password: 'mi-clave-propia' })
        .expect(200);
      await request(server).get(`/profiles/${created.body.user.id}`).expect(200);
    });

    it('moderación: solo el equipo; un aviso dado de baja desaparece y el autor no lo puede reactivar', async () => {
      const author = await newUser();
      const admin = await newUser();
      const { body: adminMe } = await admin.get('/auth/me').expect(200);
      await app
        .get<Database>(DB)
        .update(users)
        .set({ role: 'ADMIN' })
        .where(inArray(users.id, [adminMe.user.id]));

      const { body: post } = await author
        .post('/me/posts')
        .send(hiring({ type: 'AVAILABLE', workersNeeded: 5 }))
        .expect(201);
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
