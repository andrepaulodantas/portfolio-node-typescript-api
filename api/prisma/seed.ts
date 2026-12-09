import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function main() {
  const { seedDatabase } = await import('../src/seed/run');
  const { prisma } = await import('../src/lib/prisma');
  await seedDatabase();
  await prisma.$disconnect();
  console.log('Catálogo de demonstração pronto.');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
