import { AppError } from '../lib/errors';
import { signToken, type AuthUser } from '../lib/jwt';
import { hashPassword, verifyPassword } from '../lib/password';
import type { UserRepository } from '../repositories/user.repository';
import type { LoginInput, RegisterInput } from '../schemas/auth.schema';

function toPublicUser(user: { id: string; name: string; email: string; role: string }): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === 'librarian' ? 'librarian' : 'member',
  };
}

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async register(input: RegisterInput) {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_IN_USE', 'Este e-mail já está cadastrado');
    }
    const passwordHash = await hashPassword(input.password);
    const user = await this.users.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'member',
    });
    const publicUser = toPublicUser(user);
    return { token: signToken(publicUser), user: publicUser };
  }

  async login(input: LoginInput) {
    const user = await this.users.findByEmail(input.email);
    const matches = await verifyPassword(input.password, user?.passwordHash ?? null);
    if (!user || !matches) {
      throw new AppError(401, 'UNAUTHORIZED', 'E-mail ou senha incorretos');
    }
    const publicUser = toPublicUser(user);
    return { token: signToken(publicUser), user: publicUser };
  }

  async me(userId: string) {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Sessão inválida');
    }
    return toPublicUser(user);
  }
}
