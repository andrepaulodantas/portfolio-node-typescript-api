import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, createLibrarian, registerMember, sampleBook } from './helpers';

describe('meta', () => {
  it('reports health and counts', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.service).toBe('acervo-api');
    expect(health.headers['x-request-id']).toBeTruthy();

    const librarian = await createLibrarian();
    await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${librarian.body.token}`)
      .send(sampleBook);
    const member = await registerMember();
    const books = await request(app).get('/api/books');
    await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${member.body.token}`)
      .send({ bookId: books.body.data[0].id });

    const stats = await request(app).get('/api/stats');
    expect(stats.body).toEqual({
      books: 1,
      copies: 2,
      availableCopies: 1,
      activeLoans: 1,
    });
  });

  it('serves the OpenAPI document and Swagger UI', async () => {
    const spec = await request(app).get('/openapi.json');
    expect(spec.status).toBe(200);
    expect(spec.body.info.title).toBe('Acervo API');
    expect(spec.body.paths['/api/loans']).toBeTruthy();

    const docs = await request(app).get('/docs/');
    expect(docs.status).toBe(200);
    expect(docs.text).toContain('swagger-ui');

    const root = await request(app).get('/');
    expect(root.body.docs).toBe('/docs');
  });

  it('returns JSON for an unknown route and for invalid JSON', async () => {
    const missing = await request(app).get('/api/nao-existe');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');

    const invalid = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('INVALID_JSON');
  });
});
