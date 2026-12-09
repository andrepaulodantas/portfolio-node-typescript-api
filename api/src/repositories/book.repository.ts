import type { Prisma, PrismaClient } from '@prisma/client';

export interface BookListParams {
  q?: string;
  page: number;
  pageSize: number;
}

export class BookRepository {
  constructor(private readonly db: PrismaClient) {}

  private where(q?: string): Prisma.BookWhereInput {
    if (!q) return {};
    return {
      OR: [
        { title: { contains: q } },
        { author: { contains: q } },
        { isbn: { contains: q } },
        { category: { contains: q } },
      ],
    };
  }

  async search(params: BookListParams) {
    const where = this.where(params.q);
    const [total, items] = await this.db.$transaction([
      this.db.book.count({ where }),
      this.db.book.findMany({
        where,
        orderBy: [{ title: 'asc' }],
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
    ]);
    return { items, total };
  }

  findById(id: string) {
    return this.db.book.findUnique({ where: { id } });
  }

  findByIsbn(isbn: string) {
    return this.db.book.findUnique({ where: { isbn } });
  }

  create(data: Prisma.BookCreateInput) {
    return this.db.book.create({ data });
  }

  update(id: string, data: Prisma.BookUpdateInput) {
    return this.db.book.update({ where: { id }, data });
  }

  delete(id: string) {
    return this.db.book.delete({ where: { id } });
  }

  countActiveLoans(bookId: string) {
    return this.db.loan.count({ where: { bookId, status: 'active' } });
  }
}
