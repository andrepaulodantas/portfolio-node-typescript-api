import type { NextFunction, Request, Response } from 'express';
import { errorBody } from '../lib/errors';

export function notFound(req: Request, res: Response, _next: NextFunction) {
  res.status(404).json(errorBody('NOT_FOUND', `Rota não encontrada: ${req.method} ${req.path}`));
}
