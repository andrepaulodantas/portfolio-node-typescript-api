import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

function databaseUrl(): string {
  const url = env.DATABASE_URL;
  if (!url.startsWith('file:')) return url;
  const raw = url.slice('file:'.length);
  if (path.isAbsolute(raw)) return url;
  const absolute = path.resolve(__dirname, '../../prisma', raw);
  return `file:${absolute.split(path.sep).join('/')}`;
}

export const prisma = new PrismaClient({
  datasources: { db: { url: databaseUrl() } },
  log: env.NODE_ENV === 'development' ? ['warn', 'error'] : [],
});
