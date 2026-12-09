import { prisma } from '../lib/prisma';
import { hashPassword } from '../lib/password';

const LIBRARIAN = {
  name: 'Helena Martins',
  email: 'helena.martins@acervo.local',
  password: 'biblioteca123',
  role: 'librarian',
};

const READER = {
  name: 'André Araújo',
  email: 'andre.araujo@acervo.local',
  password: 'leitor123',
  role: 'member',
};

const BOOKS = [
  {
    title: 'Introduction to Algorithms',
    author: 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein',
    isbn: '9780262046305',
    publishedYear: 2022,
    category: 'Algoritmos',
    totalCopies: 4,
  },
  {
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    isbn: '9781449373320',
    publishedYear: 2017,
    category: 'Engenharia de Dados',
    totalCopies: 3,
  },
  {
    title: 'Deep Learning',
    author: 'Ian Goodfellow, Yoshua Bengio, Aaron Courville',
    isbn: '9780262035613',
    publishedYear: 2016,
    category: 'Machine Learning',
    totalCopies: 2,
  },
  {
    title: 'Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow',
    author: 'Aurélien Géron',
    isbn: '9781098125974',
    publishedYear: 2022,
    category: 'Machine Learning',
    totalCopies: 3,
  },
  {
    title: 'Computer Vision: Algorithms and Applications',
    author: 'Richard Szeliski',
    isbn: '9783030343712',
    publishedYear: 2022,
    category: 'Visão Computacional',
    totalCopies: 2,
  },
  {
    title: 'Designing Machine Learning Systems',
    author: 'Chip Huyen',
    isbn: '9781098107963',
    publishedYear: 2022,
    category: 'MLOps',
    totalCopies: 3,
  },
  {
    title: 'Fundamentals of Data Engineering',
    author: 'Joe Reis, Matt Housley',
    isbn: '9781098108304',
    publishedYear: 2022,
    category: 'Engenharia de Dados',
    totalCopies: 2,
  },
  {
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
    isbn: '9780134494166',
    publishedYear: 2017,
    category: 'Engenharia de Software',
    totalCopies: 4,
  },
  {
    title: 'Domain-Driven Design',
    author: 'Eric Evans',
    isbn: '9780321125217',
    publishedYear: 2003,
    category: 'Engenharia de Software',
    totalCopies: 2,
  },
  {
    title: 'Dom Casmurro',
    author: 'Machado de Assis',
    isbn: '9788535911664',
    publishedYear: 1899,
    category: 'Literatura',
    totalCopies: 5,
  },
  {
    title: 'Grande Sertão: Veredas',
    author: 'João Guimarães Rosa',
    isbn: '9788520927467',
    publishedYear: 1956,
    category: 'Literatura',
    totalCopies: 3,
  },
  {
    title: 'Artificial Intelligence: A Modern Approach',
    author: 'Stuart Russell, Peter Norvig',
    isbn: '9780134610993',
    publishedYear: 2020,
    category: 'Inteligência Artificial',
    totalCopies: 3,
  },
] as const;

const DEMO_LOAN_ISBN = '9781098107963';

async function upsertUser(user: { name: string; email: string; password: string; role: string }) {
  const passwordHash = await hashPassword(user.password);
  return prisma.user.upsert({
    where: { email: user.email },
    create: { name: user.name, email: user.email, passwordHash, role: user.role },
    update: { name: user.name, passwordHash, role: user.role },
  });
}

export async function seedDatabase() {
  await upsertUser(LIBRARIAN);
  const reader = await upsertUser(READER);

  for (const book of BOOKS) {
    await prisma.book.upsert({
      where: { isbn: book.isbn },
      create: { ...book, availableCopies: book.totalCopies },
      update: {
        title: book.title,
        author: book.author,
        publishedYear: book.publishedYear,
        category: book.category,
      },
    });
  }

  const book = await prisma.book.findUnique({ where: { isbn: DEMO_LOAN_ISBN } });
  if (!book) return;

  const existing = await prisma.loan.findFirst({
    where: { userId: reader.id, bookId: book.id },
  });
  if (existing) return;

  const dueAt = new Date();
  dueAt.setDate(dueAt.getDate() + 14);
  await prisma.$transaction([
    prisma.loan.create({
      data: {
        userId: reader.id,
        bookId: book.id,
        dueAt,
        status: 'active',
      },
    }),
    prisma.book.update({
      where: { id: book.id },
      data: { availableCopies: { decrement: 1 } },
    }),
  ]);
}
