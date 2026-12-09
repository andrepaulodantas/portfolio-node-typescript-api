export interface User {
  id: string;
  name: string;
  email: string;
  role: 'member' | 'librarian';
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  publishedYear: number;
  category: string;
  totalCopies: number;
  availableCopies: number;
}

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface BookList {
  data: Book[];
  meta: PageMeta;
}

export interface Loan {
  id: string;
  status: 'active' | 'returned';
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  isOverdue: boolean;
  book: { id: string; title: string; author: string; isbn: string };
  user: { id: string; name: string; email: string };
}

export interface LoanList {
  data: Loan[];
  meta: PageMeta;
}

export interface Stats {
  books: number;
  copies: number;
  availableCopies: number;
  activeLoans: number;
}

export interface AuthResponse {
  token: string;
  user: User;
}
