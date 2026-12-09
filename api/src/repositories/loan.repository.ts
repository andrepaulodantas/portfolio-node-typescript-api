import type { Prisma, PrismaClient } from '@prisma/client';

export const loanInclude = {
  book: { select: { id: true, title: true, author: true, isbn: true } },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.LoanInclude;

export class LoanRepository {
  constructor(private readonly db: PrismaClient) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.db.$transaction(fn);
  }

  async search(where: Prisma.LoanWhereInput, page: number, pageSize: number) {
    const [total, items] = await this.db.$transaction([
      this.db.loan.count({ where }),
      this.db.loan.findMany({
        where,
        include: loanInclude,
        orderBy: [{ borrowedAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { items, total };
  }
}
