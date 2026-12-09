export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Acervo API',
    version: '1.0.0',
    description:
      'Empréstimos de uma biblioteca. Rotas públicas de catálogo, JWT para leitores e papel de bibliotecário para o acervo.',
  },
  servers: [{ url: '/' }],
  tags: [
    { name: 'Meta' },
    { name: 'Auth' },
    { name: 'Books' },
    { name: 'Loans' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: { nullable: true },
            },
            required: ['code', 'message'],
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['member', 'librarian'] },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          token: { type: 'string' },
          user: { $ref: '#/components/schemas/User' },
        },
      },
      Book: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          author: { type: 'string' },
          isbn: { type: 'string' },
          publishedYear: { type: 'integer' },
          category: { type: 'string' },
          totalCopies: { type: 'integer' },
          availableCopies: { type: 'integer' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      BookInput: {
        type: 'object',
        required: ['title', 'author', 'isbn', 'publishedYear', 'category', 'totalCopies'],
        properties: {
          title: { type: 'string', example: 'Dom Casmurro' },
          author: { type: 'string', example: 'Machado de Assis' },
          isbn: { type: 'string', example: '9788535911664' },
          publishedYear: { type: 'integer', example: 1899 },
          category: { type: 'string', example: 'Literatura' },
          totalCopies: { type: 'integer', example: 3 },
        },
      },
      Loan: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string', enum: ['active', 'returned'] },
          borrowedAt: { type: 'string', format: 'date-time' },
          dueAt: { type: 'string', format: 'date-time' },
          returnedAt: { type: 'string', format: 'date-time', nullable: true },
          isOverdue: { type: 'boolean' },
          book: { type: 'object' },
          user: { $ref: '#/components/schemas/User' },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Meta'],
        summary: 'Saúde do serviço e do banco',
        responses: { '200': { description: 'Serviço operacional' } },
      },
    },
    '/api/stats': {
      get: {
        tags: ['Meta'],
        summary: 'Totais do catálogo e de empréstimos ativos',
        responses: { '200': { description: 'Contagens' } },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Cria um leitor e devolve um JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Ana Lima' },
                  email: { type: 'string', example: 'ana.lima@example.com' },
                  password: { type: 'string', example: 'senha-segura' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Conta criada', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } },
          '400': { description: 'Validação', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          '409': { description: 'E-mail em uso' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Autentica e devolve um JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Sessão iniciada' },
          '401': { description: 'Credenciais inválidas' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Perfil do token atual',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Usuário autenticado' },
          '401': { description: 'Token ausente ou inválido' },
        },
      },
    },
    '/api/books': {
      get: {
        tags: ['Books'],
        summary: 'Lista o catálogo com busca e paginação',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Título, autor, categoria ou ISBN. Hífens e espaços do ISBN são ignorados.' },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'pageSize', in: 'query', schema: { type: 'integer', default: 12, maximum: 50 } },
        ],
        responses: { '200': { description: 'Página de livros' } },
      },
      post: {
        tags: ['Books'],
        summary: 'Cadastra um livro',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/BookInput' } } },
        },
        responses: {
          '201': { description: 'Livro criado' },
          '401': { description: 'Não autenticado' },
          '403': { description: 'Apenas bibliotecário' },
          '409': { description: 'ISBN duplicado' },
        },
      },
    },
    '/api/books/{id}': {
      get: {
        tags: ['Books'],
        summary: 'Detalhe de um livro',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Livro' },
          '404': { description: 'Não encontrado' },
        },
      },
      patch: {
        tags: ['Books'],
        summary: 'Atualiza um livro',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/BookInput' } } },
        },
        responses: {
          '200': { description: 'Livro atualizado' },
          '403': { description: 'Apenas bibliotecário' },
          '404': { description: 'Não encontrado' },
          '409': { description: 'ISBN duplicado ou exemplares em uso' },
        },
      },
      delete: {
        tags: ['Books'],
        summary: 'Remove um livro. Empréstimo ativo bloqueia com 409. Só com devoluções, apaga o título e esse histórico.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '204': { description: 'Removido, inclusive o histórico de devoluções desse título' },
          '403': { description: 'Apenas bibliotecário' },
          '404': { description: 'Não encontrado' },
          '409': { description: 'Há empréstimos ativos' },
        },
      },
    },
    '/api/loans': {
      get: {
        tags: ['Loans'],
        summary: 'Lista empréstimos do leitor, ou todos se for bibliotecário',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['active', 'returned'] } },
          { name: 'userId', in: 'query', schema: { type: 'string' }, description: 'Filtro usado pelo bibliotecário' },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'pageSize', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          '200': { description: 'Página de empréstimos' },
          '401': { description: 'Não autenticado' },
        },
      },
      post: {
        tags: ['Loans'],
        summary: 'Empresta um exemplar por 14 dias',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['bookId'],
                properties: { bookId: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Empréstimo criado' },
          '401': { description: 'Não autenticado' },
          '404': { description: 'Livro não encontrado' },
          '409': { description: 'Indisponível ou já emprestado para este leitor' },
        },
      },
    },
    '/api/loans/{id}/return': {
      post: {
        tags: ['Loans'],
        summary: 'Devolve um empréstimo ativo. O dono devolve o próprio. Bibliotecário devolve o de outro leitor só com asLibrarian true.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { asLibrarian: { type: 'boolean', default: false } },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Devolvido' },
          '403': { description: 'Empréstimo de outro leitor, ou bibliotecário sem asLibrarian' },
          '404': { description: 'Não encontrado' },
          '409': { description: 'Já devolvido' },
        },
      },
    },
  },
} as const;
