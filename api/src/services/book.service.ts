import { Prisma } from '@prisma/client';
import { AppError } from '../lib/errors';
import type { BookRepository } from '../repositories/book.repository';
import type { CreateBookInput, ListBooksQuery, UpdateBookInput } from '../schemas/book.schema';

function pageMeta(total: number, page: number, pageSize: number) {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export class BookService {
  constructor(private readonly books: BookRepository) {}

  async list(query: ListBooksQuery) {
    const { items, total } = await this.books.search({
      q: query.q,
      page: query.page,
      pageSize: query.pageSize,
    });
    return { data: items, meta: pageMeta(total, query.page, query.pageSize) };
  }

  async get(id: string) {
    const book = await this.books.findById(id);
    if (!book) throw new AppError(404, 'NOT_FOUND', 'Livro não encontrado');
    return book;
  }

  async create(input: CreateBookInput) {
    const existing = await this.books.findByIsbn(input.isbn);
    if (existing) throw new AppError(409, 'ISBN_IN_USE', 'Já existe um livro com este ISBN');
    try {
      return await this.books.create({
        title: input.title,
        author: input.author,
        isbn: input.isbn,
        publishedYear: input.publishedYear,
        category: input.category,
        totalCopies: input.totalCopies,
        availableCopies: input.totalCopies,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppError(409, 'ISBN_IN_USE', 'Já existe um livro com este ISBN');
      }
      throw error;
    }
  }

  async update(id: string, input: UpdateBookInput) {
    const book = await this.books.findById(id);
    if (!book) throw new AppError(404, 'NOT_FOUND', 'Livro não encontrado');

    if (input.isbn && input.isbn !== book.isbn) {
      const existing = await this.books.findByIsbn(input.isbn);
      if (existing) throw new AppError(409, 'ISBN_IN_USE', 'Já existe um livro com este ISBN');
    }

    const onLoan = await this.books.countActiveLoans(id);
    let totalCopies = book.totalCopies;
    let availableCopies = book.availableCopies;
    if (input.totalCopies !== undefined) {
      if (input.totalCopies < onLoan) {
        throw new AppError(
          409,
          'COPIES_IN_USE',
          'Há mais exemplares emprestados do que o novo total',
        );
      }
      totalCopies = input.totalCopies;
      availableCopies = input.totalCopies - onLoan;
    }

    try {
      return await this.books.update(id, {
        title: input.title ?? book.title,
        author: input.author ?? book.author,
        isbn: input.isbn ?? book.isbn,
        publishedYear: input.publishedYear ?? book.publishedYear,
        category: input.category ?? book.category,
        totalCopies,
        availableCopies,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppError(409, 'ISBN_IN_USE', 'Já existe um livro com este ISBN');
      }
      throw error;
    }
  }

  async remove(id: string) {
    const book = await this.books.findById(id);
    if (!book) throw new AppError(404, 'NOT_FOUND', 'Livro não encontrado');
    const onLoan = await this.books.countActiveLoans(id);
    if (onLoan > 0) {
      throw new AppError(409, 'COPIES_IN_USE', 'Este livro possui empréstimos ativos');
    }
    await this.books.delete(id);
  }
}
