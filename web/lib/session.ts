import { ApiError } from './api';
import type { Loan, User } from './types';

export function sessionExpired(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export interface Loaded<T> {
  ok: true;
  value: T;
}

export interface Failed {
  ok: false;
  error: unknown;
}

export interface SessionRead {
  signOut: boolean;
  user?: User;
  loans?: Loan[];
  error?: string;
}

function failureMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function readSession(
  profile: Loaded<{ user: User }> | Failed,
  loanList: Loaded<{ data: Loan[] }> | Failed,
): SessionRead {
  const profileExpired = !profile.ok && sessionExpired(profile.error);
  const loansExpired = !loanList.ok && sessionExpired(loanList.error);
  if (profileExpired || loansExpired) {
    return { signOut: true };
  }

  const next: SessionRead = { signOut: false };
  if (profile.ok) next.user = profile.value.user;
  if (loanList.ok) next.loans = loanList.value.data;

  if (!profile.ok) {
    next.error = failureMessage(profile.error, 'Não foi possível atualizar a sessão');
  } else if (!loanList.ok) {
    next.error = failureMessage(loanList.error, 'Não foi possível carregar os empréstimos');
  }
  return next;
}
