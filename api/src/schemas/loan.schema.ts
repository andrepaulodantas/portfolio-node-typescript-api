import { z } from 'zod';
import { queryNumber, queryString } from './common';

export const createLoanSchema = z.object({
  body: z.object({
    bookId: z.string().trim().min(1),
  }),
});

export const loanIdSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
});

export const returnLoanSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z
    .object({
      asLibrarian: z.boolean().optional(),
    })
    .optional()
    .default({}),
});

export const listLoansSchema = z.object({
  query: z.object({
    status: z.preprocess((value) => {
      const raw = Array.isArray(value) ? value[0] : value;
      if (typeof raw !== 'string' || raw.trim() === '') return undefined;
      return raw;
    }, z.enum(['active', 'returned']).optional()),
    userId: queryString(80),
    page: queryNumber(1, 10_000),
    pageSize: queryNumber(20, 50),
  }),
});

export type CreateLoanInput = z.infer<typeof createLoanSchema>['body'];
export type ListLoansQuery = z.infer<typeof listLoansSchema>['query'];
