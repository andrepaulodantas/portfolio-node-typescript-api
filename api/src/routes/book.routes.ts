import { Router } from 'express';
import type { BookController } from '../controllers/book.controller';
import { requireAuth, requireRole } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { bookIdSchema, createBookSchema, listBooksSchema, updateBookSchema } from '../schemas/book.schema';

export function bookRoutes(controller: BookController) {
  const router = Router();
  const librarian = [requireAuth, requireRole('librarian')];
  router.get('/', validate(listBooksSchema), controller.list);
  router.get('/:id', validate(bookIdSchema), controller.get);
  router.post('/', ...librarian, validate(createBookSchema), controller.create);
  router.patch('/:id', ...librarian, validate(updateBookSchema), controller.update);
  router.delete('/:id', ...librarian, validate(bookIdSchema), controller.remove);
  return router;
}
