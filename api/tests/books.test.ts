import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, createLibrarian, registerMember, sampleBook } from './helpers';

describe('books', () => {
  it('lets a librarian create, update, list and delete a book', async () => {
    const librarian = await createLibrarian();
    const token = librarian.body.token as string;

    const created = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${token}`)
      .send(sampleBook);
    expect(created.status).toBe(201);
    expect(created.body.availableCopies).toBe(2);
    expect(created.body.isbn).toBe('9788535911664');

    const listed = await request(app).get('/api/books').query({ q: 'Casmurro' });
    expect(listed.status).toBe(200);
    expect(listed.body.data).toHaveLength(1);
    expect(listed.body.meta.total).toBe(1);

    const updated = await request(app)
      .patch(`/api/books/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ totalCopies: 4, category: 'Romance' });
    expect(updated.status).toBe(200);
    expect(updated.body.totalCopies).toBe(4);
    expect(updated.body.availableCopies).toBe(4);
    expect(updated.body.category).toBe('Romance');

    const removed = await request(app)
      .delete(`/api/books/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(removed.status).toBe(204);

    const missing = await request(app).get(`/api/books/${created.body.id}`);
    expect(missing.status).toBe(404);
  });

  it('blocks members from changing the catalog and rejects a duplicate ISBN', async () => {
    const librarian = await createLibrarian();
    const member = await registerMember();

    const forbidden = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${member.body.token}`)
      .send(sampleBook);
    expect(forbidden.status).toBe(403);

    await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${librarian.body.token}`)
      .send(sampleBook);
    const duplicate = await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${librarian.body.token}`)
      .send({ ...sampleBook, title: 'Outro título', isbn: '978-8535911664' });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('ISBN_IN_USE');
  });

  it('accepts an ISBN with hyphens and paginates', async () => {
    const librarian = await createLibrarian();
    const token = librarian.body.token as string;

    await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...sampleBook, isbn: '978-85-359-1166-4' });
    await request(app)
      .post('/api/books')
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...sampleBook,
        title: 'Grande Sertão: Veredas',
        author: 'Guimarães Rosa',
        isbn: '9788520927467',
      });

    const page = await request(app).get('/api/books').query({ page: 1, pageSize: 1 });
    expect(page.status).toBe(200);
    expect(page.body.data).toHaveLength(1);
    expect(page.body.meta.total).toBe(2);
    expect(page.body.meta.totalPages).toBe(2);
  });
});
