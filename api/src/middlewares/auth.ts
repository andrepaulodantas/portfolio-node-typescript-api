import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/errors';
import { verifyToken, type UserRole } from '../lib/jwt';

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) {
    next(new AppError(401, 'UNAUTHORIZED', 'Token ausente'));
    return;
  }
  try {
    req.user = verifyToken(header.slice('Bearer '.length).trim());
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(new AppError(403, 'FORBIDDEN', 'Permissão insuficiente'));
      return;
    }
    next();
  };
}
