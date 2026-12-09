'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AcervoApi } from '../lib/api';
import { readSession, type Failed, type Loaded } from '../lib/session';
import type { Book, Loan, PageMeta, Stats, User } from '../lib/types';

const TOKEN_KEY = 'acervo_token';

const CATEGORIES = [
  'Algoritmos',
  'Machine Learning',
  'Engenharia de Dados',
  'Visão Computacional',
  'MLOps',
  'Engenharia de Software',
  'Literatura',
  'Inteligência Artificial',
];

const SPINES: Record<string, string> = {
  Algoritmos: '#1f4d3a',
  'Machine Learning': '#1d4e89',
  'Engenharia de Dados': '#0f6e6e',
  'Visão Computacional': '#6b3f69',
  MLOps: '#8a4b08',
  'Engenharia de Software': '#3f4664',
  Literatura: '#7a2f2f',
  'Inteligência Artificial': '#245c45',
};

const DEMOS = [
  { label: 'Leitor', email: 'andre.araujo@acervo.local', password: 'leitor123' },
  { label: 'Biblioteca', email: 'helena.martins@acervo.local', password: 'biblioteca123' },
];

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

function copiesLabel(available: number, total: number) {
  const noun = available === 1 ? 'disponível' : 'disponíveis';
  return `${available} de ${total} ${noun}`;
}

function roleLabel(role: User['role']) {
  return role === 'librarian' ? 'Biblioteca' : 'Leitor';
}

