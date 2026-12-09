import bcrypt from 'bcryptjs';
import { env } from '../config/env';

let dummyHash: string | null = null;

function timingPad(): string {
  if (!dummyHash) {
    dummyHash = bcrypt.hashSync('acervo-timing-pad', env.BCRYPT_ROUNDS);
  }
  return dummyHash;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, env.BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, passwordHash: string | null): Promise<boolean> {
  return bcrypt.compare(plain, passwordHash ?? timingPad());
}
