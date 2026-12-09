import type { Request, Response } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { AppError } from '../lib/errors';
import { readValidated } from '../middlewares/validate';
import type { ListLoansQuery } from '../schemas/loan.schema';
import type { LoanService } from '../services/loan.service';

export class LoanController {
  constructor(private readonly loans: LoanService) {}

  list = asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Token ausente');
    const { query } = readValidated<{ query: ListLoansQuery }>(req);
    res.json(await this.loans.list(req.user, query));
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Token ausente');
    const { body } = readValidated<{ body: { bookId: string } }>(req);
    res.status(201).json(await this.loans.borrow(req.user, body.bookId));
  });

  returnLoan = asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Token ausente');
    const { params, body } = readValidated<{
      params: { id: string };
      body: { asLibrarian?: boolean };
    }>(req);
    res.json(await this.loans.returnLoan(req.user, params.id, body.asLibrarian === true));
  });
}
