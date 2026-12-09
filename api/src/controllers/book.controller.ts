import type { Request, Response } from 'express';
import { asyncHandler } from '../lib/asyncHandler';
import { readValidated } from '../middlewares/validate';
import type { CreateBookInput, ListBooksQuery, UpdateBookInput } from '../schemas/book.schema';
import type { BookService } from '../services/book.service';

export class BookController {
  constructor(private readonly books: BookService) {}

  list = asyncHandler(async (req: Request, res: Response) => {
    const { query } = readValidated<{ query: ListBooksQuery }>(req);
    res.json(await this.books.list(query));
  });

  get = asyncHandler(async (req: Request, res: Response) => {
    const { params } = readValidated<{ params: { id: string } }>(req);
    res.json(await this.books.get(params.id));
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const { body } = readValidated<{ body: CreateBookInput }>(req);
    res.status(201).json(await this.books.create(body));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const { params, body } = readValidated<{ params: { id: string }; body: UpdateBookInput }>(req);
    res.json(await this.books.update(params.id, body));
  });

  remove = asyncHandler(async (req: Request, res: Response) => {
    const { params } = readValidated<{ params: { id: string } }>(req);
    await this.books.remove(params.id);
    res.status(204).send();
  });
}
