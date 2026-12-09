import type { PrismaClient } from '@prisma/client';

export class StatsService {
  constructor(private readonly db: PrismaClient) {}

  async summary() {
    const [books, copies, activeLoans] = await Promise.all([
      this.db.book.count(),
      this.db.book.aggregate({
        _sum: { totalCopies: true, availableCopies: true },
      }),
      this.db.loan.count({ where: { status: 'active' } }),
    ]);
    return {
      books,
      copies: copies._sum.totalCopies ?? 0,
      availableCopies: copies._sum.availableCopies ?? 0,
      activeLoans,
    };
  }

  async health() {
    await this.db.$queryRaw`SELECT 1`;
    return {
      status: 'ok' as const,
      service: 'acervo-api',
      time: new Date().toISOString(),
    };
  }
}
