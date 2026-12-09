import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { prisma } from '../src/lib/prisma';
import { app, createLibrarian, registerMember, sampleBook } from './helpers';

async function createBook(token: string, copies = 1) {
  const response = await request(app)
    .post('/api/books')
    .set('Authorization', `Bearer ${token}`)
    .send({ ...sampleBook, totalCopies: copies });
  expect(response.status).toBe(201);
  return response.body as { id: string; availableCopies: number };
}

describe('loans', () => {
  it('borrows a copy, hides it from other readers, and returns it', async () => {
    const librarian = await createLibrarian();
    const member = await registerMember();
    const other = await registerMember({
      name: 'Outro Leitor',
      email: 'outro@example.com',
    });
    const book = await createBook(librarian.body.token as string, 1);

    const borrowed = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${member.body.token}`)
      .send({ bookId: book.id });
    expect(borrowed.status).toBe(201);
    expect(borrowed.body.status).toBe('active');
    expect(borrowed.body.book.title).toBe(sampleBook.title);
    expect(borrowed.body.isOverdue).toBe(false);

    const again = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${member.body.token}`)
      .send({ bookId: book.id });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('ALREADY_BORROWED');

    const soldOut = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${other.body.token}`)
      .send({ bookId: book.id });
    expect(soldOut.status).toBe(409);
    expect(soldOut.body.error.code).toBe('UNAVAILABLE');

    const own = await request(app)
      .get('/api/loans')
      .set('Authorization', `Bearer ${member.body.token}`);
    expect(own.body.data).toHaveLength(1);

    const foreign = await request(app)
      .get('/api/loans')
      .set('Authorization', `Bearer ${other.body.token}`);
    expect(foreign.body.data).toHaveLength(0);

    const librarianView = await request(app)
      .get('/api/loans')
      .set('Authorization', `Bearer ${librarian.body.token}`);
    expect(librarianView.body.data).toHaveLength(1);

    const blocked = await request(app)
      .delete(`/api/books/${book.id}`)
      .set('Authorization', `Bearer ${librarian.body.token}`);
    expect(blocked.status).toBe(409);

    const forbiddenReturn = await request(app)
      .post(`/api/loans/${borrowed.body.id}/return`)
      .set('Authorization', `Bearer ${other.body.token}`);
    expect(forbiddenReturn.status).toBe(403);

    const returned = await request(app)
      .post(`/api/loans/${borrowed.body.id}/return`)
      .set('Authorization', `Bearer ${member.body.token}`);
    expect(returned.status).toBe(200);
    expect(returned.body.status).toBe('returned');

    const detail = await request(app).get(`/api/books/${book.id}`);
    expect(detail.body.availableCopies).toBe(1);

    const twice = await request(app)
      .post(`/api/loans/${borrowed.body.id}/return`)
      .set('Authorization', `Bearer ${member.body.token}`);
    expect(twice.status).toBe(409);
  });

  it('marks a past due date as overdue', async () => {
    const librarian = await createLibrarian();
    const member = await registerMember();
    const book = await createBook(librarian.body.token as string, 1);
    const borrowed = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${member.body.token}`)
      .send({ bookId: book.id });

    await prisma.loan.update({
      where: { id: borrowed.body.id as string },
      data: { dueAt: new Date('2020-01-01T00:00:00.000Z') },
    });

    const loans = await request(app)
      .get('/api/loans')
      .query({ status: 'active' })
      .set('Authorization', `Bearer ${member.body.token}`);
    expect(loans.body.data[0].isOverdue).toBe(true);
  });

  it('returns another reader loan only when a librarian asks explicitly', async () => {
    const librarian = await createLibrarian();
    const member = await registerMember();
    const other = await registerMember({
      name: 'Outro Leitor',
      email: 'outro@example.com',
    });
    const book = await createBook(librarian.body.token as string, 2);
    const borrowed = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${member.body.token}`)
      .send({ bookId: book.id });
    expect(borrowed.status).toBe(201);

    const silentLibrarian = await request(app)
      .post(`/api/loans/${borrowed.body.id}/return`)
      .set('Authorization', `Bearer ${librarian.body.token}`);
    expect(silentLibrarian.status).toBe(403);

    const flaggedMember = await request(app)
      .post(`/api/loans/${borrowed.body.id}/return`)
      .set('Authorization', `Bearer ${other.body.token}`)
      .send({ asLibrarian: true });
    expect(flaggedMember.status).toBe(403);

    const explicit = await request(app)
      .post(`/api/loans/${borrowed.body.id}/return`)
      .set('Authorization', `Bearer ${librarian.body.token}`)
      .send({ asLibrarian: true });
    expect(explicit.status).toBe(200);
    expect(explicit.body.status).toBe('returned');
    expect(explicit.body.user.email).toBe('leitor@example.com');
  });

  it('requires a token', async () => {
    const response = await request(app).get('/api/loans');
    expect(response.status).toBe(401);
  });
});