export function Catalog() {
  const emailRef = useRef<HTMLInputElement>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [draft, setDraft] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionNote, setSessionNote] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bookForm, setBookForm] = useState({
    title: '',
    author: '',
    isbn: '',
    publishedYear: '2024',
    category: 'Engenharia de Software',
    totalCopies: '1',
  });

  useEffect(() => {
    const stored = window.localStorage.getItem(TOKEN_KEY);
    if (stored) setToken(stored);
    setSessionReady(true);
  }, []);

  useEffect(() => {
    if (!sessionReady) return;
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    params.set('page', String(page));
    params.set('pageSize', '12');
    let ignore = false;
    setLoading(true);
    Promise.all([AcervoApi.books(params), AcervoApi.stats()])
      .then(([catalog, summary]) => {
        if (ignore) return;
        setBooks(catalog.data);
        setMeta(catalog.meta);
        setStats(summary);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (ignore) return;
        setError(cause instanceof Error ? cause.message : 'Falha ao carregar o catálogo');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [sessionReady, q, page, refreshKey]);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setLoans([]);
      return;
    }
    let ignore = false;
    Promise.allSettled([AcervoApi.me(token), AcervoApi.loans(token)]).then(([profile, list]) => {
      if (ignore) return;
      const next = readSession(
        profile.status === 'fulfilled'
          ? ({ ok: true, value: profile.value } satisfies Loaded<{ user: User }>)
          : ({ ok: false, error: profile.reason } satisfies Failed),
        list.status === 'fulfilled'
          ? ({ ok: true, value: list.value } satisfies Loaded<{ data: Loan[] }>)
          : ({ ok: false, error: list.reason } satisfies Failed),
      );
      if (next.signOut) {
        window.localStorage.removeItem(TOKEN_KEY);
        setSessionNote(null);
        setToken(null);
        return;
      }
      if (next.user) setUser(next.user);
      if (next.loans) setLoans(next.loans);
      setSessionNote(next.error ?? null);
    });
    return () => {
      ignore = true;
    };
  }, [token, refreshKey]);

  const loanByBook = useMemo(() => {
    const own = loans.filter((loan) => user && loan.user.id === user.id);
    return new Map(own.map((loan) => [loan.book.id, loan]));
  }, [loans, user]);

  async function onAuth(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    setPending(true);
    try {
      const result =
        mode === 'login'
          ? await AcervoApi.login(email, password)
          : await AcervoApi.register(name, email, password);
      window.localStorage.setItem(TOKEN_KEY, result.token);
      setToken(result.token);
      setPassword('');
    } catch (cause: unknown) {
      setFormError(cause instanceof Error ? cause.message : 'Não foi possível entrar');
    } finally {
      setPending(false);
    }
  }

  function logout() {
    window.localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setLoans([]);
    setSessionNote(null);
  }

  async function borrow(bookId: string) {
    if (!token) {
      emailRef.current?.focus();
      return;
    }
    setBusyId(bookId);
    setError(null);
    try {
      await AcervoApi.borrow(token, bookId);
      setRefreshKey((value) => value + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível emprestar');
    } finally {
      setBusyId(null);
    }
  }

  async function returnLoan(loanId: string, asLibrarian = false) {
    if (!token) return;
    setBusyId(loanId);
    setError(null);
    try {
      await AcervoApi.returnLoan(token, loanId, asLibrarian);
      setRefreshKey((value) => value + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível devolver');
    } finally {
      setBusyId(null);
    }
  }

  async function createBook(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setBusyId('new-book');
    setError(null);
    try {
      await AcervoApi.createBook(token, {
        title: bookForm.title,
        author: bookForm.author,
        isbn: bookForm.isbn,
        publishedYear: Number(bookForm.publishedYear),
        category: bookForm.category,
        totalCopies: Number(bookForm.totalCopies),
      });
      setBookForm({
        title: '',
        author: '',
        isbn: '',
        publishedYear: '2024',
        category: 'Engenharia de Software',
        totalCopies: '1',
      });
      setPage(1);
      setRefreshKey((value) => value + 1);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível cadastrar');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <a className="skip" href="#catalogo">
        Ir para o catálogo
      </a>
      <header className="topbar">
        <div className="topbar-inner">
          <div>
            <h1 className="wordmark">Acervo</h1>
            <p className="tagline">
              Catálogo de empréstimos. Esta página fala com a API REST: busca, sessão JWT e devolução.
            </p>
          </div>
          <p className="top-meta">
            Biblioteca
            <br />
            demonstração
          </p>
        </div>
      </header>

      <main className="wrap">
        <section className="stats" aria-label="Resumo do acervo">
          <div className="stat">
            <b>{stats?.books ?? '—'}</b>
            <span>títulos no catálogo</span>
          </div>
          <div className="stat">
            <b>{stats?.availableCopies ?? '—'}</b>
            <span>exemplares livres{stats ? ` de ${stats.copies}` : ''}</span>
          </div>
          <div className="stat">
            <b>{stats?.activeLoans ?? '—'}</b>
            <span>empréstimos ativos</span>
          </div>
        </section>

        <div className="layout">
          <aside className="panel">
            {user ? (
              <>
                <h2>Sessão</h2>
                <div className="who">
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                  <div className="role">{roleLabel(user.role)}</div>
                </div>
                <h2 style={{ marginTop: 18 }}>Empréstimos</h2>
                {sessionNote ? <p className="banner">{sessionNote}</p> : null}
                {loans.length === 0 && !sessionNote ? (
                  <p className="muted">Nenhum empréstimo ativo.</p>
                ) : loans.length === 0 ? null : (
                  <ul className="loan-list">
                    {loans.map((loan) => {
                      const forAnotherReader = user.role === 'librarian' && loan.user.id !== user.id;
                      return (
                      <li key={loan.id}>
                        <strong>{loan.book.title}</strong>
                        {forAnotherReader ? (
                          <span className="muted">
                            {loan.user.name} · {loan.user.email}
                          </span>
                        ) : null}
                        <span className={loan.isOverdue ? 'overdue' : 'muted'}>
                          {loan.isOverdue ? 'Atrasado · ' : 'Devolver até '}
                          {formatDate(loan.dueAt)}
                        </span>
                        <button
                          className="btn slim secondary"
                          type="button"
                          disabled={busyId === loan.id}
                          onClick={() => returnLoan(loan.id, forAnotherReader)}
                        >
                          Devolver
                        </button>
                      </li>
                      );
                    })}
                  </ul>
                )}
                {user.role === 'librarian' ? (
                  <details className="details">
                    <summary>Cadastrar livro</summary>
                    <form className="stack" onSubmit={createBook}>
                      <label>
                        Título
                        <input
                          value={bookForm.title}
                          onChange={(event) => setBookForm({ ...bookForm, title: event.target.value })}
                          required
                        />
                      </label>
                      <label>
                        Autor
                        <input
                          value={bookForm.author}
                          onChange={(event) => setBookForm({ ...bookForm, author: event.target.value })}
                          required
                        />
                      </label>
                      <label>
                        ISBN
                        <input
                          value={bookForm.isbn}
                          onChange={(event) => setBookForm({ ...bookForm, isbn: event.target.value })}
                          required
                        />
                      </label>
                      <label>
                        Ano
                        <input
                          value={bookForm.publishedYear}
                          onChange={(event) =>
                            setBookForm({ ...bookForm, publishedYear: event.target.value })
                          }
                          inputMode="numeric"
                          required
                        />
                      </label>
                      <label>
                        Categoria
                        <input
                          value={bookForm.category}
                          onChange={(event) => setBookForm({ ...bookForm, category: event.target.value })}
                          required
                        />
                      </label>
                      <label>
                        Exemplares
                        <input
                          value={bookForm.totalCopies}
                          onChange={(event) =>
                            setBookForm({ ...bookForm, totalCopies: event.target.value })
                          }
                          inputMode="numeric"
                          required
                        />
                      </label>
                      <button className="btn" type="submit" disabled={busyId === 'new-book'}>
                        Salvar no acervo
                      </button>
                    </form>
                  </details>
                ) : null}
                <div className="actions" style={{ marginTop: 16 }}>
                  <button className="btn secondary" type="button" onClick={logout}>
                    Sair
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2>{mode === 'login' ? 'Entrar' : 'Criar conta'}</h2>
                {sessionNote ? <p className="banner">{sessionNote}</p> : null}
                <form className="stack" onSubmit={onAuth}>
                  {mode === 'register' ? (
                    <label>
                      Nome
                      <input value={name} onChange={(event) => setName(event.target.value)} required />
                    </label>
                  ) : null}
                  <label>
                    E-mail
                    <input
                      ref={emailRef}
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="username"
                      required
                    />
                  </label>
                  <label>
                    Senha
                    <input
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      minLength={mode === 'register' ? 8 : 1}
                      required
                    />
                  </label>
                  {formError ? <p className="banner">{formError}</p> : null}
                  <button className="btn" type="submit" disabled={pending}>
                    {mode === 'login' ? 'Entrar' : 'Cadastrar'}
                  </button>
                </form>
                <button
                  className="btn ghost"
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'register' : 'login');
                    setFormError(null);
                  }}
                >
                  {mode === 'login' ? 'Ainda não tenho conta' : 'Já tenho conta'}
                </button>
                <p className="muted" style={{ marginTop: 16 }}>
                  Contas de demonstração, só neste banco local.
                </p>
                <ul className="demo-list">
                  {DEMOS.map((demo) => (
                    <li key={demo.email}>
                      <button
                        className="btn ghost"
                        type="button"
                        onClick={() => {
                          setMode('login');
                          setEmail(demo.email);
                          setPassword(demo.password);
                        }}
                      >
                        {demo.label}
                      </button>
                      <small>
                        {demo.email}
                        <br />
                        {demo.password}
                      </small>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </aside>

          <section id="catalogo">
            <div className="catalog-head">
              <h2>Catálogo</h2>
              <form
                className="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  setPage(1);
                  setQ(draft.trim());
                }}
              >
                <input
                  aria-label="Buscar por título, autor, ISBN ou categoria"
                  placeholder="Título, autor ou ISBN"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                />
                <button className="btn" type="submit">
                  Buscar
                </button>
              </form>
            </div>
            <div className="chips" role="list">
              <button
                className={q === '' ? 'chip active' : 'chip'}
                type="button"
                onClick={() => {
                  setDraft('');
                  setQ('');
                  setPage(1);
                }}
              >
                Todos
              </button>
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  className={q === category ? 'chip active' : 'chip'}
                  type="button"
                  onClick={() => {
                    setDraft(category);
                    setQ(category);
                    setPage(1);
                  }}
                >
                  {category}
                </button>
              ))}
            </div>
            {error ? <p className="banner">{error}</p> : null}
            {loading ? <p className="muted">Carregando o catálogo…</p> : null}
            {!loading && books.length === 0 ? <p>Nenhum título encontrado.</p> : null}
            <div className="grid">
              {books.map((book) => {
                const loan = loanByBook.get(book.id);
                const exhausted = book.availableCopies < 1 && !loan;
                return (
                  <article className="book" key={book.id}>
                    <div className="spine" style={{ background: SPINES[book.category] ?? '#1f4d3a' }} />
                    <div className="book-body">
                      <p className="category">{book.category}</p>
                      <h3>{book.title}</h3>
                      <p className="author">{book.author}</p>
                      <p className="meta">
                        {book.publishedYear}
                        <br />
                        {copiesLabel(book.availableCopies, book.totalCopies)}
                      </p>
                      {loan ? (
                        <button
                          className="btn slim secondary"
                          type="button"
                          disabled={busyId === loan.id}
                          onClick={() => returnLoan(loan.id)}
                        >
                          Devolver
                        </button>
                      ) : (
                        <button
                          className="btn slim"
                          type="button"
                          disabled={exhausted || busyId === book.id}
                          onClick={() => borrow(book.id)}
                        >
                          {exhausted ? 'Esgotado' : token ? 'Emprestar' : 'Entrar para emprestar'}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
            {meta && meta.totalPages > 1 ? (
              <div className="pager">
                <button
                  className="btn secondary slim"
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  Anterior
                </button>
                <span>
                  Página {meta.page} de {meta.totalPages}
                </span>
                <button
                  className="btn secondary slim"
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Próxima
                </button>
              </div>
            ) : null}
          </section>
        </div>
      </main>
      <footer className="foot">André Paulo Dantas de Araújo · Acervo</footer>
    </>
  );
}
