import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { AppError } from '../lib/errors';

export function validate(schema: ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });
    if (!parsed.success) {
      next(
        new AppError(400, 'VALIDATION_ERROR', 'Dados inválidos', parsed.error.flatten()),
      );
      return;
    }
    req.validated = parsed.data;
    next();
  };
}

export function readValidated<T>(req: Request): T {
  return req.validated as T;
}
