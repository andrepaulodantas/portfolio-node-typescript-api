import request from 'supertest';
import { createApp } from '../src/app';
import { hashPassword } from '../src/lib/password';
import { prisma } from '../src/lib/prisma';

export const app = createApp();

export async function registerMember(
  overrides: Partial<{ name: string; email: string; password: string }> = {},
) {
  return request(app)
    .post('/api/auth/register')
    .send({
      name: 'Leitor Exemplo',
      email: 'leitor@example.com',
      password: 'senha-segura',
      ...overrides,
    });
}

export async function createLibrarian(email = 'helena@example.com') {
  const passwordHash = await hashPassword('senha-segura');
  await prisma.user.create({
    data: {
      name: 'Helena Martins',
      email,
      passwordHash,
      role: 'librarian',
    },
  });
  return request(app).post('/api/auth/login').send({
    email,
    password: 'senha-segura',
  });
}

export const sampleBook = {
  title: 'Dom Casmurro',
  author: 'Machado de Assis',
  isbn: '9788535911664',
  publishedYear: 1899,
  category: 'Literatura',
  totalCopies: 2,
};
