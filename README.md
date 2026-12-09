# Acervo

A Node.js and TypeScript REST API for library loans, with a web catalog that calls it.
API REST em Node.js e TypeScript para empréstimos de uma biblioteca, com um catálogo web que consome essa API.

![Acervo catalog running, with a reader session and an active loan. Catálogo do Acervo em execução, com sessão de leitor e empréstimo ativo.](docs/screenshot.png)

## Architecture / Arquitetura

```mermaid
flowchart LR
  web["Next.js<br/>catalog / catálogo"] -->|HTTP JSON| api["Express"]
  api --> routes["routes / Rotas"]
  routes --> zod["Zod"]
  routes --> controllers["Controllers"]
  controllers --> services["Services<br/>rules / regras"]
  services --> repositories["Repositories"]
  repositories --> db[("SQLite<br/>Prisma")]
  api --> jwt["JWT"]
  api --> logs["Pino"]
  api --> docs["Swagger UI<br/>/docs"]
```

A request enters through the route, passes validation and the controller, and the rule lives in the service. The repository only talks to Prisma. Errors bubble to the error middleware. Every response carries an `X-Request-Id`, and logs omit passwords and tokens.
O pedido entra pela rota, passa pela validação e pelo controller, e a regra fica no service. O repository só fala com o Prisma. Erros sobem até o middleware de erro. Cada resposta leva um `X-Request-Id`, e o log não inclui senha nem token.

---

## English

### What it is

Acervo tracks the catalog of a small library and the loans its readers take out. Public registration creates a reader. The librarian role comes from the seed and can add, update, and remove titles. A loan lasts 14 days, takes one copy off the shelf, and puts it back when the book is returned. The same reader cannot hold two active loans of one title. A title with an active loan cannot be deleted (409). If every loan was returned, deleting the title also deletes that history: there is no soft delete. ISBN search ignores hyphens and spaces. Only the borrower can return their own loan; a librarian returns someone else's by sending `{ "asLibrarian": true }`.

The Next.js page lists the catalog, searches it, signs in with a JWT, and returns books. The OpenAPI document is served at `/docs`.

### Stack

Tested with Node.js 22.23.5 and npm 10.9.9. `scripts/dev.sh` accepts Node.js 20 or newer. The versions below are the ones pinned in `package-lock.json`.

| Piece | Version |
| --- | --- |
| TypeScript | 5.9 |
| Express | 4.22 |
| Zod | 3.25 |
| Prisma + SQLite | 6.19 |
| JWT (`jsonwebtoken`) | 9.0 |
| bcryptjs | 2.4 |
| Helmet, CORS | 8.3 / 2.8 |
| Pino | 9.14 |
| Swagger UI | 5.0 |
| Vitest + Supertest | 3.2 / 7.1 |
| ESLint | 9.39 |
| Next.js + React | 15.5 / 19.2 |

### Prerequisites

- Git
- Node.js 22.x (checked on 22.23.5; 20 or newer also works)
- npm 10.x (checked on 10.9.9)
- A Bash shell for `scripts/dev.sh` (Linux, macOS, or WSL)
- Docker 24 or newer, only if you want the API image

### Run it locally

```bash
git clone https://github.com/andrepaulodantas/portfolio-node-typescript-api.git
cd portfolio-node-typescript-api
cp .env.example api/.env
printf 'NEXT_PUBLIC_API_URL=http://localhost:3001\n' > web/.env.local
npm ci
npm run prisma:generate -w api
npm run db:setup -w api
```

`db:setup` applies the migrations and loads the demo catalog. The SQLite file is `api/prisma/dev.db` and is not committed.

In two terminals:

```bash
npm run dev -w api
npm run dev -w web
```

- API: http://localhost:3001
- Health: http://localhost:3001/api/health
- Swagger: http://localhost:3001/docs
- Catalog: http://localhost:3000

This shortcut creates the env files when they are missing, installs dependencies, generates the client, migrates, seeds, and starts both processes:

```bash
./scripts/dev.sh
```

### Tests

