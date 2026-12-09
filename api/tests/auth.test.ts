import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, registerMember } from './helpers';

describe('auth', () => {
  it('registers a member and returns a token without the password hash', async () => {
    const response = await registerMember();

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: 'Leitor Exemplo',
      email: 'leitor@example.com',
      role: 'member',
    });
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(typeof response.body.token).toBe('string');
  });

  it('rejects a short password', async () => {
    const response = await registerMember({ password: 'curta' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a duplicate email', async () => {
    await registerMember();
    const response = await registerMember({ name: 'Outra Pessoa' });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_IN_USE');
  });

  it('logs in and reads the profile', async () => {
    await registerMember();
    const login = await request(app).post('/api/auth/login').send({
      email: 'leitor@example.com',
      password: 'senha-segura',
    });
    expect(login.status).toBe(200);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('leitor@example.com');
  });

  it('rejects a wrong password and a missing token', async () => {
    await registerMember();
    const login = await request(app).post('/api/auth/login').send({
      email: 'leitor@example.com',
      password: 'senha-errada',
    });
    expect(login.status).toBe(401);
    expect(login.body.error.code).toBe('UNAUTHORIZED');

    const me = await request(app).get('/api/auth/me');
    expect(me.status).toBe(401);
  });
});
