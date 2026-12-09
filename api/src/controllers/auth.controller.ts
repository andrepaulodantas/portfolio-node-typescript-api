import type { Request, Response } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { AppError } from '../lib/errors';
import { readValidated } from '../middlewares/validate';
import type { LoginInput, RegisterInput } from '../schemas/auth.schema';
import type { AuthService } from '../services/auth.service';

export class AuthController {
  constructor(private readonly auth: AuthService) {}

  register = asyncHandler(async (req: Request, res: Response) => {
    const { body } = readValidated<{ body: RegisterInput }>(req);
    const result = await this.auth.register(body);
    res.status(201).json(result);
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const { body } = readValidated<{ body: LoginInput }>(req);
    const result = await this.auth.login(body);
    res.json(result);
  });

  me = asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Token ausente');
    const user = await this.auth.me(req.user.id);
    res.json({ user });
  });
}
