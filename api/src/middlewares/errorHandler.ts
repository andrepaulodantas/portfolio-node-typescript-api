import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { AppError, errorBody } from '../lib/errors';
import { logger } from '../lib/logger';

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    logger.warn({ requestId: req.requestId, code: err.code, status: err.status }, err.message);
    res.status(err.status).json(errorBody(err.code, err.message, err.details));
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    res.status(409).json(errorBody('CONFLICT', 'Registro duplicado', null));
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
    res.status(409).json(errorBody('COPIES_IN_USE', 'Este livro possui empréstimos ativos', null));
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json(errorBody('INVALID_JSON', 'JSON inválido', null));
    return;
  }

  logger.error({ requestId: req.requestId, err }, 'unhandled error');
  res.status(500).json(errorBody('INTERNAL_ERROR', 'Erro interno do servidor', null));
}
