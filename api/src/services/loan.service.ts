import type { Prisma } from '@prisma/client';
import { AppError } from '../lib/errors';
import type { AuthUser } from '../lib/jwt';
import {
  loanInclude,
  type LoanRepository,
} from '../repositories/loan.repository';
import type { ListLoansQuery } from '../schemas/loan.schema';

const LOAN_DAYS = 14;

type LoanRecord = Prisma.LoanGetPayload<{ include: typeof loanInclude }>;

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function presentLoan(loan: LoanRecord) {
  return {
    id: loan.id,
    status: loan.status,
    borrowedAt: loan.borrowedAt,
    dueAt: loan.dueAt,
    returnedAt: loan.returnedAt,
    isOverdue: loan.status === 'active' && loan.dueAt.getTime() < Date.now(),
    book: loan.book,
    user: loan.user,
  };
}

function pageMeta(total: number, page: number, pageSize: number) {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export class LoanService {
  constructor(private readonly loans: LoanRepository) {}

  async list(actor: AuthUser, query: ListLoansQuery) {
    const where: Prisma.LoanWhereInput = {};
    if (query.status) where.status = query.status;
    if (actor.role === 'librarian') {
      if (query.userId) where.userId = query.userId;
    } else {
      where.userId = actor.id;
    }
    const { items, total } = await this.loans.search(where, query.page, query.pageSize);
    return {
      data: items.map(presentLoan),
      meta: pageMeta(total, query.page, query.pageSize),
    };
  }

  async borrow(actor: AuthUser, bookId: string) {
    const dueAt = addDays(new Date(), LOAN_DAYS);
    const loan = await this.loans.transaction(async (tx) => {
      const book = await tx.book.findUnique({ where: { id: bookId } });
      if (!book) throw new AppError(404, 'NOT_FOUND', 'Livro não encontrado');

      const active = await tx.loan.findFirst({
        where: { userId: actor.id, bookId, status: 'active' },
      });
      if (active) {
        throw new AppError(409, 'ALREADY_BORROWED', 'Você já tem um empréstimo ativo deste livro');
      }

      const updated = await tx.book.updateMany({
        where: { id: bookId, availableCopies: { gt: 0 } },
        data: { availableCopies: { decrement: 1 } },
      });
      if (updated.count !== 1) {
        throw new AppError(409, 'UNAVAILABLE', 'Não há exemplares disponíveis');
      }

      return tx.loan.create({
        data: { userId: actor.id, bookId, dueAt, status: 'active' },
        include: loanInclude,
      });
    });
    return presentLoan(loan);
  }

  async returnLoan(actor: AuthUser, loanId: string, asLibrarian = false) {
    const loan = await this.loans.transaction(async (tx) => {
      const current = await tx.loan.findUnique({ where: { id: loanId } });
      if (!current) throw new AppError(404, 'NOT_FOUND', 'Empréstimo não encontrado');
      const ownsLoan = current.userId === actor.id;
      const explicitLibrarianReturn = actor.role === 'librarian' && asLibrarian;
      if (!ownsLoan && !explicitLibrarianReturn) {
        throw new AppError(403, 'FORBIDDEN', 'Você não pode devolver este empréstimo');
      }
      if (current.status !== 'active') {
        throw new AppError(409, 'ALREADY_RETURNED', 'Este empréstimo já foi encerrado');
      }

      await tx.book.update({
        where: { id: current.bookId },
        data: { availableCopies: { increment: 1 } },
      });
      return tx.loan.update({
        where: { id: loanId },
        data: { status: 'returned', returnedAt: new Date() },
        include: loanInclude,
      });
    });
    return presentLoan(loan);
  }
}
