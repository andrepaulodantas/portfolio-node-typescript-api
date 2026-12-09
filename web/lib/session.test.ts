import { describe, expect, it } from 'vitest';
import { ApiError } from './api';
import { readSession, sessionExpired } from './session';
import type { Loan, User } from './types';

const reader: User = {
  id: 'user-1',
  name: 'Ana',
  email: 'ana@example.com',
  role: 'member',
};

const loan: Loan = {
  id: 'loan-1',
  status: 'active',
  borrowedAt: '2026-01-01T00:00:00.000Z',
  dueAt: '2026-01-15T00:00:00.000Z',
  returnedAt: null,
  isOverdue: false,
  book: { id: 'book-1', title: 'Dom Casmurro', author: 'Machado', isbn: '9788535911664' },
  user: { id: reader.id, name: reader.name, email: reader.email },
};

describe('sessionExpired', () => {
  it('clears the session only on 401', () => {
    expect(sessionExpired(new ApiError('Token inválido', 401, 'UNAUTHORIZED'))).toBe(true);
    expect(sessionExpired(new ApiError('Erro interno', 500, 'INTERNAL_ERROR'))).toBe(false);
    expect(sessionExpired(new ApiError('API fora do ar', 0))).toBe(false);
    expect(sessionExpired(new Error('falha de rede'))).toBe(false);
  });
});

describe('readSession', () => {
  it('keeps the profile when the loan list fails', () => {
    const next = readSession(
      { ok: true, value: { user: reader } },
      { ok: false, error: new ApiError('Erro interno', 500, 'INTERNAL_ERROR') },
    );
    expect(next.signOut).toBe(false);
    expect(next.user).toEqual(reader);
    expect(next.loans).toBeUndefined();
    expect(next.error).toBe('Erro interno');
  });

  it('keeps the profile when the loan request never reaches the API', () => {
    const next = readSession(
      { ok: true, value: { user: reader } },
      { ok: false, error: new ApiError('Não foi possível falar com a API. Confira se ela está no ar.', 0) },
    );
    expect(next.signOut).toBe(false);
    expect(next.user?.email).toBe('ana@example.com');
    expect(next.loans).toBeUndefined();
  });

  it('stores both results when both requests succeed', () => {
    const next = readSession(
      { ok: true, value: { user: reader } },
      { ok: true, value: { data: [loan] } },
    );
    expect(next).toEqual({ signOut: false, user: reader, loans: [loan] });
  });

  it('signs out when either request returns 401', () => {
    expect(
      readSession(
        { ok: false, error: new ApiError('Token inválido', 401, 'UNAUTHORIZED') },
        { ok: true, value: { data: [loan] } },
      ).signOut,
    ).toBe(true);
    expect(
      readSession(
        { ok: true, value: { user: reader } },
        { ok: false, error: new ApiError('Token inválido', 401, 'UNAUTHORIZED') },
      ).signOut,
    ).toBe(true);
  });
});
