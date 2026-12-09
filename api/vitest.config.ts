import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = path.dirname(fileURLToPath(import.meta.url));
const databaseUrl = `file:${path.join(root, 'prisma/test.db').split(path.sep).join('/')}`;

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,
    maxWorkers: 1,
    testTimeout: 20000,
    hookTimeout: 30000,
    setupFiles: ['./tests/setup.ts'],
    globalSetup: ['./tests/global-setup.ts'],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: databaseUrl,
      JWT_SECRET: 'test-jwt-secret-32-characters-min',
      JWT_EXPIRES_IN: '1h',
      CORS_ORIGIN: 'http://localhost:3000',
      LOG_LEVEL: 'silent',
      BCRYPT_ROUNDS: '4',
      PORT: '0',
      SEED_ON_START: 'false',
    },
  },
});
