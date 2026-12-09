import { describe, expect, it } from 'vitest';
import { ApiError } from './api';
import { sessionExpired } from './session';

describe('sessionExpired', () => {
  it('clears the session only on 401', () => {
    expect(sessionExpired(new ApiError('Token inválido', 401, 'UNAUTHORIZED'))).toBe(true);
    expect(sessionExpired(new ApiError('Erro interno', 500, 'INTERNAL_ERROR'))).toBe(false);
    expect(sessionExpired(new ApiError('API fora do ar', 0))).toBe(false);
    expect(sessionExpired(new Error('falha de rede'))).toBe(false);
  });
});
