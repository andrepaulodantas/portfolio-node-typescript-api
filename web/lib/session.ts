import { ApiError } from './api';

export function sessionExpired(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
