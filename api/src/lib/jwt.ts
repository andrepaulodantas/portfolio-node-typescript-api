import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './errors';

export type UserRole = 'member' | 'librarian';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface TokenPayload {
  sub: string;
  name: string;
  email: string;
  role: UserRole;
}

export function signToken(user: AuthUser): string {
  const payload: TokenPayload = {
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_SECRET, options);
}

export function verifyToken(token: string): AuthUser {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded === 'string') {
      throw new AppError(401, 'UNAUTHORIZED', 'Token inválido');
    }
    const sub = decoded.sub;
    const email = decoded.email;
    const role = decoded.role;
    const name = decoded.name;
    if (typeof sub !== 'string' || typeof email !== 'string') {
      throw new AppError(401, 'UNAUTHORIZED', 'Token inválido');
    }
    if (role !== 'member' && role !== 'librarian') {
      throw new AppError(401, 'UNAUTHORIZED', 'Token inválido');
    }
    return {
      id: sub,
      name: typeof name === 'string' ? name : '',
      email,
      role,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(401, 'UNAUTHORIZED', 'Token inválido ou expirado');
  }
}