The tests use their own SQLite file (`api/prisma/test.db`), apply the migrations, and call the API through Supertest. The dev server can stay stopped.

```bash
npm test
npm run lint
npm run build
```

`.github/workflows/ci.yml` runs those three commands on Node.js 22 for every push to `main` and every pull request.

### Demo accounts

These passwords exist only in the local database created by the seed. Replace `JWT_SECRET` before exposing the API.

| Role | Email | Password |
| --- | --- | --- |
| Reader | andre.araujo@acervo.local | leitor123 |
| Librarian | helena.martins@acervo.local | biblioteca123 |

The reader starts with an active loan of *Designing Machine Learning Systems*.

### Environment variables

The committed template is `.env.example`. The API reads `api/.env`. None of these values are production secrets: the sample key is a placeholder and must be replaced off your machine.

| Variable | Example | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `file:./dev.db` | SQLite. Path relative to `api/prisma` |
| `JWT_SECRET` | 16+ characters | Signs the token |
| `JWT_EXPIRES_IN` | `8h` | Token lifetime |
| `PORT` | `3001` | API port |
| `CORS_ORIGIN` | `http://localhost:3000` | Allowed origins, comma-separated |
| `LOG_LEVEL` | `info` | Pino level |
| `BCRYPT_ROUNDS` | `10` | Hash cost |
| `SEED_ON_START` | `false` | When `true`, seed on process start |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | Base URL the browser calls. Lives in `web/.env.local` |

### Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/` | public | Links to docs and health |
| GET | `/docs` | public | Swagger UI |
| GET | `/openapi.json` | public | OpenAPI 3 document |
| GET | `/api/health` | public | API and database |
| GET | `/api/stats` | public | Titles, copies, and active loans |
| POST | `/api/auth/register` | public | Creates a reader and returns a JWT |
| POST | `/api/auth/login` | public | Returns a JWT |
| GET | `/api/auth/me` | JWT | Profile for the token |
| GET | `/api/books` | public | Search and pagination (`q`, `page`, `pageSize`) |
| GET | `/api/books/:id` | public | One title |
| POST | `/api/books` | librarian | Creates a title |
| PATCH | `/api/books/:id` | librarian | Updates a title |
| DELETE | `/api/books/:id` | librarian | 409 while a loan is active. Otherwise deletes the title and its returned-loan history |
| GET | `/api/loans` | JWT | The reader's loans, or every loan for a librarian |
| POST | `/api/loans` | JWT | Borrows `{ "bookId" }` for 14 days |
| POST | `/api/loans/:id/return` | JWT | Returns the caller's own loan. A librarian passes `{ "asLibrarian": true }` to return someone else's |

Errors use `{ "error": { "code", "message", "details" } }`. Codes: `VALIDATION_ERROR`, `INVALID_JSON`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `EMAIL_IN_USE`, `ISBN_IN_USE`, `ALREADY_BORROWED`, `UNAVAILABLE`, `ALREADY_RETURNED`, `COPIES_IN_USE`, `CONFLICT`, `INTERNAL_ERROR`.

### Project structure

```text
.
├── api
│   ├── prisma
│   │   ├── migrations
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src
│   │   ├── config          # environment parsed with Zod
│   │   ├── controllers
│   │   ├── docs            # OpenAPI
│   │   ├── lib             # Prisma, JWT, passwords, logging, errors
│   │   ├── middlewares     # auth, validation, log, error, 404
│   │   ├── repositories
│   │   ├── routes
│   │   ├── schemas
│   │   ├── seed
│   │   ├── services
│   │   ├── types
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests
├── web
│   ├── app
│   ├── components
│   └── lib
├── scripts/dev.sh
├── .github/workflows/ci.yml
├── Dockerfile
├── .env.example
└── LICENSE
```

### Docker

The image runs the API only. It applies migrations, seeds the catalog, and listens on port 3001. SQLite stays inside the container. The image JWT key is the sample one: use the container as a demo, not as a public deployment.

```bash
docker build -t acervo-api .
docker run --rm -p 3001:3001 acervo-api
```

