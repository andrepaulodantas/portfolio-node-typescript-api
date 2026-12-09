import type { AuthResponse, BookList, Loan, LoanList, Stats, User } from './types';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function apiBaseUrl() {
  const configured = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
  return configured || 'http://localhost:3001';
}

export async function api<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, { ...init, headers });
  } catch {
    throw new ApiError('Não foi possível falar com a API. Confira se ela está no ar.', 0);
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const data = text ? (JSON.parse(text) as { error?: { message?: string; code?: string } }) : null;
  if (!response.ok) {
    throw new ApiError(data?.error?.message ?? 'Falha na requisição', response.status, data?.error?.code);
  }
  return data as T;
}

export const AcervoApi = {
  books: (params: URLSearchParams) => api<BookList>(`/api/books?${params.toString()}`),
  stats: () => api<Stats>('/api/stats'),
  me: (token: string) => api<{ user: User }>('/api/auth/me', {}, token),
  login: (email: string, password: string) =>
    api<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name: string, email: string, password: string) =>
    api<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),
  loans: (token: string) => api<LoanList>('/api/loans?status=active&pageSize=20', {}, token),
  borrow: (token: string, bookId: string) =>
    api<Loan>('/api/loans', { method: 'POST', body: JSON.stringify({ bookId }) }, token),
  returnLoan: (token: string, loanId: string, asLibrarian = false) =>
    api<Loan>(
      `/api/loans/${loanId}/return`,
      {
        method: 'POST',
        body: JSON.stringify(asLibrarian ? { asLibrarian: true } : {}),
      },
      token,
    ),
  createBook: (
    token: string,
    book: {
      title: string;
      author: string;
      isbn: string;
      publishedYear: number;
      category: string;
      totalCopies: number;
    },
  ) => api('/api/books', { method: 'POST', body: JSON.stringify(book) }, token),
};
