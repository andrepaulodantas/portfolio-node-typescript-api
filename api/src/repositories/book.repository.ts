import { Prisma, type PrismaClient } from '@prisma/client';

export interface BookListParams {
  q?: string;
  page: number;
  pageSize: number;
}

export class BookRepository {
  constructor(private readonly db: PrismaClient) {}

  private where(q?: string): Prisma.BookWhereInput {
    if (!q) return {};
    const isbnQuery = q.replace(/[-\s]/g, '').toUpperCase();
    const matches: Prisma.BookWhereInput[] = [
      { title: { contains: q } },
      { author: { contains: q } },
      { category: { contains: q } },
    ];
    if (isbnQuery.length > 0) {
      matches.push({ isbn: { contains: isbnQuery } });
    }
    return { OR: matches };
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

  async deleteReleased(id: string): Promise<'missing' | 'active' | 'deleted'> {
    try {
      return await this.db.$transaction(async (tx) => {
        const book = await tx.book.findUnique({ where: { id } });
        if (!book) return 'missing';
        const active = await tx.loan.count({ where: { bookId: id, status: 'active' } });
        if (active > 0) return 'active';
        await tx.loan.deleteMany({ where: { bookId: id } });
        await tx.book.delete({ where: { id } });
        return 'deleted';
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        return 'active';
      }
      throw error;
    }
  }

  countActiveLoans(bookId: string) {
    return this.db.loan.count({ where: { bookId, status: 'active' } });
  }
}