To replace the key: `docker run --rm -p 3001:3001 -e JWT_SECRET=another-key-with-32-characters acervo-api`.

### License

MIT. Copyright (c) 2026 André Paulo Dantas de Araújo.

---

## Português

### O que é

O Acervo controla o catálogo de uma biblioteca pequena e os empréstimos dos leitores. O cadastro público cria um leitor. O papel de bibliotecário vem do seed e pode incluir, alterar e remover títulos. Um empréstimo dura 14 dias, baixa um exemplar e devolve a cópia quando o livro volta. Não há dois empréstimos ativos do mesmo título para a mesma pessoa. Um título com empréstimo ativo não é apagado (409). Se só restam devoluções, apagar o título também apaga esse histórico: não há exclusão lógica. A busca por ISBN ignora hífens e espaços. Só o dono devolve o próprio empréstimo; o bibliotecário devolve o de outra pessoa enviando `{ "asLibrarian": true }`.

A interface em Next.js lista o catálogo, busca, entra com JWT e devolve o livro. A especificação OpenAPI fica em `/docs`.

### Stack

Testado com Node.js 22.23.5 e npm 10.9.9. O `scripts/dev.sh` aceita Node.js 20 ou mais novo. As versões abaixo são as do `package-lock.json`.

| Peça | Versão |
| --- | --- |
| TypeScript | 5.9 |
| Express | 4.22 |
| Zod | 3.25 |
| Prisma + SQLite | 6.19 |
| JWT (`jsonwebtoken`) | 9.0 |
| bcryptjs | 2.4 |
| Helmet, CORS | 8.3 / 2.8 |
| Pino | 9.14 |
| Swagger UI | 5.0 |
| Vitest + Supertest | 3.2 / 7.1 |
| ESLint | 9.39 |
| Next.js + React | 15.5 / 19.2 |

### Pré-requisitos

- Git
- Node.js 22.x (validado em 22.23.5; 20 ou superior também serve)
- npm 10.x (validado em 10.9.9)
- Um shell Bash para o `scripts/dev.sh` (Linux, macOS ou WSL)
- Docker 24 ou superior, só se for usar a imagem da API

### Executar localmente

```bash
git clone https://github.com/andrepaulodantas/portfolio-node-typescript-api.git
cd portfolio-node-typescript-api
cp .env.example api/.env
printf 'NEXT_PUBLIC_API_URL=http://localhost:3001\n' > web/.env.local
npm ci
npm run prisma:generate -w api
npm run db:setup -w api
```

`db:setup` aplica as migrations e carrega o catálogo de demonstração. O arquivo SQLite fica em `api/prisma/dev.db` e não entra no Git.

Em dois terminais:

```bash
npm run dev -w api
npm run dev -w web
```

- API: http://localhost:3001
- Saúde: http://localhost:3001/api/health
- Swagger: http://localhost:3001/docs
- Catálogo: http://localhost:3000

O atalho abaixo cria os arquivos de ambiente se faltarem, instala, gera o client, migra, semeia e sobe os dois processos:

```bash
./scripts/dev.sh
```

### Testes

Os testes sobem um SQLite próprio (`api/prisma/test.db`), aplicam as migrations e falam com a API via Supertest. Não precisam do servidor de desenvolvimento.

```bash
npm test
npm run lint
npm run build
```

O workflow `.github/workflows/ci.yml` executa esses três comandos no Node.js 22 a cada push em `main` e em cada pull request.

### Contas de demonstração

Senhas só do banco local criado pelo seed. Troque `JWT_SECRET` antes de expor a API.

| Papel | E-mail | Senha |
| --- | --- | --- |
| Leitor | andre.araujo@acervo.local | leitor123 |
| Bibliotecária | helena.martins@acervo.local | biblioteca123 |

O leitor já começa com um empréstimo de *Designing Machine Learning Systems*.

### Variáveis de ambiente

O exemplo versionado é `.env.example`. A API lê `api/.env`. Nada disso é segredo de produção: a chave do exemplo é um marcador e precisa ser trocada fora da sua máquina.

