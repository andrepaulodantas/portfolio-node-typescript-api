import { z } from 'zod';
import { isbnSchema, queryNumber, queryString } from './common';

const bookFields = {
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().min(1).max(160),
  isbn: isbnSchema,
  publishedYear: z.coerce.number().int().min(1000).max(2100),
  category: z.string().trim().min(2).max(60),
  totalCopies: z.coerce.number().int().min(1).max(100),
};

export const listBooksSchema = z.object({
  query: z.object({
    q: queryString(120),
    page: queryNumber(1, 10_000),
    pageSize: queryNumber(12, 50),
  }),
});

export const bookIdSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
});

export const createBookSchema = z.object({
  body: z.object(bookFields),
});

export const updateBookSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z
    .object({
      title: bookFields.title.optional(),
      author: bookFields.author.optional(),
      isbn: bookFields.isbn.optional(),
      publishedYear: bookFields.publishedYear.optional(),
      category: bookFields.category.optional(),
      totalCopies: bookFields.totalCopies.optional(),
    })
    .refine((body) => Object.keys(body).length > 0, {
      message: 'Informe ao menos um campo',
    }),
});

export type ListBooksQuery = z.infer<typeof listBooksSchema>['query'];
export type CreateBookInput = z.infer<typeof createBookSchema>['body'];
export type UpdateBookInput = z.infer<typeof updateBookSchema>['body'];
