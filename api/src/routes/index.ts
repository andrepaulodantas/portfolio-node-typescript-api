import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { BookController } from '../controllers/book.controller';
import { LoanController } from '../controllers/loan.controller';
import { MetaController } from '../controllers/meta.controller';
import { prisma } from '../lib/prisma';
import { BookRepository } from '../repositories/book.repository';
import { LoanRepository } from '../repositories/loan.repository';
import { UserRepository } from '../repositories/user.repository';
import { AuthService } from '../services/auth.service';
import { BookService } from '../services/book.service';
import { LoanService } from '../services/loan.service';
import { StatsService } from '../services/stats.service';
import { authRoutes } from './auth.routes';
import { bookRoutes } from './book.routes';
import { loanRoutes } from './loan.routes';

export function apiRouter() {
  const router = Router();
  const users = new UserRepository(prisma);
  const books = new BookRepository(prisma);
  const loans = new LoanRepository(prisma);
  const stats = new StatsService(prisma);

  const auth = new AuthController(new AuthService(users));
  const book = new BookController(new BookService(books));
  const loan = new LoanController(new LoanService(loans));
  const meta = new MetaController(stats);

  router.get('/health', meta.health);
  router.get('/stats', meta.summary);
  router.use('/auth', authRoutes(auth));
  router.use('/books', bookRoutes(book));
  router.use('/loans', loanRoutes(loan));
  return router;
}
