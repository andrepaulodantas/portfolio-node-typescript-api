import { Router } from 'express';
import type { LoanController } from '../controllers/loan.controller';
import { requireAuth } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { createLoanSchema, listLoansSchema, returnLoanSchema } from '../schemas/loan.schema';

export function loanRoutes(controller: LoanController) {
  const router = Router();
  router.use(requireAuth);
  router.get('/', validate(listLoansSchema), controller.list);
  router.post('/', validate(createLoanSchema), controller.create);
  router.post('/:id/return', validate(returnLoanSchema), controller.returnLoan);
  return router;
}