| Variável | Exemplo | Função |
| --- | --- | --- |
| `DATABASE_URL` | `file:./dev.db` | SQLite. Caminho relativo a `api/prisma` |
| `JWT_SECRET` | 16+ caracteres | Assina o token |
| `JWT_EXPIRES_IN` | `8h` | Validade do token |
| `PORT` | `3001` | Porta da API |
| `CORS_ORIGIN` | `http://localhost:3000` | Origens permitidas, separadas por vírgula |
| `LOG_LEVEL` | `info` | Nível do Pino |
| `BCRYPT_ROUNDS` | `10` | Custo do hash |
| `SEED_ON_START` | `false` | Se `true`, semeia ao subir o processo |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | Base usada pelo browser. Fica em `web/.env.local` |

### Endpoints

| Método | Caminho | Auth | Descrição |
| --- | --- | --- | --- |
| GET | `/` | pública | Atalhos para docs e saúde |
| GET | `/docs` | pública | Swagger UI |
| GET | `/openapi.json` | pública | Documento OpenAPI 3 |
| GET | `/api/health` | pública | API e banco |
| GET | `/api/stats` | pública | Títulos, exemplares e empréstimos ativos |
| POST | `/api/auth/register` | pública | Cria um leitor e devolve o JWT |
| POST | `/api/auth/login` | pública | Devolve o JWT |
| GET | `/api/auth/me` | JWT | Perfil do token |
| GET | `/api/books` | pública | Busca e paginação (`q`, `page`, `pageSize`) |
| GET | `/api/books/:id` | pública | Detalhe |
| POST | `/api/books` | bibliotecário | Cadastra um título |
| PATCH | `/api/books/:id` | bibliotecário | Atualiza um título |
| DELETE | `/api/books/:id` | bibliotecário | 409 com empréstimo ativo. Sem empréstimo ativo, apaga o título e o histórico de devoluções |
| GET | `/api/loans` | JWT | Os do leitor, ou todos se for bibliotecário |
| POST | `/api/loans` | JWT | Empresta `{ "bookId" }` por 14 dias |
| POST | `/api/loans/:id/return` | JWT | Devolve o próprio empréstimo. Bibliotecário usa `{ "asLibrarian": true }` para o de outra pessoa |

Erros seguem `{ "error": { "code", "message", "details" } }`. Códigos usados: `VALIDATION_ERROR`, `INVALID_JSON`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `EMAIL_IN_USE`, `ISBN_IN_USE`, `ALREADY_BORROWED`, `UNAVAILABLE`, `ALREADY_RETURNED`, `COPIES_IN_USE`, `CONFLICT`, `INTERNAL_ERROR`.

### Estrutura

```text
.
├── api
│   ├── prisma
│   │   ├── migrations
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src
│   │   ├── config          # ambiente validado com Zod
│   │   ├── controllers
│   │   ├── docs            # OpenAPI
│   │   ├── lib             # Prisma, JWT, senha, log, erros
│   │   ├── middlewares     # auth, validação, log, erro, 404
│   │   ├── repositories
│   │   ├── routes
│   │   ├── schemas
│   │   ├── seed
│   │   ├── services
│   │   ├── types
│   │   ├── app.ts
│   │   └── server.ts
│   └── tests
├── web
│   ├── app
│   ├── components
│   └── lib
├── scripts/dev.sh
├── .github/workflows/ci.yml
├── Dockerfile
├── .env.example
└── LICENSE
```

### Docker

A imagem sobe só a API. Ela aplica as migrations, semeia o catálogo e escuta a porta 3001. O SQLite fica dentro do container. A chave JWT da imagem é a do exemplo: sirva isso como demonstração, não como ambiente exposto.

```bash
docker build -t acervo-api .
docker run --rm -p 3001:3001 acervo-api
```

Para trocar a chave: `docker run --rm -p 3001:3001 -e JWT_SECRET=outra-chave-com-32-caracteres acervo-api`.

### Licença

MIT. Copyright (c) 2026 André Paulo Dantas de Araújo.
